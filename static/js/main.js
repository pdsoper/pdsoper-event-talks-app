// State Management
let appState = {
  updates: [],
  filteredUpdates: [],
  selectedUpdateId: null,
  activeFilter: 'all',
  searchQuery: '',
  lastFetched: null,
  // Composer options
  options: {
    includeType: true,
    includeDate: true,
    includeLink: true,
    includeHashtags: true
  },
  customTweetText: ''
};

// DOM Elements
const elements = {
  refreshBtn: document.getElementById('refresh-btn'),
  exportCsvBtn: document.getElementById('export-csv-btn'),
  themeToggle: document.getElementById('theme-toggle'),
  lastUpdatedTime: document.getElementById('last-updated-time'),
  searchInput: document.getElementById('search-input'),
  filterPills: document.getElementById('filter-pills'),
  notesList: document.getElementById('notes-list'),
  composerPanel: document.getElementById('composer-panel'),
  toast: document.getElementById('toast'),
  toastText: document.getElementById('toast-text')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  initTheme();
  fetchUpdates(false);
});

// Event Listeners
function setupEventListeners() {
  // Refresh Button
  elements.refreshBtn.addEventListener('click', () => {
    fetchUpdates(true);
  });

  // Export to CSV Button
  if (elements.exportCsvBtn) {
    elements.exportCsvBtn.addEventListener('click', () => {
      exportToCSV();
    });
  }

  // Theme Toggle Button
  if (elements.themeToggle) {
    elements.themeToggle.addEventListener('click', () => {
      toggleTheme();
    });
  }

  // Search Input
  elements.searchInput.addEventListener('input', (e) => {
    appState.searchQuery = e.target.value.toLowerCase().trim();
    filterAndRender();
  });

  // Filter Pills (delegation)
  elements.filterPills.addEventListener('click', (e) => {
    const pill = e.target.closest('.filter-pill');
    if (!pill) return;

    // Toggle active classes
    document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');

    appState.activeFilter = pill.dataset.filter;
    filterAndRender();
  });
}

// Fetch Data from Flask API
async function fetchUpdates(force = false) {
  setLoadingState(true);
  try {
    const url = `/api/updates${force ? '?force=true' : ''}`;
    const response = await fetch(url);
    const result = await response.json();

    if (result.success) {
      appState.updates = result.updates;
      appState.lastFetched = result.last_fetched;
      
      // Update header timestamp
      updateTimestampDisplay(result.last_fetched);
      
      filterAndRender();
      
      if (force) {
        showToast('Successfully refreshed latest release notes!');
      }
    } else {
      console.error('API Error:', result.error);
      showToast('Error: Failed to fetch updates. Please try again.');
      renderEmptyState('Failed to load release notes.');
    }
  } catch (error) {
    console.error('Fetch Error:', error);
    showToast('Network error occurred. Check connection.');
    renderEmptyState('Network error occurred while fetching updates.');
  } finally {
    setLoadingState(false);
  }
}

// Set Loading UI State
function setLoadingState(isLoading) {
  if (isLoading) {
    elements.refreshBtn.classList.add('spinning');
    elements.refreshBtn.disabled = true;
    
    // Show spinner in list if first fetch
    if (appState.updates.length === 0) {
      elements.notesList.innerHTML = `
        <div class="loading-feed">
          <div class="spinner"></div>
          <p>Fetching latest BigQuery release notes...</p>
        </div>
      `;
    }
  } else {
    elements.refreshBtn.classList.remove('spinning');
    elements.refreshBtn.disabled = false;
  }
}

// Format Unix Timestamp
function updateTimestampDisplay(timestamp) {
  if (!timestamp) return;
  const date = new Date(timestamp * 1000);
  elements.lastUpdatedTime.textContent = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

// Filter and Render updates list
function filterAndRender() {
  const { updates, activeFilter, searchQuery } = appState;

  // Filter logic
  appState.filteredUpdates = updates.filter(update => {
    // 1. Category Filter
    const type = update.type.toLowerCase();
    let matchesCategory = true;
    if (activeFilter !== 'all') {
      if (activeFilter === 'other') {
        matchesCategory = !['feature', 'issue', 'change', 'deprecation'].includes(type);
      } else {
        matchesCategory = type === activeFilter;
      }
    }

    // 2. Search Text Filter
    let matchesSearch = true;
    if (searchQuery) {
      const matchText = `${update.date} ${update.type} ${update.text}`.toLowerCase();
      matchesSearch = matchText.includes(searchQuery);
    }

    return matchesCategory && matchesSearch;
  });

  renderUpdatesList();
}

// Render Updates List (grouped by date)
function renderUpdatesList() {
  const { filteredUpdates, selectedUpdateId } = appState;
  
  if (filteredUpdates.length === 0) {
    renderEmptyState('No updates match your criteria.');
    return;
  }

  elements.notesList.innerHTML = '';
  
  // Group filtered updates by Date
  let currentGroupDate = null;
  let currentGroupContainer = null;

  filteredUpdates.forEach(update => {
    // Check if we need to create a new date group header
    if (update.date !== currentGroupDate) {
      currentGroupDate = update.date;
      
      const groupDiv = document.createElement('div');
      groupDiv.className = 'date-group';
      
      const groupTitle = document.createElement('h3');
      groupTitle.className = 'date-group-title';
      groupTitle.textContent = update.date;
      groupDiv.appendChild(groupTitle);
      
      const groupList = document.createElement('div');
      groupList.className = 'notes-list';
      groupDiv.appendChild(groupList);
      
      elements.notesList.appendChild(groupDiv);
      currentGroupContainer = groupList;
    }

    // Create Note Card
    const isSelected = update.id === selectedUpdateId;
    const card = document.createElement('div');
    card.className = `note-card ${isSelected ? 'selected' : ''}`;
    card.dataset.id = update.id;
    
    // Type badge class mapping
    const typeClass = `badge-${update.type.toLowerCase()}`;
    
    card.innerHTML = `
      <div class="card-meta">
        <span class="badge ${typeClass}">${update.type}</span>
        <span class="card-date">${update.date}</span>
      </div>
      <div class="card-content">
        ${update.html}
      </div>
      <div class="card-footer">
        <div class="select-indicator">
          <span class="select-circle"></span>
          <span>${isSelected ? 'Selected for Tweet' : 'Select to Tweet'}</span>
        </div>
        <button class="btn-card-copy" title="Copy raw text to clipboard">
          <svg width="14" height="14" fill="currentColor" viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
          <span>Copy</span>
        </button>
      </div>
    `;

    // Click handler to select card
    card.addEventListener('click', () => {
      selectUpdate(update.id);
    });

    // Copy card text button handler
    const copyCardBtn = card.querySelector('.btn-card-copy');
    copyCardBtn.addEventListener('click', (e) => {
      e.stopPropagation(); // Prevent card selection for tweet
      navigator.clipboard.writeText(update.text)
        .then(() => {
          showToast('Copied release note text to clipboard!');
        })
        .catch(err => {
          console.error('Copy failed:', err);
          showToast('Failed to copy text.');
        });
    });

    currentGroupContainer.appendChild(card);
  });
}

// Render Empty List State
function renderEmptyState(message) {
  elements.notesList.innerHTML = `
    <div class="empty-feed">
      <svg viewBox="0 0 24 24">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>
      </svg>
      <p>${message}</p>
    </div>
  `;
}

// Select an update card
function selectUpdate(id) {
  // If already selected, do nothing or let them toggle? We select it
  appState.selectedUpdateId = id;
  
  // Re-render list to update selection visuals
  const cards = document.querySelectorAll('.note-card');
  cards.forEach(card => {
    if (card.dataset.id === id) {
      card.classList.add('selected');
      card.querySelector('.select-indicator span:last-child').textContent = 'Selected for Tweet';
    } else {
      card.classList.remove('selected');
      card.querySelector('.select-indicator span:last-child').textContent = 'Select to Tweet';
    }
  });

  // Update Composer panel state
  const selectedUpdate = appState.updates.find(u => u.id === id);
  if (selectedUpdate) {
    renderComposer(selectedUpdate);
  }
}

// Render the Tweet Composer Panel
function renderComposer(update) {
  // Build default draft text
  const draftText = generateDraftText(update);
  appState.customTweetText = draftText;

  elements.composerPanel.innerHTML = `
    <h2 class="panel-title">
      <svg viewBox="0 0 24 24"><path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/></svg>
      Tweet Composer
    </h2>
    <div class="composer-form">
      <div class="selected-item-info">
        <div class="selected-title">
          <span class="badge badge-${update.type.toLowerCase()}">${update.type}</span>
          <span>${update.date}</span>
        </div>
      </div>
      
      <div class="textarea-container">
        <textarea id="tweet-textarea" class="tweet-textarea" placeholder="Draft your tweet here...">${draftText}</textarea>
        <div class="composer-footer">
          <span id="char-counter" class="char-counter">0 / 280</span>
        </div>
      </div>

      <div class="options-group">
        <label class="option-checkbox">
          <input type="checkbox" id="opt-type" ${appState.options.includeType ? 'checked' : ''}>
          Include Category Badges
        </label>
        <label class="option-checkbox">
          <input type="checkbox" id="opt-date" ${appState.options.includeDate ? 'checked' : ''}>
          Include Release Date
        </label>
        <label class="option-checkbox">
          <input type="checkbox" id="opt-link" ${appState.options.includeLink ? 'checked' : ''}>
          Include Link to Notes
        </label>
        <label class="option-checkbox">
          <input type="checkbox" id="opt-hashtags" ${appState.options.includeHashtags ? 'checked' : ''}>
          Include Hashtags (#BigQuery)
        </label>
      </div>

      <div class="actions-row">
        <button id="copy-tweet-btn" class="btn btn-secondary">
          <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
          Copy Text
        </button>
        <button id="tweet-btn" class="btn btn-twitter">
          <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/></svg>
          Tweet
        </button>
      </div>
    </div>
  `;

  // Attach Composer event listeners
  const textarea = document.getElementById('tweet-textarea');
  const copyBtn = document.getElementById('copy-tweet-btn');
  const tweetBtn = document.getElementById('tweet-btn');

  // Input listener for custom edits
  textarea.addEventListener('input', (e) => {
    appState.customTweetText = e.target.value;
    updateCharCount(e.target.value.length);
  });

  // Checkbox Options
  ['opt-type', 'opt-date', 'opt-link', 'opt-hashtags'].forEach(id => {
    const el = document.getElementById(id);
    el.addEventListener('change', (e) => {
      // Map option ID to state variable key
      const key = 'include' + id.substring(4).charAt(0).toUpperCase() + id.substring(5);
      appState.options[key] = e.target.checked;
      
      // Regenerate draft content
      const freshText = generateDraftText(update);
      appState.customTweetText = freshText;
      textarea.value = freshText;
      updateCharCount(freshText.length);
    });
  });

  // Copy Action
  copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(appState.customTweetText)
      .then(() => {
        showToast('Copied tweet text to clipboard!');
      })
      .catch(err => {
        console.error('Copy failed:', err);
        showToast('Failed to copy to clipboard.');
      });
  });

  // Tweet Action
  tweetBtn.addEventListener('click', () => {
    const text = appState.customTweetText;
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(twitterUrl, '_blank', 'noopener,noreferrer');
  });

  // Run initial char count update
  updateCharCount(draftText.length);
}

// Generate the text for the tweet based on selections and options
function generateDraftText(update) {
  const { includeType, includeDate, includeLink, includeHashtags } = appState.options;

  // Build Parts
  let header = 'BigQuery Update:';
  if (includeType) {
    header = `BigQuery [${update.type}]:`;
  }
  
  if (includeDate) {
    header += ` (${update.date})`;
  }

  let suffix = '';
  if (includeLink) {
    suffix += `\n\nRead details: ${update.link}`;
  }
  if (includeHashtags) {
    suffix += `\n#BigQuery #GoogleCloud #GCP`;
  }

  // Smart Truncation Logic
  // Twitter standard character limit is 280
  const maxCharLimit = 280;
  const headerLength = header.length;
  const suffixLength = suffix.length;
  
  // Available budget for update body text
  // We subtract 2 for the spaces/newlines between header and text
  const spacingLength = 2; 
  const availableBudget = maxCharLimit - headerLength - suffixLength - spacingLength;
  
  let bodyText = update.text;
  
  // Clean up any double spaces/newlines
  bodyText = bodyText.replace(/\s+/g, ' ').trim();
  
  if (bodyText.length > availableBudget) {
    // Truncate and add ellipsis
    bodyText = bodyText.substring(0, availableBudget - 3).trim() + '...';
  }

  return `${header}\n\n${bodyText}${suffix}`;
}

// Update character counter and button warning state
function updateCharCount(length) {
  const counter = document.getElementById('char-counter');
  const textarea = document.getElementById('tweet-textarea');
  const tweetBtn = document.getElementById('tweet-btn');
  
  counter.textContent = `${length} / 280`;

  // Warning thresholds
  if (length > 280) {
    counter.className = 'char-counter danger';
    textarea.classList.add('over-limit');
    tweetBtn.disabled = true; // Disable tweeting if over limit
  } else if (length > 250) {
    counter.className = 'char-counter warning';
    textarea.classList.remove('over-limit');
    tweetBtn.disabled = false;
  } else {
    counter.className = 'char-counter';
    textarea.classList.remove('over-limit');
    tweetBtn.disabled = false;
  }
}

// Toast notification display
let toastTimeout;
function showToast(message) {
  clearTimeout(toastTimeout);
  elements.toastText.textContent = message;
  elements.toast.classList.add('show');
  
  toastTimeout = setTimeout(() => {
    elements.toast.classList.remove('show');
  }, 3000);
}

// Export current filtered updates to CSV file
function exportToCSV() {
  const { filteredUpdates } = appState;
  if (!filteredUpdates || filteredUpdates.length === 0) {
    showToast('No updates to export.');
    return;
  }

  // Define headers
  const headers = ['Date', 'Type', 'Clean Text', 'Link'];
  
  // Helper to escape CSV fields
  const escapeCSV = (text) => {
    if (text === null || text === undefined) return '';
    let escaped = String(text).replace(/"/g, '""'); // Escape double quotes
    if (escaped.includes(',') || escaped.includes('\n') || escaped.includes('"')) {
      escaped = `"${escaped}"`;
    }
    return escaped;
  };

  // Build CSV rows
  const csvRows = [];
  csvRows.push(headers.join(',')); // Add header row

  filteredUpdates.forEach(update => {
    const row = [
      escapeCSV(update.date),
      escapeCSV(update.type),
      escapeCSV(update.text),
      escapeCSV(update.link)
    ];
    csvRows.push(row.join(','));
  });

  const csvContent = csvRows.join('\n');
  
  // Create download link
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `bigquery_release_notes_${new Date().toISOString().slice(0,10)}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  showToast(`Successfully exported ${filteredUpdates.length} updates to CSV!`);
}

// Initialize Theme from LocalStorage
function initTheme() {
  const savedTheme = localStorage.getItem('theme') || 'dark';
  if (savedTheme === 'light') {
    document.body.classList.add('light-theme');
    updateThemeIcon('light');
  } else {
    document.body.classList.remove('light-theme');
    updateThemeIcon('dark');
  }
}

// Toggle Theme between light and dark
function toggleTheme() {
  const isLight = document.body.classList.toggle('light-theme');
  const theme = isLight ? 'light' : 'dark';
  localStorage.setItem('theme', theme);
  updateThemeIcon(theme);
  showToast(`Switched to ${theme} theme!`);
}

// Update the toggle button icon
function updateThemeIcon(theme) {
  if (!elements.themeToggle) return;
  const darkIcon = elements.themeToggle.querySelector('.theme-icon-dark');
  const lightIcon = elements.themeToggle.querySelector('.theme-icon-light');
  if (theme === 'light') {
    darkIcon.style.display = 'none';
    lightIcon.style.display = 'block';
  } else {
    darkIcon.style.display = 'block';
    lightIcon.style.display = 'none';
  }
}
