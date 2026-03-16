// ============================================================================
// Dossiers Management (Tables section)
// ============================================================================
// Handles dossier CRUD operations and rendering

import { state, showToast, showConfirm, extractErrorMessage } from './state.js';
import { ensureAuth } from './auth.js';

// DOM Elements
const dossierTableBody = document.getElementById('dossier-rows');
const dossierModal = document.getElementById('dossier-modal');
const dossierForm = document.getElementById('dossier-form');
const dossierFormTitle = document.getElementById('dossier-form-title');
const dossierFormSubmit = document.getElementById('dossier-form-submit');
const openDossierModalBtn = document.getElementById('open-dossier-modal');
const closeDossierModalBtn = document.getElementById('close-dossier-modal');
const cancelDossierFormBtn = document.getElementById('cancel-dossier-form');

// State
state.dossiers = [];
state.dossierEditingId = null;

function setDossierFormMode(mode, dossier = null) {
    if (mode === 'edit' && dossier) {
        state.dossierEditingId = dossier.id;
        dossierFormTitle.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg> Modifier le dossier`;
        dossierFormSubmit.textContent = 'Mettre à jour';
        dossierForm.libelle.value = dossier.libelle || '';
        dossierForm.actif.value = dossier.actif ? '1' : '0';
    } else {
        state.dossierEditingId = null;
        dossierForm.reset();
        dossierFormTitle.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" x2="12" y1="5" y2="19"/><line x1="5" x2="19" y1="12" y2="12"/></svg> Nouveau dossier`;
        dossierFormSubmit.textContent = 'Enregistrer';
        dossierForm.actif.value = '1';
    }
}

function openDossierModal(mode, dossier = null) {
    setDossierFormMode(mode, dossier);
    dossierModal.classList.remove('hidden');
}

function closeDossierModal() {
    dossierModal.classList.add('hidden');
    setDossierFormMode('create');
}

function getFilteredDossiers() {
    let list = state.dossiers;
    const search = (document.getElementById('dossier-search')?.value || '').trim().toLowerCase();
    const statutFilter = document.getElementById('dossier-statut-filter')?.value || 'all';
    if (search) {
        list = list.filter(d => (d.libelle || '').toLowerCase().includes(search) || String(d.id).includes(search));
    }
    if (statutFilter !== 'all') {
        const isActif = statutFilter === '1';
        list = list.filter(d => Boolean(d.actif) === isActif);
    }
    return list;
}

export function renderDossierRows() {
    if (!dossierTableBody) return;
    const filtered = getFilteredDossiers();
    const rows = filtered.map(d => `
        <tr data-id="${d.id}">
            <td><span class="code-badge">${d.id}</span></td>
            <td>${d.libelle || '-'}</td>
            <td><span class="badge ${d.actif ? 'disponible' : 'interdit'}">${d.actif ? 'Actif' : 'Inactif'}</span></td>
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

    dossierTableBody.innerHTML = rows || '<tr><td colspan="4" class="muted" style="text-align:center;padding:var(--space-6);">Aucun dossier enregistré.</td></tr>';

    const countEl = document.querySelector('#dossiers-count .count');
    if (countEl) countEl.textContent = filtered.length;
}

export async function loadDossiers() {
    try {
        ensureAuth();
        const res = await axios.get('/api/dossiers');
        const list = res.data.data || res.data;
        state.dossiers = Array.isArray(list) ? list : [];
        renderDossierRows();
        document.dispatchEvent(new CustomEvent('data:dossiers:updated'));
    } catch (err) {
        console.error('Error loading dossiers:', err);
        state.dossiers = [];
    }
}

async function handleDeleteDossier(id) {
    ensureAuth();
    const dossier = state.dossiers.find(d => d.id === Number(id));
    const confirmed = await showConfirm({
        title: 'Supprimer le dossier ?',
        message: `Êtes-vous sûr de vouloir supprimer le dossier <strong>${dossier?.libelle || ''}</strong> ? Cette action est irréversible.`,
        confirmText: 'Supprimer',
        cancelText: 'Annuler',
        type: 'danger'
    });
    if (!confirmed) return;
    try {
        await axios.delete(`/api/dossiers/${id}`);
        await loadDossiers();
        showToast('Dossier supprimé avec succès.', 'success', { title: 'Suppression effectuée' });
    } catch (err) {
        showToast(extractErrorMessage(err), 'error', { title: 'Échec de la suppression' });
    }
}

// ============================================================================
// Event Listeners
// ============================================================================

export function initializeDossierEvents() {
    // Move modal to body
    if (dossierModal) document.body.appendChild(dossierModal);

    dossierForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        ensureAuth();
        const payload = Object.fromEntries(new FormData(e.target).entries());
        const isEdit = Boolean(state.dossierEditingId);
        try {
            if (isEdit) {
                await axios.put(`/api/dossiers/${state.dossierEditingId}`, payload);
            } else {
                await axios.post('/api/dossiers', payload);
            }
            closeDossierModal();
            await loadDossiers();
            showToast(isEdit ? 'Dossier mis à jour.' : 'Dossier créé avec succès.', 'success', { title: isEdit ? 'Modification effectuée' : 'Création effectuée' });
        } catch (err) {
            showToast(extractErrorMessage(err), 'error', { title: 'Échec de l\'enregistrement' });
        }
    });

    dossierTableBody.addEventListener('click', async (e) => {
        const row = e.target.closest('tr[data-id]');
        if (!row) return;
        const id = row.dataset.id;
        const actionBtn = e.target.closest('[data-action]');
        if (!actionBtn) return;
        const action = actionBtn.dataset.action;
        if (action === 'edit') {
            e.stopPropagation();
            const dossier = state.dossiers.find(d => d.id === Number(id));
            openDossierModal('edit', dossier);
            return;
        }
        if (action === 'delete') {
            e.stopPropagation();
            await handleDeleteDossier(id);
        }
    });

    openDossierModalBtn.addEventListener('click', () => openDossierModal('create'));
    closeDossierModalBtn.addEventListener('click', closeDossierModal);
    cancelDossierFormBtn.addEventListener('click', closeDossierModal);
    dossierModal.addEventListener('click', (e) => {
        if (e.target.dataset.close === 'dossier-modal') closeDossierModal();
    });

    // Search & filter
    const dossierSearch = document.getElementById('dossier-search');
    const dossierStatutFilter = document.getElementById('dossier-statut-filter');
    if (dossierSearch) dossierSearch.addEventListener('input', () => renderDossierRows());
    if (dossierStatutFilter) dossierStatutFilter.addEventListener('change', () => renderDossierRows());
}
