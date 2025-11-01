// Content script to capture text selections and interact with the page

// Store last selection globally
let lastSelection: string = '';

// Listen for text selection
document.addEventListener('mouseup', () => {
  const selection = window.getSelection();
  const selectedText = selection?.toString().trim();
  
  if (selectedText && selectedText.length > 10) {
    lastSelection = selectedText;
    
    // Store selection for background script access
    chrome.runtime.sendMessage({
      action: 'storeSelection',
      text: selectedText,
    }).catch(() => {
      // Ignore errors if background script is not ready
    });
  }
});

// Listen for messages from popup/background
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.action === 'getSelection') {
    sendResponse({ text: lastSelection || window.getSelection()?.toString().trim() || '' });
  }
  
  return true;
});

