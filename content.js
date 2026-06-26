// Listen for copy events to save items to clipboard history
document.addEventListener('copy', () => {
  // Let the browser finish the copy action before capturing the text
  setTimeout(() => {
    const selectedText = window.getSelection().toString().trim();
    if (selectedText) {
      chrome.runtime.sendMessage({
        action: 'save_clipboard',
        text: selectedText,
        source: window.location.href,
        title: document.title
      });
    }
  }, 50);
});
