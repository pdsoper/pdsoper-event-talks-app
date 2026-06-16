from flask import Flask, jsonify, render_template, request
import feedparser
from bs4 import BeautifulSoup
import requests
import time
import hashlib

app = Flask(__name__)

# In-memory cache
CACHE = {
    "data": None,
    "last_fetched": 0
}
CACHE_DURATION = 300  # 5 minutes

def get_release_notes(force=False):
    global CACHE
    now = time.time()
    if not force and CACHE["data"] is not None and (now - CACHE["last_fetched"] < CACHE_DURATION):
        return CACHE["data"], True
    
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    response = requests.get(url, timeout=15)
    response.raise_for_status()
    
    feed = feedparser.parse(response.content)
    parsed_entries = []
    
    for entry in feed.entries:
        date_str = entry.get("title", "Unknown Date")
        link = entry.get("link", "https://cloud.google.com/bigquery/docs/release-notes")
        
        content_html = ""
        if "content" in entry and len(entry.content) > 0:
            content_html = entry.content[0].value
        else:
            content_html = entry.get("summary", "")
            
        soup = BeautifulSoup(content_html, 'html.parser')
        
        # Split items by <h3> tags
        items = []
        current_type = None
        current_sibs = []
        
        for child in soup.children:
            if child.name == 'h3':
                if current_type is not None or current_sibs:
                    items.append((current_type or "Update", current_sibs))
                current_type = child.get_text().strip()
                current_sibs = []
            else:
                current_sibs.append(child)
                
        if current_type is not None or current_sibs:
            items.append((current_type or "Update", current_sibs))
            
        # Format each item
        for idx, (item_type, sibs) in enumerate(items):
            item_html = "".join(str(s) for s in sibs).strip()
            if not item_html:
                continue
            item_soup = BeautifulSoup(item_html, 'html.parser')
            item_text = item_soup.get_text().strip()
            
            # Clean up line breaks and spacing
            item_text = "\n".join(line.strip() for line in item_text.splitlines() if line.strip())
            
            item_id = hashlib.md5(f"{date_str}-{idx}-{item_type}".encode('utf-8')).hexdigest()
            
            parsed_entries.append({
                "id": item_id,
                "date": date_str,
                "type": item_type,
                "html": item_html,
                "text": item_text,
                "link": link
            })
            
    CACHE["data"] = parsed_entries
    CACHE["last_fetched"] = now
    return parsed_entries, False

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/updates')
def api_updates():
    force = request.args.get('force', 'false').lower() == 'true'
    try:
        updates, cached = get_release_notes(force=force)
        return jsonify({
            "success": True,
            "cached": cached,
            "last_fetched": CACHE["last_fetched"],
            "updates": updates
        })
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5000, debug=True)
