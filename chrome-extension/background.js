// Background Service Worker for AI Emotion Monitor

chrome.runtime.onInstalled.addListener(() => {
  console.log('AI Emotion Monitor installed');
  
  chrome.storage.local.set({
    isMonitoring: false,
    serverUrl: 'http://localhost:8000',
    sessionId: 'meet-' + Date.now(),
    participantData: {}
  });
});

// Handle messages from content script and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  
  if (request.type === 'TOGGLE_MONITORING') {
    chrome.storage.local.get(['isMonitoring'], (result) => {
      const newState = !result.isMonitoring;
      chrome.storage.local.set({ isMonitoring: newState });
      
      // Notify all Meet tabs
      chrome.tabs.query({ url: 'https://meet.google.com/*' }, (tabs) => {
        tabs.forEach(tab => {
          chrome.tabs.sendMessage(tab.id, {
            type: 'MONITORING_STATE_CHANGED',
            isActive: newState
          });
        });
      });
      
      sendResponse({ success: true, isMonitoring: newState });
    });
    return true;
  }
  
  if (request.type === 'GET_STATE') {
    chrome.storage.local.get([
      'isMonitoring', 'serverUrl', 'sessionId', 'participantData'
    ], sendResponse);
    return true;
  }
  
  if (request.type === 'UPDATE_SETTINGS') {
    chrome.storage.local.set({
      serverUrl: request.serverUrl,
      sessionId: request.sessionId
    }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
  
  if (request.type === 'ANALYZE_FRAME') {
    // Forward to backend
    chrome.storage.local.get(['serverUrl'], (result) => {
      fetch(`${result.serverUrl}/api/analyze-frame`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ frame: request.frame })
      })
      .then(res => res.json())
      .then(data => {
        // Store participant data
        chrome.storage.local.get(['participantData'], (store) => {
          const pd = store.participantData || {};
          pd[request.participantId] = {
            ...data,
            timestamp: Date.now()
          };
          chrome.storage.local.set({ participantData: pd });
        });
        
        sendResponse({ success: true, data });
      })
      .catch(err => {
        console.error('Analysis error:', err);
        sendResponse({ success: false, error: err.message });
      });
    });
    return true;
  }
  
  if (request.type === 'WEBSOCKET_SEND') {
    // Handle WebSocket communication
    chrome.storage.local.get(['serverUrl'], (result) => {
      const wsUrl = result.serverUrl.replace('http', 'ws');
      const ws = new WebSocket(`${wsUrl}/ws`);
      
      ws.onopen = () => {
        ws.send(JSON.stringify({
          event: 'frame',
          data: request.data
        }));
      };
      
      ws.onmessage = (event) => {
        const response = JSON.parse(event.data);
        sendResponse({ success: true, data: response });
        ws.close();
      };
      
      ws.onerror = (err) => {
        sendResponse({ success: false, error: err.message });
      };
    });
    return true;
  }
});