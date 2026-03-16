// ============================================================================
// Compagnies d'Assurance Management
// ============================================================================
// Handles compagnie assurance CRUD operations for sinistre insurance declarations

import { state, showToast, showConfirm, extractErrorMessage } from './state.js';
import { ensureAuth } from './auth.js';

// DOM Elements
export const compagnieAssuranceTableBody = document.getElementById('compagnie-assurance-rows');
export const compagnieAssurancesCount = document.getElementById('compagnie-assurances-count');
export const compagnieAssuranceModal = document.getElementById('compagnie-assurance-modal');
export const compagnieAssuranceForm = document.getElementById('compagnie-assurance-form');
export const compagnieAssuranceFormTitle = document.getElementById('compagnie-assurance-form-title');
export const compagnieAssuranceFormSubmit = document.getElementById('compagnie-assurance-form-submit');
export const openCompagnieAssuranceModalBtn = document.getElementById('open-compagnie-assurance-modal');
export const closeCompagnieAssuranceModalBtn = document.getElementById('close-compagnie-assurance-modal');
export const cancelCompagnieAssuranceFormBtn = document.getElementById('cancel-compagnie-assurance-form');
export const compagnieAssuranceSearchInput = document.getElementById('compagnie-assurance-search');
export const compagnieAssuranceStatutFilter = document.getElementById('compagnie-assurance-statut-filter');

// State for editing
state.compagnieAssurances = [];
state.compagnieAssuranceEditingId = null;
state.compagnieAssuranceSearch = '';
state.compagnieAssuranceStatutFilter = 'all';

export function setCompagnieAssuranceFormMode(mode, compagnie = null) {
    if (mode === 'edit' && compagnie) {
        state.compagnieAssuranceEditingId = compagnie.id;
        compagnieAssuranceFormTitle.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg> Modifier la compagnie`;
        compagnieAssuranceFormSubmit.textContent = 'Mettre à jour';
        compagnieAssuranceForm.code.value = compagnie.code || '';
        compagnieAssuranceForm.libelle.value = compagnie.libelle || '';
        compagnieAssuranceForm.actif.value = compagnie.actif ? '1' : '0';
    } else {
        state.compagnieAssuranceEditingId = null;
        compagnieAssuranceForm.reset();
        compagnieAssuranceFormTitle.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" x2="12" y1="5" y2="19"/><line x1="5" x2="19" y1="12" y2="12"/></svg> Nouvelle compagnie`;
        compagnieAssuranceFormSubmit.textContent = 'Enregistrer';
        compagnieAssuranceForm.actif.value = '1';
    }
}

export function openCompagnieAssuranceModal(mode, compagnie = null) {
    setCompagnieAssuranceFormMode(mode, compagnie);
    compagnieAssuranceModal.classList.remove('hidden');
}

export function closeCompagnieAssuranceModal() {
    compagnieAssuranceModal.classList.add('hidden');
    setCompagnieAssuranceFormMode('create');
}

function filteredCompagnieAssurances() {
    const search = (state.compagnieAssuranceSearch || '').trim().toLowerCase();
    const statut = state.compagnieAssuranceStatutFilter || 'all';
    return state.compagnieAssurances.filter(c => {
        const matchesSearch = !search || [c.code, c.libelle]
            .filter(Boolean)
            .some(value => String(value).toLowerCase().includes(search));
        const matchesStatut = statut === 'all' ||
            (statut === '1' && c.actif) ||
            (statut === '0' && !c.actif);
        return matchesSearch && matchesStatut;
    });
}

export function renderCompagnieAssuranceRows() {
    const items = filteredCompagnieAssurances();
    const rows = items.map(c => `
        <tr data-id="${c.id}">
            <td><span class="code-badge">${c.code || '-'}</span></td>
            <td>${c.libelle || '-'}</td>
            <td><span class="badge ${c.actif ? 'disponible' : 'interdit'}">${c.actif ? 'Actif' : 'Inactif'}</span></td>
            <td class="row-actions">
                <button class="action-btn edit" data-action="edit" type="button" title="Modifier">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                </button>
                <button class="action-btn delete" data-action="delete" type="button" title="Supprimer">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M3 6h18"/>
                        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
                        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                    </svg>
                </button>
            </td>
        </tr>
    `).join('');
    compagnieAssuranceTableBody.innerHTML = rows || '<tr><td colspan="4" class="muted" style="text-align:center;padding:var(--space-6);">Aucune compagnie d\'assurance enregistrée.</td></tr>';

    // Update count badge
    const countEl = document.querySelector('#compagnie-assurances-count .count');
    if (countEl) {
        countEl.textContent = items.length;
    }
}

export async function loadCompagnieAssurances() {
    try {
        ensureAuth();
        const res = await axios.get('/api/compagnie-assurances');
        const list = res.data.data || res.data;
        state.compagnieAssurances = Array.isArray(list) ? list : [];
        renderCompagnieAssuranceRows();
        document.dispatchEvent(new CustomEvent('data:compagnieAssurances:updated'));
    } catch (err) {
        console.error('Error loading compagnies assurance:', err);
        state.compagnieAssurances = [];
    }
}

export async function handleDeleteCompagnieAssurance(id) {
    ensureAuth();
    const compagnie = state.compagnieAssurances.find(c => c.id === Number(id));
    const confirmed = await showConfirm({
        title: 'Supprimer la compagnie ?',
        message: `Êtes-vous sûr de vouloir supprimer la compagnie <strong>${compagnie?.libelle || compagnie?.code || ''}</strong> ?`,
        confirmText: 'Supprimer',
        cancelText: 'Annuler',
        type: 'danger'
    });
    if (!confirmed) return;
    try {
        await axios.delete(`/api/compagnie-assurances/${id}`);
        await loadCompagnieAssurances();
        showToast('Compagnie supprimée avec succès.', 'success', { title: 'Suppression effectuée' });
    } catch (err) {
        showToast(extractErrorMessage(err), 'error', { title: 'Échec de la suppression' });
    }
}

// ============================================================================
// Event Listeners
// ============================================================================

export function initializeCompagnieAssuranceEvents() {
    // Move modal to body to prevent clipping issues
    if (compagnieAssuranceModal && compagnieAssuranceModal.parentElement !== document.body) {
        document.body.appendChild(compagnieAssuranceModal);
    }

    // Search & filter events
    compagnieAssuranceSearchInput?.addEventListener('input', (e) => {
        state.compagnieAssuranceSearch = e.target.value;
        renderCompagnieAssuranceRows();
    });

    compagnieAssuranceStatutFilter?.addEventListener('change', (e) => {
        state.compagnieAssuranceStatutFilter = e.target.value;
        renderCompagnieAssuranceRows();
    });

    compagnieAssuranceForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        ensureAuth();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());
        data.actif = data.actif === '1';

        const isEdit = Boolean(state.compagnieAssuranceEditingId);
        const url = isEdit ? `/api/compagnie-assurances/${state.compagnieAssuranceEditingId}` : '/api/compagnie-assurances';
        const method = isEdit ? 'put' : 'post';

        try {
            await axios[method](url, data);
            closeCompagnieAssuranceModal();
            await loadCompagnieAssurances();
            showToast(isEdit ? 'Compagnie mise à jour.' : 'Compagnie créée.', 'success', { title: isEdit ? 'Mise à jour' : 'Création' });
        } catch (err) {
            showToast(extractErrorMessage(err), 'error', { title: 'Erreur' });
        }
    });

    openCompagnieAssuranceModalBtn?.addEventListener('click', () => openCompagnieAssuranceModal('create'));
    closeCompagnieAssuranceModalBtn?.addEventListener('click', closeCompagnieAssuranceModal);
    cancelCompagnieAssuranceFormBtn?.addEventListener('click', closeCompagnieAssuranceModal);

    compagnieAssuranceTableBody?.addEventListener('click', async (e) => {
        const row = e.target.closest('tr[data-id]');
        if (!row) return;
        const id = row.dataset.id;
        const btn = e.target.closest('[data-action]');
        const action = btn?.dataset.action;

        if (action === 'edit') {
            e.stopPropagation();
            const compagnie = state.compagnieAssurances.find(c => c.id === Number(id));
            if (compagnie) openCompagnieAssuranceModal('edit', compagnie);
            return;
        }
        if (action === 'delete') {
            e.stopPropagation();
            await handleDeleteCompagnieAssurance(id);
            return;
        }
    });

    // Close modal on backdrop click
    compagnieAssuranceModal?.querySelector('.modal-backdrop')?.addEventListener('click', closeCompagnieAssuranceModal);
}

/**
 * Get the list of active compagnies for dropdown
 */
export async function getCompagnieAssurancesList() {
    ensureAuth();
    const res = await axios.get('/api/compagnie-assurances/list');
    return res.data || [];
}
