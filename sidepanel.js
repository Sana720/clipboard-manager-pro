// Initialize License Manager (using a placeholder product permalink - replace with actual Gumroad permalink)
const licenseManager = new LicenseManager('rcqwlg');

// DOM Elements
const clipboardList = document.getElementById('clipboard-list');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search-btn');
const settingsToggleBtn = document.getElementById('settings-toggle-btn');
const settingsModal = document.getElementById('settings-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const proBadge = document.getElementById('pro-badge');
const clearAllBtn = document.getElementById('clear-all-btn');
const filterTabs = document.querySelectorAll('.filter-tab');

// Licensing Elements
const licenseStatusText = document.getElementById('license-status-text');
const licenseKeyInput = document.getElementById('license-key-input');
const verifyBtn = document.getElementById('verify-btn');
const licenseInputGroup = document.getElementById('license-input-group');
const licenseActiveGroup = document.getElementById('license-active-group');
const licenseEmail = document.getElementById('license-email');
const deactivateBtn = document.getElementById('deactivate-btn');
const promoBox = document.getElementById('promo-box');

// State
let allHistory = [];
let isProUser = false;
let currentFilter = 'all';

// Initialize Sidepanel
document.addEventListener('DOMContentLoaded', () => {
  checkLicense();
  loadHistory();
  setupEventListeners();
});

// Clear all clipboard history (except pinned/starred items unless confirmed)
function handleClearAll() {
  const hasPinned = allHistory.some(item => item.isPinned);
  let msg = 'Are you sure you want to clear your clipboard history?';
  if (hasPinned) {
    msg = 'Clear history? Your pinned/starred items will be kept.';
  }

  if (confirm(msg)) {
    // Keep starred items
    allHistory = allHistory.filter(item => item.isPinned);
    chrome.storage.local.set({ clipboard_history: allHistory }, () => {
      filterHistory();
    });
  }
}

// Event Listeners Setup
function setupEventListeners() {
  // Search
  searchInput.addEventListener('input', filterHistory);
  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    filterHistory();
  });

  // Clear All
  clearAllBtn.addEventListener('click', handleClearAll);

  // Category Tabs
  filterTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      filterTabs.forEach(t => t.classList.remove('active'));
      e.target.classList.add('active');
      currentFilter = e.target.dataset.filter;
      filterHistory();
    });
  });

  // Modal Toggles
  settingsToggleBtn.addEventListener('click', () => settingsModal.classList.remove('hidden'));
  proBadge.addEventListener('click', () => settingsModal.classList.remove('hidden'));
  closeModalBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));

  // Licensing Events
  verifyBtn.addEventListener('click', handleVerifyLicense);
  deactivateBtn.addEventListener('click', handleDeactivateLicense);

  // Monitor updates from background
  chrome.runtime.onMessage.addListener((message) => {
    if (message.action === 'history_updated') {
      allHistory = message.history;
      filterHistory(); // re-apply filter on new item
    }
  });
}

// Check Licensing Status
async function checkLicense() {
  const isValid = await licenseManager.checkLicenseStatus();
  isProUser = isValid;
  
  chrome.storage.local.get(['license_info'], (result) => {
    const info = result.license_info;
    updateLicenseUI(isValid, info);
  });
}

function updateLicenseUI(isValid, info) {
  if (isValid && info) {
    proBadge.textContent = 'Pro Active';
    proBadge.classList.add('active');
    licenseStatusText.textContent = 'Premium Version Active';
    licenseEmail.textContent = info.email;
    licenseInputGroup.classList.add('hidden');
    licenseActiveGroup.classList.remove('hidden');
    promoBox.classList.add('hidden');
  } else {
    proBadge.textContent = 'Upgrade';
    proBadge.classList.remove('active');
    licenseStatusText.textContent = 'Free Version (10 item limit)';
    licenseInputGroup.classList.remove('hidden');
    licenseActiveGroup.classList.add('hidden');
    promoBox.classList.remove('hidden');
  }
}

async function handleVerifyLicense() {
  const key = licenseKeyInput.value.trim();
  verifyBtn.disabled = true;
  verifyBtn.textContent = 'Verifying...';

  const result = await licenseManager.verifyLicense(key);
  
  verifyBtn.disabled = false;
  verifyBtn.textContent = 'Verify License';

  alert(result.message);
  if (result.success) {
    isProUser = true;
    checkLicense();
    loadHistory(); // Reload history to apply any limits
  }
}

async function handleDeactivateLicense() {
  if (confirm('Are you sure you want to deactivate your license on this device?')) {
    await licenseManager.deactivateLicense();
    isProUser = false;
    checkLicense();
    loadHistory();
  }
}

// Load clipboard history
function loadHistory() {
  chrome.storage.local.get(['clipboard_history'], (result) => {
    allHistory = result.clipboard_history || [];
    renderHistory(allHistory);
  });
}

// Render history to UI
function renderHistory(items) {
  clipboardList.innerHTML = '';
  
  if (items.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }
  
  emptyState.classList.add('hidden');

  items.forEach((item) => {
    const li = document.createElement('li');
    li.className = `clipboard-item ${item.type || 'text'}`;
    li.dataset.id = item.id;
    
    // Header format or preview helper
    const previewText = item.text.length > 500 ? item.text.substring(0, 500) + '...' : item.text;
    
    // Time formatting
    const dateStr = new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Star icon properties
    const starFill = item.isPinned ? '#f59e0b' : 'none';
    const starStroke = item.isPinned ? '#f59e0b' : 'var(--text-secondary)';

    li.innerHTML = `
      <div class="clipboard-content">${escapeHTML(previewText)}</div>
      <div class="clipboard-footer">
        <div class="clipboard-meta">
          <span class="type-badge">${item.type ? item.type.toUpperCase() : 'TEXT'}</span>
          ${escapeHTML(item.title)}
        </div>
        <div class="item-actions">
          <span class="clipboard-time">${dateStr}</span>
          <button class="action-btn star-item-btn" title="Pin / Star">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="${starFill}" stroke="${starStroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
          </button>
          <button class="action-btn delete-item-btn" title="Delete">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
          </button>
        </div>
      </div>
    `;

    // Click to copy back to clipboard
    li.addEventListener('click', (e) => {
      const deleteBtn = e.target.closest('.delete-item-btn');
      const starBtn = e.target.closest('.star-item-btn');

      if (deleteBtn) {
        e.stopPropagation();
        deleteItem(item.id);
      } else if (starBtn) {
        e.stopPropagation();
        toggleStar(item.id);
      } else {
        copyToClipboard(item.text);
      }
    });

    clipboardList.appendChild(li);
  });
}

// Filter history based on search & category tab
function filterHistory() {
  const query = searchInput.value.toLowerCase().trim();
  
  let filtered = allHistory;

  // 1. Filter by category tab
  if (currentFilter === 'starred') {
    filtered = filtered.filter(item => item.isPinned);
  } else if (currentFilter !== 'all') {
    filtered = filtered.filter(item => item.type === currentFilter);
  }

  // 2. Filter by search text query
  if (query !== '') {
    filtered = filtered.filter(item => 
      item.text.toLowerCase().includes(query) || 
      item.title.toLowerCase().includes(query)
    );
  }
  
  renderHistory(filtered);
}

// Toggle pin / star status
function toggleStar(id) {
  allHistory = allHistory.map(item => {
    if (item.id === id) {
      return { ...item, isPinned: !item.isPinned };
    }
    return item;
  });
  chrome.storage.local.set({ clipboard_history: allHistory }, () => {
    filterHistory();
  });
}


// Copy to clipboard
function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    showToast('Copied to clipboard!');
  }).catch((err) => {
    console.error('Failed to copy text: ', err);
  });
}

// Delete specific item
function deleteItem(id) {
  allHistory = allHistory.filter(item => item.id !== id);
  chrome.storage.local.set({ clipboard_history: allHistory }, () => {
    filterHistory();
  });
}

// Simple Toast Alert
function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast-alert';
  toast.textContent = message;
  document.body.appendChild(toast);
  
  // Style toast dynamically
  Object.assign(toast.style, {
    position: 'fixed',
    bottom: '20px',
    left: '50%',
    transform: 'translateX(-50%)',
    backgroundColor: '#10b981',
    color: 'white',
    padding: '8px 16px',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '600',
    zIndex: '1000',
    transition: 'opacity 0.3s'
  });

  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 1500);
}

// Utility function to escape HTML
function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}
