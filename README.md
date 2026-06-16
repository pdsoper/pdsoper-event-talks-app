# BigQuery Release Explorer & Twitter Sharer

A Flask-based web application that fetches, parses, and displays the latest Google Cloud BigQuery release notes. It features a client-side search/filter dashboard and a **Tweet Composer** that drafts customized, character-budgeted tweets about updates for easy sharing on Twitter.

---

## ✨ Features

- **Live RSS Processing**: Automatically reads the Google Cloud BigQuery RSS feed and parses daily grouped updates into clean, single-change records using `BeautifulSoup`.
- **In-Memory Caching**: Implements a 5-minute cache to optimize load times and prevent unnecessary network calls to Google's servers.
- **Search & Filtering**: Real-time filtering by category pills (Features, Issues, Changes, Deprecations) and search by keyword or date.
- **Smart Tweet Composer**: Automatically drafts tweets for any selected update, applying customizable formatting toggles (badges, dates, links, hashtags).
- **Auto-Truncation**: Automatically truncates the update text with an ellipsis (`...`) if the total length exceeds Twitter's 280-character limit.
- **Direct Sharing**: Copy text to clipboard or open a direct Twitter/X Web Intent window with one click.

---

## 🛠️ Tech Stack

- **Backend**: Python 3, Flask, BeautifulSoup4 (`bs4`), Feedparser, Requests
- **Frontend**: HTML5, Vanilla CSS3 (Custom design system), Vanilla JavaScript (State-managed, ES6+)

---

## 📂 Project Structure

```
├── app.py                # Flask application backend (parsing, caching, API)
├── requirements.txt      # Python dependencies
├── README.md             # Project documentation
├── templates/
│   └── index.html        # Primary HTML structure
└── static/
    ├── css/
    │   └── style.css     # UI Styling (responsive grid, variables, aesthetics)
    └── js/
        └── main.js       # App state, fetch controller, composer & sharing logic
```

---

## 🚀 Getting Started

### Prerequisites

- **Python 3.8** or higher installed.
- Access to the internet (to fetch release notes).

### Installation & Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/pdsoper/pdsoper-event-talks-app.git
   cd pdsoper-event-talks-app
   ```

2. **Set up a Virtual Environment**:
   ```bash
   # Create environment
   python -m venv .venv
   
   # Activate environment (Windows)
   .venv\Scripts\activate
   
   # Activate environment (macOS/Linux)
   source .venv/bin/activate
   ```

3. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Run the Application**:
   ```bash
   python app.py
   ```

5. **Access the Dashboard**:
   Open your browser and navigate to `http://127.0.0.1:5000`.

---

## 📖 Usage Guide

1. **Explore Updates**: Browse the feed of release notes. The latest updates appear at the top.
2. **Search & Filter**: Type keywords into the search bar or click category pills (e.g. *Features*, *Issues*) to narrow down the list.
3. **Select to Tweet**: Click on any release card. The **Tweet Composer** will slide open on the right with a pre-configured draft.
4. **Customize**: Use the checkboxes in the sidebar to toggle inclusion of Category Badges, Release Dates, Links, and Hashtags. The tweet text updates dynamically.
5. **Publish**: Click **Copy Text** to copy the text to your clipboard, or **Tweet** to open a new tab directly in Twitter with the draft populated.
6. **Force Reload**: Click **Refresh Feed** at the top right to bypass the server cache and retrieve the absolute latest notes from Google Cloud.

---

## 📝 License

This project is licensed under the MIT License. See the LICENSE file for details.
