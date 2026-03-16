// ============================================================================
// Authentication & Authorization
// ============================================================================
// Handles logout and CSRF configuration for session-based auth

import { state, showToast } from './state.js';

export function bootstrapAuth() {
    // Configure axios to send session cookies and CSRF token with every request
    axios.defaults.withCredentials = true;
    const csrfToken = document.querySelector('meta[name="csrf-token"]');
    if (csrfToken) {
        axios.defaults.headers.common['X-CSRF-TOKEN'] = csrfToken.getAttribute('content');
    }
    axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';
    return true;
}

// Kept for backward compatibility — auth is now enforced server-side
export function ensureAuth() {}


export async function logout() {
    try {
        await axios.post('/logout');
    } catch (e) {
        console.warn('logout', e);
    }
    window.location.href = '/login';
}

// Initialize logout button
document.getElementById('logout-btn').addEventListener('click', logout);
