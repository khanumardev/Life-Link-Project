document.addEventListener('DOMContentLoaded', () => {
  const requestForm = document.getElementById('bloodRequestForm');
  const requestsListDiv = document.getElementById('allRequestsList');
  const statusFilterSelect = document.getElementById('statusFilter');
  const activeFilterBanner = document.getElementById('activeFilterBanner');

  const urlParams = new URLSearchParams(window.location.search);
  const filterBloodGroupParam = urlParams.get('filterBloodGroup');

  if (filterBloodGroupParam) {
    if (statusFilterSelect) {
      statusFilterSelect.value = 'all';
    }
    if (activeFilterBanner) {
      activeFilterBanner.className = 'active-filter-banner';
      activeFilterBanner.style.display = 'flex';
      activeFilterBanner.innerHTML = `
        <span>Showing blood requests for: <strong>${filterBloodGroupParam}</strong></span>
        <button id="clearBloodGroupFilterBtn" class="clear-filter-btn">Clear filter</button>
      `;
      const clearBtn = document.getElementById('clearBloodGroupFilterBtn');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          window.location.href = 'blood-request.html';
        });
      }
    }
  }

  let allRequests = [];

  function getStatusBadge(status) {
    const s = (status || 'pending').toLowerCase();
    if (s === 'pending') return '<span class="status-badge status-pending">⏳ PENDING</span>';
    if (s === 'in_progress') return '<span class="status-badge status-in-progress">🔄 IN PROGRESS</span>';
    if (s === 'fulfilled') return '<span class="status-badge status-fulfilled">✅ FULFILLED</span>';
    if (s === 'cancelled') return '<span class="status-badge status-cancelled">❌ CANCELLED</span>';
    return `<span class="status-badge status-pending">${status.toUpperCase()}</span>`;
  }

  function getUrgencyBadge(urgency) {
    const u = (urgency || 'normal').toLowerCase();
    if (u === 'critical') return '<span class="urgency-badge urgency-critical">🔴 CRITICAL</span>';
    if (u === 'urgent') return '<span class="urgency-badge urgency-urgent">🟠 URGENT</span>';
    return '<span class="urgency-badge urgency-normal">🟢 NORMAL</span>';
  }

  async function renderRequests() {
    const filterValue = statusFilterSelect ? statusFilterSelect.value : 'all';
    const filtered = allRequests.filter(req => {
      if (filterValue !== 'all' && req.status !== filterValue) {
        return false;
      }
      if (filterBloodGroupParam && req.requiredBloodGroup !== filterBloodGroupParam) {
        return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      requestsListDiv.innerHTML = '<p>No blood requests found matching your filter criteria.</p>';
      return;
    }

    const pledgesMap = {};
    await Promise.all(filtered.map(async (req) => {
      try {
        const pledges = await window.apiCall(`/blood-requests/${req.id}/pledges`);
        pledgesMap[req.id] = pledges;
      } catch (e) {
        pledgesMap[req.id] = [];
      }
    }));

    requestsListDiv.innerHTML = filtered.map(req => {
      const u = (req.urgency || 'normal').toLowerCase();
      const statusBadge = getStatusBadge(req.status);
      const urgencyBadge = getUrgencyBadge(req.urgency);
      const pledges = pledgesMap[req.id] || [];

      let actionsHtml = '';
      if (req.status === 'pending' || req.status === 'in_progress') {
        actionsHtml += `<button class="pledge-btn pledge-donate-btn" data-id="${req.id}">🤝 Pledge to Donate</button>`;
      }

      actionsHtml += `<button class="pledge-btn view-pledges-btn" data-id="${req.id}">View Pledges (${pledges.length})</button>`;

      if (req.status === 'in_progress') {
        actionsHtml += `<button class="pledge-btn mark-fulfilled-btn" data-id="${req.id}">Mark as Fulfilled</button>`;
      }

      if (req.status === 'pending' || req.status === 'in_progress') {
        actionsHtml += `<button class="pledge-btn cancel-req-btn" data-id="${req.id}" style="background: #6c757d;">Cancel Request</button>`;
      }

      return `
        <div class="request-card ${u}" style="margin-bottom:1rem">
          <div>
            ${statusBadge} ${urgencyBadge}
          </div>
          <strong>🩸 ${req.requiredBloodGroup}</strong> | Quantity: ${req.quantity}<br>
          🏥 Hospital: ${req.hospital}<br>
          📍 Location: ${req.location}<br>
          📞 Contact: ${req.contact}<br>
          <small>Posted: ${new Date(req.timestamp).toLocaleString()}</small>
          <div style="margin-top: 10px;">
            ${actionsHtml}
          </div>
        </div>
      `;
    }).join('');

    attachCardEventListeners();
  }

  function attachCardEventListeners() {
    document.querySelectorAll('.pledge-donate-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const reqId = btn.getAttribute('data-id');
        showAppModal({
          title: 'Pledge to Donate',
          message: 'Enter your Donor ID to pledge for this request:',
          icon: '🤝',
          type: 'info',
          inputField: { label: 'Donor ID', placeholder: 'e.g., D20250115123456' },
          onOk: async function(donorId) {
            if (!donorId || donorId.trim() === '') {
              showAppModal({ title: 'Missing ID', message: 'Please enter a Donor ID.', icon: '⚠️', type: 'warning' });
              return;
            }
            try {
              const res = await window.apiCall(`/blood-requests/${reqId}/pledge`, 'POST', { donor_id: donorId.trim() });
              showAppModal({ title: 'Thank You! 🎉', message: res.message, icon: '🎉', type: 'success' });
              await loadRequests();
            } catch (error) {
              console.error('Pledge error:', error);
              const msg = error.message || 'Error pledging to donate.';
              const isWarn = msg.toLowerCase().includes('already pledged') || msg.toLowerCase().includes('check your donor id');
              showAppModal({
                title: isWarn ? 'Pledge Notice' : 'Pledge Error',
                message: msg,
                icon: isWarn ? '⚠️' : '❌',
                type: isWarn ? 'warning' : 'error'
              });
            }
          }
        });
      });
    });

    document.querySelectorAll('.view-pledges-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const reqId = btn.getAttribute('data-id');
        try {
          const pledges = await window.apiCall(`/blood-requests/${reqId}/pledges`);
          if (pledges.length === 0) {
            showAppModal({ title: 'Pledges List', message: 'No pledges recorded for this request yet.', icon: 'ℹ️', type: 'info' });
            return;
          }
          let listStr = pledges.map((p, idx) => {
            const name = p.donorName ? ` - ${p.donorName}` : '';
            const contact = p.donorContact ? ` (Contact: ${p.donorContact})` : '';
            return `${idx + 1}. Donor ID: ${p.donorId}${name}${contact} [${p.status}]`;
          }).join('\n');
          showAppModal({ title: 'Pledges List', message: listStr, icon: '🤝', type: 'info' });
        } catch (error) {
          console.error('Error fetching pledges:', error);
          showAppModal({ title: 'Error', message: 'Error fetching pledges.', icon: '❌', type: 'error' });
        }
      });
    });

    document.querySelectorAll('.mark-fulfilled-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const reqId = btn.getAttribute('data-id');
        showAppModal({
          title: 'Confirm Action',
          message: 'Are you sure you want to mark this request as fulfilled?',
          icon: '✅',
          type: 'warning',
          showCancel: true,
          onOk: async function() {
            try {
              const res = await window.apiCall(`/blood-requests/${reqId}/status`, 'PATCH', { status: 'fulfilled' });
              showAppModal({ title: 'Request Updated', message: res.message, icon: '✅', type: 'success' });
              await loadRequests();
            } catch (error) {
              console.error('Status error:', error);
              showAppModal({ title: 'Update Failed', message: error.message || 'Error updating status.', icon: '❌', type: 'error' });
            }
          }
        });
      });
    });

    document.querySelectorAll('.cancel-req-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const reqId = btn.getAttribute('data-id');
        showAppModal({
          title: 'Confirm Action',
          message: 'Are you sure you want to cancel this request?',
          icon: '⚠️',
          type: 'warning',
          showCancel: true,
          onOk: async function() {
            try {
              const res = await window.apiCall(`/blood-requests/${reqId}/status`, 'PATCH', { status: 'cancelled' });
              showAppModal({ title: 'Request Cancelled', message: res.message, icon: '✅', type: 'success' });
              await loadRequests();
            } catch (error) {
              console.error('Status error:', error);
              showAppModal({ title: 'Cancellation Failed', message: error.message || 'Error cancelling request.', icon: '❌', type: 'error' });
            }
          }
        });
      });
    });
  }

  async function loadRequests() {
    try {
      allRequests = await window.apiCall('/blood-requests');
      await renderRequests();
    } catch (error) {
      console.error('Error loading requests:', error);
      requestsListDiv.innerHTML = '<p>❌ Error loading requests. Make sure the backend server is running.</p>';
    }
  }

  if (statusFilterSelect) {
    statusFilterSelect.addEventListener('change', () => {
      renderRequests();
    });
  }

  if (requestForm) {
    requestForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const requiredBloodGroup = document.getElementById('reqBloodGroup').value;
      const quantity = document.getElementById('reqQuantity').value;
      const hospital = document.getElementById('hospitalName').value.trim();
      const location = document.getElementById('reqLocation').value.trim();
      const contact = document.getElementById('reqContact').value.trim();
      const urgency = document.getElementById('reqUrgency').value;

      if (!requiredBloodGroup || !quantity || !hospital || !location || !contact) {
        showAppModal({ title: 'Incomplete Form', message: 'Please fill all fields.', icon: '⚠️', type: 'warning' });
        return;
      }

      const submitBtn = requestForm.querySelector('button[type="submit"]');
      const originalText = submitBtn.textContent;
      submitBtn.textContent = 'Posting...';
      submitBtn.disabled = true;

      try {
        const result = await window.apiCall('/blood-requests', 'POST', {
          requiredBloodGroup,
          quantity,
          hospital,
          location,
          contact,
          urgency
        });

        showAppModal({ title: 'Request Posted', message: result.message, icon: '🎉', type: 'success' });
        requestForm.reset();
        await loadRequests();
      } catch (error) {
        console.error('Error posting request:', error);
        showAppModal({ title: 'Request Failed', message: 'Error posting blood request. Make sure the backend server is running.', icon: '❌', type: 'error' });
      } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
      }
    });
  }

  loadRequests();
});