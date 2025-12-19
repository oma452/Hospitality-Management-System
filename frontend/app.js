// ==================== CONFIGURATION ====================
// IMPORTANT: Update this URL to your Azure App Service URL
const API_BASE_URL = 'https://crm-backend-app-cagjbfexdfdqh8g8.germanywestcentral-01.azurewebsites.net';


// ==================== STATE MANAGEMENT ====================
let currentUser = null;
let currentGuestId = null;

// ==================== UTILITY FUNCTIONS ====================
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `alert alert-${type}`;3
    notification.textContent = message;
    notification.style.cssText = 'position: fixed; top: 20px; right: 20px; z-index: 2000; min-width: 300px;';
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 4000);
}

function getAuthToken() {
    return localStorage.getItem('auth_token');
}

function getAuthHeaders() {
    const token = getAuthToken();
    return token ? {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    } : {
        'Content-Type': 'application/json'
    };
}

// ==================== AUTHENTICATION ====================
document.addEventListener('DOMContentLoaded', () => {
    // Check if on login page
    if (document.getElementById('loginForm')) {
        initLoginPage();
    }
    
    // Check if on dashboard page
    if (document.querySelector('.dashboard-body')) {
        checkAuthentication();
        initDashboard();
    }
});

function initLoginPage() {
    const loginForm = document.getElementById('loginForm');
    loginForm.addEventListener('submit', handleLogin);
}

async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('loginError');
    
    try {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Login failed');
        }
        
        const data = await response.json();
        
        // Store user data
        localStorage.setItem('user', JSON.stringify(data.user));
        if (data.token) {
            localStorage.setItem('auth_token', data.token);
        }
        
        // Redirect to dashboard
        window.location.href = '/static/dashboard.html';
        
    } catch (error) {
        errorDiv.textContent = error.message;
        errorDiv.style.display = 'block';
    }
}

function checkAuthentication() {
    const userData = localStorage.getItem('user');
    
    if (!userData) {
        window.location.href = '/static/login.html';
        return;
    }
    
    currentUser = JSON.parse(userData);
    updateUserInfo();
}

function updateUserInfo() {
    if (currentUser) {
        const userName = currentUser.full_name || currentUser.email || 'User';
        const sidebarName = document.getElementById('sidebarUserName');
        const topbarName = document.getElementById('topbarUserName');
        
        if (sidebarName) sidebarName.textContent = userName;
        if (topbarName) topbarName.textContent = userName;
    }
}

function logout() {
    localStorage.removeItem('user');
    localStorage.removeItem('auth_token');
    window.location.href = '/static/login.html';
}

// ==================== DASHBOARD INITIALIZATION ====================
function initDashboard() {
    // Navigation
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.dataset.page;
            if (page) switchPage(page);
        });
    });
    
    // Logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', logout);
    
    // Menu toggle for mobile
    const menuToggle = document.getElementById('menuToggle');
    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            document.querySelector('.sidebar').classList.toggle('active');
        });
    }
    
    // Form submissions
    const createGuestForm = document.getElementById('createGuestForm');
    if (createGuestForm) createGuestForm.addEventListener('submit', handleCreateGuest);
    
    const preferencesForm = document.getElementById('preferencesForm');
    if (preferencesForm) preferencesForm.addEventListener('submit', handleAddPreferences);
    
    const recordStayForm = document.getElementById('recordStayForm');
    if (recordStayForm) recordStayForm.addEventListener('submit', handleRecordStay);
    
    const generateOfferForm = document.getElementById('generateOfferForm');
    if (generateOfferForm) generateOfferForm.addEventListener('submit', handleGenerateOffer);
    
    const viewOffersForm = document.getElementById('viewOffersForm');
    if (viewOffersForm) viewOffersForm.addEventListener('submit', handleViewOffers);
    
    // Guest search
    const guestSearch = document.getElementById('guestSearch');
    if (guestSearch) {
        guestSearch.addEventListener('input', debounce(filterGuests, 300));
    }
    
    // Load initial data
    loadDashboardData();
}

function switchPage(pageName) {
    // Update navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    document.querySelector(`[data-page="${pageName}"]`).classList.add('active');
    
    // Update content
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(`${pageName}Page`).classList.add('active');
    
    // Load page-specific data
    if (pageName === 'guests') {
        loadAllGuests();
    } else if (pageName === 'dashboard') {
        loadDashboardData();
    }
}

// ==================== DASHBOARD DATA ====================
async function loadDashboardData() {
    try {
        // Load guest count
        const guests = await fetchAPI('/guests/');
        document.getElementById('totalGuests').textContent = guests.length;
        
        // Load recent guests
        loadRecentGuests(guests.slice(0, 5));
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
    }
}

function loadRecentGuests(guests) {
    const container = document.getElementById('recentGuestsList');
    
    if (!guests || guests.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">No recent guests</p>';
        return;
    }
    
    container.innerHTML = guests.map(guest => `
        <div class="activity-item">
            <div class="activity-icon">${getInitials(guest.full_name)}</div>
            <div class="activity-content">
                <div class="activity-name">${guest.full_name}</div>
                <div class="activity-detail">${guest.email}</div>
            </div>
        </div>
    `).join('');
}

// ==================== GUESTS MANAGEMENT ====================
async function loadAllGuests() {
    const container = document.getElementById('guestsTable');
    container.innerHTML = '<div class="loading-spinner">Loading guests...</div>';
    
    try {
        const guests = await fetchAPI('/guests/');
        displayGuestsTable(guests);
    } catch (error) {
        container.innerHTML = `<p style="text-align: center; color: var(--danger);">Error: ${error.message}</p>`;
    }
}

function displayGuestsTable(guests) {
    const container = document.getElementById('guestsTable');
    
    if (!guests || guests.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 40px;">No guests found</p>';
        return;
    }
    
    // Store for filtering
    window.allGuests = guests;
    
    const table = `
        <table>
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Loyalty Tier</th>
                    <th>Date Joined</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                ${guests.map(guest => `
                    <tr>
                        <td>${guest.guest_id}</td>
                        <td>${guest.full_name}</td>
                        <td>${guest.email}</td>
                        <td>${guest.phone}</td>
                        <td><span class="table-badge ${(guest.loyalty_tier || 'bronze').toLowerCase()}">${guest.loyalty_tier || 'Bronze'}</span></td>
                        <td>${guest.date_joined || 'N/A'}</td>
                        <td>
                            <div class="table-actions">
                                <button class="btn-icon" onclick="viewGuestDetails(${guest.guest_id})" title="View Details">
                                    <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                                        <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/>
                                        <path fill-rule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clip-rule="evenodd"/>
                                    </svg>
                                </button>
                                <button class="btn-icon" onclick="openPreferencesModal(${guest.guest_id})" title="Add Preferences">
                                    <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                                        <path fill-rule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clip-rule="evenodd"/>
                                    </svg>
                                </button>
                                <button class="btn-icon" onclick="openRecordStayModal(${guest.guest_id})" title="Record Stay">
                                    <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                                        <path fill-rule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clip-rule="evenodd"/>
                                    </svg>
                                </button>
                            </div>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
    
    container.innerHTML = table;
}

function filterGuests() {
    const searchTerm = document.getElementById('guestSearch').value.toLowerCase();
    
    if (!window.allGuests) return;
    
    const filtered = window.allGuests.filter(guest => 
        guest.full_name.toLowerCase().includes(searchTerm) ||
        guest.email.toLowerCase().includes(searchTerm) ||
        guest.phone.includes(searchTerm)
    );
    
    displayGuestsTable(filtered);
}

async function handleCreateGuest(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const data = {
        full_name: formData.get('full_name'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        loyalty_tier: formData.get('loyalty_tier')
    };
    
    try {
        const result = await fetchAPI('/guests', {
            method: 'POST',
            body: JSON.stringify(data)
        });
        
        showNotification(`Guest created successfully! ID: ${result.guest_id}, Tier: ${result.loyalty_tier}`);
        closeModal('createGuestModal');
        e.target.reset();
        loadAllGuests();
        loadDashboardData();
        
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function viewGuestDetails(guestId) {
    openModal('guestDetailsModal');
    const container = document.getElementById('guestDetailsContent');
    container.innerHTML = '<div class="loading-spinner">Loading guest details...</div>';
    
    try {
        const guest = await fetchAPI(`/guests/${guestId}`);
        
        container.innerHTML = `
            <div class="guest-details">
                <div class="guest-header">
                    <div class="guest-avatar-large">${getInitials(guest.full_name)}</div>
                    <div class="guest-header-info">
                        <h2>${guest.full_name}</h2>
                        <p style="color: var(--text-secondary);">${guest.email}</p>
                    </div>
                </div>
                
                <div class="guest-info-grid">
                    <div class="guest-info-item">
                        <label>Phone</label>
                        <value>${guest.phone}</value>
                    </div>
                    <div class="guest-info-item">
                        <label>Loyalty Tier</label>
                        <value><span class="table-badge ${(guest.loyalty_tier || 'bronze').toLowerCase()}">${guest.loyalty_tier || 'Bronze'}</span></value>
                    </div>
                    <div class="guest-info-item">
                        <label>Guest ID</label>
                        <value>${guest.guest_id}</value>
                    </div>
                    <div class="guest-info-item">
                        <label>Member Since</label>
                        <value>${guest.date_joined || 'N/A'}</value>
                    </div>
                </div>
                
                <div class="guest-actions">
                    <button class="btn-primary" onclick="closeModal('guestDetailsModal'); openPreferencesModal(${guest.guest_id})">
                        <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                            <path fill-rule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clip-rule="evenodd"/>
                        </svg>
                        Add Preferences
                    </button>
                    <button class="btn-primary" onclick="closeModal('guestDetailsModal'); openRecordStayModal(${guest.guest_id})">
                        <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                            <path fill-rule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clip-rule="evenodd"/>
                        </svg>
                        Record Stay
                    </button>
                    <button class="btn-secondary" onclick="closeModal('guestDetailsModal'); generateOfferForGuest(${guest.guest_id})">
                        <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                            <path fill-rule="evenodd" d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732l-3.354 1.935-1.18 4.455a1 1 0 01-1.933 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732l3.354-1.935 1.18-4.455A1 1 0 0112 2z" clip-rule="evenodd"/>
                        </svg>
                        Generate Offer
                    </button>
                    <button class="btn-secondary" onclick="closeModal('guestDetailsModal'); viewGuestOffersInModal(${guest.guest_id})">
                        <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/>
                            <path fill-rule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clip-rule="evenodd"/>
                        </svg>
                        View Offers
                    </button>
                </div>
            </div>
        `;
        
    } catch (error) {
        container.innerHTML = `<p style="text-align: center; color: var(--danger); padding: 40px;">Error: ${error.message}</p>`;
    }
}

// ==================== PREFERENCES ====================
function openPreferencesModal(guestId) {
    currentGuestId = guestId;
    document.getElementById('prefGuestId').value = guestId;
    openModal('preferencesModal');
}

async function handleAddPreferences(e) {
    e.preventDefault();
    
    const guestId = document.getElementById('prefGuestId').value;
    const formData = new FormData(e.target);
    
    const data = {
        room_type: formData.get('room_type') || '',
        bed_type: formData.get('bed_type') || '',
        likes_spa: formData.get('likes_spa') === 'on',
        likes_dining: formData.get('likes_dining') === 'on',
        notes: formData.get('notes') || ''
    };
    
    try {
        await fetchAPI(`/guests/${guestId}/preferences`, {
            method: 'POST',
            body: JSON.stringify(data)
        });
        
        showNotification('Preferences saved successfully!');
        closeModal('preferencesModal');
        e.target.reset();
        
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

// ==================== STAYS ====================
function openRecordStayModal(guestId) {
    currentGuestId = guestId;
    document.getElementById('stayGuestId').value = guestId;
    openModal('recordStayModal');
}

async function handleRecordStay(e) {
    e.preventDefault();
    
    const guestId = document.getElementById('stayGuestId').value;
    const formData = new FormData(e.target);
    
    const data = {
        guest_id: parseInt(guestId),
        room_type: formData.get('room_type'),
        nights: parseInt(formData.get('nights')),
        total_spent: parseFloat(formData.get('total_spent')),
        check_in: formData.get('check_in')
    };
    
    try {
        await fetchAPI('/stays', {
            method: 'POST',
            body: JSON.stringify(data)
        });
        
        showNotification('Stay recorded successfully!');
        closeModal('recordStayModal');
        e.target.reset();
        
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

// ==================== OFFERS ====================
async function handleGenerateOffer(e) {
    e.preventDefault();
    
    const guestId = document.getElementById('offerGuestId').value;
    await generateOfferForGuest(guestId);
}

async function generateOfferForGuest(guestId) {
    const resultDiv = document.getElementById('offerResult');
    if (resultDiv) {
        resultDiv.innerHTML = '<div class="loading-spinner">Generating AI offer...</div>';
    }
    
    try {
        const result = await fetchAPI(`/guests/${guestId}/generate-offer`, {
            method: 'POST'
        });
        
        const offer = result.ai_offer;
        const html = `
            <div class="offer-card">
                <h4>AI-Generated Offer</h4>
                <p><strong>Guest ID:</strong> ${result.guest_id}</p>
                <p><strong>Offer:</strong> ${offer.description || 'Special personalized offer generated!'}</p>
                <div class="offer-meta">
                    <span><strong>Valid Until:</strong> ${offer.valid_until || 'N/A'}</span>
                    <span><strong>Status:</strong> Stored ✓</span>
                </div>
            </div>
        `;
        
        if (resultDiv) {
            resultDiv.innerHTML = html;
        }
        
        showNotification('Offer generated and saved successfully!');
        
    } catch (error) {
        if (resultDiv) {
            resultDiv.innerHTML = `<p style="color: var(--danger);">Error: ${error.message}</p>`;
        }
        showNotification(error.message, 'error');
    }
}

async function handleViewOffers(e) {
    e.preventDefault();
    
    const guestId = document.getElementById('viewOfferGuestId').value;
    await viewGuestOffers(guestId);
}

async function viewGuestOffers(guestId) {
    const resultDiv = document.getElementById('offersListResult');
    if (resultDiv) {
        resultDiv.innerHTML = '<div class="loading-spinner">Loading offers...</div>';
    }
    
    try {
        const result = await fetchAPI(`/guests/${guestId}/offers`);
        const offers = result.offers;
        
        if (!offers || offers.length === 0) {
            if (resultDiv) {
                resultDiv.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 20px;">No offers found for this guest</p>';
            }
            return;
        }
        
        const html = offers.map(offer => `
            <div class="offer-card">
                <h4>Offer Details</h4>
                <p>${offer.offer_text}</p>
                <div class="offer-meta">
                    <span><strong>Created:</strong> ${new Date(offer.created_at).toLocaleDateString()}</span>
                    <span><strong>Valid Until:</strong> ${new Date(offer.valid_until).toLocaleDateString()}</span>
                </div>
            </div>
        `).join('');
        
        if (resultDiv) {
            resultDiv.innerHTML = html;
        }
        
    } catch (error) {
        if (resultDiv) {
            resultDiv.innerHTML = `<p style="color: var(--danger);">Error: ${error.message}</p>`;
        }
    }
}

// New function for viewing offers in modal from guest details
async function viewGuestOffersInModal(guestId) {
    openModal('viewGuestOffersModal');
    const container = document.getElementById('viewGuestOffersContent');
    container.innerHTML = '<div class="loading-spinner">Loading offers...</div>';
    
    try {
        const result = await fetchAPI(`/guests/${guestId}/offers`);
        const offers = result.offers;
        
        if (!offers || offers.length === 0) {
            container.innerHTML = `
                <div style="padding: 40px; text-align: center;">
                    <svg width="80" height="80" viewBox="0 0 20 20" fill="currentColor" opacity="0.2" style="margin-bottom: 20px;">
                        <path fill-rule="evenodd" d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732l-3.354 1.935-1.18 4.455a1 1 0 01-1.933 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732l3.354-1.935 1.18-4.455A1 1 0 0112 2z" clip-rule="evenodd"/>
                    </svg>
                    <h3 style="color: var(--text-primary); margin-bottom: 8px;">No Offers Yet</h3>
                    <p style="color: var(--text-secondary); margin-bottom: 20px;">This guest doesn't have any offers. Generate one to get started!</p>
                    <button class="btn-primary" onclick="closeModal('viewGuestOffersModal'); generateOfferForGuest(${guestId})">
                        <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                            <path fill-rule="evenodd" d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732l-3.354 1.935-1.18 4.455a1 1 0 01-1.933 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732l3.354-1.935 1.18-4.455A1 1 0 0112 2z" clip-rule="evenodd"/>
                        </svg>
                        Generate Offer Now
                    </button>
                </div>
            `;
            return;
        }
        
        const html = `
            <div style="padding: 24px;">
                <p style="color: var(--text-secondary); margin-bottom: 20px;">
                    Found ${offers.length} offer${offers.length > 1 ? 's' : ''} for Guest ID: ${guestId}
                </p>
                ${offers.map((offer, index) => `
                    <div class="offer-card">
                        <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 12px;">
                            <h4 style="color: var(--primary); margin: 0;">Offer #${index + 1}</h4>
                            <span class="table-badge" style="background: rgba(99, 102, 241, 0.1); color: var(--primary);">Active</span>
                        </div>
                        <p style="color: var(--text-primary); margin-bottom: 12px; line-height: 1.6;">${offer.offer_text}</p>
                        <div class="offer-meta">
                            <span>
                                <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" style="vertical-align: middle; margin-right: 4px;">
                                    <path fill-rule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clip-rule="evenodd"/>
                                </svg>
                                <strong>Created:</strong> ${new Date(offer.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                            </span>
                            <span>
                                <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" style="vertical-align: middle; margin-right: 4px;">
                                    <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clip-rule="evenodd"/>
                                </svg>
                                <strong>Valid Until:</strong> ${new Date(offer.valid_until).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                            </span>
                        </div>
                    </div>
                `).join('')}
                <div style="margin-top: 20px; text-align: center;">
                    <button class="btn-primary" onclick="closeModal('viewGuestOffersModal'); generateOfferForGuest(${guestId})">
                        <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                            <path fill-rule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clip-rule="evenodd"/>
                        </svg>
                        Generate Another Offer
                    </button>
                </div>
            </div>
        `;
        
        container.innerHTML = html;
        
    } catch (error) {
        container.innerHTML = `
            <div style="padding: 40px; text-align: center;">
                <p style="color: var(--danger); margin-bottom: 20px;">Error: ${error.message}</p>
                <button class="btn-secondary" onclick="closeModal('viewGuestOffersModal')">Close</button>
            </div>
        `;
    }
}

// ==================== MODAL MANAGEMENT ====================
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('active');
        // Close guest details when opening other modals
        if (modalId !== 'guestDetailsModal') {
            closeModal('guestDetailsModal');
        }
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
    }
}

// Close modal on outside click
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.classList.remove('active');
    }
});

// ==================== API HELPER ====================
async function fetchAPI(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const config = {
        ...options,
        headers: getAuthHeaders()
    };
    
    const response = await fetch(url, config);
    
    if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'An error occurred' }));
        throw new Error(error.detail || `HTTP error! status: ${response.status}`);
    }
    
    return response.json();
}

// ==================== UTILITY HELPERS ====================
function getInitials(name) {
    return name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .substring(0, 2);
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Make functions globally available
window.switchPage = switchPage;
window.openModal = openModal;
window.closeModal = closeModal;
window.viewGuestDetails = viewGuestDetails;
window.openPreferencesModal = openPreferencesModal;
window.openRecordStayModal = openRecordStayModal;
window.generateOfferForGuest = generateOfferForGuest;
window.viewGuestOffers = viewGuestOffers;
window.viewGuestOffersInModal = viewGuestOffersInModal;
window.loadAllGuests = loadAllGuests;