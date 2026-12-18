document.addEventListener('DOMContentLoaded', () => {
    if (!requireAuth('business')) return;

    if (window.lucide) lucide.createIcons();

    const user = getUser();
    const userNameDisplay = document.getElementById('userNameDisplay');
    const businessNameDisplay = document.getElementById('businessNameDisplay');
    const avatarInitial = document.getElementById('avatarInitial');

    const displayName = user?.business_name || user?.username || 'My Business';
    if (userNameDisplay) userNameDisplay.textContent = user?.username || 'User';
    if (businessNameDisplay) businessNameDisplay.textContent = displayName;
    if (avatarInitial) avatarInitial.textContent = (displayName.trim()[0] || 'U').toUpperCase();

    // =====================================================
    // Mobile sidebar toggle
    // =====================================================
    const sidebar = document.getElementById('sidebar');
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    if (mobileMenuBtn && sidebar) {
        mobileMenuBtn.addEventListener('click', () => sidebar.classList.toggle('mobile-open'));
    }

    // =====================================================
    // Tabs
    // =====================================================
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

            if (sidebar) sidebar.classList.remove('mobile-open');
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
            const originalHtml = btn ? btn.innerHTML : '';
            if (btn) btn.innerHTML = 'Saving…';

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
                if (avatarInitial) avatarInitial.textContent = (payload.business_name.trim()[0] || 'U').toUpperCase();
                await loadDashboardOverview();
            } else {
                showToast(response?.message || 'Error updating profile', 'error');
            }

            if (btn) btn.innerHTML = originalHtml;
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
            const originalHtml = btn ? btn.innerHTML : '';
            if (btn) btn.innerHTML = 'Saving…';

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

            if (btn) btn.innerHTML = originalHtml;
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

    // =====================================================
    // Live clock + time-of-day greeting
    // (Signature element: the gold "sundial" bar mirrors the
    // current moment in the 24h cycle beneath the greeting.)
    // =====================================================
    const GREETING_WINDOWS = [
        { start: 0,  end: 3,  greeting: 'Good night',       sub: 'Everyone else is asleep. You\u2019re still building.',        icon: 'moon-star' },
        { start: 3,  end: 5,  greeting: 'Still up?',         sub: 'The quiet hours are where the real work gets done.',          icon: 'moon' },
        { start: 5,  end: 7,  greeting: 'Good morning',      sub: 'Up before the sunrise \u2014 how\u2019s the early grind treating you?', icon: 'sunrise' },
        { start: 7,  end: 9,  greeting: 'Good morning',      sub: 'Fresh start. Let\u2019s make today count.',                    icon: 'sun' },
        { start: 9,  end: 12, greeting: 'Good morning',      sub: 'Momentum\u2019s building \u2014 keep it going.',                icon: 'sun' },
        { start: 12, end: 14, greeting: 'Good afternoon',    sub: 'Halfway through the day, halfway to done.',                    icon: 'sun' },
        { start: 14, end: 17, greeting: 'Good afternoon',    sub: 'The stretch run. Stay sharp.',                                  icon: 'cloud-sun' },
        { start: 17, end: 19, greeting: 'Good evening',      sub: 'Winding down, or just hitting your stride?',                   icon: 'sunset' },
        { start: 19, end: 21, greeting: 'Good evening',      sub: 'The quiet hours are usually the most productive ones.',        icon: 'moon' },
        { start: 21, end: 24, greeting: 'Good night',        sub: 'Most people have logged off. You haven\u2019t.',                icon: 'moon-star' },
    ];

    const greetingTextEl = document.getElementById('greetingText');
    const greetingSubEl = document.getElementById('greetingSub');
    const greetingIconWrap = document.getElementById('greetingIconWrap');
    const liveClockEl = document.getElementById('liveClock');
    const liveDateEl = document.getElementById('liveDate');
    const sundialMarker = document.getElementById('sundialMarker');

    let lastIconName = null;

    function windowFor(hour) {
        return GREETING_WINDOWS.find(w => hour >= w.start && hour < w.end) || GREETING_WINDOWS[0];
    }

    function tickClock() {
        const now = new Date();
        const hour = now.getHours();
        const win = windowFor(hour);
        const firstName = (user?.username || displayName || '').split(/\s+/)[0];

        if (greetingTextEl) {
            greetingTextEl.textContent = firstName ? `${win.greeting}, ${firstName}` : win.greeting;
        }
        if (greetingSubEl) greetingSubEl.textContent = win.sub;

        if (greetingIconWrap && win.icon !== lastIconName) {
            greetingIconWrap.innerHTML = `<i data-lucide="${win.icon}"></i>`;
            if (window.lucide) lucide.createIcons();
            lastIconName = win.icon;
        }

        if (liveClockEl) {
            liveClockEl.textContent = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        }
        if (liveDateEl) {
            liveDateEl.textContent = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
        }

        if (sundialMarker) {
            const minutesOfDay = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
            const pct = (minutesOfDay / 1440) * 100;
            sundialMarker.style.left = `${pct}%`;
        }
    }

    tickClock();
    setInterval(tickClock, 1000);

    // =====================================================
    // AI Employees + Coins (mirrors agents.html's reference
    // implementation against the Flask API)
    // =====================================================
    const API_BASE = 'https://zontad.pythonanywhere.comanywhere.com';
    const token = localStorage.getItem('token');

    // Keep this roster in sync with agents.html
    const EMPLOYEES = [
        { id: 'customer-care', name: 'Customer Care', available: true },
        { id: 'sales', name: 'AI Sales', available: true },
        { id: 'scheduler', name: 'Scheduler', available: false }
    ];

    const statEmployeesNumber = document.getElementById('statEmployeesNumber');
    const statEmployeesSub = document.getElementById('statEmployeesSub');
    const statCoinsNumber = document.getElementById('statCoinsNumber');
    const coinChipAmount = document.getElementById('coinChipAmount');

    function animateNumber(el, target) {
        if (!el) return;
        const duration = 700;
        const start = performance.now();
        function frame(now) {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = Math.round(eased * target).toLocaleString();
            if (progress < 1) requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }

    async function loadEmployeeStats() {
        if (!token) return;
        const available = EMPLOYEES.filter(e => e.available);
        let activeCount = 0;

        await Promise.all(available.map(async (emp) => {
            try {
                const res = await fetch(`${API_BASE}/api/employees/status/${encodeURIComponent(emp.id)}`, {
                    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
                });
                const payload = await res.json();
                if (payload.success && payload.data?.active) activeCount += 1;
            } catch (e) {
                // silently skip — this employee's status just won't count toward the total
            }
        }));

        if (statEmployeesNumber) animateNumber(statEmployeesNumber, activeCount);
        if (statEmployeesSub) {
            statEmployeesSub.textContent = `Active out of ${EMPLOYEES.length} roles on your roster`;
        }
    }

    async function loadCoinBalance() {
        if (!token) return;
        try {
            const res = await fetch(`${API_BASE}/api/coins/balance`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const payload = await res.json();
            if (payload.success) {
                const balance = payload.data.balance;
                if (statCoinsNumber) animateNumber(statCoinsNumber, balance);
                if (coinChipAmount) coinChipAmount.textContent = balance.toLocaleString();
            }
        } catch (e) {
            if (coinChipAmount) coinChipAmount.textContent = '—';
        }
    }

    loadEmployeeStats();
    loadCoinBalance();
    loadFeed();

    // =====================================================
    // Buy Coins modal (lives on the dashboard, not tucked
    // away in Notifications)
    // =====================================================
    const buyCoinsModal = document.getElementById('buyCoinsModal');
    const buyCoinsBtn = document.getElementById('buyCoinsBtn');
    const closeBuyCoinsModal = document.getElementById('closeBuyCoinsModal');
    const buyCoinsForm = document.getElementById('buyCoinsForm');
    const coinAmountInput = document.getElementById('coinAmountInput');
    const amountChipRow = document.getElementById('amountChipRow');

    function openBuyCoinsModal() {
        if (!buyCoinsModal) return;
        buyCoinsModal.classList.add('active');
        if (window.lucide) lucide.createIcons();
        coinAmountInput?.focus();
    }
    function closeBuyCoinsModalFn() {
        buyCoinsModal?.classList.remove('active');
        amountChipRow?.querySelectorAll('.amount-chip').forEach(c => c.classList.remove('selected'));
        if (buyCoinsForm) buyCoinsForm.reset();
    }

    if (buyCoinsBtn) buyCoinsBtn.addEventListener('click', openBuyCoinsModal);
    if (closeBuyCoinsModal) closeBuyCoinsModal.addEventListener('click', closeBuyCoinsModalFn);
    if (buyCoinsModal) {
        buyCoinsModal.addEventListener('click', (e) => {
            if (e.target === buyCoinsModal) closeBuyCoinsModalFn();
        });
    }

    if (amountChipRow) {
        amountChipRow.querySelectorAll('.amount-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                amountChipRow.querySelectorAll('.amount-chip').forEach(c => c.classList.remove('selected'));
                chip.classList.add('selected');
                if (coinAmountInput) coinAmountInput.value = chip.dataset.amount;
            });
        });
    }

    if (buyCoinsForm) {
        buyCoinsForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const amount = parseInt(coinAmountInput?.value, 10);
            if (isNaN(amount) || amount <= 0) {
                showToast('Please enter a valid positive amount', 'error');
                return;
            }

            const submitBtn = document.getElementById('submitCoinRequest');
            const originalHtml = submitBtn ? submitBtn.innerHTML : '';
            if (submitBtn) { submitBtn.disabled = true; submitBtn.innerHTML = 'Sending…'; }

            try {
                const res = await fetch(`${API_BASE}/api/coins/request`, {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify({ amount })
                });
                const payload = await res.json();
                showToast(payload.message || (payload.success ? 'Request submitted' : 'Failed to request coins'), payload.success ? 'success' : 'error');
                if (payload.success) closeBuyCoinsModalFn();
            } catch (err) {
                showToast('Network error while requesting coins', 'error');
            } finally {
                if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = originalHtml; }
            }
        });
    }

    async function loadFeed(){

        const container=document.getElementById("activityFeed");

        if(!container) return;

        const response=await apiRequest("/feed");

        if(!response || response.success===false){

            container.innerHTML=`
            <div class="activity-empty">
                <i data-lucide="alert-circle"></i>
                <p>Unable to load activity.</p>
            </div>
            `;

            if(window.lucide) lucide.createIcons();

            return;
        }

        const feeds=response.data?.feeds || [];

        if(feeds.length===0){

            container.innerHTML=`
            <div class="activity-empty">
                <i data-lucide="activity"></i>
                <p>No recent activity.</p>
            </div>
            `;

            if(window.lucide) lucide.createIcons();

            return;
        }

        container.innerHTML=`<div class="activity-feed"></div>`;

        const list=container.querySelector(".activity-feed");

        feeds.forEach(feed=>{

            const date=new Date(feed.created_at);

            const item=document.createElement("div");

            item.className="feed-item";

            item.innerHTML=`

            <div class="feed-icon">
                <i data-lucide="sparkles"></i>
            </div>

            <div class="feed-content">

                <div class="feed-header">

                    <div class="feed-title">
                        ${feed.title}
                    </div>

                    <div class="feed-meta">
                        ${date.toLocaleString()}
                    </div>

                </div>

                <div class="feed-message">
                    ${feed.message}
                </div>

                <div class="feed-badges">

                    <span class="badge badge-gold">
                        ${feed.employee.replaceAll("_"," ")}
                    </span>

                    <span class="badge badge-warning">
                        ${feed.priority}
                    </span>

                    <span class="badge badge-success">
                        ${feed.type.replaceAll("_"," ")}
                    </span>

                </div>

            </div>

            `;

            list.appendChild(item);

        });

        if(window.lucide) lucide.createIcons();

    }
});