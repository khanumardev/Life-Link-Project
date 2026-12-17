window.storageKeys = {
  DONORS: 'lifelink_donors',
  BLOOD_REQUESTS: 'lifelink_requests'
};

const API_BASE_URL = 'http://localhost:5000/api';

async function apiCall(endpoint, method = 'GET', data = null) {
  const options = {
    method: method,
    headers: {
      'Content-Type': 'application/json',
    }
  };

  if (data) {
    options.body = JSON.stringify(data);
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

let activeModal = null;

function closeActiveModal() {
  if (activeModal && activeModal.parentElement) {
    activeModal.remove();
    activeModal = null;
    document.body.style.overflow = '';
  }
}

function showEmergencyModal() {
  closeActiveModal();

  const modalOverlay = document.createElement('div');
  modalOverlay.className = 'custom-modal-overlay';

  const modalCard = document.createElement('div');
  modalCard.className = 'custom-modal-card';

  modalCard.innerHTML = `
    <div class="custom-modal-header header-emergency">
      <span class="modal-icon">🚨</span>
      <h3>EMERGENCY CONTACT</h3>
      <button class="modal-close">&times;</button>
    </div>
    <div class="custom-modal-body">
      <p class="emergency-helpline">📞 Pakistan Blood Helpline: <strong>1194</strong></p>
      <p>For immediate assistance, please contact:</p>
      <ul class="emergency-contacts">
        <li>🏥 <strong>Nearest Hospital</strong> - Visit immediately</li>
        <li>🚑 <strong>Emergency Ambulance</strong> - Dial 1122</li>
        <li>🩸 <strong>Blood Bank Directory</strong> - Ask for emergency blood supply</li>
        <li>📞 <strong>Rescue 1122</strong> - 24/7 Emergency Services</li>
      </ul>
      <div class="emergency-note">
        <p>🔒 <em>LifeLink securely connects verified users. Donor data is shared only for verified medical needs.</em></p>
      </div>
    </div>
    <div class="custom-modal-footer">
      <button class="modal-ok-btn">OK</button>
    </div>
  `;

  modalOverlay.appendChild(modalCard);
  document.body.appendChild(modalOverlay);
  document.body.style.overflow = 'hidden';
  activeModal = modalOverlay;

  const closeModal = function () {
    if (modalOverlay && modalOverlay.parentElement) {
      modalOverlay.remove();
      document.body.style.overflow = '';
      activeModal = null;
    }
  };

  const okBtn = modalCard.querySelector('.modal-ok-btn');
  okBtn.onclick = function (e) {
    e.stopPropagation();
    closeModal();
  };

  const closeBtn = modalCard.querySelector('.modal-close');
  closeBtn.onclick = function (e) {
    e.stopPropagation();
    closeModal();
  };

  modalOverlay.onclick = function (e) {
    if (e.target === modalOverlay) {
      closeModal();
    }
  };
}

function triggerEmergencyContact() {
  showEmergencyModal();
}

let appModalInstance = null;
let appModalTimer = null;

function closeAppModal() {
  if (appModalTimer) {
    clearInterval(appModalTimer);
    appModalTimer = null;
  }
  if (appModalInstance && appModalInstance.parentElement) {
    appModalInstance.remove();
    appModalInstance = null;
    document.body.style.overflow = '';
  }
}

function showAppModal(options = {}) {
  closeAppModal();

  const title = options.title || 'Notification';
  const message = options.message || '';
  const icon = options.icon || 'ℹ️';
  const type = options.type || 'info';
  const copyText = options.copyText || null;
  const copyLabel = options.copyLabel || 'Copy Code';
  const disableOkFor = parseInt(options.disableOkFor, 10) || 0;
  const okText = options.okText || 'OK';
  const cancelText = options.cancelText || 'Cancel';
  const showCancel = !!options.showCancel;
  const inputField = options.inputField || null;
  const onOk = options.onOk || null;
  const onCancel = options.onCancel || null;

  const overlay = document.createElement('div');
  overlay.className = 'app-modal-overlay';

  const card = document.createElement('div');
  card.className = 'app-modal-card';

  const formattedMessage = message.split('\n').map(p => p.trim() ? `<p>${p}</p>` : '<br>').join('');

  let inputHtml = '';
  if (inputField) {
    inputHtml = `
      <div class="app-modal-input-group">
        ${inputField.label ? `<label for="appModalInput">${inputField.label}</label>` : ''}
        <input type="text" id="appModalInput" placeholder="${inputField.placeholder || ''}" value="${inputField.value || ''}">
      </div>
    `;
  }

  let copyHtml = '';
  if (copyText) {
    copyHtml = `
      <div class="modal-copy-container">
        <label>🆔 ${copyLabel}:</label>
        <div class="copyable-id">
          <code id="appModalCopyText">${copyText}</code>
          <button id="appModalCopyBtn" class="copy-btn">📋 Copy</button>
        </div>
      </div>
    `;
  }

  let footerButtons = '';
  if (showCancel) {
    footerButtons += `<button class="app-modal-btn app-modal-btn-cancel">${cancelText}</button>`;
  }
  footerButtons += `<button class="app-modal-btn app-modal-btn-ok">${okText}</button>`;

  card.innerHTML = `
    <div class="app-modal-header header-${type}">
      <span class="app-modal-icon">${icon}</span>
      <h3>${title}</h3>
      <button class="app-modal-close">&times;</button>
    </div>
    <div class="app-modal-body">
      ${formattedMessage}
      ${inputHtml}
      ${copyHtml}
    </div>
    <div class="app-modal-footer">
      ${footerButtons}
    </div>
  `;

  overlay.appendChild(card);
  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';
  appModalInstance = overlay;

  const inputElem = card.querySelector('#appModalInput');
  if (inputElem) {
    setTimeout(() => inputElem.focus(), 100);
  }

  const okBtn = card.querySelector('.app-modal-btn-ok');
  const cancelBtn = card.querySelector('.app-modal-btn-cancel');
  const closeBtn = card.querySelector('.app-modal-close');
  const copyBtn = card.querySelector('#appModalCopyBtn');

  if (copyBtn && copyText) {
    copyBtn.onclick = (e) => {
      e.stopPropagation();
      navigator.clipboard.writeText(copyText);
      copyBtn.textContent = '✅ Copied!';
      setTimeout(() => {
        if (copyBtn && copyBtn.parentElement) {
          copyBtn.textContent = '📋 Copy';
        }
      }, 1500);
    };
  }

  if (disableOkFor > 0 && okBtn) {
    okBtn.disabled = true;
    let secondsLeft = disableOkFor;
    okBtn.textContent = `${okText} (${secondsLeft})`;

    appModalTimer = setInterval(() => {
      secondsLeft--;
      if (secondsLeft > 0) {
        okBtn.textContent = `${okText} (${secondsLeft})`;
      } else {
        clearInterval(appModalTimer);
        appModalTimer = null;
        if (okBtn && okBtn.parentElement) {
          okBtn.disabled = false;
          okBtn.textContent = okText;
        }
      }
    }, 1000);
  }

  const handleOk = () => {
    if (okBtn && okBtn.disabled) return;
    const value = inputElem ? inputElem.value : undefined;
    closeAppModal();
    if (typeof onOk === 'function') {
      onOk(value);
    }
  };

  const handleCancel = () => {
    closeAppModal();
    if (typeof onCancel === 'function') {
      onCancel();
    }
  };

  if (okBtn) {
    okBtn.onclick = (e) => {
      e.stopPropagation();
      handleOk();
    };
  }

  if (cancelBtn) {
    cancelBtn.onclick = (e) => {
      e.stopPropagation();
      handleCancel();
    };
  }

  if (closeBtn) {
    closeBtn.onclick = (e) => {
      e.stopPropagation();
      handleCancel();
    };
  }

  overlay.onclick = (e) => {
    if (e.target === overlay) {
      handleCancel();
    }
  };

  return overlay;
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && appModalInstance) {
    const closeBtn = appModalInstance.querySelector('.app-modal-close');
    if (closeBtn) closeBtn.click();
  }
});

window.displayRecentRequests = async function (containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  try {
    const requests = await apiCall('/blood-requests');
    const latest = requests.slice(0, 3);
    if (latest.length === 0) {
      container.innerHTML = '<p>No blood requests yet. Be the first to post a request.</p>';
      return;
    }
    container.innerHTML = latest.map(req => {
      const u = (req.urgency || 'normal').toLowerCase();
      const s = (req.status || 'pending').toLowerCase();
      let statusBadge = '<span class="status-badge status-pending">⏳ PENDING</span>';
      if (s === 'in_progress') statusBadge = '<span class="status-badge status-in-progress">🔄 IN PROGRESS</span>';
      else if (s === 'fulfilled') statusBadge = '<span class="status-badge status-fulfilled">✅ FULFILLED</span>';
      else if (s === 'cancelled') statusBadge = '<span class="status-badge status-cancelled">❌ CANCELLED</span>';

      let badgeHtml = '<span class="urgency-badge urgency-normal">🟢 NORMAL</span>';
      if (u === 'critical') {
        badgeHtml = '<span class="urgency-badge urgency-critical">🔴 CRITICAL</span>';
      } else if (u === 'urgent') {
        badgeHtml = '<span class="urgency-badge urgency-urgent">🟠 URGENT</span>';
      }

      return `
        <div class="request-card ${u}">
          <div>${statusBadge} ${badgeHtml}</div>
          <strong>🩸 ${req.requiredBloodGroup}</strong> - ${req.quantity}<br>
          🏥 ${req.hospital}<br>
          📍 ${req.location}<br>
          📞 ${req.contact}<br>
          <small>${new Date(req.timestamp).toLocaleString()}</small>
        </div>
      `;
    }).join('');
  } catch (error) {
    console.error('Error loading requests:', error);
    container.innerHTML = '<p>Error loading requests. Make sure the backend server is running.</p>';
  }
};

window.apiCall = apiCall;
window.API_BASE_URL = API_BASE_URL;
window.showAppModal = showAppModal;
window.copyToClipboard = function (text, label) {
  navigator.clipboard.writeText(text);
  showAppModal({
    title: 'Copied!',
    message: `${label} copied to clipboard!`,
    icon: '📋',
    type: 'info'
  });
};

document.addEventListener('DOMContentLoaded', function () {
  const emergencyBtn = document.getElementById('emergencyAlertBtn');
  if (emergencyBtn) {
    emergencyBtn.addEventListener('click', triggerEmergencyContact);
  }
});