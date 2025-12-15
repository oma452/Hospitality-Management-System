// API Base URL - Update this to match your FastAPI server
const API_BASE_URL = 'http://localhost:8000';

// ==================== UTILITY FUNCTIONS ====================
function showResult(elementId, message, type) {
    const el = document.getElementById(elementId);
    el.textContent = message;
    el.className = `result show ${type}`;
    setTimeout(() => el.classList.remove('show'), 5000);
}

function showError(elementId, error) {
    const message = error.detail || error.message || 'An error occurred';
    showResult(elementId, `Error: ${message}`, 'error');
}

// ==================== TAB NAVIGATION ====================
document.addEventListener('DOMContentLoaded', () => {
    // Tab switching
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.dataset.tab;

            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            document.getElementById(targetTab).classList.add('active');

            if (targetTab === 'guests') {
                loadAllGuests();
            }
        });
    });

    // Form submissions
    document.getElementById('create-guest-form').addEventListener('submit', handleCreateGuest);
    document.getElementById('preferences-form').addEventListener('submit', handleAddPreferences);
    document.getElementById('stays-form').addEventListener('submit', handleRecordStay);
    document.getElementById('generate-offer-form').addEventListener('submit', handleGenerateOffer);
    document.getElementById('view-offers-form').addEventListener('submit', handleViewOffers);

    // Initial load
    loadAllGuests();
});

// ==================== GUESTS ====================
async function loadAllGuests() {
    const container = document.getElementById('guests-table-container');
    container.innerHTML = '<div class="loading">Loading guests...</div>';

    try {
        const response = await fetch(`/guests/`);
        if (!response.ok) throw new Error('Failed to fetch guests');
        
        const guests = await response.json();

        if (guests.length === 0) {
            container.innerHTML = '<div class="empty-state">No guests found. Create your first guest!</div>';
            return;
        }

        const table = `
            <div class="table-wrapper">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Phone</th>
                            <th>Loyalty Tier</th>
                            <th>Joined</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${guests.map(g => {
                            const loyaltyTier = g.loyalty_tier || 'Bronze';
                            const tierClass = loyaltyTier.toLowerCase();
                            return `
                            <tr>
                                <td>${g.guest_id}</td>
                                <td>${g.full_name}</td>
                                <td>${g.email}</td>
                                <td>${g.phone}</td>
                                <td><span class="badge badge-${tierClass}">${loyaltyTier}</span></td>
                                <td>${g.date_joined}</td>
                            </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `;
        container.innerHTML = table;
    } catch (error) {
        container.innerHTML = `<div class="empty-state">Error loading guests: ${error.message}</div>`;
    }
}

async function handleCreateGuest(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
        full_name: formData.get('full_name'),
        email: formData.get('email'),
        phone: formData.get('phone')
    };

    try {
        const response = await fetch(`/guests`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const error = await response.json();
            throw error;
        }

        const result = await response.json();
        showResult('create-guest-result', 
            `✓ Guest created successfully! Guest ID: ${result.guest_id}`, 
            'success'
        );
        e.target.reset();
        loadAllGuests();
    } catch (error) {
        showError('create-guest-result', error);
    }
}

// ==================== PREFERENCES ====================
async function handleAddPreferences(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const guestId = formData.get('guest_id');
    
    const data = {
        room_type: formData.get('room_type') || '',
        bed_type: formData.get('bed_type') || '',
        likes_spa: document.getElementById('likes_spa').checked,
        likes_dining: document.getElementById('likes_dining').checked,
        notes: formData.get('notes') || ''
    };

    try {
        const response = await fetch(`/guests/${guestId}/preferences`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const error = await response.json();
            throw error;
        }

        const result = await response.json();
        showResult('preferences-result', 
            `✓ ${result.message}`, 
            'success'
        );
        e.target.reset();
    } catch (error) {
        showError('preferences-result', error);
    }
}

// ==================== STAYS ====================
async function handleRecordStay(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    const data = {
        guest_id: parseInt(formData.get('guest_id')),
        room_type: formData.get('room_type'),
        nights: parseInt(formData.get('nights')),
        total_spent: parseFloat(formData.get('total_spent')),
        check_in: formData.get('check_in')
    };

    try {
        const response = await fetch(`/stays`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const error = await response.json();
            throw error;
        }

        const result = await response.json();
        showResult('stays-result', 
            `✓ ${result.message}`, 
            'success'
        );
        e.target.reset();
    } catch (error) {
        showError('stays-result', error);
    }
}

// ==================== OFFERS ====================
async function handleGenerateOffer(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const guestId = formData.get('guest_id');

    const resultDiv = document.getElementById('generate-offer-result');
    resultDiv.innerHTML = '<div class="loading">Generating AI offer...</div>';
    resultDiv.className = 'result show info';

    try {
        const response = await fetch(`/guests/${guestId}/generate-offer`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });

        if (!response.ok) {
            const error = await response.json();
            throw error;
        }

        const result = await response.json();
        const offer = result.ai_offer;

        resultDiv.innerHTML = `
            <div class="offer-card">
                <h3>🎉 AI-Generated Offer</h3>
                <p><strong>Guest ID:</strong> ${result.guest_id}</p>
                <p><strong>Offer:</strong> ${offer.description || 'Special offer generated!'}</p>
                <div class="offer-meta">
                    <span><strong>Valid Until:</strong> ${offer.valid_until || 'N/A'}</span>
                    <span><strong>Status:</strong> Stored in database ✓</span>
                </div>
            </div>
        `;
        resultDiv.className = 'result show success';
        e.target.reset();
    } catch (error) {
        resultDiv.className = 'result show error';
        resultDiv.textContent = `Error: ${error.detail || error.message || 'Failed to generate offer'}`;
    }
}

async function handleViewOffers(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const guestId = formData.get('guest_id');

    const resultDiv = document.getElementById('view-offers-result');
    resultDiv.innerHTML = '<div class="loading">Loading offers...</div>';
    resultDiv.className = 'result show info';

    try {
        const response = await fetch(`/guests/${guestId}/offers`);

        if (!response.ok) {
            const error = await response.json();
            throw error;
        }

        const result = await response.json();
        const offers = result.offers;

        if (!offers || offers.length === 0) {
            resultDiv.innerHTML = '<div class="empty-state">No offers found for this guest.</div>';
            resultDiv.className = 'result show info';
            return;
        }

        const offersHtml = offers.map(offer => `
            <div class="offer-card">
                <h3>Offer Details</h3>
                <p>${offer.offer_text}</p>
                <div class="offer-meta">
                    <span><strong>Created:</strong> ${new Date(offer.created_at).toLocaleDateString()}</span>
                    <span><strong>Valid Until:</strong> ${new Date(offer.valid_until).toLocaleDateString()}</span>
                </div>
            </div>
        `).join('');

        resultDiv.innerHTML = `
            <h3>All Offers for Guest ${guestId}</h3>
            ${offersHtml}
        `;
        resultDiv.className = 'result show success';
    } catch (error) {
        resultDiv.className = 'result show error';
        resultDiv.textContent = `Error: ${error.detail || error.message || 'Failed to load offers'}`;
    }
}