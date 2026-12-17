let currentDonorId = null;

document.addEventListener('DOMContentLoaded', () => {
  const loginBtn = document.getElementById('loginBtn');
  const editForm = document.getElementById('editDonorForm');
  const cancelBtn = document.getElementById('cancelEditBtn');
  
  if (loginBtn) {
    loginBtn.addEventListener('click', async () => {
      const donorId = document.getElementById('donorIdentifier').value.trim();
      
      if (!donorId) {
        window.showAppModal({
          title: 'Missing Donor ID',
          message: 'Please enter your Donor ID.',
          icon: '⚠️',
          type: 'warning'
        });
        return;
      }
      
      loginBtn.textContent = 'Loading...';
      loginBtn.disabled = true;
      
      try {
        const donor = await window.apiCall(`/donors/${donorId}`);
        
        if (donor) {
          currentDonorId = donor.id;
          showProfile(donor);
          window.showAppModal({
            title: 'Welcome Back!',
            message: 'Profile loaded successfully!',
            icon: '👋',
            type: 'success'
          });
        }
      } catch (error) {
        console.error('Error:', error);
        if (error.toString().includes('404')) {
          window.showAppModal({
            title: 'Donor Not Found',
            message: 'Donor ID not found. Please check your Donor ID or register as a donor first.',
            icon: '❌',
            type: 'error'
          });
        } else {
          window.showAppModal({
            title: 'Connection Error',
            message: 'Error accessing profile. Make sure the backend server is running on port 5000.',
            icon: '❌',
            type: 'error'
          });
        }
      } finally {
        loginBtn.textContent = 'Access My Profile';
        loginBtn.disabled = false;
      }
    });
  }
  
  if (editForm) {
    editForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const updatedData = {
        fullName: document.getElementById('editFullName').value,
        bloodGroup: document.getElementById('editBloodGroup').value,
        address: document.getElementById('editAddress').value,
        contact: document.getElementById('editContact').value,
        available: document.getElementById('editAvailability').value === 'true'
      };
      
      if (!updatedData.fullName || !updatedData.bloodGroup || !updatedData.address || !updatedData.contact) {
        window.showAppModal({
          title: 'Incomplete Form',
          message: 'Please fill all required fields.',
          icon: '⚠️',
          type: 'warning'
        });
        return;
      }
      
      const saveBtn = editForm.querySelector('button[type="submit"]');
      const originalText = saveBtn.textContent;
      saveBtn.textContent = 'Saving...';
      saveBtn.disabled = true;
      
      try {
        const result = await window.apiCall(`/donors/${currentDonorId}`, 'PUT', updatedData);
        window.showAppModal({
          title: 'Profile Updated',
          message: result.message || 'Profile updated successfully!',
          icon: '✅',
          type: 'success'
        });
        
        const updatedDonor = await window.apiCall(`/donors/${currentDonorId}`);
        showProfile(updatedDonor);
      } catch (error) {
        console.error('Update error:', error);
        window.showAppModal({
          title: 'Update Failed',
          message: 'Error updating profile. Please try again.',
          icon: '❌',
          type: 'error'
        });
      } finally {
        saveBtn.textContent = originalText;
        saveBtn.disabled = false;
      }
    });
  }
  
  if (cancelBtn) {
    cancelBtn.addEventListener('click', async () => {
      if (currentDonorId) {
        try {
          const donor = await window.apiCall(`/donors/${currentDonorId}`);
          showProfile(donor);
          window.showAppModal({
            title: 'Changes Discarded',
            message: 'Your unsaved profile changes have been discarded.',
            icon: '📝',
            type: 'info'
          });
        } catch (error) {
          console.error('Error reloading donor:', error);
        }
      }
    });
  }
});

function renderDonationHistory(donor) {
  const container = document.getElementById('donationHistoryInfo');
  if (!container) return;
  let html = '';
  
  if (donor.lastDonationDate) {
    html += `<p>📅 Last donation: <strong>${new Date(donor.lastDonationDate).toLocaleDateString()}</strong></p>`;
  } else {
    html += `<p>📅 No donation recorded yet.</p>`;
  }
  
  if (donor.isEligible) {
    html += `<p style="margin-top: 8px;">
      <span class="eligibility-badge eligibility-eligible">✅ Eligible to donate now</span>
    </p>`;
  } else {
    html += `<p style="margin-top: 8px;">
      <span class="eligibility-badge eligibility-waiting">⏳ Eligible in ${donor.daysUntilEligible} days</span>
    </p>`;
  }
  
  container.innerHTML = html;
}

async function renderMyPledges(donorId) {
  const container = document.getElementById('myPledgesList');
  if (!container) return;
  
  try {
    const pledges = await window.apiCall(`/donors/${donorId}/pledges`);
    if (pledges.length === 0) {
      container.innerHTML = '<p>No pledges made yet.</p>';
      return;
    }
    
    container.innerHTML = pledges.map(p => `
      <div class="pledge-card">
        <strong>🩸 Blood Group: ${p.requiredBloodGroup || 'N/A'}</strong><br>
        🏥 Hospital: ${p.hospital || 'N/A'}<br>
        Status: <span class="status-badge status-${(p.status || 'pledged').toLowerCase()}">${(p.status || 'pledged').toUpperCase()}</span><br>
        <button class="pledge-btn cancel-pledge-btn" data-id="${p.id}" style="margin-top: 8px;">Cancel Pledge</button>
      </div>
    `).join('');
    
    container.querySelectorAll('.cancel-pledge-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const pledgeId = btn.getAttribute('data-id');
        window.showAppModal({
          title: 'Cancel Pledge',
          message: 'Are you sure you want to cancel this pledge?',
          icon: '⚠️',
          type: 'warning',
          showCancel: true,
          onOk: async () => {
            try {
              const res = await window.apiCall(`/pledges/${pledgeId}`, 'DELETE');
              window.showAppModal({
                title: 'Pledge Cancelled',
                message: res.message || 'Pledge cancelled successfully!',
                icon: 'ℹ️',
                type: 'info'
              });
              await renderMyPledges(donorId);
              const updatedDonor = await window.apiCall(`/donors/${donorId}`);
              showProfile(updatedDonor);
            } catch (error) {
              console.error('Cancel pledge error:', error);
              window.showAppModal({
                title: 'Error',
                message: 'Error cancelling pledge.',
                icon: '❌',
                type: 'error'
              });
            }
          }
        });
      });
    });
  } catch (error) {
    console.error('Error loading pledges:', error);
    container.innerHTML = '<p>Error loading pledges.</p>';
  }
}

function showProfile(donor) {
  document.getElementById('loginSection').style.display = 'none';
  document.getElementById('profileSection').style.display = 'block';
  
  const donorInfo = document.getElementById('donorInfo');
  const statusBadge = donor.available 
    ? '<span style="background: #4CAF50; color: white; padding: 4px 12px; border-radius: 20px; font-size: 0.85rem;">✅ Available</span>'
    : '<span style="background: #e63946; color: white; padding: 4px 12px; border-radius: 20px; font-size: 0.85rem;">❌ Not Available</span>';
  
  donorInfo.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: start; flex-wrap: wrap;">
      <div>
        <strong>👋 Welcome, ${donor.fullName}!</strong><br>
        <div style="margin-top: 8px;">
          <span style="background: #c72a2a; color: white; padding: 4px 12px; border-radius: 20px; display: inline-block; font-size: 0.85rem;">
            🆔 Donor ID: ${donor.id}
          </span>
          <button id="copyProfileIdBtn" class="copy-btn-small" style="margin-left: 8px;">📋 Copy</button>
        </div>
      </div>
      <div style="margin-top: 8px;">
        ${statusBadge}
      </div>
    </div>
    <hr style="margin: 12px 0; border-color: #eee;">
    <p style="margin: 5px 0; font-size: 0.9rem;">
      📅 Registered: ${new Date(donor.createdAt).toLocaleDateString()}
    </p>
  `;
  
  renderDonationHistory(donor);
  renderMyPledges(donor.id);
  
  const recordBtn = document.getElementById('recordDonationBtn');
  if (recordBtn) {
    recordBtn.onclick = () => {
      if (!currentDonorId) return;
      window.showAppModal({
        title: 'Record Donation',
        message: "Have you donated blood recently? Click OK to record today's donation.",
        icon: '🩸',
        type: 'warning',
        showCancel: true,
        onOk: async () => {
          try {
            await window.apiCall(`/donors/${currentDonorId}/donation`, 'POST', {});
            window.showAppModal({
              title: 'Donation Recorded! 🎉',
              message: 'Thank you for your life-saving blood donation!',
              icon: '🎉',
              type: 'success'
            });
            const updatedDonor = await window.apiCall(`/donors/${currentDonorId}`);
            showProfile(updatedDonor);
          } catch (error) {
            console.error('Error recording donation:', error);
            window.showAppModal({
              title: 'Error',
              message: 'Error recording donation. Please try again.',
              icon: '❌',
              type: 'error'
            });
          }
        }
      });
    };
  }
  
  const copyProfileBtn = document.getElementById('copyProfileIdBtn');
  if (copyProfileBtn) {
    copyProfileBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(donor.id);
      copyProfileBtn.textContent = '✅ Copied!';
      setTimeout(() => {
        copyProfileBtn.textContent = '📋 Copy';
      }, 1500);
    });
  }
  
  document.getElementById('editFullName').value = donor.fullName;
  document.getElementById('editBloodGroup').value = donor.bloodGroup;
  document.getElementById('editAddress').value = donor.address;
  document.getElementById('editContact').value = donor.contact;
  document.getElementById('editAvailability').value = donor.available.toString();
}