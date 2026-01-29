/**
 * PC Component Inventory - Client Application
 * Frontend for server version with Google Auth
 */

// ============================================
// Constants and Configuration
// ============================================

const API_BASE = '/api';
const AUTH_BASE = '/auth';

// Component type definitions with icons and specific fields
const COMPONENT_TYPES = {
    'motherboard': {
        name: 'Základní deska',
        icon: '🔲',
        maxCount: 1,
        specs: [
            { key: 'socket', label: 'Socket', type: 'text' },
            { key: 'formFactor', label: 'Form Factor', type: 'select', options: ['ATX', 'Micro-ATX', 'Mini-ITX', 'E-ATX'] }
        ]
    },
    'cpu': {
        name: 'CPU',
        icon: '💻',
        maxCount: 1,
        specs: [
            { key: 'cores', label: 'Počet jader', type: 'number' },
            { key: 'frequency', label: 'Frekvence', type: 'text', placeholder: 'např. 5.7 GHz' }
        ]
    },
    'cpu-cooler': {
        name: 'Chladič CPU',
        icon: '❄️',
        maxCount: 1,
        specs: [
            { key: 'coolerType', label: 'Typ', type: 'select', options: ['Air', 'AIO'] }
        ]
    },
    'ram': {
        name: 'RAM',
        icon: '🧠',
        maxCount: null,
        specs: [
            { key: 'capacity', label: 'Kapacita', type: 'text', placeholder: 'např. 32GB' },
            { key: 'speed', label: 'Rychlost', type: 'text', placeholder: 'např. 6000MHz' },
            { key: 'count', label: 'Počet kusů', type: 'number' }
        ]
    },
    'gpu': {
        name: 'GPU',
        icon: '🎮',
        maxCount: null,
        specs: [
            { key: 'vram', label: 'VRAM', type: 'text', placeholder: 'např. 16GB' }
        ]
    },
    'storage': {
        name: 'SSD/HDD',
        icon: '💾',
        maxCount: null,
        specs: [
            { key: 'capacity', label: 'Kapacita', type: 'text', placeholder: 'např. 1TB' },
            { key: 'storageType', label: 'Typ', type: 'select', options: ['NVMe', 'SATA SSD', 'HDD'] }
        ]
    },
    'psu': {
        name: 'Zdroj (PSU)',
        icon: '🔌',
        maxCount: 1,
        specs: [
            { key: 'wattage', label: 'Wattáž', type: 'number', placeholder: 'např. 850' },
            { key: 'certification', label: 'Certifikace', type: 'select', options: ['80+ Bronze', '80+ Silver', '80+ Gold', '80+ Platinum', '80+ Titanium', 'Bez certifikace'] }
        ]
    },
    'case': {
        name: 'Skříň',
        icon: '📦',
        maxCount: 1,
        specs: [
            { key: 'caseFormFactor', label: 'Form Factor', type: 'select', options: ['Full Tower', 'Mid Tower', 'Mini Tower', 'SFF'] }
        ]
    },
    'monitor': {
        name: 'Monitor',
        icon: '🖥️',
        maxCount: null,
        specs: [
            { key: 'resolution', label: 'Rozlišení', type: 'text', placeholder: 'např. 3840x2160' },
            { key: 'size', label: 'Velikost', type: 'text', placeholder: 'např. 27"' },
            { key: 'refreshRate', label: 'Refresh Rate', type: 'text', placeholder: 'např. 144Hz' }
        ]
    },
    'keyboard': {
        name: 'Klávesnice',
        icon: '⌨️',
        maxCount: null,
        specs: [
            { key: 'keyboardType', label: 'Typ', type: 'select', options: ['Mechanická', 'Membránová', 'Optická'] },
            { key: 'layout', label: 'Layout', type: 'select', options: ['CZ', 'US', 'UK', 'DE', 'Jiný'] }
        ]
    },
    'mouse': {
        name: 'Myš',
        icon: '🖱️',
        maxCount: null,
        specs: []
    },
    'audio': {
        name: 'Reproduktory/Sluchátka',
        icon: '🎧',
        maxCount: null,
        specs: [
            { key: 'audioType', label: 'Typ', type: 'select', options: ['Sluchátka', 'Reproduktory', 'Soundbar', 'Jiné'] }
        ]
    },
    'pcie': {
        name: 'PCIe karta',
        icon: '🔧',
        maxCount: null,
        specs: [
            { key: 'pcieType', label: 'Typ', type: 'select', options: ['Síťová', 'Zvuková', 'USB rozšíření', 'Capture card', 'Jiná'] }
        ]
    },
    'usb-dongle': {
        name: 'USB dongle',
        icon: '📡',
        maxCount: null,
        specs: [
            { key: 'purpose', label: 'Účel', type: 'text', placeholder: 'např. WiFi, Bluetooth' }
        ]
    },
    'mini-pc': {
        name: 'Mini PC / NUC',
        icon: '🖳',
        maxCount: null,
        specs: [
            { key: 'cpu', label: 'CPU', type: 'text', placeholder: 'např. Intel N100, i5-1340P' },
            { key: 'ram', label: 'RAM', type: 'text', placeholder: 'např. 16GB DDR4' },
            { key: 'storage', label: 'Úložiště', type: 'text', placeholder: 'např. 512GB NVMe' },
            { key: 'os', label: 'Operační systém', type: 'text', placeholder: 'např. Windows 11, Proxmox' }
        ]
    },
    'other': {
        name: 'Ostatní',
        icon: '📎',
        maxCount: null,
        specs: []
    }
};

// ============================================
// State Management
// ============================================

let state = {
    user: null,
    computers: [],
    currentPcId: null,
    currentPc: null,
    editingComponentId: null,
    editingPcId: null,
    movingComponentId: null,
    theme: localStorage.getItem('theme') || 'dark'
};

// ============================================
// API Functions
// ============================================

async function api(endpoint, options = {}) {
    showLoading();
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            credentials: 'include'
        });

        if (response.status === 401) {
            // Not authenticated
            showLoginScreen();
            throw new Error('Not authenticated');
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'API Error');
        }

        return data;
    } finally {
        hideLoading();
    }
}

async function checkAuth() {
    try {
        const response = await fetch(`${AUTH_BASE}/user`, {
            credentials: 'include'
        });
        const data = await response.json();

        if (data.authenticated) {
            state.user = data.user;
            showApp();
            await loadComputers();
        } else {
            showLoginScreen();
        }
    } catch (err) {
        console.error('Auth check failed:', err);
        showLoginScreen();
    }
}

async function logout() {
    try {
        await fetch(`${AUTH_BASE}/logout`, {
            method: 'POST',
            credentials: 'include'
        });
    } catch (err) {
        console.error('Logout error:', err);
    }
    state.user = null;
    state.computers = [];
    showLoginScreen();
}

// ============================================
// Data Operations
// ============================================

async function loadComputers() {
    try {
        state.computers = await api('/computers');
        renderPcList();
    } catch (err) {
        console.error('Failed to load computers:', err);
    }
}

async function createComputer(data) {
    const computer = await api('/computers', {
        method: 'POST',
        body: JSON.stringify(data)
    });
    state.computers.unshift(computer);
    renderPcList();
    return computer;
}

async function updateComputer(id, data) {
    const computer = await api(`/computers/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
    });
    const index = state.computers.findIndex(c => c._id === id);
    if (index !== -1) {
        state.computers[index] = computer;
    }
    renderPcList();
    if (state.currentPcId === id) {
        state.currentPc = computer;
        renderPcDetail();
    }
    return computer;
}

async function deleteComputer(id) {
    await api(`/computers/${id}`, { method: 'DELETE' });
    state.computers = state.computers.filter(c => c._id !== id);
    renderPcList();
    showListView();
}

async function duplicateComputer(id) {
    const computer = await api(`/computers/${id}/duplicate`, { method: 'POST' });
    state.computers.unshift(computer);
    renderPcList();
    showDetailView(computer._id);
}

async function addComponent(pcId, data) {
    const component = await api(`/computers/${pcId}/components`, {
        method: 'POST',
        body: JSON.stringify(data)
    });
    await loadComputerDetail(pcId);
    return component;
}

async function updateComponent(pcId, componentId, data) {
    await api(`/computers/${pcId}/components/${componentId}`, {
        method: 'PUT',
        body: JSON.stringify(data)
    });
    await loadComputerDetail(pcId);
}

async function deleteComponent(pcId, componentId) {
    await api(`/computers/${pcId}/components/${componentId}`, { method: 'DELETE' });
    await loadComputerDetail(pcId);
}

async function moveComponent(sourcePcId, componentId, targetPcId) {
    await api(`/computers/${sourcePcId}/components/${componentId}/move`, {
        method: 'POST',
        body: JSON.stringify({ targetComputerId: targetPcId })
    });
    await loadComputers();
    await loadComputerDetail(sourcePcId);
}

async function loadComputerDetail(id) {
    state.currentPc = await api(`/computers/${id}`);
    // Update in list too
    const index = state.computers.findIndex(c => c._id === id);
    if (index !== -1) {
        state.computers[index] = state.currentPc;
    }
    renderPcDetail();
}

// ============================================
// Sharing Functions
// ============================================

async function shareComputer(pcId, email, permission) {
    return await api(`/computers/${pcId}/share`, {
        method: 'POST',
        body: JSON.stringify({ email, permission })
    });
}

async function removeShare(pcId, userId) {
    return await api(`/computers/${pcId}/share/${userId}`, { method: 'DELETE' });
}

async function createPublicLink(pcId) {
    return await api(`/computers/${pcId}/public-link`, { method: 'POST' });
}

async function removePublicLink(pcId) {
    return await api(`/computers/${pcId}/public-link`, { method: 'DELETE' });
}

// ============================================
// Utility Functions
// ============================================

function formatPrice(price) {
    if (!price && price !== 0) return '-';
    return new Intl.NumberFormat('cs-CZ', {
        style: 'currency',
        currency: 'CZK',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(price);
}

function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('cs-CZ');
}

function calculateTotalPrice(components) {
    return (components || []).reduce((sum, comp) => sum + (comp.price || 0), 0);
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function getSpecs(component) {
    if (!component.specs) return {};
    // Handle both Map-like objects and plain objects
    if (component.specs instanceof Map) {
        return Object.fromEntries(component.specs);
    }
    if (typeof component.specs.toJSON === 'function') {
        return component.specs.toJSON();
    }
    return component.specs;
}

// ============================================
// UI Functions
// ============================================

function showLoading() {
    document.getElementById('loading-overlay').classList.remove('hidden');
}

function hideLoading() {
    document.getElementById('loading-overlay').classList.add('hidden');
}

function showLoginScreen() {
    document.getElementById('login-screen').classList.remove('hidden');
    document.getElementById('app').classList.add('hidden');
}

function showApp() {
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');

    // Update user info
    if (state.user) {
        document.getElementById('user-name').textContent = state.user.displayName;
        document.getElementById('user-avatar').src = state.user.profilePhoto || '';
    }
}

function showListView() {
    document.getElementById('pc-list-view').classList.add('active');
    document.getElementById('pc-detail-view').classList.remove('active');
    state.currentPcId = null;
    state.currentPc = null;
}

function showDetailView(pcId) {
    document.getElementById('pc-list-view').classList.remove('active');
    document.getElementById('pc-detail-view').classList.add('active');
    state.currentPcId = pcId;
    loadComputerDetail(pcId);
}

// ============================================
// Theme Management
// ============================================

function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const themeBtn = document.querySelector('#theme-toggle .icon');
    if (themeBtn) {
        themeBtn.textContent = state.theme === 'dark' ? '🌙' : '☀️';
    }
}

function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', state.theme);
    applyTheme();
}

// ============================================
// Modal Management
// ============================================

function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
    document.body.style.overflow = '';
}

function showConfirmModal(title, message, onConfirm) {
    document.getElementById('confirm-modal-title').textContent = title;
    document.getElementById('confirm-modal-message').textContent = message;

    const confirmBtn = document.getElementById('confirm-action-btn');
    const newConfirmBtn = confirmBtn.cloneNode(true);
    confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);

    newConfirmBtn.addEventListener('click', () => {
        closeModal('confirm-modal');
        onConfirm();
    });

    openModal('confirm-modal');
}

// ============================================
// Rendering Functions
// ============================================

function renderPcList(searchTerm = '') {
    const container = document.getElementById('pc-cards');
    let filteredPcs = state.computers;

    if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        filteredPcs = state.computers.filter(pc => {
            if (pc.name.toLowerCase().includes(searchLower) ||
                (pc.description && pc.description.toLowerCase().includes(searchLower))) {
                return true;
            }
            return (pc.components || []).some(comp =>
                comp.model.toLowerCase().includes(searchLower) ||
                (comp.manufacturer && comp.manufacturer.toLowerCase().includes(searchLower))
            );
        });
    }

    if (filteredPcs.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🖥️</div>
                <h3>${searchTerm ? 'Nic nenalezeno' : 'Žádné počítače'}</h3>
                <p>${searchTerm ? 'Zkuste jiný vyhledávací výraz' : 'Přidejte svůj první počítač'}</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filteredPcs.map(pc => {
        const totalPrice = calculateTotalPrice(pc.components);
        const componentCount = (pc.components || []).length;
        const ownerBadge = pc.isOwner ? '' : `<span class="shared-badge">Sdíleno</span>`;

        return `
            <div class="pc-card" data-pc-id="${pc._id}">
                <div class="pc-card-header">
                    <span class="pc-card-title">${escapeHtml(pc.name)} ${ownerBadge}</span>
                    ${pc.createdAt ? `<span class="pc-card-date">${formatDate(pc.createdAt)}</span>` : ''}
                </div>
                ${pc.description ? `<p class="pc-card-description">${escapeHtml(pc.description)}</p>` : ''}
                <div class="pc-card-stats">
                    <div class="pc-card-stat">
                        <div class="pc-card-stat-value">${componentCount}</div>
                        <div class="pc-card-stat-label">Komponent</div>
                    </div>
                    <div class="pc-card-stat">
                        <div class="pc-card-stat-value">${formatPrice(totalPrice)}</div>
                        <div class="pc-card-stat-label">Celkem</div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function renderPcDetail() {
    const pc = state.currentPc;
    if (!pc) return;

    document.getElementById('pc-detail-title').textContent = pc.name;

    // Update buttons based on permissions
    const editBtn = document.getElementById('edit-pc-btn');
    const deleteBtn = document.getElementById('delete-pc-btn');
    const shareBtn = document.getElementById('share-pc-btn');
    const addComponentBtn = document.getElementById('add-component-btn');

    editBtn.style.display = pc.canEdit ? '' : 'none';
    deleteBtn.style.display = pc.isOwner ? '' : 'none';
    shareBtn.style.display = pc.isOwner ? '' : 'none';
    addComponentBtn.style.display = pc.canEdit ? '' : 'none';

    // Render info section
    const ownerInfo = pc.isOwner ? '' : `<p class="owner-info">👤 Vlastník: ${escapeHtml(pc.owner?.displayName || 'Neznámý')}</p>`;
    document.getElementById('pc-detail-info').innerHTML = `
        ${ownerInfo}
        ${pc.description ? `<p>${escapeHtml(pc.description)}</p>` : '<p style="color: var(--text-muted)">Bez popisu</p>'}
        ${pc.createdAt ? `<p class="date">📅 Sestaveno: ${formatDate(pc.createdAt)}</p>` : ''}
    `;

    // Calculate and display total price
    const totalPrice = calculateTotalPrice(pc.components);
    document.getElementById('total-price').textContent = `Celková cena: ${formatPrice(totalPrice)}`;

    // Group components by type
    const groupedComponents = {};
    (pc.components || []).forEach(comp => {
        if (!groupedComponents[comp.type]) {
            groupedComponents[comp.type] = [];
        }
        groupedComponents[comp.type].push(comp);
    });

    const componentsContainer = document.getElementById('components-list');

    if (!pc.components || pc.components.length === 0) {
        componentsContainer.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🔧</div>
                <h3>Žádné komponenty</h3>
                <p>Přidejte první komponent do této sestavy</p>
            </div>
        `;
        return;
    }

    const typeOrder = Object.keys(COMPONENT_TYPES);
    const sortedTypes = Object.keys(groupedComponents).sort((a, b) => {
        return typeOrder.indexOf(a) - typeOrder.indexOf(b);
    });

    componentsContainer.innerHTML = sortedTypes.map(type => {
        const typeConfig = COMPONENT_TYPES[type] || { name: type, icon: '📦' };
        const components = groupedComponents[type];

        return `
            <div class="component-group">
                <div class="component-group-header">
                    <span class="component-group-icon">${typeConfig.icon}</span>
                    <span class="component-group-title">${typeConfig.name}</span>
                    <span class="component-group-count">${components.length}x</span>
                </div>
                <div class="component-items">
                    ${components.map(comp => renderComponentItem(comp)).join('')}
                </div>
            </div>
        `;
    }).join('');
}

function renderComponentItem(component) {
    const typeConfig = COMPONENT_TYPES[component.type] || { specs: [] };
    const specs = getSpecs(component);
    const canEdit = state.currentPc?.canEdit;

    const specsHtml = typeConfig.specs
        .filter(spec => specs[spec.key])
        .map(spec => `<span class="component-spec">${spec.label}: ${escapeHtml(String(specs[spec.key]))}</span>`)
        .join('');

    const actionsHtml = canEdit ? `
        <div class="component-actions">
            <button class="btn btn-small btn-move move-component-btn" data-component-id="${component._id}" title="Přesunout">↗️</button>
            <button class="btn btn-small btn-secondary edit-component-btn" data-component-id="${component._id}" title="Upravit">✏️</button>
            <button class="btn btn-small btn-danger delete-component-btn" data-component-id="${component._id}" title="Smazat">🗑️</button>
        </div>
    ` : '';

    return `
        <div class="component-item" data-component-id="${component._id}">
            <div class="component-info">
                <div class="component-model">${escapeHtml(component.model)}</div>
                ${component.manufacturer ? `<div class="component-manufacturer">${escapeHtml(component.manufacturer)}</div>` : ''}
                ${specsHtml ? `<div class="component-specs">${specsHtml}</div>` : ''}
                ${component.note ? `<div class="component-note">💬 ${escapeHtml(component.note)}</div>` : ''}
            </div>
            <div class="component-meta">
                ${component.price ? `<span class="component-price">${formatPrice(component.price)}</span>` : ''}
                ${component.purchaseDate ? `<span class="component-date">📅 ${formatDate(component.purchaseDate)}</span>` : ''}
                ${component.url ? `<a href="${escapeHtml(component.url)}" target="_blank" rel="noopener noreferrer" class="component-link">🔗 Odkaz</a>` : ''}
            </div>
            ${actionsHtml}
        </div>
    `;
}

function renderSpecFields(type, existingSpecs = {}) {
    const container = document.getElementById('specs-fields');
    const typeConfig = COMPONENT_TYPES[type];

    if (!typeConfig || typeConfig.specs.length === 0) {
        container.innerHTML = '';
        container.style.display = 'none';
        return;
    }

    container.style.display = 'block';
    container.innerHTML = `
        <h4>Specifické vlastnosti</h4>
        <div class="form-row">
            ${typeConfig.specs.map(spec => {
                const value = existingSpecs[spec.key] || '';

                if (spec.type === 'select') {
                    return `
                        <div class="form-group">
                            <label for="spec-${spec.key}">${spec.label}</label>
                            <select id="spec-${spec.key}" name="spec-${spec.key}">
                                <option value="">Vyberte...</option>
                                ${spec.options.map(opt => `
                                    <option value="${opt}" ${value === opt ? 'selected' : ''}>${opt}</option>
                                `).join('')}
                            </select>
                        </div>
                    `;
                } else {
                    return `
                        <div class="form-group">
                            <label for="spec-${spec.key}">${spec.label}</label>
                            <input type="${spec.type}" id="spec-${spec.key}" name="spec-${spec.key}"
                                value="${escapeHtml(String(value))}"
                                ${spec.placeholder ? `placeholder="${spec.placeholder}"` : ''}>
                        </div>
                    `;
                }
            }).join('')}
        </div>
    `;
}

function getSpecValues(type) {
    const typeConfig = COMPONENT_TYPES[type];
    if (!typeConfig) return {};

    const specs = {};
    typeConfig.specs.forEach(spec => {
        const input = document.getElementById(`spec-${spec.key}`);
        if (input && input.value) {
            specs[spec.key] = spec.type === 'number' ? Number(input.value) : input.value;
        }
    });
    return specs;
}

// ============================================
// Form Handling
// ============================================

function openPcForm(pcId = null) {
    const form = document.getElementById('pc-form');
    const title = document.getElementById('pc-modal-title');

    state.editingPcId = pcId;

    if (pcId) {
        const pc = state.computers.find(c => c._id === pcId);
        title.textContent = 'Upravit PC';
        form.elements['name'].value = pc.name;
        form.elements['description'].value = pc.description || '';
        form.elements['createdAt'].value = pc.createdAt || '';
    } else {
        title.textContent = 'Přidat PC';
        form.reset();
    }

    openModal('pc-modal');
}

function openComponentForm(componentId = null) {
    const form = document.getElementById('component-form');
    const title = document.getElementById('component-modal-title');

    state.editingComponentId = componentId;

    if (componentId) {
        const component = state.currentPc.components.find(c => c._id === componentId);
        const specs = getSpecs(component);

        title.textContent = 'Upravit komponent';
        form.elements['type'].value = component.type;
        form.elements['model'].value = component.model;
        form.elements['manufacturer'].value = component.manufacturer || '';
        form.elements['price'].value = component.price || '';
        form.elements['purchaseDate'].value = component.purchaseDate || '';
        form.elements['url'].value = component.url || '';
        form.elements['note'].value = component.note || '';

        renderSpecFields(component.type, specs);
    } else {
        title.textContent = 'Přidat komponent';
        form.reset();
        renderSpecFields('');
    }

    openModal('component-modal');
}

function openMoveComponentModal(componentId) {
    const component = state.currentPc.components.find(c => c._id === componentId);
    if (!component) return;

    state.movingComponentId = componentId;

    const typeConfig = COMPONENT_TYPES[component.type] || { name: component.type, icon: '📦' };
    document.getElementById('move-component-name').textContent =
        `${typeConfig.icon} ${component.model}${component.manufacturer ? ` (${component.manufacturer})` : ''}`;

    const select = document.getElementById('move-target-pc');
    const otherPcs = state.computers.filter(p => p._id !== state.currentPcId && p.canEdit);

    if (otherPcs.length === 0) {
        alert('Není k dispozici žádný jiný počítač pro přesun.');
        return;
    }

    select.innerHTML = otherPcs.map(p =>
        `<option value="${p._id}">${escapeHtml(p.name)}</option>`
    ).join('');

    openModal('move-component-modal');
}

function openShareModal() {
    const pc = state.currentPc;
    if (!pc) return;

    document.getElementById('share-form').reset();

    // Render shared users
    const sharedList = document.getElementById('shared-users-list');
    if (pc.sharing?.sharedWith?.length > 0) {
        sharedList.innerHTML = pc.sharing.sharedWith.map(share => `
            <div class="shared-user">
                <span>${escapeHtml(share.email)} (${share.permission === 'edit' ? 'úpravy' : 'prohlížení'})</span>
                <button class="btn btn-small btn-danger remove-share-btn" data-user-id="${share.userId?._id || share.userId}">✕</button>
            </div>
        `).join('');
    } else {
        sharedList.innerHTML = '<p class="text-muted">Zatím není sdíleno s nikým</p>';
    }

    // Render public link section
    const publicLinkContainer = document.getElementById('public-link-container');
    if (pc.sharing?.isPublic && pc.sharing?.publicLink) {
        const publicUrl = `${window.location.origin}/api/shared/${pc.sharing.publicLink}`;
        publicLinkContainer.innerHTML = `
            <div class="public-link-display">
                <input type="text" value="${publicUrl}" readonly id="public-link-input">
                <button class="btn btn-small btn-secondary" onclick="copyPublicLink()">📋 Kopírovat</button>
                <button class="btn btn-small btn-danger" id="remove-public-link-btn">🗑️ Zrušit</button>
            </div>
        `;
    } else {
        publicLinkContainer.innerHTML = `
            <button id="create-public-link-btn" class="btn btn-secondary">Vytvořit veřejný odkaz</button>
        `;
    }

    openModal('share-modal');
}

function copyPublicLink() {
    const input = document.getElementById('public-link-input');
    input.select();
    document.execCommand('copy');
    alert('Odkaz zkopírován do schránky');
}

// ============================================
// Export/Import
// ============================================

async function exportData() {
    try {
        const data = await api('/export');
        const yamlString = jsyaml.dump(data, {
            indent: 2,
            lineWidth: -1,
            noRefs: true
        });

        const blob = new Blob([yamlString], { type: 'application/x-yaml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `pc-inventory-${new Date().toISOString().split('T')[0]}.yaml`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch (err) {
        console.error('Export error:', err);
        alert('Chyba při exportu dat');
    }
}

async function importData(file) {
    const reader = new FileReader();
    reader.onload = async function(e) {
        try {
            let data;
            if (file.name.endsWith('.yaml') || file.name.endsWith('.yml')) {
                data = jsyaml.load(e.target.result);
            } else {
                data = JSON.parse(e.target.result);
            }

            if (data && data.computers) {
                showConfirmModal(
                    'Import dat',
                    'Tato akce přidá importované počítače k vašim stávajícím datům. Pokračovat?',
                    async () => {
                        await api('/import', {
                            method: 'POST',
                            body: JSON.stringify({ computers: data.computers, replaceExisting: false })
                        });
                        await loadComputers();
                        alert('Import dokončen');
                    }
                );
            } else {
                alert('Neplatný formát souboru');
            }
        } catch (err) {
            console.error('Import error:', err);
            alert('Chyba při načítání souboru');
        }
    };
    reader.readAsText(file);
}

// ============================================
// Event Listeners
// ============================================

function initEventListeners() {
    // Theme toggle
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

    // Logout
    document.getElementById('logout-btn').addEventListener('click', logout);

    // Export/Import
    document.getElementById('export-btn').addEventListener('click', exportData);
    document.getElementById('import-input').addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            importData(e.target.files[0]);
            e.target.value = '';
        }
    });

    // Search
    document.getElementById('search-input').addEventListener('input', (e) => {
        renderPcList(e.target.value);
    });

    // Add PC button
    document.getElementById('add-pc-btn').addEventListener('click', () => openPcForm());

    // PC cards click
    document.getElementById('pc-cards').addEventListener('click', (e) => {
        const card = e.target.closest('.pc-card');
        if (card) {
            showDetailView(card.dataset.pcId);
        }
    });

    // Back button
    document.getElementById('back-btn').addEventListener('click', showListView);

    // PC detail actions
    document.getElementById('edit-pc-btn').addEventListener('click', () => {
        openPcForm(state.currentPcId);
    });

    document.getElementById('delete-pc-btn').addEventListener('click', () => {
        showConfirmModal(
            'Smazat počítač',
            'Opravdu chcete smazat tento počítač a všechny jeho komponenty?',
            () => deleteComputer(state.currentPcId)
        );
    });

    document.getElementById('duplicate-pc-btn').addEventListener('click', () => {
        duplicateComputer(state.currentPcId);
    });

    document.getElementById('share-pc-btn').addEventListener('click', openShareModal);

    // Add component button
    document.getElementById('add-component-btn').addEventListener('click', () => {
        openComponentForm();
    });

    // Component actions
    document.getElementById('components-list').addEventListener('click', (e) => {
        const editBtn = e.target.closest('.edit-component-btn');
        const deleteBtn = e.target.closest('.delete-component-btn');
        const moveBtn = e.target.closest('.move-component-btn');

        if (editBtn) {
            openComponentForm(editBtn.dataset.componentId);
        } else if (deleteBtn) {
            showConfirmModal(
                'Smazat komponent',
                'Opravdu chcete smazat tento komponent?',
                () => deleteComponent(state.currentPcId, deleteBtn.dataset.componentId)
            );
        } else if (moveBtn) {
            openMoveComponentModal(moveBtn.dataset.componentId);
        }
    });

    // PC form submit
    document.getElementById('pc-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.target;
        const data = {
            name: form.elements['name'].value,
            description: form.elements['description'].value,
            createdAt: form.elements['createdAt'].value
        };

        try {
            if (state.editingPcId) {
                await updateComputer(state.editingPcId, data);
            } else {
                await createComputer(data);
            }
            closeModal('pc-modal');
        } catch (err) {
            alert('Chyba při ukládání: ' + err.message);
        }
    });

    // Component type change
    document.getElementById('component-type').addEventListener('change', (e) => {
        renderSpecFields(e.target.value);
    });

    // Component form submit
    document.getElementById('component-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.target;
        const type = form.elements['type'].value;

        const data = {
            type: type,
            model: form.elements['model'].value,
            manufacturer: form.elements['manufacturer'].value,
            price: form.elements['price'].value ? Number(form.elements['price'].value) : null,
            purchaseDate: form.elements['purchaseDate'].value,
            url: form.elements['url'].value,
            note: form.elements['note'].value,
            specs: getSpecValues(type)
        };

        try {
            if (state.editingComponentId) {
                await updateComponent(state.currentPcId, state.editingComponentId, data);
            } else {
                await addComponent(state.currentPcId, data);
            }
            closeModal('component-modal');
        } catch (err) {
            alert('Chyba při ukládání: ' + err.message);
        }
    });

    // Move component form submit
    document.getElementById('move-component-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const targetPcId = document.getElementById('move-target-pc').value;

        if (targetPcId && state.movingComponentId) {
            try {
                await moveComponent(state.currentPcId, state.movingComponentId, targetPcId);
                state.movingComponentId = null;
                closeModal('move-component-modal');
            } catch (err) {
                alert('Chyba při přesunu: ' + err.message);
            }
        }
    });

    // Share form submit
    document.getElementById('share-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('share-email').value;
        const permission = document.getElementById('share-permission').value;

        try {
            await shareComputer(state.currentPcId, email, permission);
            await loadComputerDetail(state.currentPcId);
            openShareModal(); // Refresh the modal
        } catch (err) {
            alert('Chyba při sdílení: ' + err.message);
        }
    });

    // Share modal actions (delegation)
    document.getElementById('share-modal').addEventListener('click', async (e) => {
        // Remove share button
        const removeBtn = e.target.closest('.remove-share-btn');
        if (removeBtn) {
            try {
                await removeShare(state.currentPcId, removeBtn.dataset.userId);
                await loadComputerDetail(state.currentPcId);
                openShareModal();
            } catch (err) {
                alert('Chyba: ' + err.message);
            }
        }

        // Create public link button
        if (e.target.id === 'create-public-link-btn') {
            try {
                await createPublicLink(state.currentPcId);
                await loadComputerDetail(state.currentPcId);
                openShareModal();
            } catch (err) {
                alert('Chyba: ' + err.message);
            }
        }

        // Remove public link button
        if (e.target.id === 'remove-public-link-btn') {
            try {
                await removePublicLink(state.currentPcId);
                await loadComputerDetail(state.currentPcId);
                openShareModal();
            } catch (err) {
                alert('Chyba: ' + err.message);
            }
        }
    });

    // Modal close buttons
    document.querySelectorAll('.modal-close, [data-modal]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            if (e.target.dataset.modal) {
                closeModal(e.target.dataset.modal);
            }
        });
    });

    // Close modal on overlay click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal(modal.id);
            }
        });
    });

    // Close modal on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal.active').forEach(modal => {
                closeModal(modal.id);
            });
        }
    });
}

// ============================================
// Initialization
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    applyTheme();
    initEventListeners();
    checkAuth();
});
