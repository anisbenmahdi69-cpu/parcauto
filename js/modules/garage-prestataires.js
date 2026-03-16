// ============================================================================
// Garage / Prestataire Management
// ============================================================================
// Handles CRUD for garages used in intervention (entretien & réparation) forms

import { state, showToast, showConfirm, extractErrorMessage } from './state.js';
import { ensureAuth } from './auth.js';

// DOM Elements
const garagePrestataireTableBody = document.getElementById('garage-prestataire-rows');
const garagePrestatairesCount = document.getElementById('garage-prestataires-count');
const garagePrestataireModal = document.getElementById('garage-prestataire-modal');
const garagePrestataireForm = document.getElementById('garage-prestataire-form');
const garagePrestataireFormTitle = document.getElementById('garage-prestataire-form-title');
const garagePrestataireFormSubmit = document.getElementById('garage-prestataire-form-submit');
const openGaragePrestataireModalBtn = document.getElementById('open-garage-prestataire-modal');
const closeGaragePrestataireModalBtn = document.getElementById('close-garage-prestataire-modal');
const cancelGaragePrestataireFormBtn = document.getElementById('cancel-garage-prestataire-form');
const garagePrestataireSearchInput = document.getElementById('garage-prestataire-search');
const garagePrestataireStatutFilter = document.getElementById('garage-prestataire-statut-filter');

// State
state.garagePrestataires = [];
state.garagePrestataireEditingId = null;
state.garagePrestataireSearch = '';
state.garagePrestataireStatutFilter = 'all';

function setFormMode(mode, item = null) {
    if (mode === 'edit' && item) {
        state.garagePrestataireEditingId = item.id;
        garagePrestataireFormTitle.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg> Modifier le prestataire`;
        garagePrestataireFormSubmit.textContent = 'Mettre à jour';
        garagePrestataireForm.code.value = item.code || '';
        garagePrestataireForm.libelle.value = item.libelle || '';
        garagePrestataireForm.adresse.value = item.adresse || '';
        garagePrestataireForm.telephone.value = item.telephone || '';
        garagePrestataireForm.actif.value = item.actif ? '1' : '0';
    } else {
        state.garagePrestataireEditingId = null;
        garagePrestataireForm.reset();
        garagePrestataireFormTitle.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" x2="12" y1="5" y2="19"/><line x1="5" x2="19" y1="12" y2="12"/></svg> Nouveau prestataire`;
        garagePrestataireFormSubmit.textContent = 'Enregistrer';
        garagePrestataireForm.actif.value = '1';
    }
}

function openModal(mode, item = null) {
    setFormMode(mode, item);
    garagePrestataireModal.classList.remove('hidden');
}

function closeModal() {
    garagePrestataireModal.classList.add('hidden');
    setFormMode('create');
}

function filteredItems() {
    const search = (state.garagePrestataireSearch || '').trim().toLowerCase();
    const statut = state.garagePrestataireStatutFilter || 'all';
    return state.garagePrestataires.filter(c => {
        const matchesSearch = !search || [c.code, c.libelle, c.adresse]
            .filter(Boolean)
            .some(value => String(value).toLowerCase().includes(search));
        const matchesStatut = statut === 'all' ||
            (statut === '1' && c.actif) ||
            (statut === '0' && !c.actif);
        return matchesSearch && matchesStatut;
    });
}

function renderRows() {
    const items = filteredItems();
    if (items.length === 0) {
        garagePrestataireTableBody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem;color:#8891a5;">Aucun prestataire n'est enregistré</td></tr>`;
        const countEl = document.querySelector('#garage-prestataires-count .count');
        if (countEl) countEl.textContent = 0;
        return;
    }
    const rows = items.map(c => `
        <tr data-id="${c.id}">
            <td><span class="code-badge">${c.code || '-'}</span></td>
            <td>${c.libelle || '-'}</td>
            <td class="text-muted">${c.adresse || '-'}</td>
            <td>${c.telephone || '-'}</td>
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
    garagePrestataireTableBody.innerHTML = rows;

    const countEl = document.querySelector('#garage-prestataires-count .count');
    if (countEl) countEl.textContent = items.length;
}

export async function loadGaragePrestataires() {
    try {
        ensureAuth();
        const res = await axios.get('/api/garage-prestataires');
        const list = res.data.data || res.data;
        state.garagePrestataires = Array.isArray(list) ? list : [];
        renderRows();
        document.dispatchEvent(new CustomEvent('data:garagePrestataires:updated'));
    } catch (err) {
        console.error('Error loading garage prestataires:', err);
        state.garagePrestataires = [];
    }
}

async function handleDelete(id) {
    ensureAuth();
    const item = state.garagePrestataires.find(c => c.id === Number(id));
    const confirmed = await showConfirm({
        title: 'Supprimer le prestataire ?',
        message: `Êtes-vous sûr de vouloir supprimer <strong>${item?.libelle || item?.code || ''}</strong> ?`,
        confirmText: 'Supprimer',
        cancelText: 'Annuler',
        type: 'danger'
    });
    if (!confirmed) return;
    try {
        await axios.delete(`/api/garage-prestataires/${id}`);
        await loadGaragePrestataires();
        showToast('Prestataire supprimé avec succès.', 'success', { title: 'Suppression effectuée' });
    } catch (err) {
        showToast(extractErrorMessage(err), 'error', { title: 'Échec de la suppression' });
    }
}

// ============================================================================
// Event Listeners
// ============================================================================

export function initializeGaragePrestataireEvents() {
    if (garagePrestataireModal && garagePrestataireModal.parentElement !== document.body) {
        document.body.appendChild(garagePrestataireModal);
    }

    garagePrestataireSearchInput?.addEventListener('input', (e) => {
        state.garagePrestataireSearch = e.target.value;
        renderRows();
    });

    garagePrestataireStatutFilter?.addEventListener('change', (e) => {
        state.garagePrestataireStatutFilter = e.target.value;
        renderRows();
    });

    garagePrestataireForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        ensureAuth();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());
        data.actif = data.actif === '1';

        const isEdit = Boolean(state.garagePrestataireEditingId);
        const url = isEdit ? `/api/garage-prestataires/${state.garagePrestataireEditingId}` : '/api/garage-prestataires';
        const method = isEdit ? 'put' : 'post';

        try {
            await axios[method](url, data);
            closeModal();
            await loadGaragePrestataires();
            showToast(isEdit ? 'Prestataire mis à jour.' : 'Prestataire créé.', 'success', { title: isEdit ? 'Mise à jour' : 'Création' });
        } catch (err) {
            showToast(extractErrorMessage(err), 'error', { title: 'Erreur' });
        }
    });

    openGaragePrestataireModalBtn?.addEventListener('click', () => openModal('create'));
    closeGaragePrestataireModalBtn?.addEventListener('click', closeModal);
    cancelGaragePrestataireFormBtn?.addEventListener('click', closeModal);

    garagePrestataireTableBody?.addEventListener('click', async (e) => {
        const row = e.target.closest('tr[data-id]');
        if (!row) return;
        const id = row.dataset.id;
        const btn = e.target.closest('[data-action]');
        const action = btn?.dataset.action;

        if (action === 'edit') {
            e.stopPropagation();
            const item = state.garagePrestataires.find(c => c.id === Number(id));
            if (item) openModal('edit', item);
            return;
        }
        if (action === 'delete') {
            e.stopPropagation();
            await handleDelete(id);
            return;
        }
    });

    garagePrestataireModal?.querySelector('.modal-backdrop')?.addEventListener('click', closeModal);
}

/**
 * Get the list of active garages for dropdown
 */
export async function getGaragePrestatairesList() {
    ensureAuth();
    const res = await axios.get('/api/garage-prestataires/list');
    return res.data || [];
}
