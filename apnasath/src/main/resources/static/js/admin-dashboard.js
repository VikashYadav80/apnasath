// Admin Dashboard JavaScript

// Check authentication and admin role
if (!localStorage.getItem(STORAGE_KEYS.TOKEN)) {
    window.location.href = 'index.html';
}

let currentAdmin = null;
let allMembers = [];
let filteredMembers = [];
let currentFilter = 'ALL';

// Initialize Admin Dashboard
document.addEventListener('DOMContentLoaded', async () => {
    currentAdmin = JSON.parse(localStorage.getItem(STORAGE_KEYS.USER));
    
    if (!currentAdmin) {
        window.location.href = 'index.html';
        return;
    }
    
    // Check if user is admin
    if (currentAdmin.role !== 'ADMIN' && currentAdmin.role !== 'SECRETARY') {
        showAlert('Access denied. Admin privileges required.', 'error');
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 2000);
        return;
    }
    
    // Update admin name
    document.getElementById('adminName').textContent = currentAdmin.name;
    
    // Load all dashboard data
    await loadAdminDashboard();
});

// Load Admin Dashboard Data
async function loadAdminDashboard() {
    try {
        await Promise.all([
            loadAdminStats(),
            loadPendingVerifications(),
            loadAllMembers(),
            loadRecentActivity()
        ]);
    } catch (error) {
        console.error('Error loading admin dashboard:', error);
        showAlert('Failed to load dashboard data', 'error');
    }
}

// Load Admin Stats
async function loadAdminStats() {
    try {
        const members = await apiCall(`/member-verification/society/${currentAdmin.societyId}`, 'GET');
        
        const pending = members.filter(m => m.verificationStatus === 'PENDING').length;
        const verified = members.filter(m => m.verificationStatus === 'VERIFIED').length;
        const rejected = members.filter(m => m.verificationStatus === 'REJECTED').length;
        
        document.getElementById('totalPending').textContent = pending;
        document.getElementById('totalVerified').textContent = verified;
        document.getElementById('totalRejected').textContent = rejected;
        document.getElementById('totalMembers').textContent = members.length;
        document.getElementById('pendingCount').textContent = pending;
        
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Load Pending Verifications
async function loadPendingVerifications() {
    try {
        const members = await apiCall(`/member-verification/society/${currentAdmin.societyId}`, 'GET');
        const pendingMembers = members.filter(m => m.verificationStatus === 'PENDING');
        
        const container = document.getElementById('pendingVerificationsList');
        
        if (pendingMembers.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-check-circle"></i>
                    <h3>All Clear!</h3>
                    <p>No pending verifications at the moment</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = pendingMembers.map(member => `
            <div class="verification-card">
                <div class="verification-header">
                    <div class="verification-avatar">
                        <i class="fas fa-user"></i>
                    </div>
                    <div class="verification-info">
                        <h3>${member.name}</h3>
                        <p>${member.email}</p>
                    </div>
                </div>
                
                <div class="verification-details">
                    <div class="detail-row">
                        <span class="detail-label">Flat Number:</span>
                        <span class="detail-value">${member.flatNumber || 'Not provided'}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Phone:</span>
                        <span class="detail-value">${member.phone || 'Not provided'}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Registration Date:</span>
                        <span class="detail-value">${new Date(member.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Role:</span>
                        <span class="detail-value">${member.role}</span>
                    </div>
                </div>
                
                <div class="verification-actions">
                    <button class="btn-verify" onclick="verifyMember(${member.id})">
                        <i class="fas fa-check"></i> Verify
                    </button>
                    <button class="btn-reject" onclick="rejectMember(${member.id})">
                        <i class="fas fa-times"></i> Reject
                    </button>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading pending verifications:', error);
        document.getElementById('pendingVerificationsList').innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Error Loading Data</h3>
                <p>${error.message || 'Failed to load pending verifications'}</p>
            </div>
        `;
    }
}

// Verify Member
async function verifyMember(userId) {
    if (!confirm('Are you sure you want to verify this member?')) {
        return;
    }
    
    try {
        await apiCall(`/member-verification/${userId}/verify`, 'POST');
        showAlert('Member verified successfully!', 'success');
        await loadAdminDashboard();
    } catch (error) {
        console.error('Error verifying member:', error);
        showAlert('Failed to verify member: ' + error.message, 'error');
    }
}

// Reject Member
async function rejectMember(userId) {
    const reason = prompt('Enter reason for rejection (optional):');
    
    if (reason === null) return; // User cancelled
    
    if (!confirm('Are you sure you want to reject this member?')) {
        return;
    }
    
    try {
        await apiCall(`/member-verification/${userId}/reject`, 'POST', { reason: reason || 'No reason provided' });
        showAlert('Member rejected', 'success');
        await loadAdminDashboard();
    } catch (error) {
        console.error('Error rejecting member:', error);
        showAlert('Failed to reject member: ' + error.message, 'error');
    }
}

// Load All Members
async function loadAllMembers() {
    try {
        const members = await apiCall(`/member-verification/society/${currentAdmin.societyId}`, 'GET');
        allMembers = members;
        filteredMembers = members;
        displayMembersTable();
    } catch (error) {
        console.error('Error loading members:', error);
    }
}

// Display Members Table
function displayMembersTable() {
    const container = document.getElementById('allMembersList');
    
    if (filteredMembers.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-users"></i>
                <h3>No Members Found</h3>
                <p>No members match the current filter</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = `
        <div class="table-responsive">
            <table>
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Flat No.</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${filteredMembers.map(member => `
                        <tr>
                            <td><strong>${member.name}</strong></td>
                            <td>${member.email}</td>
                            <td>${member.phone || 'N/A'}</td>
                            <td>${member.flatNumber || 'N/A'}</td>
                            <td>${member.role}</td>
                            <td>
                                <span class="status-badge status-${member.verificationStatus.toLowerCase()}">
                                    ${member.verificationStatus}
                                </span>
                            </td>
                            <td>
                                ${member.verificationStatus === 'PENDING' ? `
                                    <button class="btn-verify" onclick="verifyMember(${member.id})" style="font-size: 0.85rem; padding: 5px 10px;">
                                        <i class="fas fa-check"></i> Verify
                                    </button>
                                ` : member.verificationStatus === 'REJECTED' ? `
                                    <button class="btn-verify" onclick="verifyMember(${member.id})" style="font-size: 0.85rem; padding: 5px 10px;">
                                        <i class="fas fa-redo"></i> Re-verify
                                    </button>
                                ` : `
                                    <span style="color: #27ae60;">
                                        <i class="fas fa-check-circle"></i> Verified
                                    </span>
                                `}
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

// Filter by Status
function filterByStatus(status) {
    currentFilter = status;
    
    // Update active tab
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    event.target.classList.add('active');
    
    if (status === 'ALL') {
        filteredMembers = allMembers;
    } else {
        filteredMembers = allMembers.filter(m => m.verificationStatus === status);
    }
    
    displayMembersTable();
}

// Filter Members by Search
function filterMembers() {
    const searchTerm = document.getElementById('memberSearchInput').value.toLowerCase();
    
    filteredMembers = allMembers.filter(member => {
        const matchesSearch = 
            member.name.toLowerCase().includes(searchTerm) ||
            member.email.toLowerCase().includes(searchTerm) ||
            (member.phone && member.phone.includes(searchTerm)) ||
            (member.flatNumber && member.flatNumber.toLowerCase().includes(searchTerm));
        
        const matchesStatus = currentFilter === 'ALL' || member.verificationStatus === currentFilter;
        
        return matchesSearch && matchesStatus;
    });
    
    displayMembersTable();
}

// Load Recent Activity
async function loadRecentActivity() {
    try {
        const members = await apiCall(`/member-verification/society/${currentAdmin.societyId}`, 'GET');
        const recentMembers = members
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 10);
        
        const container = document.getElementById('recentActivity');
        
        if (recentMembers.length === 0) {
            container.innerHTML = '<p class="text-muted">No recent activity</p>';
            return;
        }
        
        container.innerHTML = recentMembers.map(member => `
            <div class="activity-item">
                <div class="activity-icon ${member.verificationStatus === 'VERIFIED' ? 'success' : member.verificationStatus === 'REJECTED' ? 'error' : 'warning'}">
                    <i class="fas fa-user-${member.verificationStatus === 'VERIFIED' ? 'check' : member.verificationStatus === 'REJECTED' ? 'times' : 'clock'}"></i>
                </div>
                <div class="activity-content">
                    <p><strong>${member.name}</strong> - ${member.verificationStatus}</p>
                    <span class="activity-time">${new Date(member.createdAt).toLocaleString()}</span>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading recent activity:', error);
    }
}

// Show Admin Section
function showAdminSection(section) {
    // Hide all sections
    document.querySelectorAll('.content-section').forEach(sec => {
        sec.classList.remove('active');
    });
    
    // Show selected section
    document.getElementById(`${section}-section`).classList.add('active');
    
    // Update menu
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
    });
    event.target.closest('.menu-item').classList.add('active');
    
    // Load section data
    switch(section) {
        case 'pending-verifications':
            loadPendingVerifications();
            break;
        case 'all-members':
            loadAllMembers();
            break;
        case 'society-management':
            loadSocietyManagement();
            break;
        case 'help-requests':
            loadAdminHelpRequests();
            break;
        case 'items':
            loadAdminItems();
            break;
    }
}

// Load Society Management
async function loadSocietyManagement() {
    try {
        const society = await apiCall(`/society/${currentAdmin.societyId}`, 'GET');
        
        document.getElementById('societyManagement').innerHTML = `
            <h3>${society.name}</h3>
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
                <div class="info-label">Registration Code:</div>
                <div class="info-value"><strong>${society.registrationCode}</strong></div>
            </div>
            <div class="info-row">
                <div class="info-label">Total Flats:</div>
                <div class="info-value">${society.totalFlats || 'N/A'}</div>
            </div>
            <div class="info-row">
                <div class="info-label">Total Blocks:</div>
                <div class="info-value">${society.totalBlocks || 'N/A'}</div>
            </div>
        `;
    } catch (error) {
        console.error('Error loading society:', error);
    }
}

// Load Admin Help Requests
async function loadAdminHelpRequests() {
    try {
        const helpRequests = await apiCall(`/help-requests/society/${currentAdmin.societyId}`, 'GET');
        
        const container = document.getElementById('adminHelpRequestsList');
        
        if (helpRequests.length === 0) {
            container.innerHTML = '<p class="text-muted">No help requests found</p>';
            return;
        }
        
        container.innerHTML = helpRequests.map(request => `
            <div class="help-card">
                <div class="help-header">
                    <h3>${request.title}</h3>
                    <span class="priority-badge priority-${request.priority.toLowerCase()}">
                        ${request.priority}
                    </span>
                </div>
                <p class="help-description">${request.description}</p>
                <div class="help-meta">
                    <span><i class="fas fa-user"></i> ${request.requesterName} (${request.requesterFlat})</span>
                    <span class="status-badge status-${request.status.toLowerCase()}">${request.status}</span>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading help requests:', error);
    }
}

// Load Admin Items
async function loadAdminItems() {
    try {
        const items = await apiCall(`/shared-items/society/${currentAdmin.societyId}`, 'GET');
        
        const container = document.getElementById('adminItemsList');
        
        if (items.length === 0) {
            container.innerHTML = '<p class="text-muted">No items found</p>';
            return;
        }
        
        container.innerHTML = items.map(item => `
            <div class="item-card">
                <h3>${item.itemName}</h3>
                <p>${item.description}</p>
                <div class="item-meta">
                    <span><strong>₹${item.price}</strong></span>
                    <span class="condition-badge">${item.condition}</span>
                    <span><i class="fas fa-user"></i> ${item.ownerName}</span>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading items:', error);
    }
}

// Refresh Dashboard
async function refreshDashboard() {
    showAlert('Refreshing dashboard...', 'info');
    await loadAdminDashboard();
    showAlert('Dashboard refreshed!', 'success');
}

// Close Modal
function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}
