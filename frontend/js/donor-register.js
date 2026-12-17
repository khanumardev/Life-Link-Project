document.addEventListener('DOMContentLoaded', () => {
  const registerSubmitBtn = document.getElementById('registerSubmitBtn');
  const fullNameInput = document.getElementById('fullName');
  const bloodGroupSelect = document.getElementById('bloodGroup');
  const addressInput = document.getElementById('address');
  const contactInput = document.getElementById('contact');
  const availabilitySelect = document.getElementById('availability');

  let isSubmitting = false;

  function clearFormInputs() {
    if (fullNameInput) fullNameInput.value = '';
    if (bloodGroupSelect) bloodGroupSelect.value = '';
    if (addressInput) addressInput.value = '';
    if (contactInput) contactInput.value = '';
    if (availabilitySelect) availabilitySelect.value = 'true';
  }

  function renderSuccessModal(donorId, message) {
    window.showAppModal({
      title: 'Registration Successful! 🎉',
      message: message || 'Donor registered successfully! Please save your Donor ID below to access and manage your profile later.',
      icon: '🎉',
      type: 'success',
      copyText: donorId,
      copyLabel: 'Your Donor ID',
      disableOkFor: 8,
      okText: 'OK',
      onOk: () => {
        localStorage.removeItem('lifelink_pending_registration');
        clearFormInputs();
      }
    });
  }

  const pendingReg = localStorage.getItem('lifelink_pending_registration');
  if (pendingReg) {
    try {
      const data = JSON.parse(pendingReg);
      if (data && data.donorId) {
        renderSuccessModal(data.donorId, data.message);
      }
    } catch (e) {
      localStorage.removeItem('lifelink_pending_registration');
    }
  }

  async function handleRegister() {
    if (isSubmitting) return;
    isSubmitting = true;

    const fullName = fullNameInput ? fullNameInput.value.trim() : '';
    const bloodGroup = bloodGroupSelect ? bloodGroupSelect.value : '';
    const address = addressInput ? addressInput.value.trim() : '';
    const contact = contactInput ? contactInput.value.trim() : '';
    const availability = availabilitySelect ? availabilitySelect.value === 'true' : true;

    if (!fullName || !bloodGroup || !address || !contact) {
      window.showAppModal({
        title: 'Incomplete Form',
        message: 'Please fill all required fields.',
        icon: '⚠️',
        type: 'warning'
      });
      isSubmitting = false;
      return;
    }

    const originalText = registerSubmitBtn ? registerSubmitBtn.textContent : 'Register as Donor';
    if (registerSubmitBtn) {
      registerSubmitBtn.textContent = 'Registering...';
      registerSubmitBtn.disabled = true;
    }

    try {
      const result = await window.apiCall('/donors', 'POST', {
        fullName,
        bloodGroup,
        address,
        contact,
        available: availability
      });

      const donorId = result.donor ? result.donor.id : result.donor_id;
      const successMsg = result.message || 'Donor registered successfully! Please save your Donor ID below to access and manage your profile later.';

      localStorage.setItem('lifelink_pending_registration', JSON.stringify({
        donorId: donorId,
        message: successMsg,
        timestamp: Date.now()
      }));

      renderSuccessModal(donorId, successMsg);
    } catch (error) {
      console.error('Registration error:', error);
      window.showAppModal({
        title: 'Registration Failed',
        message: 'Error registering donor. Make sure the backend server is running on port 5000.',
        icon: '❌',
        type: 'error'
      });
    } finally {
      if (registerSubmitBtn) {
        registerSubmitBtn.textContent = originalText;
        registerSubmitBtn.disabled = false;
      }
      isSubmitting = false;
    }
  }

  if (registerSubmitBtn) {
    registerSubmitBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      handleRegister();
    });
  }

  const inputs = [fullNameInput, addressInput, contactInput];
  inputs.forEach(input => {
    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          handleRegister();
        }
      });
    }
  });
});