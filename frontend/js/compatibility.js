document.addEventListener('DOMContentLoaded', () => {
  const bloodCompatibility = {
    'O-':  { donatesTo: ['O-','O+','A-','A+','B-','B+','AB-','AB+'], receivesFrom: ['O-'] },
    'O+':  { donatesTo: ['O+','A+','B+','AB+'], receivesFrom: ['O-','O+'] },
    'A-':  { donatesTo: ['A-','A+','AB-','AB+'], receivesFrom: ['O-','A-'] },
    'A+':  { donatesTo: ['A+','AB+'], receivesFrom: ['O-','O+','A-','A+'] },
    'B-':  { donatesTo: ['B-','B+','AB-','AB+'], receivesFrom: ['O-','B-'] },
    'B+':  { donatesTo: ['B+','AB+'], receivesFrom: ['O-','O+','B-','B+'] },
    'AB-': { donatesTo: ['AB-','AB+'], receivesFrom: ['O-','A-','B-','AB-'] },
    'AB+': { donatesTo: ['AB+'], receivesFrom: ['O-','O+','A-','A+','B-','B+','AB-','AB+'] }
  };

  const allBloodGroups = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

  const selectElem = document.getElementById('matrixBloodGroup');
  const donatesGrid = document.getElementById('donatesToGrid');
  const receivesGrid = document.getElementById('receivesFromGrid');
  const donateSelectedTypeSpan = document.getElementById('donateSelectedType');
  const receiveSelectedTypeSpan = document.getElementById('receiveSelectedType');

  function updateMatrix(selectedGroup) {
    if (!bloodCompatibility[selectedGroup]) return;

    if (donateSelectedTypeSpan) donateSelectedTypeSpan.textContent = selectedGroup;
    if (receiveSelectedTypeSpan) receiveSelectedTypeSpan.textContent = selectedGroup;

    const data = bloodCompatibility[selectedGroup];

    if (donatesGrid) {
      donatesGrid.innerHTML = allBloodGroups.map(group => {
        const isCompatible = data.donatesTo.includes(group);
        return `
          <div class="matrix-item ${isCompatible ? 'compatible' : 'incompatible'}">
            <div class="group-badge">${group}</div>
            <div class="status-indicator">
              ${isCompatible ? '<span class="tag tag-compatible">✓ Compatible</span>' : '<span class="tag tag-incompatible">✕ Incompatible</span>'}
            </div>
            ${isCompatible ? `
              <a href="blood-request.html?filterBloodGroup=${encodeURIComponent(group)}" class="btn-find-donor">
                📢 See blood requests for this group
              </a>
            ` : ''}
          </div>
        `;
      }).join('');
    }

    if (receivesGrid) {
      receivesGrid.innerHTML = allBloodGroups.map(group => {
        const isCompatible = data.receivesFrom.includes(group);
        return `
          <div class="matrix-item ${isCompatible ? 'compatible' : 'incompatible'}">
            <div class="group-badge">${group}</div>
            <div class="status-indicator">
              ${isCompatible ? '<span class="tag tag-compatible">✓ Compatible</span>' : '<span class="tag tag-incompatible">✕ Incompatible</span>'}
            </div>
            ${isCompatible ? `
              <a href="search-donors.html?bloodGroup=${encodeURIComponent(group)}" class="btn-find-donor">
                🔍 Find compatible donors
              </a>
            ` : ''}
          </div>
        `;
      }).join('');
    }
  }

  if (selectElem) {
    selectElem.addEventListener('change', (e) => {
      updateMatrix(e.target.value);
    });
    updateMatrix(selectElem.value);
  }
});
