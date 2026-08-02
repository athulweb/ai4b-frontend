document.addEventListener('DOMContentLoaded', () => {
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
    let allCoinBalances = {};

    // Load initial data
    loadBusinesses();
    loadCoinRequests();

    // ----------------------------------------------------------
    // Small helpers
    // ----------------------------------------------------------

    // Escapes text before it goes into innerHTML, so a business/owner
    // name containing HTML (e.g. "<script>...") can't inject markup.
    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str ?? '';
        return div.innerHTML;
    }

    // Safely sets textContent only if the element actually exists on the page
    function setText(id, value) {
        const el = document.getElementById(id);
        if (el) el.textContent = value ?? 0;
    }

    // ----------------------------------------------------------
    // Data loading
    // ----------------------------------------------------------

    async function loadCoinRequests() {
        const response = await apiRequest('/admin/coins/requests');
        if (response && response.success) {
            allCoinBalances = response.data.balances || {};
            renderCoinRequests(response.data.requests || []);
            // re-render table to update coins if businesses are already loaded
            if (allBusinesses.length > 0) renderTable(allBusinesses);
        }
    }

    function renderCoinRequests(requests) {
        const tbody = document.getElementById('coinRequestsBody');
        tbody.innerHTML = '';
        
        const pending = requests.filter(r => r.status === 'pending');
        
        if (pending.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center">No pending requests.</td></tr>';
            return;
        }

        pending.forEach(r => {
            const tr = document.createElement('tr');
            const date = new Date(r.created_at || Date.now()).toLocaleDateString();
            tr.innerHTML = `
                <td><strong>${escapeHtml(r.business_name)}</strong></td>
                <td>${escapeHtml(r.amount)}</td>
                <td>${date}</td>
                <td>
                    <button class="btn btn-sm btn-success" onclick="approveCoinRequest('${r.id}')">Approve</button>
                    <button class="btn btn-sm btn-danger" onclick="rejectCoinRequest('${r.id}')">Reject</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    async function loadBusinesses() {
        tableBody.innerHTML = '<tr><td colspan="7" class="text-center">Loading businesses...</td></tr>';

        const response = await apiRequest('/admin/businesses');

        // Backend shape (admin.py -> get_businesses):
        // { success: true, message: "...", data: { businesses: [...], stats: {...} } }
        if (response && response.success && response.data && Array.isArray(response.data.businesses)) {
            allBusinesses = response.data.businesses;
            updateStats(response.data.stats);
            renderTable(allBusinesses);
        } else {
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center">Failed to load businesses.</td></tr>';
            showToast((response && response.message) || 'Failed to load businesses', 'error');
        }
    }

    function updateStats(stats) {
        // Prefer the stats the backend already computed; fall back to
        // counting the loaded array locally if they're missing.
        // Note: the backend stores status capitalized ("Approved", "Pending",
        // "Rejected", "Suspended"), so the fallback compares case-insensitively.
        const s = stats || {
            total: allBusinesses.length,
            pending: allBusinesses.filter(b => (b.status || '').toLowerCase() === 'pending').length,
            approved: allBusinesses.filter(b => (b.status || '').toLowerCase() === 'approved').length,
            suspended: allBusinesses.filter(b => (b.status || '').toLowerCase() === 'suspended').length,
            rejected: allBusinesses.filter(b => (b.status || '').toLowerCase() === 'rejected').length
        };

        setText('statTotal', s.total);
        setText('statPending', s.pending);
        setText('statApproved', s.approved);
        setText('statSuspended', s.suspended);
        setText('statRejected', s.rejected); // only updates if this element exists on the page
    }

    function renderTable(businesses) {
        tableBody.innerHTML = '';
        if (businesses.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center">No businesses found.</td></tr>';
            return;
        }

        businesses.forEach(b => {
            const tr = document.createElement('tr');
            const id = b._id || b.id;
            const status = (b.status || '').toLowerCase();

            // Action buttons map 1:1 to the fixed-action endpoints the backend
            // exposes (/admin/approve, /admin/reject, /admin/suspend,
            // /admin/reactivate) - there is no generic "set status" endpoint.
            let actions = '';
            if (status === 'pending') {
                actions += `<button class="btn btn-sm btn-success" onclick="approveBusiness('${id}')">Approve</button> `;
                actions += `<button class="btn btn-sm btn-danger" onclick="rejectBusiness('${id}')">Reject</button>`;
            } else if (status === 'approved') {
                actions += `<button class="btn btn-sm btn-warning" onclick="suspendBusiness('${id}')">Suspend</button>`;
            } else if (status === 'suspended') {
                actions += `<button class="btn btn-sm btn-success" onclick="reactivateBusiness('${id}')">Reactivate</button>`;
            } else if (status === 'rejected') {
                actions += `<button class="btn btn-sm btn-success" onclick="approveBusiness('${id}')">Approve</button>`;
            }
            actions += ` <button class="btn btn-sm btn-outline" onclick="deleteBusiness('${id}')">Delete</button>`;

            const date = new Date(b.created_at || Date.now()).toLocaleDateString();
            const coins = allCoinBalances[id] || 0;

            tr.innerHTML = `
                <td><strong>${escapeHtml(b.business_name)}</strong></td>
                <td>${escapeHtml(b.owner_name)}</td>
                <td>${escapeHtml(b.business_category) || '-'}</td>
                <td><span class="badge badge-${status}">${escapeHtml(b.status)}</span></td>
                <td>
                    ${coins}
                    <button class="btn btn-sm btn-outline" style="padding: 2px 6px; margin-left: 5px;" onclick="adjustCoins('${id}')">+/-</button>
                </td>
                <td>${date}</td>
                <td>${actions}</td>
            `;
            tableBody.appendChild(tr);
        });
    }

    // Search filter (client-side, over already-loaded data)
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase();
            const filtered = allBusinesses.filter(b =>
                (b.business_name || '').toLowerCase().includes(term) ||
                (b.owner_name || '').toLowerCase().includes(term)
            );
            renderTable(filtered);
        });
    }

    // ----------------------------------------------------------
    // Actions (attached to window so inline onclick handlers work)
    // Each one hits the specific fixed-action endpoint defined in
    // admin.py, POSTing { business_id } as the JSON body.
    // ----------------------------------------------------------

    async function performAction(endpoint, id, successMessage) {
        const response = await apiRequest(`/admin/${endpoint}`, 'POST', { business_id: id });
        if (response && response.success) {
            showToast(response.message || successMessage);
            loadBusinesses();
        } else {
            showToast((response && response.message) || 'Action failed', 'error');
        }
        return response;
    }

    window.approveBusiness = function (id) {
        if (!confirm('Approve this business?')) return;
        performAction('approve', id, 'Business approved');
    };

    window.rejectBusiness = function (id) {
        if (!confirm('Reject this business?')) return;
        performAction('reject', id, 'Business rejected');
    };

    window.suspendBusiness = function (id) {
        if (!confirm('Suspend this business? They will lose access until reactivated.')) return;
        performAction('suspend', id, 'Business suspended');
    };

    window.reactivateBusiness = function (id) {
        if (!confirm('Reactivate this business?')) return;
        performAction('reactivate', id, 'Business reactivated');
    };

    window.deleteBusiness = async function (id) {
        if (!confirm('Are you absolutely sure you want to delete this business? This action cannot be undone.')) return;

        // Backend's DELETE /api/admin/delete expects business_id in the JSON
        // body, not as a URL path segment.
        const response = await apiRequest('/admin/delete', 'DELETE', { business_id: id });
        if (response && response.success) {
            showToast('Business deleted');
            loadBusinesses();
        } else {
            showToast((response && response.message) || 'Error deleting business', 'error');
        }
    };

    window.adjustCoins = async function(id) {
        const amountStr = prompt("Enter amount to ADD (positive) or REDUCE (negative):");
        if (!amountStr) return;
        const amount = parseInt(amountStr);
        if (isNaN(amount)) return alert("Invalid amount.");

        const response = await apiRequest('/admin/coins/adjust', 'POST', {
            business_id: id,
            operation: 'add',
            amount: amount
        });
        if (response && response.success) {
            showToast(`Coins adjusted successfully.`);
            loadCoinRequests(); // Refresh balances
        } else {
            showToast((response && response.message) || 'Failed to adjust coins', 'error');
        }
    };

    window.approveCoinRequest = async function(reqId) {
        const response = await apiRequest('/admin/coins/approve-request', 'POST', { request_id: reqId });
        if (response && response.success) {
            showToast('Request approved.');
            loadCoinRequests();
        } else {
            showToast((response && response.message) || 'Failed to approve request', 'error');
        }
    };

    window.rejectCoinRequest = async function(reqId) {
        const response = await apiRequest('/admin/coins/reject-request', 'POST', { request_id: reqId });
        if (response && response.success) {
            showToast('Request rejected.');
            loadCoinRequests();
        } else {
            showToast((response && response.message) || 'Failed to reject request', 'error');
        }
    };
});