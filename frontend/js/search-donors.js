document.addEventListener('DOMContentLoaded', () => {
  const searchForm = document.getElementById('searchDonorForm');
  const resultsDiv = document.getElementById('donorSearchResults');
  const onlyEligibleCheckbox = document.getElementById('onlyEligible');

  if (onlyEligibleCheckbox) {
    onlyEligibleCheckbox.addEventListener('change', () => {
      performSearch();
    });
  }

  async function performSearch() {
    const bloodGroup = document.getElementById('searchBloodGroup').value;
    const locationQuery = document.getElementById('searchLocation').value.trim();
    const showOnlyEligible = onlyEligibleCheckbox ? onlyEligibleCheckbox.checked : true;

    let url = '/donors?';
    const params = [];
    if (bloodGroup) params.push(`bloodGroup=${encodeURIComponent(bloodGroup)}`);
    if (locationQuery) params.push(`location=${encodeURIComponent(locationQuery)}`);
    url += params.join('&');

    resultsDiv.innerHTML = '<p style="text-align: center;">🔍 Searching for donors...</p>';

    try {
      let donors = await window.apiCall(url);

      if (showOnlyEligible) {
        donors = donors.filter(d => d.isEligible !== false);
      }

      if (donors.length === 0) {
        resultsDiv.innerHTML = `
          <div style="text-align: center; padding: 2rem;">
            <p>❌ No matching donors found.</p>
            <p>Try a different blood group or location.</p>
          </div>
        `;
        return;
      }

      resultsDiv.innerHTML = donors.map(d => {
        const availableBadge = d.available
          ? '<span class="availability-badge availability-yes">✅ Available now</span>'
          : '<span class="availability-badge availability-no">❌ Not Available</span>';

        const eligibilityBadge = d.isEligible
          ? '<span class="eligibility-badge eligibility-eligible">🩸 Eligible to donate</span>'
          : `<span class="eligibility-badge eligibility-waiting">⏳ Eligible in ${d.daysUntilEligible} days</span>`;

        const lastDonationInfo = d.lastDonationDate
          ? `<p style="font-size: 0.8rem; color: #666; margin-top: 6px;">📅 Last donation: ${new Date(d.lastDonationDate).toLocaleDateString()}</p>`
          : '';

        return `
          <div class="donor-card">
            <h3>${d.fullName}</h3>
            <p>🩸 Blood Group: <strong>${d.bloodGroup}</strong></p>
            <p>📍 ${d.address}</p>
            <p>📞 ${d.contact}</p>
            <button class="emergency-contact-btn" data-contact="${d.contact}">📞 Emergency Call / Contact</button>
            <div style="margin-top: 10px; display: flex; flex-direction: column; gap: 6px;">
              ${availableBadge}
              ${eligibilityBadge}
            </div>
            ${lastDonationInfo}
          </div>
        `;
      }).join('');

      document.querySelectorAll('.emergency-contact-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const contact = btn.getAttribute('data-contact');
          window.showAppModal({
            title: 'Contact Donor',
            message: '📞 Contact donor at: ' + contact + '\n\nFor medical emergencies only. Data shared per privacy policy.',
            icon: '📞',
            type: 'info'
          });
        });
      });
    } catch (error) {
      console.error('Search error:', error);
      resultsDiv.innerHTML = `
        <div style="text-align: center; padding: 2rem; color: #e63946;">
          <p>❌ Error searching donors.</p>
          <p>Make sure the backend server is running on port 5000.</p>
        </div>
      `;
    }
  }

  const urlParams = new URLSearchParams(window.location.search);
  const bloodGroupParam = urlParams.get('bloodGroup');
  if (bloodGroupParam) {
    const searchBloodGroupSelect = document.getElementById('searchBloodGroup');
    if (searchBloodGroupSelect) {
      searchBloodGroupSelect.value = bloodGroupParam;
    }
  }

  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      performSearch();
    });
  }

  performSearch();
});