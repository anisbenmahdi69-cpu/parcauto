// ============================================================================
// Dossier Context Switcher (Header Dropdown)
// ============================================================================
// Manages the persistent dossier dropdown in the header, loads the current
// dossier context on startup, and handles switching between dossiers.
// When switching, all data-loading modules are refreshed automatically.

import { state, showToast, extractErrorMessage } from './state.js';
import { ensureAuth } from './auth.js';

const dropdown = document.getElementById('dossier-dropdown');
const selector = document.getElementById('dossier-selector');

// State for the context
state.currentDosId = null;
state.isAdmin = false;
state.isConsolidated = false;
state.availableDossiers = [];

/**
 * Populate the dropdown with available dossiers.
 */
function renderDropdown() {
    if (!dropdown) return;

    // Clear existing options
    dropdown.innerHTML = '';

    // Add "Consolidé" option for admins only
    if (state.isAdmin) {
        const optAll = document.createElement('option');
        optAll.value = 'all';
        optAll.textContent = 'Consolidé (Tous)';
        dropdown.appendChild(optAll);
    }

    // Add each available dossier
    state.availableDossiers.forEach(d => {
        const opt = document.createElement('option');
        opt.value = d.id;
        opt.textContent = d.libelle;
        dropdown.appendChild(opt);
    });

    // Set current selection
    dropdown.value = String(state.currentDosId);
}

/**
 * Populate dossier select fields in the user form.
 */
export function populateUserDossierSelects() {
    const fields = ['dos_1', 'dos_2', 'dos_3', 'dos_4', 'dos_5'];
    fields.forEach(name => {
        const select = document.querySelector(`#user-form select[name="${name}"]`);
        if (!select) return;
        const currentVal = select.value;
        select.innerHTML = '<option value="">— Aucun —</option>';
        state.availableDossiers.forEach(d => {
            const opt = document.createElement('option');
            opt.value = d.id;
            opt.textContent = d.libelle;
            select.appendChild(opt);
        });
        // Restore previous value if still valid
        if (currentVal) select.value = currentVal;
    });
}

/**
 * Load the current dossier context from the server.
 */
export async function loadDossierContext() {
    try {
        ensureAuth();
        const res = await axios.get('/api/dossiers/current');
        const data = res.data;
        state.currentDosId = data.dos_id;
        state.isAdmin = data.is_admin;
        state.isConsolidated = data.is_consolidated;
        state.availableDossiers = data.dossiers || [];

        renderDropdown();
        populateUserDossierSelects();

        // Hide the "Nouveau" button for dossier if not admin
        const openDossierModalBtn = document.getElementById('open-dossier-modal');
        if (openDossierModalBtn) {
            openDossierModalBtn.style.display = state.isAdmin ? '' : 'none';
        }
    } catch (err) {
        console.error('Error loading dossier context:', err);
    }
}

/**
 * Switch to a different dossier.
 */
async function switchDossier(dosId) {
    try {
        ensureAuth();
        await axios.post('/api/dossiers/switch', { dos_id: dosId });
        state.currentDosId = dosId;
        state.isConsolidated = dosId === 'all';

        // Dispatch event so all modules know to reload their data
        document.dispatchEvent(new CustomEvent('dossier:switched', { detail: { dos_id: dosId } }));

        const label = dosId === 'all'
            ? 'Mode Consolidé'
            : state.availableDossiers.find(d => d.id === Number(dosId))?.libelle || dosId;

        showToast(`Dossier actif : ${label}`, 'success', { title: 'Dossier changé' });
    } catch (err) {
        showToast(extractErrorMessage(err), 'error', { title: 'Impossible de changer de dossier' });
        // Revert dropdown
        dropdown.value = String(state.currentDosId);
    }
}

/**
 * Check if we're in consolidated mode. If so, show a warning toast
 * that the user must select a specific dossier first before adding records.
 * Returns true if in consolidated mode (meaning: block the operation).
 */
export function requireSpecificDossier() {
    if (state.isConsolidated) {
        showToast(
            'Veuillez sélectionner un dossier spécifique avant d\'ajouter un enregistrement.',
            'warning',
            { title: 'Mode Consolidé' }
        );
        // Briefly highlight the dropdown
        if (selector) {
            selector.style.outline = '2px solid var(--warning-500)';
            selector.style.outlineOffset = '2px';
            setTimeout(() => {
                selector.style.outline = '';
                selector.style.outlineOffset = '';
            }, 2000);
        }
        return true;
    }
    return false;
}

/**
 * Initialize the dossier context switcher.
 */
export function initializeDossierContext() {
    if (!dropdown) return;

    dropdown.addEventListener('change', (e) => {
        const val = e.target.value;
        switchDossier(val === 'all' ? 'all' : val);
    });

    // When dossiers are updated (CRUD in the tables section), refresh the dropdown
    document.addEventListener('data:dossiers:updated', () => {
        loadDossierContext();
    });
}
