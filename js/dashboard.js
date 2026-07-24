document.addEventListener('DOMContentLoaded', () => {
    if (!requireAuth('business')) return;

    const user = getUser();
    const userNameDisplay = document.getElementById('userNameDisplay');
    const businessNameDisplay = document.getElementById('businessNameDisplay');

    if (userNameDisplay) userNameDisplay.textContent = user?.username || 'User';
    if (businessNameDisplay) businessNameDisplay.textContent = user?.business_name || 'My Business';

    const tabBtns = document.querySelectorAll('.sidebar-nav a[data-tab]');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const target = btn.getAttribute('data-tab');

            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            const targetContent = document.getElementById(target);
            if (targetContent) targetContent.classList.add('active');

            if (target === 'profile') loadProfile();
            if (target === 'knowledge') loadKnowledge();
        });
    });

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
        });
    }

    let currentProfileData = null;
    let currentKnowledgeData = null;

    loadDashboardOverview();

    async function loadDashboardOverview() {
        const response = await apiRequest('/profile');
        if (!response || response.success === false) {
            showToast(response?.message || 'Unable to load dashboard data', 'error');
            return;
        }

        const profileData = response.data || {};
        currentProfileData = profileData;

        const statusEl = document.getElementById('statStatus');
        if (statusEl) {
            const status = (profileData.status || 'Unknown').toString();
            const badgeClass = status.toLowerCase();
            statusEl.innerHTML = `<span class="badge badge-${badgeClass}">${status}</span>`;
        }

        const knowledgeEl = document.getElementById('statKnowledge');
        if (knowledgeEl) {
            const faqCount = Array.isArray(profileData.faqs) ? profileData.faqs.length : 0;
            knowledgeEl.textContent = faqCount > 0 ? `${faqCount} FAQs` : 'Empty';
        }
    }

    async function loadProfile() {
        const response = await apiRequest('/profile');
        if (!response || response.success === false) {
            showToast(response?.message || 'Unable to load profile', 'error');
            return;
        }

        const profileData = response.data || {};
        currentProfileData = profileData;

        const nameField = document.getElementById('profile_name');
        const emailField = document.getElementById('profile_email');
        const phoneField = document.getElementById('profile_phone');
        const websiteField = document.getElementById('profile_website');
        const descField = document.getElementById('profile_desc');

        if (nameField) nameField.value = profileData.business_name || '';
        if (emailField) emailField.value = profileData.business_email || '';
        if (phoneField) phoneField.value = profileData.phone_number || '';
        if (websiteField) websiteField.value = profileData.website || '';
        if (descField) descField.value = profileData.business_description || '';
    }

    async function loadKnowledge() {
        const response = await apiRequest('/knowledge');
        if (!response || response.success === false) {
            showToast(response?.message || 'Unable to load knowledge base', 'error');
            return;
        }

        const kb = response.data || {};
        currentKnowledgeData = kb;

        const servicesField = document.getElementById('kb_services');
        const productsField = document.getElementById('kb_products');
        const pricingField = document.getElementById('kb_pricing');
        const faqContainer = document.getElementById('kbFaqContainer');

        if (servicesField) servicesField.value = kb.services_description || '';
        if (productsField) productsField.value = kb.products_description || '';
        if (pricingField) pricingField.value = kb.pricing_info || '';

        if (faqContainer) {
            faqContainer.innerHTML = '';
            const faqs = Array.isArray(kb.faqs) ? kb.faqs : [];
            if (faqs.length > 0) {
                faqs.forEach(faq => addFaqField(faq.question || '', faq.answer || ''));
            } else {
                addFaqField();
            }
        }
    }

    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
        profileForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = profileForm.querySelector('button[type="submit"]');
            if (btn) btn.textContent = 'Saving...';

            const payload = {
                ...(currentProfileData || {}),
                business_name: document.getElementById('profile_name')?.value || '',
                business_email: document.getElementById('profile_email')?.value || '',
                phone_number: document.getElementById('profile_phone')?.value || '',
                website: document.getElementById('profile_website')?.value || '',
                business_description: document.getElementById('profile_desc')?.value || ''
            };

            const response = await apiRequest('/profile', 'PUT', payload);
            if (response && response.success !== false) {
                showToast('Profile updated successfully');
                if (businessNameDisplay) businessNameDisplay.textContent = payload.business_name || 'My Business';
                await loadDashboardOverview();
            } else {
                showToast(response?.message || 'Error updating profile', 'error');
            }

            if (btn) btn.textContent = 'Save Changes';
        });
    }

    const addKbFaqBtn = document.getElementById('addKbFaqBtn');
    if (addKbFaqBtn) {
        addKbFaqBtn.addEventListener('click', () => addFaqField());
    }

    const kbForm = document.getElementById('kbForm');
    if (kbForm) {
        kbForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = kbForm.querySelector('button[type="submit"]');
            if (btn) btn.textContent = 'Saving...';

            const faqs = [];
            document.querySelectorAll('#kbFaqContainer .faq-item').forEach(item => {
                const q = item.querySelector('.faq-q')?.value || '';
                const a = item.querySelector('.faq-a')?.value || '';
                if (q && a) faqs.push({ question: q, answer: a });
            });

            const payload = {
                ...(currentKnowledgeData || {}),
                services_description: document.getElementById('kb_services')?.value || '',
                products_description: document.getElementById('kb_products')?.value || '',
                pricing_info: document.getElementById('kb_pricing')?.value || '',
                faqs: faqs
            };

            const response = await apiRequest('/knowledge', 'PUT', payload);
            if (response && response.success !== false) {
                showToast('Knowledge Base updated successfully');
                await loadDashboardOverview();
            } else {
                showToast(response?.message || 'Error updating knowledge base', 'error');
            }

            if (btn) btn.textContent = 'Save Knowledge Base';
        });
    }

    function addFaqField(q = '', a = '') {
        const container = document.getElementById('kbFaqContainer');
        if (!container) return;

        const item = document.createElement('div');
        item.className = 'faq-item form-row mb-2';
        item.innerHTML = `
            <div class="form-group" style="flex: 2;">
                <input type="text" class="form-input faq-q" placeholder="Question" value="${q}">
            </div>
            <div class="form-group" style="flex: 2;">
                <input type="text" class="form-input faq-a" placeholder="Answer" value="${a}">
            </div>
            <div class="form-group" style="flex: 0 0 auto;">
                <button type="button" class="btn btn-outline btn-remove-faq" onclick="this.closest('.faq-item').remove()">✕</button>
            </div>
        `;
        container.appendChild(item);
    }
});
