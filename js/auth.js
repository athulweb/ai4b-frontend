document.addEventListener('DOMContentLoaded', () => {
    
    // Login Handling
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            const errorDiv = document.getElementById('loginError');
            const submitBtn = loginForm.querySelector('button[type="submit"]');
            
            submitBtn.disabled = true;
            submitBtn.textContent = 'Logging in...';
            
            const response = await apiRequest('/login', 'POST', { username, password });
            
            if (response && response.token) {
                setToken(response.token);
                setUser(response.user);
                
                if (response.user.role === 'admin') {
                    window.location.href = 'admin.html';
                } else {
                    window.location.href = 'dashboard.html';
                }
            } else {
                errorDiv.textContent = response ? response.message : 'Login failed';
                errorDiv.classList.remove('hidden');
                submitBtn.disabled = false;
                submitBtn.textContent = 'Sign In';
            }
        });
    }

    // Registration Handling
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        const steps = Array.from(document.querySelectorAll('.form-section'));
        const indicators = Array.from(document.querySelectorAll('.step-indicator .step'));
        let currentStep = 0;

        function showStep(index) {
            steps.forEach((step, i) => {
                step.classList.toggle('hidden', i !== index);
                indicators[i].classList.toggle('active', i === index);
                if (i < index) indicators[i].classList.add('completed');
                else indicators[i].classList.remove('completed');
            });
        }

        // Setup Next/Prev buttons
        document.querySelectorAll('.btn-next').forEach(btn => {
            btn.addEventListener('click', () => {
                if (validateStep(currentStep)) {
                    currentStep++;
                    showStep(currentStep);
                }
            });
        });

        document.querySelectorAll('.btn-prev').forEach(btn => {
            btn.addEventListener('click', () => {
                currentStep--;
                showStep(currentStep);
            });
        });

        // FAQ Dynamic Fields
        const addFaqBtn = document.getElementById('addFaqBtn');
        const faqContainer = document.getElementById('faqContainer');
        if (addFaqBtn && faqContainer) {
            addFaqBtn.addEventListener('click', () => {
                const faqItem = document.createElement('div');
                faqItem.className = 'faq-item form-row mb-2';
                faqItem.innerHTML = `
                    <div class="form-group" style="flex: 2;">
                        <input type="text" class="form-input faq-q" placeholder="Question">
                    </div>
                    <div class="form-group" style="flex: 2;">
                        <input type="text" class="form-input faq-a" placeholder="Answer">
                    </div>
                    <div class="form-group" style="flex: 0 0 auto;">
                        <button type="button" class="btn btn-outline btn-remove-faq" title="Remove">✕</button>
                    </div>
                `;
                faqContainer.appendChild(faqItem);
            });

            faqContainer.addEventListener('click', (e) => {
                if (e.target.classList.contains('btn-remove-faq')) {
                    e.target.closest('.faq-item').remove();
                }
            });
        }

        function validateStep(index) {
            const inputs = steps[index].querySelectorAll('input[required], textarea[required], select[required]');
            let valid = true;
            inputs.forEach(input => {
                if (!input.value.trim()) {
                    valid = false;
                    input.style.borderColor = 'var(--color-danger)';
                } else {
                    input.style.borderColor = 'var(--color-border)';
                }
            });
            
            if (index === 3) {
                const pwd = document.getElementById('password').value;
                const cpwd = document.getElementById('confirm_password').value;
                if (pwd !== cpwd) {
                    valid = false;
                    showToast('Passwords do not match', 'error');
                }
            }
            return valid;
        }

        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!validateStep(currentStep)) return;

            const submitBtn = registerForm.querySelector('button[type="submit"]');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Registering...';

            // Gather FAQ data
            const faqs = [];
            document.querySelectorAll('.faq-item').forEach(item => {
                const q = item.querySelector('.faq-q').value;
                const a = item.querySelector('.faq-a').value;
                if (q && a) faqs.push({ question: q, answer: a });
            });

            // Gather all form data
            const formData = new FormData(registerForm);
            const data = Object.fromEntries(formData.entries());
            data.faqs = faqs;
            
            // Remove confirm password

            const response = await apiRequest('/register', 'POST', data);
            
            if (response && (response.success || response.message.includes('success'))) {
                document.getElementById('registerFormContainer').innerHTML = `
                    <div class="text-center fade-in">
                        <div style="font-size: 3rem; color: var(--color-success); margin-bottom: 1rem;">✓</div>
                        <h2>Registration Successful</h2>
                        <p class="text-muted mb-4">Your business application has been submitted and is pending approval from our team. You will be notified once approved.</p>
                        <a href="login.html" class="btn btn-primary">Return to Login</a>
                    </div>
                `;
            } else {
                showToast(response ? response.message : 'Registration failed', 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = 'Complete Registration';
            }
        });
    }
});
