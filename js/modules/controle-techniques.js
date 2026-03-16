// ============================================================================
// Contrôle Technique (Garages / Partenaires) Management
// ============================================================================
// Handles CRUD for garages used in sinistre reparation forms

import { state, showToast, showConfirm, extractErrorMessage } from './state.js';
import { ensureAuth } from './auth.js';

// DOM Elements
const controleTechniqueTableBody = document.getElementById('controle-technique-rows');
const controleTechniquesCount = document.getElementById('controle-techniques-count');
const controleTechniqueModal = document.getElementById('controle-technique-modal');
const controleTechniqueForm = document.getElementById('controle-technique-form');
const controleTechniqueFormTitle = document.getElementById('controle-technique-form-title');
const controleTechniqueFormSubmit = document.getElementById('controle-technique-form-submit');
const openControleTechniqueModalBtn = document.getElementById('open-controle-technique-modal');
const closeControleTechniqueModalBtn = document.getElementById('close-controle-technique-modal');
const cancelControleTechniqueFormBtn = document.getElementById('cancel-controle-technique-form');
const controleTechniqueSearchInput = document.getElementById('controle-technique-search');
const controleTechniqueStatutFilter = document.getElementById('controle-technique-statut-filter');

// State
state.controleTechniques = [];
state.controleTechniqueEditingId = null;
state.controleTechniqueSearch = '';
state.controleTechniqueStatutFilter = 'all';

function setFormMode(mode, item = null) {
    if (mode === 'edit' && item) {
        state.controleTechniqueEditingId = item.id;
        controleTechniqueFormTitle.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg> Modifier le garage`;
        controleTechniqueFormSubmit.textContent = 'Mettre à jour';
        controleTechniqueForm.code.value = item.code || '';
        controleTechniqueForm.libelle.value = item.libelle || '';
        controleTechniqueForm.adresse.value = item.adresse || '';
        controleTechniqueForm.telephone.value = item.telephone || '';
        controleTechniqueForm.actif.value = item.actif ? '1' : '0';
    } else {
        state.controleTechniqueEditingId = null;
        controleTechniqueForm.reset();
        controleTechniqueFormTitle.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" x2="12" y1="5" y2="19"/><line x1="5" x2="19" y1="12" y2="12"/></svg> Nouveau garage`;
        controleTechniqueFormSubmit.textContent = 'Enregistrer';
        controleTechniqueForm.actif.value = '1';
    }
}

function openModal(mode, item = null) {
    setFormMode(mode, item);
    controleTechniqueModal.classList.remove('hidden');
}

function closeModal() {
    controleTechniqueModal.classList.add('hidden');
    setFormMode('create');
}

function filteredItems() {
    const search = (state.controleTechniqueSearch || '').trim().toLowerCase();
    const statut = state.controleTechniqueStatutFilter || 'all';
    return state.controleTechniques.filter(c => {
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
        controleTechniqueTableBody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem;color:#8891a5;">Aucun contrôle n'est enregistré</td></tr>`;
        const countEl = document.querySelector('#controle-techniques-count .count');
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
    controleTechniqueTableBody.innerHTML = rows;

    const countEl = document.querySelector('#controle-techniques-count .count');
    if (countEl) countEl.textContent = items.length;
}

export async function loadControleTechniques() {
    try {
        ensureAuth();
        const res = await axios.get('/api/controle-techniques');
        const list = res.data.data || res.data;
        state.controleTechniques = Array.isArray(list) ? list : [];
        renderRows();
        document.dispatchEvent(new CustomEvent('data:controleTechniques:updated'));
    } catch (err) {
        console.error('Error loading controle techniques:', err);
        state.controleTechniques = [];
    }
}

async function handleDelete(id) {
    ensureAuth();
    const item = state.controleTechniques.find(c => c.id === Number(id));
    const confirmed = await showConfirm({
        title: 'Supprimer le garage ?',
        message: `Êtes-vous sûr de vouloir supprimer <strong>${item?.libelle || item?.code || ''}</strong> ?`,
        confirmText: 'Supprimer',
        cancelText: 'Annuler',
        type: 'danger'
    });
    if (!confirmed) return;
    try {
        await axios.delete(`/api/controle-techniques/${id}`);
        await loadControleTechniques();
        showToast('Garage supprimé avec succès.', 'success', { title: 'Suppression effectuée' });
    } catch (err) {
        showToast(extractErrorMessage(err), 'error', { title: 'Échec de la suppression' });
    }
}

// ============================================================================
// Event Listeners
// ============================================================================

export function initializeControleTechniqueEvents() {
    if (controleTechniqueModal && controleTechniqueModal.parentElement !== document.body) {
        document.body.appendChild(controleTechniqueModal);
    }

    controleTechniqueSearchInput?.addEventListener('input', (e) => {
        state.controleTechniqueSearch = e.target.value;
        renderRows();
    });

    controleTechniqueStatutFilter?.addEventListener('change', (e) => {
        state.controleTechniqueStatutFilter = e.target.value;
        renderRows();
    });

    controleTechniqueForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        ensureAuth();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());
        data.actif = data.actif === '1';

        const isEdit = Boolean(state.controleTechniqueEditingId);
        const url = isEdit ? `/api/controle-techniques/${state.controleTechniqueEditingId}` : '/api/controle-techniques';
        const method = isEdit ? 'put' : 'post';

        try {
            await axios[method](url, data);
            closeModal();
            await loadControleTechniques();
            showToast(isEdit ? 'Garage mis à jour.' : 'Garage créé.', 'success', { title: isEdit ? 'Mise à jour' : 'Création' });
        } catch (err) {
            showToast(extractErrorMessage(err), 'error', { title: 'Erreur' });
        }
    });

    openControleTechniqueModalBtn?.addEventListener('click', () => openModal('create'));
    closeControleTechniqueModalBtn?.addEventListener('click', closeModal);
    cancelControleTechniqueFormBtn?.addEventListener('click', closeModal);

    controleTechniqueTableBody?.addEventListener('click', async (e) => {
        const row = e.target.closest('tr[data-id]');
        if (!row) return;
        const id = row.dataset.id;
        const btn = e.target.closest('[data-action]');
        const action = btn?.dataset.action;

        if (action === 'edit') {
            e.stopPropagation();
            const item = state.controleTechniques.find(c => c.id === Number(id));
            if (item) openModal('edit', item);
            return;
        }
        if (action === 'delete') {
            e.stopPropagation();
            await handleDelete(id);
            return;
        }
    });

    controleTechniqueModal?.querySelector('.modal-backdrop')?.addEventListener('click', closeModal);
}

/**
 * Get the list of active garages for dropdown
 */
export async function getControleTechniquesList() {
    ensureAuth();
    const res = await axios.get('/api/controle-techniques/list');
    return res.data || [];
}
