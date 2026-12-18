// Base URL for all API calls
const API_BASE = 'https://zontad.pythonanywhere.com/api';

// Get stored JWT token
function getToken() { return localStorage.getItem('token'); }

// Set JWT token
function setToken(token) { localStorage.setItem('token', token); }

// Remove JWT token
function removeToken() { localStorage.removeItem('token'); }

// Get stored user data
function getUser() { return JSON.parse(localStorage.getItem('user') || 'null'); }

// Set user data
function setUser(user) { localStorage.setItem('user', JSON.stringify(user)); }

// Remove user data  
function removeUser() { localStorage.removeItem('user'); }

// Main fetch wrapper that adds JWT header and handles errors
async function apiRequest(endpoint, method = 'GET', body = null) {
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    
    const options = { method, headers };
    if (body) options.body = JSON.stringify(body);
    
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, options);
        let data;
        
        try {
            data = await response.json();
        } catch (e) {
            data = { success: response.ok, message: response.statusText };
        }
        
        // If token expired or invalid, redirect to login
        if (response.status === 401) {
            removeToken();
            removeUser();
            window.location.href = 'login.html';
            return null;
        }
        
        if (!response.ok) {
            return { success: false, message: data.message || 'An error occurred' };
        }
        
        return data;
    } catch (error) {
        console.error('API Error:', error);
        return { success: false, message: 'Network error. Please try again.' };
    }
}

// Logout helper
function logout() {
    removeToken();
    removeUser();
    window.location.href = 'login.html';
}

// Show toast notification
function showToast(message, type = 'success') {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span>${message}</span><button onclick="this.parentElement.remove()" class="toast-close">&times;</button>`;
    document.body.appendChild(toast);
    
    setTimeout(() => toast.classList.add('toast-show'), 10);
    setTimeout(() => { 
        toast.classList.remove('toast-show'); 
        setTimeout(() => toast.remove(), 300); 
    }, 4000);
}

// Check if user is logged in, redirect if not
function requireAuth(requiredRole = null) {
    const token = getToken();
    const user = getUser();
    if (!token || !user) { 
        window.location.href = 'login.html'; 
        return false; 
    }
    if (requiredRole && user.role !== requiredRole) { 
        window.location.href = 'login.html'; 
        return false; 
    }
    return true;
}
