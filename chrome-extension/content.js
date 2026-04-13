// Content Script - Injected into Google Meet pages

let isMonitoring = false;
let socket = null;
let videoElements = new Map();
let processingInterval = null;
const BACKEND_URL = 'http://localhost:8000';

// Initialize
function init() {
  console.log('AI Emotion Monitor: Content script loaded');
  
  // Listen for messages from background
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === 'MONITORING_STATE_CHANGED') {
      isMonitoring = request.isActive;
      if (isMonitoring) {
        startMonitoring();
      } else {
        stopMonitoring();
      }
    }
  });
  
  // Check initial state
  chrome.runtime.sendMessage({ type: 'GET_STATE' }, (response) => {
    if (response && response.isMonitoring) {
      isMonitoring = true;
      startMonitoring();
    }
  });
  
  // Watch for new video elements
  observeDOM();
}

function observeDOM() {
  const observer = new MutationObserver((mutations) => {
    if (isMonitoring) {
      scanForVideos();
    }
  });
  
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

function startMonitoring() {
  console.log('Starting emotion monitoring...');
  
  // Connect WebSocket
  connectWebSocket();
  
  // Initial scan
  scanForVideos();
  
  // Process frames
  processingInterval = setInterval(processFrames, 500);
  
  // Show UI
  showMonitoringUI();
}

function stopMonitoring() {
  console.log('Stopping emotion monitoring...');
  
  if (socket) {
    socket.close();
    socket = null;
  }
  
  if (processingInterval) {
    clearInterval(processingInterval);
    processingInterval = null;
  }
  
  // Remove overlays
  document.querySelectorAll('.emotion-overlay').forEach(el => el.remove());
  hideMonitoringUI();
}

function connectWebSocket() {
  const wsUrl = BACKEND_URL.replace('http', 'ws');
  socket = new WebSocket(`${wsUrl}/ws`);
  
  socket.onopen = () => {
    console.log('WebSocket connected');
    
    // Join as extension client
    chrome.storage.local.get(['sessionId'], (result) => {
      socket.send(JSON.stringify({
        event: 'join_session',
        data: {
          student_id: 'meet-extension',
          session_id: result.sessionId || 'meet-default'
        }
      }));
    });
  };
  
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    handleServerMessage(message);
  };
  
  socket.onerror = (error) => {
    console.error('WebSocket error:', error);
  };
}

function scanForVideos() {
  // Find all participant videos in Meet
  const videos = document.querySelectorAll('video');
  
  videos.forEach((video, index) => {
    if (!videoElements.has(video) && video.srcObject) {
      videoElements.set(video, {
        id: `participant-${index}`,
        name: getParticipantName(video)
      });
      
      addEmotionOverlay(video, index);
    }
  });
}

function getParticipantName(videoElement) {
  // Try to find participant name from DOM
  const container = videoElement.closest('[data-participant-id]');
  if (container) {
    const nameEl = container.querySelector('[data-self-name], .ZjFb7c');
    return nameEl ? nameEl.textContent : `Participant ${index}`;
  }
  return `Participant`;
}

function addEmotionOverlay(videoElement, index) {
  const container = videoElement.parentElement;
  if (!container) return;
  
  // Create overlay
  const overlay = document.createElement('div');
  overlay.className = 'emotion-overlay';
  overlay.id = `emotion-overlay-${index}`;
  overlay.innerHTML = `
    <div class="emotion-badge neutral">
      <span class="emotion-icon">😐</span>
      <span class="emotion-text">Neutral</span>
      <span class="engagement">0%</span>
    </div>
  `;
  
  container.style.position = 'relative';
  container.appendChild(overlay);
}

function processFrames() {
  if (!isMonitoring) return;
  
  videoElements.forEach((info, video) => {
    if (video.readyState >= 2 && video.videoWidth > 0) {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 240;
      const ctx = canvas.getContext('2d');
      
      // Draw video frame
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Convert to base64
      const frameData = canvas.toDataURL('image/jpeg', 0.7);
      
      // Send for analysis
      sendFrame(frameData, info.id);
    }
  });
}

function sendFrame(frameData, participantId) {
  if (socket && socket.readyState === WebSocket.OPEN) {
    chrome.storage.local.get(['sessionId'], (result) => {
      socket.send(JSON.stringify({
        event: 'frame',
        data: {
          frame: frameData,
          student_id: participantId,
          session_id: result.sessionId || 'meet-default'
        }
      }));
    });
  } else {
    // Fallback to HTTP API
    chrome.runtime.sendMessage({
      type: 'ANALYZE_FRAME',
      frame: frameData,
      participantId: participantId
    }, (response) => {
      if (response && response.success) {
        updateOverlay(participantId, response.data);
      }
    });
  }
}

function handleServerMessage(message) {
  if (message.event === 'analysis_result') {
    updateOverlay(message.data.student_id, message.data);
  } else if (message.event === 'alert') {
    showAlert(message.data);
  }
}

function updateOverlay(participantId, data) {
  const index = participantId.split('-').pop();
  const overlay = document.getElementById(`emotion-overlay-${index}`);
  
  if (overlay) {
    const emotionEmojis = {
      happy: '😊',
      neutral: '😐',
      sad: '😢',
      angry: '😠',
      confused: '😕',
      frustrated: '😤',
      fear: '😨',
      surprised: '😲'
    };
    
    const emoji = emotionEmojis[data.emotion] || '😐';
    const engagement = Math.round(data.engagement_score || 0);
    
    overlay.innerHTML = `
      <div class="emotion-badge ${data.emotion} ${data.is_sleepy ? 'sleepy' : ''}">
        <span class="emotion-icon">${emoji}</span>
        <span class="emotion-text">${data.emotion}</span>
        <span class="engagement">${engagement}%</span>
        ${data.is_sleepy ? '<span class="alert-icon">💤</span>' : ''}
        ${data.looking_away ? '<span class="alert-icon">👀</span>' : ''}
      </div>
    `;
  }
}

function showMonitoringUI() {
  // Add floating status indicator
  const existing = document.getElementById('ai-monitor-status');
  if (existing) return;
  
  const status = document.createElement('div');
  status.id = 'ai-monitor-status';
  status.innerHTML = `
    <div class="status-dot"></div>
    <span>AI Monitoring Active</span>
  `;
  
  document.body.appendChild(status);
}

function hideMonitoringUI() {
  const status = document.getElementById('ai-monitor-status');
  if (status) status.remove();
}

function showAlert(alertData) {
  const toast = document.createElement('div');
  toast.className = `emotion-toast ${alertData.severity}`;
  toast.innerHTML = `
    <strong>${alertData.type}</strong>
    <p>${alertData.message}</p>
  `;
  
  document.body.appendChild(toast);
  
  setTimeout(() => toast.remove(), 5000);
}

// Initialize
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}