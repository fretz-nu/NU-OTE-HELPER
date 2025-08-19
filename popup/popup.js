/**
 * popup.js
 * * This script runs in the context of the extension's popup window.
 * It first checks if the user is on the correct URL. If so, it enables
 * the controls. Otherwise, it disables them and shows a message.
 */

document.addEventListener('DOMContentLoaded', function () {
  // The URL of the target website. The script will only work on pages starting with this.
  const targetUrl = 'https://onlineapp.national-u.edu.ph/projectnuis/modules/students/ote/evaluate.php';

  // Get references to the UI elements.
  const controlsContainer = document.getElementById('controls-container');
  const messageDiv = document.getElementById('message');

  // Check the URL of the active tab.
  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    if (tabs.length === 0) return;
    
    const currentUrl = tabs[0].url;

    // If the current URL starts with the target URL, enable the extension.
    if (currentUrl && currentUrl.startsWith(targetUrl)) {
      initializeControls();
    } else {
      // If not on the correct page, show the message and hide the controls.
      controlsContainer.style.display = 'none';
      messageDiv.style.display = 'block';
    }
  });
});

/**
 * Attaches all the necessary event listeners to the buttons and dropdown.
 * This function is only called if the user is on the correct website.
 */
function initializeControls() {
  const buttonConfigs = [
    { id: 'fill-7', value: 7 }, { id: 'fill-6', value: 6 },
    { id: 'fill-5', value: 5 }, { id: 'fill-4', value: 4 },
    { id: 'fill-3', value: 3 }, { id: 'fill-2', value: 2 },
    { id: 'fill-1', value: 1 }
  ];

  const sectionSelect = document.getElementById('section-select');

  buttonConfigs.forEach(config => {
    const button = document.getElementById(config.id);
    if (button) {
      button.addEventListener('click', () => {
        const selectedSection = sectionSelect.value;
        sendMessageToContentScript({ action: 'fill', value: config.value, section: selectedSection });
      });
    }
  });

  const clearButton = document.getElementById('clear-all');
  if (clearButton) {
    clearButton.addEventListener('click', () => {
      sendMessageToContentScript({ action: 'clear' });
    });
  }
}

/**
 * Sends a message to the content script of the currently active tab.
 * This version robustly ensures the content script is injected before sending the message.
 * @param {object} message - The message object to send.
 */
function sendMessageToContentScript(message) {
  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    if (tabs.length > 0) {
      const tabId = tabs[0].id;
      // First, ensure the content script is injected and ready.
      // Chrome is smart and won't inject it again if it's already there.
      chrome.scripting.executeScript({
        target: { tabId: tabId },
        files: ['content.js']
      }, () => {
        // After ensuring the script is injected, send the message.
        chrome.tabs.sendMessage(tabId, message, (response) => {
          if (chrome.runtime.lastError) {
            // This error can be ignored if it says "Receiving end does not exist,"
            // as it just means the content script was freshly injected.
            console.warn("Error sending message (may be ignorable):", chrome.runtime.lastError.message);
          } else {
            console.log("Response from content script:", response?.status);
          }
        });
      });
    }
  });
}
