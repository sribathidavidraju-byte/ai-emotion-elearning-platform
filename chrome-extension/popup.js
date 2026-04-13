document.addEventListener('DOMContentLoaded', () => {
  const toggleBtn = document.getElementById('toggleBtn');
  const statusDot = document.getElementById('statusDot');
  const statusText = document.getElementById('statusText');
  const serverUrlInput = document.getElementById('serverUrl');
  const sessionIdInput = document.getElementById('sessionId');
  const saveBtn = document.getElementById('saveBtn');
  const statsSection = document.getElementById('statsSection');
  
  // Load saved state
  chrome.runtime.sendMessage({ type: 'GET_STATE' }, (response) => {
    if (response) {
      toggleBtn.checked = response.isMonitoring;
      serverUrlInput.value = response.serverUrl || 'http://localhost:8000';
      sessionIdInput.value = response.sessionId || 'meet-default';
      updateUI(response.isMonitoring);
    }
  });
  
  // Toggle monitoring
  toggleBtn.addEventListener('change', () => {
    chrome.runtime.sendMessage({ type: 'TOGGLE_MONITORING' }, (response) => {
      if (response) {
        updateUI(response.isMonitoring);
      }
    });
  });
  
  // Save settings
  saveBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({
      type: 'UPDATE_SETTINGS',
      serverUrl: serverUrlInput.value,
      sessionId: sessionIdInput.value
    }, () => {
      saveBtn.textContent = 'Saved!';
      setTimeout(() => saveBtn.textContent = 'Save Settings', 1500);
    });
  });
  
  function updateUI(isActive) {
    if (isActive) {
      statusDot.classList.add('active');
      statusText.textContent = 'Active - Monitoring';
      statsSection.style.display = 'grid';
      startStatsUpdate();
    } else {
      statusDot.classList.remove('active');
      statusText.textContent = 'Inactive';
      statsSection.style.display = 'none';
      stopStatsUpdate();
    }
  }
  
  let statsInterval;
  function startStatsUpdate() {
    updateStats(); // Immediate update
    statsInterval = setInterval(updateStats, 2000);
  }
  
  function stopStatsUpdate() {
    if (statsInterval) clearInterval(statsInterval);
  }
  
  function updateStats() {
    chrome.runtime.sendMessage({ type: 'GET_STATE' }, (response) => {
      if (response && response.participantData) {
        const participants = Object.keys(response.participantData);
        document.getElementById('participantCount').textContent = participants.length;
        
        // Calculate average engagement
        let totalEngagement = 0;
        participants.forEach(id => {
          const data = response.participantData[id];
          if (data && data.engagement_score !== undefined) {
            totalEngagement += data.engagement_score;
          }
        });
        
        const avg = participants.length > 0 ? 
          Math.round(totalEngagement / participants.length) : 0;
        document.getElementById('avgEngagement').textContent = avg + '%';
      }
    });
  }
});