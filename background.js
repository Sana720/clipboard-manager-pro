// Open side panel on extension icon click
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error(error));

// Listen for messages from content scripts or side panels
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'save_clipboard') {
    saveToClipboardHistory(message.text, message.source, message.title);
  }
  return true;
});

async function saveToClipboardHistory(text, source, title) {
  chrome.storage.local.get(['clipboard_history', 'license_info'], (result) => {
    let history = result.clipboard_history || [];
    const license = result.license_info;
    const isPro = license && license.isValid;

    // Check duplicate
    history = history.filter(item => item.text !== text);

    // Auto-detect type
    let type = 'text';
    if (text.startsWith('http://') || text.startsWith('https://') || text.match(/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)) {
      type = 'link';
    } else if (text.includes('{') && text.includes('}') || text.includes('const ') || text.includes('function ') || text.includes('import ') || text.includes('let ') || text.includes('class ') || text.includes('console.log') || text.includes('</')) {
      type = 'code';
    }

    // Create item
    const newItem = {
      id: Date.now().toString(),
      text: text,
      timestamp: Date.now(),
      source: source || 'Direct Input',
      title: title || 'Clipboard',
      type: type,
      isPinned: false
    };

    history.unshift(newItem);

    // Enforce limits based on tier
    const limit = isPro ? 500 : 10;
    if (history.length > limit) {
      history = history.slice(0, limit);
    }

    chrome.storage.local.set({ clipboard_history: history }, () => {
      // Notify sidepanel if open
      chrome.runtime.sendMessage({ action: 'history_updated', history: history }).catch(() => {
        // Ignore error if sidepanel is closed
      });
    });
  });
}
