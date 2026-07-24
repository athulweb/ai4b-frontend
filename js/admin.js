document.addEventListener('DOMContentLoaded', () => {
    if (!requireAuth('admin')) return;

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
        });
    }

    const tableBody = document.getElementById('businessTableBody');
    const searchInput = document.getElementById('searchInput');
    let allBusinesses = [];

    // Load initial data
    loadBusinesses();

    async function loadBusinesses() {
        const response = await apiRequest('/admin/businesses');
        if (response && response.businesses) {
            allBusinesses = response.businesses;
            updateStats();
            renderTable(allBusinesses);
        } else {
            showToast('Failed to load businesses', 'error');
        }
    }

    function updateStats() {
        const total = allBusinesses.length;
        const pending = allBusinesses.filter(b => b.status === 'pending').length;
        const approved = allBusinesses.filter(b => b.status === 'approved').length;
        const suspended = allBusinesses.filter(b => b.status === 'suspended').length;
        
        document.getElementById('statTotal').textContent = total;
        document.getElementById('statPending').textContent = pending;
        document.getElementById('statApproved').textContent = approved;
        document.getElementById('statSuspended').textContent = suspended;
    }

    function renderTable(businesses) {
        tableBody.innerHTML = '';
        if (businesses.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="6" class="text-center">No businesses found.</td></tr>';
            return;
        }

        businesses.forEach(b => {
            const tr = document.createElement('tr');
            
            // Determine action buttons based on status
            let actions = '';
            if (b.status === 'pending') {
                actions += `<button class="btn btn-sm btn-success" onclick="updateStatus('${b._id || b.id}', 'approved')">Approve</button> `;
                actions += `<button class="btn btn-sm btn-danger" onclick="updateStatus('${b._id || b.id}', 'rejected')">Reject</button>`;
            } else if (b.status === 'approved') {
                actions += `<button class="btn btn-sm btn-warning" onclick="updateStatus('${b._id || b.id}', 'suspended')">Suspend</button>`;
            } else if (b.status === 'suspended') {
                actions += `<button class="btn btn-sm btn-success" onclick="updateStatus('${b._id || b.id}', 'approved')">Reactivate</button>`;
            }
            actions += ` <button class="btn btn-sm btn-outline" onclick="deleteBusiness('${b._id || b.id}')">Delete</button>`;

            const date = new Date(b.created_at || Date.now()).toLocaleDateString();

            tr.innerHTML = `
                <td><strong>${b.business_name}</strong></td>
                <td>${b.owner_name}</td>
                <td>${b.business_category || '-'}</td>
                <td><span class="badge badge-${b.status.toLowerCase()}">${b.status}</span></td>
                <td>${date}</td>
                <td>${actions}</td>
            `;
            tableBody.appendChild(tr);
        });
    }

    // Search filter
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase();
            const filtered = allBusinesses.filter(b => 
                b.business_name.toLowerCase().includes(term) || 
                b.owner_name.toLowerCase().includes(term)
            );
            renderTable(filtered);
        });
    }

    // Action functions attached to window so inline onclick works
    window.updateStatus = async function(id, status) {
        if (!confirm(`Are you sure you want to mark this business as ${status}?`)) return;
        
        const response = await apiRequest(`/admin/businesses/${id}/status`, 'PUT', { status });
        if (response && response.success !== false) {
            showToast(`Business marked as ${status}`);
            loadBusinesses();
        } else {
            showToast(response.message || 'Error updating status', 'error');
        }
    };

    window.deleteBusiness = async function(id) {
        if (!confirm('Are you absolutely sure you want to delete this business? This action cannot be undone.')) return;
        
        // Assuming a delete endpoint exists, or standard status rejection
        const response = await apiRequest(`/admin/businesses/${id}`, 'DELETE');
        if (response && response.success !== false) {
            showToast('Business deleted');
            loadBusinesses();
        } else {
            showToast(response.message || 'Error deleting business', 'error');
        }
    };
});
