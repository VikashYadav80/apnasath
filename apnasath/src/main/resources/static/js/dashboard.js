// Dashboard specific JavaScript

// Check authentication
if (!localStorage.getItem(STORAGE_KEYS.TOKEN)) {
    window.location.href = 'index.html';
}

let currentUser = null;
let societyData = null;

// Initialize Dashboard
document.addEventListener('DOMContentLoaded', async () => {
    currentUser = JSON.parse(localStorage.getItem(STORAGE_KEYS.USER));
    
    if (!currentUser) {
        window.location.href = 'index.html';
        return;
    }
    
    // Update user name
    document.getElementById('userName').textContent = currentUser.name;
    
    // Show admin dashboard link for admin/secretary
    if (currentUser.role === 'ADMIN' || currentUser.role === 'SECRETARY') {
        const adminLink = document.getElementById('adminDashboardLink');
        if (adminLink) {
            adminLink.style.display = 'flex';
        }
    }
    
    // Load all dashboard data
    await loadDashboardData();
    await loadSocietyInfo();
    await loadProfileInfo();
    await loadMembers();
    
    // Show verification status message
    if (currentUser.verificationStatus === 'PENDING') {
        showAlert('Your account is pending verification by society secretary.', 'info');
    }
});

// Section Navigation
function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Remove active from all menu items
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Show selected section
    document.getElementById(`${sectionName}-section`).classList.add('active');
    
    // Add active to clicked menu item
    event.currentTarget.classList.add('active');
    
    // Load section-specific data
    if (sectionName === 'society') {
        loadSocietyInfo();
    } else if (sectionName === 'profile') {
        loadProfileInfo();
    } else if (sectionName === 'members') {
        loadMembers();
    }
}

// Load Dashboard Data
async function loadDashboardData() {
    try {
        if (!currentUser.societyId) return;
        
        // Load help requests count
        const helpCountData = await apiCall(`/help-requests/society/${currentUser.societyId}/count/open`, 'GET');
        document.getElementById('totalHelps').textContent = helpCountData.count || '0';
        
        // Load available items count
        const itemsCountData = await apiCall(`/shared-items/society/${currentUser.societyId}/count/available`, 'GET');
        document.getElementById('totalItems').textContent = itemsCountData.count || '0';
        
        // Emergency count (mock for now)
        document.getElementById('emergencies').textContent = '0';
        
        // Load my help requests for activity
        const myRequests = await apiCall('/help-requests/my-requests', 'GET');
        const myItems = await apiCall('/shared-items/my-items', 'GET');
        
        // Show recent activity
        const activityList = document.getElementById('activityList');
        let activityHTML = '';
        
        // Add recent help requests
        if (myRequests && myRequests.length > 0) {
            myRequests.slice(0, 2).forEach(req => {
                const timeAgo = getTimeAgo(req.createdAt);
                activityHTML += `
                    <div class="activity-item">
                        <div class="activity-icon">
                            <i class="fas fa-hands-helping"></i>
                        </div>
                        <div class="activity-content">
                            <h4>You requested: ${req.title}</h4>
                            <p>${timeAgo} • Status: ${req.status}</p>
                        </div>
                    </div>
                `;
            });
        }
        
        // Add recent shared items
        if (myItems && myItems.length > 0) {
            myItems.slice(0, 2).forEach(item => {
                const timeAgo = getTimeAgo(item.createdAt);
                activityHTML += `
                    <div class="activity-item">
                        <div class="activity-icon">
                            <i class="fas fa-exchange-alt"></i>
                        </div>
                        <div class="activity-content">
                            <h4>You shared: ${item.itemName}</h4>
                            <p>${timeAgo} • Status: ${item.status}</p>
                        </div>
                    </div>
                `;
            });
        }
        
        if (activityHTML === '') {
            activityHTML = '<p style="text-align:center;color:#666;padding:20px;">No recent activity</p>';
        }
        
        activityList.innerHTML = activityHTML;
        
        // Load help requests list
        await loadHelpRequests();
        
        // Load shared items list
        await loadSharedItems();
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        showAlert('Failed to load dashboard data', 'error');
    }
}

// Helper function to calculate time ago
function getTimeAgo(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);
    
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days} day${days > 1 ? 's' : ''} ago`;
    const months = Math.floor(days / 30);
    return `${months} month${months > 1 ? 's' : ''} ago`;
}

// Load Society Info
async function loadSocietyInfo() {
    try {
        console.log('Loading society info for societyId:', currentUser.societyId);
        
        if (!currentUser.societyId) {
            console.error('No society ID found for current user');
            document.getElementById('societyInfo').innerHTML = `
                <div class="alert alert-warning">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>No society associated with your account. Please contact admin.</p>
                </div>
            `;
            return;
        }
        
        console.log('Fetching society data from API...');
        const society = await apiCall(`/society/${currentUser.societyId}`, 'GET');
        console.log('Society data received:', society);
        
        if (!society) {
            throw new Error('No society data received from server');
        }
        
        societyData = society;
        
        const societyInfo = document.getElementById('societyInfo');
        if (!societyInfo) {
            console.error('Society info element not found');
            return;
        }
        
        societyInfo.innerHTML = `
            <div class="info-row">
                <div class="info-label">Society Name:</div>
                <div class="info-value">${society.name}</div>
            </div>
            <div class="info-row">
                <div class="info-label">Address:</div>
                <div class="info-value">${society.address}</div>
            </div>
            <div class="info-row">
                <div class="info-label">City:</div>
                <div class="info-value">${society.city}, ${society.state}</div>
            </div>
            <div class="info-row">
                <div class="info-label">Pincode:</div>
                <div class="info-value">${society.pincode}</div>
            </div>
            <div class="info-row">
                <div class="info-label">Total Flats:</div>
                <div class="info-value">${society.totalFlats || 'N/A'}</div>
            </div>
            <div class="info-row">
                <div class="info-label">Total Blocks:</div>
                <div class="info-value">${society.totalBlocks || 'N/A'}</div>
            </div>
            <div class="info-row">
                <div class="info-label">Registration Code:</div>
                <div class="info-value">${society.registrationCode}</div>
            </div>
        `;
    } catch (error) {
        console.error('Error loading society info:', error);
        showAlert('Failed to load society information: ' + (error.message || 'Unknown error'), 'error');
    }
}

// Load Profile Info
async function loadProfileInfo() {
    try {
        // Load profile from currentUser
        const profileInfo = document.getElementById('profileInfo');
        profileInfo.innerHTML = `
            <h2>${currentUser.name}</h2>
            <p>${currentUser.email}</p>
        `;
        
        const profileDetails = document.getElementById('profileDetails');
        profileDetails.innerHTML = `
            <div class="info-row">
                <div class="info-label">Name:</div>
                <div class="info-value">${currentUser.name}</div>
            </div>
            <div class="info-row">
                <div class="info-label">Email:</div>
                <div class="info-value">${currentUser.email}</div>
            </div>
            <div class="info-row">
                <div class="info-label">Phone:</div>
                <div class="info-value">${currentUser.phone || 'N/A'}</div>
            </div>
            <div class="info-row">
                <div class="info-label">Flat Number:</div>
                <div class="info-value">${currentUser.flatNumber || 'N/A'}</div>
            </div>
            <div class="info-row">
                <div class="info-label">Role:</div>
                <div class="info-value">${currentUser.role || 'MEMBER'}</div>
            </div>
            <div class="info-row">
                <div class="info-label">Verification Status:</div>
                <div class="info-value">
                    <span class="badge ${currentUser.verificationStatus === 'VERIFIED' ? 'badge-available' : 'badge-medium'}">
                        ${currentUser.verificationStatus || 'PENDING'}
                    </span>
                </div>
            </div>
        `;
    } catch (error) {
        console.error('Error loading profile info:', error);
        showAlert('Failed to load profile information', 'error');
    }
}

// Load Members
async function loadMembers() {
    try {
        const membersList = document.getElementById('membersList');
        document.getElementById('totalMembers').textContent = '15';
        
        // Mock data - In production, this would be an API call
        const members = [
            { name: 'Rahul Sharma', flat: 'A-101', status: 'verified' },
            { name: 'Priya Patel', flat: 'B-205', status: 'verified' },
            { name: 'Amit Kumar', flat: 'C-301', status: 'pending' },
            { name: 'Neha Singh', flat: 'A-102', status: 'verified' },
            { name: 'Vikram Mehta', flat: 'B-206', status: 'verified' }
        ];
        
        membersList.innerHTML = members.map(member => `
            <div class="member-card">
                <div class="member-avatar">
                    <i class="fas fa-user"></i>
                </div>
                <div class="member-name">${member.name}</div>
                <div class="member-flat">Flat ${member.flat}</div>
                <span class="member-status status-${member.status}">
                    ${member.status === 'verified' ? 'Verified' : 'Pending'}
                </span>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading members:', error);
        document.getElementById('membersList').innerHTML = '<p class="text-muted">Error loading members</p>';
    }
}

// Modal Functions
function showHelpRequestModal() {
    document.getElementById('helpRequestModal').classList.add('active');
}

function showItemSharingModal() {
    document.getElementById('itemSharingModal').classList.add('active');
}

function showEmergencyModal() {
    showAlert('Emergency Alert feature coming soon!', 'info');
}

// Submit Help Request
async function submitHelpRequest(event) {
    event.preventDefault();
    
    const button = event.target.querySelector('button[type="submit"]');
    const helpData = {
        title: document.getElementById('helpTitle').value.trim(),
        description: document.getElementById('helpDescription').value.trim(),
        category: document.getElementById('helpCategory').value,
        priority: document.getElementById('helpPriority').value
    };
    
    try {
        setLoading(button, true);
        
        const result = await apiCall('/help-requests', 'POST', helpData);
        
        showAlert('✅ Help request submitted successfully! Community members can now see it.', 'success');
        closeModal('helpRequestModal');
        event.target.reset();
        
        // Reload help requests
        await loadDashboardData();
        
    } catch (error) {
        showAlert(error.message || 'Failed to submit help request', 'error');
    } finally {
        setLoading(button, false);
    }
}

// Submit Item Sharing
async function submitItemSharing(event) {
    event.preventDefault();
    
    const button = event.target.querySelector('button[type="submit"]');
    
    const itemData = {
        itemName: document.getElementById('itemName').value.trim(),
        category: document.getElementById('itemCategory').value,
        description: document.getElementById('itemDescription').value.trim(),
        condition: document.getElementById('itemCondition').value,
        price: parseFloat(document.getElementById('itemPrice').value),
        contactNumber: document.getElementById('contactNumber').value.trim(),
        isForSale: true
    };
    
    try {
        setLoading(button, true);
        
        const result = await apiCall('/shared-items', 'POST', itemData);
        
        showAlert('Item successfully listed for sale! ✅', 'success');
        closeModal('itemSharingModal');
        event.target.reset();
        
        // Reload items
        await loadDashboardData();
        
    } catch (error) {
        showAlert(error.message || 'Failed to list item', 'error');
    } finally {
        setLoading(button, false);
    }
}

// Load Help Requests
async function loadHelpRequests() {
    try {
        if (!currentUser.societyId) return;
        
        const requests = await apiCall(`/help-requests/society/${currentUser.societyId}`, 'GET');
        
        const helpRequestsList = document.getElementById('helpRequestsList');
        if (!helpRequestsList) return;
        
        if (requests && requests.length > 0) {
            helpRequestsList.innerHTML = requests.map(req => {
                // Priority badge color
                let priorityColor = '#28a745'; // LOW - green
                let priorityIcon = '🟢';
                if (req.priority === 'MEDIUM') {
                    priorityColor = '#ffc107';
                    priorityIcon = '🟡';
                } else if (req.priority === 'HIGH') {
                    priorityColor = '#fd7e14';
                    priorityIcon = '🟠';
                } else if (req.priority === 'CRITICAL') {
                    priorityColor = '#dc3545';
                    priorityIcon = '🔴';
                }
                
                // Status badge
                let statusBadge = '';
                let statusClass = 'status-open';
                if (req.status === 'OPEN') {
                    statusBadge = '<span class="status-badge status-open">🔵 Help Needed</span>';
                } else if (req.status === 'IN_PROGRESS') {
                    statusBadge = '<span class="status-badge status-progress">🟡 Someone Helping</span>';
                    statusClass = 'status-progress';
                } else if (req.status === 'RESOLVED') {
                    statusBadge = '<span class="status-badge status-resolved">✅ Resolved</span>';
                    statusClass = 'status-resolved';
                }
                
                // Check if current user is requester
                const isRequester = req.requesterEmail === currentUser.email;
                
                // Check if current user is helper
                const isHelper = req.helperEmail === currentUser.email;
                
                // Category icon
                const categoryIcons = {
                    'GENERAL': '🔧',
                    'MEDICAL': '🏥',
                    'HOUSEHOLD': '🏠',
                    'TECHNICAL': '💻',
                    'CHILD_CARE': '👶',
                    'ELDERLY_CARE': '👴',
                    'EMERGENCY': '🚨',
                    'OTHER': '📌'
                };
                const categoryIcon = categoryIcons[req.category] || '📌';
                
                // Action buttons based on status and user
                let actionButtons = '';
                
                if (req.status === 'OPEN' && !isRequester) {
                    // If open and current user is not the requester
                    actionButtons = `
                        <button class="btn-help" onclick="acceptHelpRequest(${req.id})">
                            <i class="fas fa-hand-holding-heart"></i> I Can Help!
                        </button>
                    `;
                } else if (req.status === 'IN_PROGRESS' && (isRequester || isHelper)) {
                    // If in progress and current user is requester or helper
                    actionButtons = `
                        <button class="btn-resolve" onclick="resolveHelpRequest(${req.id})">
                            <i class="fas fa-check-circle"></i> Mark as Resolved
                        </button>
                    `;
                } else if (req.status === 'OPEN' && isRequester) {
                    actionButtons = `
                        <button class="btn-disabled" disabled>
                            <i class="fas fa-hourglass-half"></i> Waiting for Help...
                        </button>
                    `;
                }
                
                return `
                    <div class="help-card ${statusClass}">
                        <div class="help-header">
                            <div class="help-title-section">
                                <h3>${categoryIcon} ${req.title}</h3>
                                <div style="display: flex; gap: 0.5rem; margin-top: 0.5rem;">
                                    <span class="priority-badge" style="background: ${priorityColor}">
                                        ${priorityIcon} ${req.priority}
                                    </span>
                                    ${statusBadge}
                                </div>
                            </div>
                        </div>
                        
                        <div class="help-description">
                            ${req.description}
                        </div>
                        
                        <div class="help-requester-info">
                            <div class="requester-header">
                                <i class="fas fa-user"></i>
                                <strong>Requested By:</strong>
                            </div>
                            <div class="requester-details">
                                <span><i class="fas fa-user-circle"></i> ${req.requesterName}</span>
                                <span><i class="fas fa-home"></i> ${req.requesterFlat || 'N/A'}</span>
                                <span><i class="fas fa-clock"></i> ${getTimeAgo(req.createdAt)}</span>
                            </div>
                        </div>
                        
                        ${req.helperName ? `
                            <div class="helper-info">
                                <i class="fas fa-hands-helping"></i>
                                <span><strong>Helper:</strong> ${req.helperName} (${req.helperFlat || 'N/A'})</span>
                            </div>
                        ` : ''}
                        
                        ${req.resolvedAt ? `
                            <div class="resolved-info">
                                <i class="fas fa-check-circle"></i>
                                <span><strong>Resolved:</strong> ${getTimeAgo(req.resolvedAt)}</span>
                            </div>
                        ` : ''}
                        
                        <div class="help-actions">
                            ${actionButtons}
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            helpRequestsList.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 3rem;">
                    <i class="fas fa-hands-helping" style="font-size: 4rem; color: #ccc; margin-bottom: 1rem;"></i>
                    <p style="color: #666; font-size: 1.1rem;">No help requests yet!</p>
                    <p style="color: #999;">Be the first to request help 😊</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading help requests:', error);
        const helpRequestsList = document.getElementById('helpRequestsList');
        if (helpRequestsList) {
            helpRequestsList.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 2rem; color: #dc3545;">
                    <i class="fas fa-exclamation-triangle" style="font-size: 3rem; margin-bottom: 1rem;"></i>
                    <p>Error loading help requests. Please refresh the page.</p>
                </div>
            `;
        }
    }
}

// Load Shared Items
async function loadSharedItems() {
    try {
        if (!currentUser.societyId) return;
        
        // Load all society items (available + sold)
        const items = await apiCall(`/shared-items/society/${currentUser.societyId}`, 'GET');
        
        const itemsList = document.getElementById('itemsList');
        if (!itemsList) return;
        
        if (items && items.length > 0) {
            itemsList.innerHTML = items.map(item => {
                // Determine status badge
                let statusClass = 'status-available';
                let statusText = '🟢 Available for Sale';
                
                if (item.status === 'BORROWED') {
                    statusClass = 'status-borrowed';
                    statusText = '🔴 Sold Out';
                }
                
                // Check if current user is owner
                const isOwner = item.ownerEmail === currentUser.email;
                
                // Condition badge
                const conditionBadge = item.condition ? `
                    <span class="condition-badge">${getConditionText(item.condition)}</span>
                ` : '';
                
                // Decide action buttons
                let actionButtons = '';
                
                if (isOwner) {
                    // If owner
                    if (item.status === 'AVAILABLE') {
                        actionButtons = `
                            <button class="btn-delete" onclick="deleteItem(${item.id})">
                                <i class="fas fa-trash"></i> Remove Listing
                            </button>
                        `;
                    } else {
                        actionButtons = `
                            <button class="btn-disabled" disabled>
                                <i class="fas fa-check-circle"></i> Sold
                            </button>
                        `;
                    }
                } else if (item.status === 'AVAILABLE') {
                    // If available, show contact button
                    actionButtons = `
                        <button class="btn-contact" onclick="contactSeller('${item.contactNumber}', '${item.ownerName}')">
                            <i class="fas fa-phone"></i> Contact Seller
                        </button>
                        <button class="btn-borrow" onclick="markAsSold(${item.id})">
                            <i class="fas fa-shopping-cart"></i> Mark as Bought
                        </button>
                    `;
                } else {
                    // Already sold
                    actionButtons = `
                        <button class="btn-disabled" disabled>
                            <i class="fas fa-times"></i> Sold Out
                        </button>
                    `;
                }
                
                return `
                    <div class="item-card">
                        <div class="item-header">
                            <div class="item-title">
                                <h3><i class="fas fa-tag"></i> ${item.itemName}</h3>
                                <div style="display: flex; gap: 0.5rem; margin-top: 0.5rem;">
                                    <span class="item-category">${item.category || 'General'}</span>
                                    ${conditionBadge}
                                </div>
                            </div>
                            <div class="item-status ${statusClass}">
                                ${statusText}
                            </div>
                        </div>
                        
                        <div class="item-price">
                            <i class="fas fa-rupee-sign"></i>
                            <span class="price-amount">${item.price ? item.price.toLocaleString('en-IN') : 'N/A'}</span>
                        </div>
                        
                        <div class="item-description">
                            ${item.description || 'No description provided'}
                        </div>
                        
                        <div class="seller-info">
                            <div class="seller-header">
                                <i class="fas fa-user-circle"></i>
                                <strong>Seller Details</strong>
                            </div>
                            <div class="seller-details">
                                <div class="seller-row">
                                    <i class="fas fa-user"></i>
                                    <span>${item.ownerName}</span>
                                </div>
                                <div class="seller-row">
                                    <i class="fas fa-home"></i>
                                    <span>${item.ownerFlat || 'N/A'}</span>
                                </div>
                                ${item.contactNumber ? `
                                    <div class="seller-row">
                                        <i class="fas fa-phone"></i>
                                        <span>${item.contactNumber}</span>
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                        
                        <div class="item-actions">
                            ${actionButtons}
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            itemsList.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 3rem;">
                    <i class="fas fa-box-open" style="font-size: 4rem; color: #ccc; margin-bottom: 1rem;"></i>
                    <p style="color: #666; font-size: 1.1rem;">No items listed yet!</p>
                    <p style="color: #999;">Be the first to list an item 😊</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading shared items:', error);
        const itemsList = document.getElementById('itemsList');
        if (itemsList) {
            itemsList.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 2rem; color: #dc3545;">
                    <i class="fas fa-exclamation-triangle" style="font-size: 3rem; margin-bottom: 1rem;"></i>
                    <p>Error loading items. Please refresh the page.</p>
                </div>
            `;
        }
    }
}

// Helper function for condition text
function getConditionText(condition) {
    const conditionMap = {
        'NEW': '✨ Brand New',
        'LIKE_NEW': '⭐ Like New',
        'GOOD': '👍 Good Condition',
        'FAIR': '👌 Fair',
        'USED': '📦 Used'
    };
    return conditionMap[condition] || condition;
}

// Contact seller function
function contactSeller(phone, sellerName) {
    if (phone) {
        const message = `Hi ${sellerName}, I'm interested in the item you listed on ApnaSath.`;
        const whatsappUrl = `https://wa.me/91${phone}?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');
    } else {
        showAlert('Contact number not available', 'error');
    }
}

// Mark as sold (same as borrow)
async function markAsSold(itemId) {
    if (!confirm('Are you sure you want to mark this item as bought?')) return;
    await borrowItem(itemId);
}

// Member Search
document.getElementById('memberSearch')?.addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase();
    const memberCards = document.querySelectorAll('.member-card');
    
    memberCards.forEach(card => {
        const name = card.querySelector('.member-name').textContent.toLowerCase();
        const flat = card.querySelector('.member-flat').textContent.toLowerCase();
        
        if (name.includes(searchTerm) || flat.includes(searchTerm)) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
});

// Borrow Item Function
async function borrowItem(itemId) {
    try {
        const confirmation = confirm('Do you want to borrow this item?');
        if (!confirmation) return;
        
        await apiCall(`/shared-items/${itemId}/borrow`, 'POST');
        showAlert('Item successfully borrowed! Owner will be notified.', 'success');
        await loadSharedItems(); // Refresh list
    } catch (error) {
        console.error('Error borrowing item:', error);
        showAlert('Failed to borrow item. Please try again.', 'error');
    }
}

// Return Item Function
async function returnItem(itemId) {
    try {
        const confirmation = confirm('Are you returning this item?');
        if (!confirmation) return;
        
        await apiCall(`/shared-items/${itemId}/return`, 'POST');
        showAlert('Item successfully returned! Thank you for returning on time.', 'success');
        await loadSharedItems(); // Refresh list
    } catch (error) {
        console.error('Error returning item:', error);
        showAlert('Failed to return item. Please try again.', 'error');
    }
}

// Delete Item Function
async function deleteItem(itemId) {
    try {
        const confirmation = confirm('Are you sure you want to delete this item? This action cannot be undone!');
        if (!confirmation) return;
        
        await apiCall(`/shared-items/${itemId}`, 'DELETE');
        showAlert('Item successfully deleted!', 'success');
        await loadSharedItems(); // Refresh list
    } catch (error) {
        console.error('Error deleting item:', error);
        showAlert('Failed to delete item. ' + (error.message || 'Please try again.'), 'error');
    }
}

// Accept Help Request Function
async function acceptHelpRequest(requestId) {
    try {
        const confirmation = confirm('Do you want to help with this request? Your name will be shown to the requester.');
        if (!confirmation) return;
        
        await apiCall(`/help-requests/${requestId}/accept`, 'POST');
        showAlert('✅ Thank you for helping! The requester has been notified.', 'success');
        await loadHelpRequests(); // Refresh list
    } catch (error) {
        console.error('Error accepting help request:', error);
        showAlert('Failed to accept help request. ' + (error.message || 'Please try again.'), 'error');
    }
}

// Resolve Help Request Function
async function resolveHelpRequest(requestId) {
    try {
        const confirmation = confirm('Has this help request been resolved?');
        if (!confirmation) return;
        
        await apiCall(`/help-requests/${requestId}/resolve`, 'POST');
        showAlert('✅ Help request resolved! Thank you for helping each other! 🙏', 'success');
        await loadHelpRequests(); // Refresh list
    } catch (error) {
        console.error('Error resolving help request:', error);
        showAlert('Failed to resolve help request. ' + (error.message || 'Please try again.'), 'error');
    }
}

