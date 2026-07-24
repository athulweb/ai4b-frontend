document.addEventListener('DOMContentLoaded', () => {

  // ============================================================
  // Login Handling
  // ============================================================
  const loginForm = document.getElementById('loginForm');

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const username = document.getElementById('username').value.trim();
      const password = document.getElementById('password').value;
      const errorDiv = document.getElementById('loginError');
      const submitBtn = loginForm.querySelector('button[type="submit"]');

      errorDiv.classList.add('hidden');
      errorDiv.textContent = '';
      submitBtn.disabled = true;
      submitBtn.textContent = 'Logging in...';

      const response = await apiRequest('/login', 'POST', { username, password });

      // Backend shape on success:
      // { success: true, message: "Login successful", data: { token, user } }
      if (response && response.success && response.data && response.data.token) {
        setToken(response.data.token);
        setUser(response.data.user);

        const role = response.data.user && response.data.user.role;
        window.location.href = role === 'admin' ? 'admin.html' : 'dashboard.html';
        return; // navigating away, no need to reset the button
      }

      errorDiv.textContent = (response && response.message) || 'Login failed. Please check your credentials and try again.';
      errorDiv.classList.remove('hidden');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign In';
    });
  }

  // ============================================================
  // Registration Handling
  // ============================================================
  const registerForm = document.getElementById('registerForm');

  if (registerForm) {
    const steps = Array.from(document.querySelectorAll('.form-section'));
    const indicators = Array.from(document.querySelectorAll('.step-indicator .step'));
    let currentStep = 0;

    function showStep(index) {
      steps.forEach((step, i) => {
        step.classList.toggle('hidden', i !== index);
        if (indicators[i]) {
          indicators[i].classList.toggle('active', i === index);
          indicators[i].classList.toggle('completed', i < index);
        }
      });
    }

    // Setup Next/Prev buttons
    document.querySelectorAll('.btn-next').forEach(btn => {
      btn.addEventListener('click', () => {
        if (validateStep(currentStep)) {
          currentStep = Math.min(currentStep + 1, steps.length - 1);
          showStep(currentStep);
        }
      });
    });

    document.querySelectorAll('.btn-prev').forEach(btn => {
      btn.addEventListener('click', () => {
        currentStep = Math.max(currentStep - 1, 0);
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
      const stepEl = steps[index];
      const inputs = stepEl.querySelectorAll('input[required], textarea[required], select[required]');
      let valid = true;

      inputs.forEach(input => {
        if (!input.value.trim()) {
          valid = false;
          input.style.borderColor = 'var(--color-danger)';
        } else {
          input.style.borderColor = 'var(--color-border)';
        }
      });

      // If this step contains the password fields, verify they match.
      // (Checked dynamically instead of a hardcoded step index, so this
      // keeps working even if the step order changes later.)
      const pwdInput = stepEl.querySelector('#password');
      const cpwdInput = stepEl.querySelector('#confirm_password');
      if (pwdInput && cpwdInput) {
        if (pwdInput.value !== cpwdInput.value) {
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
        const q = item.querySelector('.faq-q').value.trim();
        const a = item.querySelector('.faq-a').value.trim();
        if (q && a) faqs.push({ question: q, answer: a });
      });

      // Gather all form data
      const formData = new FormData(registerForm);
      const data = Object.fromEntries(formData.entries());
      data.faqs = faqs;


      const response = await apiRequest('/register', 'POST', data);

      if (response && response.success) {
        document.getElementById('registerFormContainer').innerHTML = `
          <div class="text-center fade-in">
            <div style="font-size: 3rem; color: var(--color-success); margin-bottom: 1rem;">✓</div>
            <h2>Registration Successful</h2>
            <p class="text-muted mb-4">Your business application has been submitted and is pending approval from our team. You will be notified once approved.</p>
            <a href="login.html" class="btn btn-primary">Return to Login</a>
          </div>
        `;
      } else {
        showToast((response && response.message) || 'Registration failed', 'error');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Complete Registration';
      }
    });
  }
});