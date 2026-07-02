/* ===============================================
   ADMIN PORTAL JAVASCRIPT
   Handles admin login, system management, and reports
   =============================================== */

// ===== ADMIN LOGIN =====

function adminLogin(event) {
    event.preventDefault();
    
    const form = event.target;
    const username = form.querySelector('[name="username"]').value.trim();
    const password = form.querySelector('[name="password"]').value.trim();
    
    const result = MediQueue.verifyAdminLogin(username, password);
    
    if (result.success) {
        MediQueue.showNotification('Admin login successful!', 'success');
        
        // Hide login screen, show dashboard
        document.getElementById('admin-login-screen').style.display = 'none';
        document.getElementById('admin-dashboard').style.display = 'block';
        
        // Load all data
        loadAdminDashboard();
    } else {
        MediQueue.showNotification(result.message, 'error');
    }
}

// Admin logout
function adminLogout() {
    MediQueue.logoutAdmin();
    document.getElementById('admin-dashboard').style.display = 'none';
    document.getElementById('admin-login-screen').style.display = 'flex';
    MediQueue.showNotification('Logged out successfully', 'success');
}

// ===== LOAD ADMIN DASHBOARD =====

function loadAdminDashboard() {
    updateAdminStats();
    loadQueues();
    loadAllPatients();
    loadAllDoctors();
    loadReports();
}

// ===== UPDATE ADMIN STATS =====

function updateAdminStats() {
    const stats = MediQueue.getTodayStats();
    
    document.getElementById('admin-total-patients').textContent = stats.totalPatients;
    document.getElementById('admin-total-doctors').textContent = stats.totalDoctors;
    document.getElementById('admin-queue-count').textContent = stats.queueCount;
    document.getElementById('admin-completed-today').textContent = stats.completedToday;
}

// ===== LOAD QUEUES =====

function loadQueues() {
    const queues = MediQueue.getQueues();
    
    // Emergency queue
    const emergencyList = document.getElementById('emergency-queue-list');
    const emergencyCount = document.getElementById('emergency-queue-count');
    
    if (emergencyList) {
        if (queues.emergency.length === 0) {
            emergencyList.innerHTML = '<p class="empty-state">No emergency patients</p>';
        } else {
            emergencyList.innerHTML = queues.emergency.map(patient => `
                <div class="queue-item emergency">
                    <div class="patient-info-grid">
                        <div class="info-item">
                            <span class="label">ID:</span>
                            <span class="value">${patient.patientId}</span>
                        </div>
                        <div class="info-item">
                            <span class="label">Name:</span>
                            <span class="value">${patient.name}</span>
                        </div>
                        <div class="info-item">
                            <span class="label">Age:</span>
                            <span class="value">${patient.age}</span>
                        </div>
                        <div class="info-item">
                            <span class="label">Condition:</span>
                            <span class="value">${patient.condition}</span>
                        </div>
                    </div>
                </div>
            `).join('');
        }
    }
    
    if (emergencyCount) {
        emergencyCount.textContent = queues.emergency.length;
    }
    
    // Normal queue
    const normalList = document.getElementById('normal-queue-list');
    const normalCount = document.getElementById('normal-queue-count');
    
    if (normalList) {
        if (queues.normal.length === 0) {
            normalList.innerHTML = '<p class="empty-state">No patients in queue</p>';
        } else {
            normalList.innerHTML = queues.normal.map(patient => `
                <div class="queue-item">
                    <div class="patient-info-grid">
                        <div class="info-item">
                            <span class="label">ID:</span>
                            <span class="value">${patient.patientId}</span>
                        </div>
                        <div class="info-item">
                            <span class="label">Name:</span>
                            <span class="value">${patient.name}</span>
                        </div>
                        <div class="info-item">
                            <span class="label">Age:</span>
                            <span class="value">${patient.age}</span>
                        </div>
                        <div class="info-item">
                            <span class="label">Condition:</span>
                            <span class="value">${patient.condition}</span>
                        </div>
                    </div>
                </div>
            `).join('');
        }
    }
    
    if (normalCount) {
        normalCount.textContent = queues.normal.length;
    }
}

// ===== LOAD ALL PATIENTS =====

function loadAllPatients() {
    const patients = MediQueue.getAllPatients();
    const tableBody = document.getElementById('patients-table-body');
    
    if (!tableBody) return;
    
    if (patients.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="8" class="empty-state">No patients registered</td></tr>';
        return;
    }
    
    tableBody.innerHTML = patients.map(patient => `
        <tr>
            <td>${patient.patientId}</td>
            <td>${patient.name}</td>
            <td>${patient.age}</td>
            <td>${patient.phone}</td>
            <td>${patient.email}</td>
            <td><span class="badge ${getStatusBadgeClass(patient.status)}">${patient.status || 'Registered'}</span></td>
            <td><span class="badge ${patient.emergency ? 'danger' : ''}">${patient.emergency ? 'Yes' : 'No'}</span></td>
            <td>
                <button class="btn btn-outline" style="padding: 0.25rem 0.75rem; font-size: 0.875rem;" onclick="viewPatientDetails('${patient.patientId}')">View</button>
            </td>
        </tr>
    `).join('');
}

// Get status badge class
function getStatusBadgeClass(status) {
    switch(status) {
        case 'In Queue': return '';
        case 'In Consultation': return 'warning';
        case 'Treatment Complete': return 'success';
        default: return '';
    }
}

// View patient details
function viewPatientDetails(patientId) {
    const patient = MediQueue.getPatientById(patientId);
    if (patient) {
        alert(`Patient Details:\n\nID: ${patient.patientId}\nName: ${patient.name}\nAge: ${patient.age}\nEmail: ${patient.email}\nPhone: ${patient.phone}\nCondition: ${patient.condition}\nEmergency: ${patient.emergency ? 'Yes' : 'No'}\nStatus: ${patient.status || 'Registered'}`);
    }
}

// Search patients
document.getElementById('patient-search')?.addEventListener('input', function(e) {
    const searchTerm = e.target.value.toLowerCase();
    const patients = MediQueue.getAllPatients();
    const filtered = patients.filter(p => 
        p.name.toLowerCase().includes(searchTerm) ||
        p.patientId.toLowerCase().includes(searchTerm) ||
        p.email.toLowerCase().includes(searchTerm)
    );
    
    const tableBody = document.getElementById('patients-table-body');
    if (filtered.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="8" class="empty-state">No patients found</td></tr>';
    } else {
        tableBody.innerHTML = filtered.map(patient => `
            <tr>
                <td>${patient.patientId}</td>
                <td>${patient.name}</td>
                <td>${patient.age}</td>
                <td>${patient.phone}</td>
                <td>${patient.email}</td>
                <td><span class="badge ${getStatusBadgeClass(patient.status)}">${patient.status || 'Registered'}</span></td>
                <td><span class="badge ${patient.emergency ? 'danger' : ''}">${patient.emergency ? 'Yes' : 'No'}</span></td>
                <td>
                    <button class="btn btn-outline" style="padding: 0.25rem 0.75rem; font-size: 0.875rem;" onclick="viewPatientDetails('${patient.patientId}')">View</button>
                </td>
            </tr>
        `).join('');
    }
});

// ===== LOAD ALL DOCTORS =====

function loadAllDoctors() {
    const doctors = MediQueue.getAllDoctors();
    const grid = document.getElementById('doctors-grid');
    
    if (!grid) return;
    
    if (doctors.length === 0) {
        grid.innerHTML = '<p class="empty-state">No doctors registered</p>';
        return;
    }
    
    grid.innerHTML = doctors.map(doctor => `
        <div class="feature-card">
            <div class="feature-icon purple">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path d="M9 11a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" stroke-width="2"/>
                    <path d="M17.657 16.657L13.414 20.9a1.998 1.998 0 0 1 -2.827 0l-4.244-4.243a8 8 0 1 1 11.314 0z" stroke-width="2"/>
                </svg>
            </div>
            <h3 class="feature-title">${doctor.name}</h3>
            <p class="feature-description">
                <strong>Specialization:</strong> ${doctor.specialization}<br>
                <strong>Available:</strong> ${doctor.availableDays}<br>
                <strong>Email:</strong> ${doctor.email}<br>
                <strong>Phone:</strong> ${doctor.phone}
            </p>
        </div>
    `).join('');
}

// ===== SHOW ADD DOCTOR MODAL =====

function showAddDoctorModal() {
    const modal = document.getElementById('add-doctor-modal');
    if (modal) {
        modal.classList.add('active');
        modal.style.display = 'flex';
    }
}

// Close add doctor modal
function closeAddDoctorModal() {
    const modal = document.getElementById('add-doctor-modal');
    if (modal) {
        modal.classList.remove('active');
        modal.style.display = 'none';
    }
}

// ===== ADD DOCTOR =====

function addDoctor(event) {
    event.preventDefault();
    
    const form = event.target;
    const formData = new FormData(form);
    
    const doctorData = {
        name: formData.get('name').trim(),
        email: formData.get('email').trim(),
        phone: formData.get('phone').trim(),
        specialization: formData.get('specialization').trim(),
        availableDays: formData.get('days').trim(),
        username: formData.get('username').trim(),
        password: formData.get('password').trim()
    };
    
    // Validate
    if (!MediQueue.validateEmail(doctorData.email)) {
        MediQueue.showNotification('Invalid email format!', 'error');
        return;
    }
    
    if (!MediQueue.validatePhone(doctorData.phone)) {
        MediQueue.showNotification('Invalid phone number!', 'error');
        return;
    }
    
    // Add doctor
    const result = MediQueue.addDoctor(doctorData);
    
    if (result.success) {
        MediQueue.showNotification(result.message, 'success');
        form.reset();
        closeAddDoctorModal();
        loadAllDoctors();
        updateAdminStats();
    } else {
        MediQueue.showNotification(result.message, 'error');
    }
}

// ===== LOAD REPORTS =====

function loadReports() {
    const stats = MediQueue.getTodayStats();
    const labTests = MediQueue.getStorageData('labTests') || [];
    const transactions = MediQueue.getAllTransactions();
    
    document.getElementById('report-registrations').textContent = stats.todayRegistrations;
    document.getElementById('report-consultations').textContent = stats.completedToday;
    document.getElementById('report-emergencies').textContent = stats.emergencyCases;
    document.getElementById('report-lab-tests').textContent = labTests.length;
    document.getElementById('report-prescriptions').textContent = transactions.length;
}

// Export report
function exportReport() {
    const stats = MediQueue.getTodayStats();
    const reportData = {
        date: new Date().toLocaleDateString(),
        ...stats
    };
    
    // Create a text version of the report
    const reportText = `
MEDIQUEUE DAILY REPORT
Generated: ${MediQueue.formatDate(new Date())}

===========================================
STATISTICS
===========================================
Total Patients Registered: ${stats.totalPatients}
New Registrations Today: ${stats.todayRegistrations}
Total Doctors: ${stats.totalDoctors}
Patients in Queue: ${stats.queueCount}
Emergency Cases: ${stats.emergencyCases}
Consultations Completed Today: ${stats.completedToday}

===========================================
    `;
    
    // Download as text file
    const blob = new Blob([reportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MediQueue_Report_${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    MediQueue.showNotification('Report exported successfully!', 'success');
}

// ===== TAB SWITCHING (Admin Specific) =====

function switchAdminTab(tabName) {
    // Hide all tab contents
    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(tab => tab.classList.remove('active'));
    
    // Remove active class from all buttons
    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(btn => btn.classList.remove('active'));
    
    // Show selected tab
    const selectedTab = document.getElementById(`${tabName}-tab`);
    if (selectedTab) {
        selectedTab.classList.add('active');
    }
    
    // Add active class to clicked button
    event.target.closest('.tab-btn').classList.add('active');
    
    // Load data for the selected tab
    switch(tabName) {
        case 'queue':
            loadQueues();
            break;
        case 'patients':
            loadAllPatients();
            break;
        case 'doctors':
            loadAllDoctors();
            break;
        case 'reports':
            loadReports();
            break;
    }
}

// ===== INITIALIZATION =====

document.addEventListener('DOMContentLoaded', function() {
    // Check if admin is already logged in
    if (MediQueue.isAdminLoggedIn()) {
        document.getElementById('admin-login-screen').style.display = 'none';
        document.getElementById('admin-dashboard').style.display = 'block';
        loadAdminDashboard();
    }
    
    // Close modal when clicking outside
    const modal = document.getElementById('add-doctor-modal');
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closeAddDoctorModal();
            }
        });
    }
    
    // Auto-refresh data every 30 seconds
    setInterval(() => {
        if (MediQueue.isAdminLoggedIn()) {
            updateAdminStats();
            loadQueues();
        }
    }, 30000);
});