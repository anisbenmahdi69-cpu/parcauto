// ============================================================================
// Services Management
// ============================================================================
// Handles service CRUD operations for vehicle assignment

import { state, showToast, showConfirm, extractErrorMessage } from './state.js';
import { ensureAuth } from './auth.js';

// DOM Elements
export const serviceTableBody = document.getElementById('service-rows');
export const servicesCount = document.getElementById('services-count');
export const serviceModal = document.getElementById('service-modal');
export const serviceDetailModal = document.getElementById('service-detail-modal');
export const serviceForm = document.getElementById('service-form');
export const serviceFormTitle = document.getElementById('service-form-title');
export const serviceFormSubmit = document.getElementById('service-form-submit');
export const openServiceModalBtn = document.getElementById('open-service-modal');
export const closeServiceModalBtn = document.getElementById('close-service-modal');
export const closeServiceDetailModalBtn = document.getElementById('close-service-detail-modal');
export const cancelServiceFormBtn = document.getElementById('cancel-service-form');
export const serviceSearchInput = document.getElementById('service-search');
export const serviceStatutFilter = document.getElementById('service-statut-filter');

// Detail modal elements
export const serviceDetailCode = document.getElementById('service-detail-code');
export const serviceDetailLibelleText = document.getElementById('service-detail-libelle-text');
export const serviceDetailDescription = document.getElementById('service-detail-description');
export const serviceVehiculesList = document.getElementById('service-vehicules-list');

// State for editing
state.services = [];
state.serviceEditingId = null;
state.serviceSearch = '';
state.serviceStatutFilter = 'all';

export function setServiceFormMode(mode, service = null) {
    if (mode === 'edit' && service) {
        state.serviceEditingId = service.id;
        serviceFormTitle.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg> Modifier le service`;
        serviceFormSubmit.textContent = 'Mettre à jour';
        serviceForm.code.value = service.code || '';
        serviceForm.libelle.value = service.libelle || '';
        serviceForm.description.value = service.description || '';
        serviceForm.actif.value = service.actif ? '1' : '0';
    } else {
        state.serviceEditingId = null;
        serviceForm.reset();
        serviceFormTitle.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" x2="12" y1="5" y2="19"/><line x1="5" x2="19" y1="12" y2="12"/></svg> Nouveau service`;
        serviceFormSubmit.textContent = 'Enregistrer';
        serviceForm.actif.value = '1';
    }
}

export function openServiceModal(mode, service = null) {
    setServiceFormMode(mode, service);
    serviceModal.classList.remove('hidden');
}

export function closeServiceModal() {
    serviceModal.classList.add('hidden');
    setServiceFormMode('create');
}

export function openServiceDetailModal() {
    serviceDetailModal.classList.remove('hidden');
}

export function closeServiceDetailModal() {
    serviceDetailModal.classList.add('hidden');
}

export function renderServiceDetail(service) {
    serviceDetailCode.textContent = service.code || '-';
    serviceDetailLibelleText.textContent = service.libelle || '-';
    serviceDetailDescription.textContent = service.description || 'Aucune description.';
    
    // Render vehicules list
    if (service.vehicules && service.vehicules.length > 0) {
        serviceVehiculesList.innerHTML = service.vehicules.map(v => `
            <div class="vehicule-item">
                <span class="code-badge">${v.code || '-'}</span>
                <span class="plate-badge">${v.numero || '-'}</span>
                <span>${v.marque || ''} ${v.modele || ''}</span>
            </div>
        `).join('');
    } else {
        serviceVehiculesList.innerHTML = '<p class="muted-small">Aucun véhicule affecté à ce service.</p>';
    }
}

async function fetchService(id) {
    ensureAuth();
    const res = await axios.get(`/api/services/${id}`);
    return res.data;
}

export async function showServiceDetail(id) {
    try {
        const service = await fetchService(id);
        renderServiceDetail(service);
        openServiceDetailModal();
    } catch (err) {
        showToast(extractErrorMessage(err), 'error', { title: 'Erreur' });
    }
}

function filteredServices() {
    const search = (state.serviceSearch || '').trim().toLowerCase();
    const statut = state.serviceStatutFilter || 'all';
    return state.services.filter(s => {
        const matchesSearch = !search || [s.code, s.libelle]
            .filter(Boolean)
            .some(value => String(value).toLowerCase().includes(search));
        const matchesStatut = statut === 'all' || 
            (statut === '1' && s.actif) || 
            (statut === '0' && !s.actif);
        return matchesSearch && matchesStatut;
    });
}

export function renderServiceRows() {
    const servicesToRender = filteredServices();
    const rows = servicesToRender.map(s => `
        <tr data-id="${s.id}">
            <td><span class="code-badge">${s.code || '-'}</span></td>
            <td>${s.libelle || '-'}</td>
            <td class="text-muted">${s.description ? (s.description.length > 50 ? s.description.substring(0, 50) + '...' : s.description) : '-'}</td>
            <td><span class="badge ${s.actif ? 'disponible' : 'interdit'}">${s.actif ? 'Actif' : 'Inactif'}</span></td>
            <td class="row-actions">
                <button class="action-btn view" data-action="view" type="button" title="Voir">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                        <circle cx="12" cy="12" r="3"/>
                    </svg>
                </button>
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
    serviceTableBody.innerHTML = rows || '<tr><td colspan="5" class="muted" style="text-align:center;padding:var(--space-6);">Aucun service enregistré.</td></tr>';

    // Update count badge
    const countEl = document.querySelector('#services-count .count');
    if (countEl) {
        countEl.textContent = servicesToRender.length;
    }
}

export async function loadServices() {
    try {
        ensureAuth();
        const res = await axios.get('/api/services');
        const list = res.data.data || res.data;
        state.services = Array.isArray(list) ? list : [];
        renderServiceRows();
        document.dispatchEvent(new CustomEvent('data:services:updated'));
    } catch (err) {
        console.error('Error loading services:', err);
        state.services = [];
    }
}

export async function handleDeleteService(id) {
    ensureAuth();
    const service = state.services.find(s => s.id === Number(id));
    const confirmed = await showConfirm({
        title: 'Supprimer le service ?',
        message: `Êtes-vous sûr de vouloir supprimer le service <strong>${service?.libelle || service?.code || ''}</strong> ? Les véhicules affectés à ce service seront désaffectés.`,
        confirmText: 'Supprimer',
        cancelText: 'Annuler',
        type: 'danger'
    });
    if (!confirmed) return;
    try {
        await axios.delete(`/api/services/${id}`);
        await loadServices();
        showToast('Service supprimé avec succès.', 'success', { title: 'Suppression effectuée' });
    } catch (err) {
        showToast(extractErrorMessage(err), 'error', { title: 'Échec de la suppression' });
    }
}

// ============================================================================
// Event Listeners
// ============================================================================

export function initializeServiceEvents() {
    // Move modals to body to prevent clipping issues
    if (serviceModal && serviceModal.parentElement !== document.body) {
        document.body.appendChild(serviceModal);
    }
    if (serviceDetailModal && serviceDetailModal.parentElement !== document.body) {
        document.body.appendChild(serviceDetailModal);
    }

    // Search & filter events
    serviceSearchInput?.addEventListener('input', (e) => {
        state.serviceSearch = e.target.value;
        renderServiceRows();
    });

    serviceStatutFilter?.addEventListener('change', (e) => {
        state.serviceStatutFilter = e.target.value;
        renderServiceRows();
    });

    serviceForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        ensureAuth();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());
        data.actif = data.actif === '1';
        
        const isEdit = Boolean(state.serviceEditingId);
        const url = isEdit ? `/api/services/${state.serviceEditingId}` : '/api/services';
        const method = isEdit ? 'put' : 'post';

        try {
            await axios[method](url, data);
            closeServiceModal();
            await loadServices();
            showToast(isEdit ? 'Service mis à jour.' : 'Service créé.', 'success', { title: isEdit ? 'Mise à jour' : 'Création' });
        } catch (err) {
            showToast(extractErrorMessage(err), 'error', { title: 'Erreur' });
        }
    });

    openServiceModalBtn?.addEventListener('click', () => openServiceModal('create'));
    closeServiceModalBtn?.addEventListener('click', closeServiceModal);
    cancelServiceFormBtn?.addEventListener('click', closeServiceModal);
    closeServiceDetailModalBtn?.addEventListener('click', closeServiceDetailModal);

    serviceTableBody?.addEventListener('click', async (e) => {
        const row = e.target.closest('tr[data-id]');
        if (!row) return;
        const id = row.dataset.id;
        const btn = e.target.closest('[data-action]');
        const action = btn?.dataset.action;

        if (action === 'view') {
            e.stopPropagation();
            await showServiceDetail(id);
            return;
        }
        if (action === 'edit') {
            e.stopPropagation();
            const service = state.services.find(s => s.id === Number(id));
            if (service) openServiceModal('edit', service);
            return;
        }
        if (action === 'delete') {
            e.stopPropagation();
            await handleDeleteService(id);
            return;
        }
        // Click on row (not on action button) opens detail
        await showServiceDetail(id);
    });

    // Close modals on backdrop click
    serviceModal?.querySelector('.modal-backdrop')?.addEventListener('click', closeServiceModal);
    serviceDetailModal?.querySelector('.modal-backdrop')?.addEventListener('click', closeServiceDetailModal);
}

/**
 * Get the list of active services for dropdown
 */
export async function getServicesList() {
    ensureAuth();
    const res = await axios.get('/api/services/list');
    return res.data || [];
}
