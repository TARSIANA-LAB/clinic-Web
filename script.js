/* ===============================================
   MEDIQUEUE - MAIN JAVASCRIPT FILE (COMPLETE FIX)
   Shared functions and data management
   WITH AUTOMATIC PATIENT ID GENERATION + PRESCRIPTION FIX
   =============================================== */

// ===== DATA STORAGE =====
// We use localStorage to store data (simulating a database)

// Initialize storage with some demo data if empty
function initializeStorage() {
    if (!localStorage.getItem('patients')) {
        localStorage.setItem('patients', JSON.stringify([]));
    }
    if (!localStorage.getItem('doctors')) {
        // Add demo doctors
        const doctors = [
            {
                id: 'D001',
                name: 'Dr. Sarah Johnson',
                email: 'sarah.johnson@mediqueue.com',
                phone: '0712345678',
                specialization: 'General Practitioner',
                availableDays: 'Mon, Wed, Fri',
                username: 'doctor1',
                password: 'doctor123'
            },
            {
                id: 'D002',
                name: 'Dr. Michael Chen',
                email: 'michael.chen@mediqueue.com',
                phone: '0723456789',
                specialization: 'Pediatrician',
                availableDays: 'Tue, Thu, Sat',
                username: 'doctor2',
                password: 'doctor123'
            }
        ];
        localStorage.setItem('doctors', JSON.stringify(doctors));
    }
    if (!localStorage.getItem('labTechs')) {
        // Add demo lab technicians
        const labTechs = [
            {
                id: 'LAB001',
                name: 'John Smith',
                email: 'john.smith@mediqueue.com',
                phone: '0734567890',
                specialization: 'Clinical Laboratory Technician',
                username: 'lab1',
                password: 'lab123'
            },
            {
                id: 'LAB002',
                name: 'Mary Williams',
                email: 'mary.williams@mediqueue.com',
                phone: '0745678901',
                specialization: 'Medical Laboratory Technologist',
                username: 'lab2',
                password: 'lab123'
            }
        ];
        localStorage.setItem('labTechs', JSON.stringify(labTechs));
    }
    if (!localStorage.getItem('pharmacists')) {
        // Add demo pharmacists
        const pharmacists = [
            {
                id: 'PHARM001',
                username: 'pharm1',
                password: 'pharm123',
                name: 'Jane Pharmacist',
                email: 'pharmacist@mediqueue.com',
                phone: '+254712345678',
                createdAt: new Date().toISOString()
            },
            {
                id: 'PHARM002',
                username: 'pharm2',
                password: 'pharm123',
                name: 'Robert Dispenser',
                email: 'robert@mediqueue.com',
                phone: '+254723456789',
                createdAt: new Date().toISOString()
            }
        ];
        localStorage.setItem('pharmacists', JSON.stringify(pharmacists));
    }
    if (!localStorage.getItem('queues')) {
        localStorage.setItem('queues', JSON.stringify({
            emergency: [],
            normal: []
        }));
    }
    if (!localStorage.getItem('visits')) {
        localStorage.setItem('visits', JSON.stringify([]));
    }
    if (!localStorage.getItem('consultations')) {
        localStorage.setItem('consultations', JSON.stringify([]));
    }
    if (!localStorage.getItem('transactions')) {
        localStorage.setItem('transactions', JSON.stringify([]));
    }
    if (!localStorage.getItem('labTests')) {
        localStorage.setItem('labTests', JSON.stringify([]));
    }
    if (!localStorage.getItem('notifications')) {
        localStorage.setItem('notifications', JSON.stringify([]));
    }
}

// Call initialization when page loads
initializeStorage();

// ===== HELPER FUNCTIONS =====

// Get data from localStorage
function getStorageData(key) {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : null;
}

// Save data to localStorage
function setStorageData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

// Generate unique ID
function generateId(prefix) {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `${prefix}${timestamp}${random}`;
}

// ===== AUTOMATIC ID GENERATION =====

// Generate automatic Patient ID
function generatePatientId() {
    const patients = getStorageData('patients');
    
    if (!patients || patients.length === 0) {
        return 'P001'; // First patient
    }
    
    // Find the highest number
    let maxNumber = 0;
    patients.forEach(patient => {
        const num = parseInt(patient.patientId.replace('P', ''));
        if (!isNaN(num) && num > maxNumber) {
            maxNumber = num;
        }
    });
    
    // Generate next ID
    const nextNumber = maxNumber + 1;
    return 'P' + String(nextNumber).padStart(3, '0'); // P001, P002, etc.
}

// Format date to readable string
function formatDate(date) {
    const d = new Date(date);
    return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Format currency (Kenyan Shillings)
function formatCurrency(amount) {
    return `KES ${Number(amount).toLocaleString()}`;
}

// ===== NOTIFICATION SYSTEM =====

// Show notification toast
function showNotification(message, type = 'success') {
    const toast = document.getElementById('notification-toast');
    if (!toast) return;
    
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    // Hide after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ===== VALIDATION FUNCTIONS =====

// Validate email format
function validateEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

// Validate phone number (Kenyan format: 07XXXXXXXX)
function validatePhone(phone) {
    const regex = /^07\d{8}$/;
    return regex.test(phone);
}

// Validate patient ID format (P001, P002, etc.)
function validatePatientId(id) {
    const regex = /^P\d{3,}$/;
    return regex.test(id);
}

// Validate age
function validateAge(age) {
    return age >= 1 && age <= 150;
}

// Validate name (only letters and spaces)
function validateName(name) {
    const regex = /^[A-Za-z\s]+$/;
    return regex.test(name);
}

// ===== PATIENT FUNCTIONS =====

// Add new patient
function addPatient(patientData) {
    const patients = getStorageData('patients');
    
    // Generate automatic Patient ID
    const patientId = generatePatientId();
    patientData.patientId = patientId;
    
    // Check for duplicate email
    if (patients.some(p => p.email === patientData.email)) {
        return { success: false, message: 'Email already registered!' };
    }
    
    // Add timestamp and status
    patientData.registeredAt = new Date().toISOString();
    patientData.status = 'Registered';
    
    patients.push(patientData);
    setStorageData('patients', patients);
    
    updateStats();
    return { 
        success: true, 
        message: 'Patient registered successfully!',
        patientId: patientId
    };
}

// Get patient by ID
function getPatientById(patientId) {
    const patients = getStorageData('patients');
    return patients.find(p => p.patientId === patientId.toUpperCase());
}

// Get all patients
function getAllPatients() {
    return getStorageData('patients') || [];
}

// Update patient data
function updatePatient(patientId, updates) {
    const patients = getStorageData('patients');
    const index = patients.findIndex(p => p.patientId === patientId);
    
    if (index !== -1) {
        patients[index] = { ...patients[index], ...updates };
        setStorageData('patients', patients);
        return true;
    }
    return false;
}

// ===== QUEUE FUNCTIONS =====

// Add patient to queue
function addToQueue(patientId) {
    const patient = getPatientById(patientId);
    if (!patient) {
        return { success: false, message: 'Patient not found!' };
    }
    
    const queues = getStorageData('queues');
    
    // Check if already in queue
    const inEmergency = queues.emergency.some(p => p.patientId === patientId);
    const inNormal = queues.normal.some(p => p.patientId === patientId);
    
    if (inEmergency || inNormal) {
        return { success: false, message: 'You are already in the queue!' };
    }
    
    // Add to appropriate queue
    const queueEntry = {
        ...patient,
        joinedAt: new Date().toISOString()
    };
    
    if (patient.emergency) {
        queues.emergency.push(queueEntry);
    } else {
        queues.normal.push(queueEntry);
    }
    
    setStorageData('queues', queues);
    updatePatient(patientId, { status: 'In Queue' });
    updateStats();
    
    return {
        success: true,
        message: 'Successfully joined the queue!',
        queueType: patient.emergency ? 'Emergency' : 'Normal',
        position: patient.emergency ? queues.emergency.length : queues.normal.length
    };
}

// Call next patient from queue
function callNextPatient() {
    const queues = getStorageData('queues');
    
    if (queues.emergency.length === 0 && queues.normal.length === 0) {
        return { success: false, message: 'No patients in queue' };
    }
    
    let patient = null;
    
    // Priority to emergency
    if (queues.emergency.length > 0) {
        patient = queues.emergency.shift();
    } else {
        patient = queues.normal.shift();
    }
    
    setStorageData('queues', queues);
    updatePatient(patient.patientId, { status: 'In Consultation' });
    
    return { success: true, patient: patient };
}

// Get current queues
function getQueues() {
    return getStorageData('queues') || { emergency: [], normal: [] };
}

// Get patient position in queue
function getQueuePosition(patientId) {
    const queues = getStorageData('queues');
    
    let position = queues.emergency.findIndex(p => p.patientId === patientId);
    if (position !== -1) {
        return { position: position + 1, type: 'Emergency', total: queues.emergency.length };
    }
    
    position = queues.normal.findIndex(p => p.patientId === patientId);
    if (position !== -1) {
        return { position: position + 1, type: 'Normal', total: queues.normal.length };
    }
    
    return null;
}

// ===== VISIT FUNCTIONS =====

// Create a new visit
function createVisit(patientId, doctorId) {
    const visits = getStorageData('visits') || [];
    const visitId = generateId('V');
    
    const visit = {
        visitId: visitId,
        patientId: patientId,
        doctorId: doctorId,
        createdAt: new Date().toISOString(),
        status: 'Active'
    };
    
    visits.push(visit);
    setStorageData('visits', visits);
    
    return visitId;
}

// Get visit by ID
function getVisitById(visitId) {
    const visits = getStorageData('visits') || [];
    return visits.find(v => v.visitId === visitId);
}

// Update visit
function updateVisit(visitId, updates) {
    const visits = getStorageData('visits') || [];
    const index = visits.findIndex(v => v.visitId === visitId);
    
    if (index !== -1) {
        visits[index] = { ...visits[index], ...updates };
        setStorageData('visits', visits);
        return true;
    }
    return false;
}

// ===== CONSULTATION FUNCTIONS - FIXED =====

// Save consultation with lab tests and prescriptions
function saveConsultation(visitId, consultationData, labTests, medicines) {
    try {
        const visits = getStorageData('visits') || [];
        const visitIndex = visits.findIndex(v => v.visitId === visitId);
        
        if (visitIndex === -1) {
            return { success: false, message: 'Visit not found' };
        }
        
        // Get the visit
        const visit = visits[visitIndex];
        
        // Update visit with consultation data
        visits[visitIndex].consultation = {
            ...consultationData,
            completedAt: new Date().toISOString()
        };
        
        // Add lab tests if ordered
        if (labTests) {
            visits[visitIndex].labTests = {
                ...labTests,
                orderId: generateId('LAB'),
                status: 'Ordered'
            };
        }
        
        // Add medicines if prescribed
        if (medicines && medicines.length > 0) {
            visits[visitIndex].medicines = medicines;
            // CRITICAL FIX: Mark that pharmacy needs to process this
            visits[visitIndex].pharmacyStatus = 'Pending';
        }
        
        // Mark visit status as completed
        visits[visitIndex].status = 'Completed';
        
        // Save updated visits
        setStorageData('visits', visits);
        
        // Update patient status based on what happens next
        if (labTests) {
            // Patient goes to lab first
            updatePatient(visit.patientId, { status: 'Lab Tests Pending' });
            return { 
                success: true, 
                message: 'Consultation saved. Patient sent to laboratory.' 
            };
        } else if (medicines && medicines.length > 0) {
            // Patient goes directly to pharmacy
            updatePatient(visit.patientId, { status: 'Ready for Pharmacy' });
            return { 
                success: true, 
                message: 'Prescription sent to pharmacy' 
            };
        } else {
            // No lab or medicines - can go directly to payment
            updatePatient(visit.patientId, { status: 'Consultation Complete' });
            return { 
                success: true, 
                message: 'Consultation completed' 
            };
        }
        
    } catch (error) {
        console.error('Error saving consultation:', error);
        return { success: false, message: 'Error saving consultation: ' + error.message };
    }
}

// ===== DOCTOR FUNCTIONS =====

// Get all doctors
function getDoctors() {
    return getStorageData('doctors') || [];
}

// Get all doctors
function getAllDoctors() {
    return getDoctors();
}

// Add new doctor
function addDoctor(doctorData) {
    const doctors = getStorageData('doctors') || [];
    
    // Check for duplicate email
    if (doctors.some(d => d.email === doctorData.email)) {
        return { success: false, message: 'Email already registered!' };
    }
    
    // Check for duplicate username
    if (doctors.some(d => d.username === doctorData.username)) {
        return { success: false, message: 'Username already exists!' };
    }
    
    doctorData.id = generateId('D');
    doctors.push(doctorData);
    setStorageData('doctors', doctors);
    
    updateStats();
    return { success: true, message: 'Doctor added successfully!' };
}

// Get available doctors (for patient.js)
function getAvailableDoctors() {
    const doctors = getDoctors();
    return doctors.map(doctor => ({
        ...doctor,
        isAvailableNow: true,
        availabilityStatus: {
            available: true,
            reason: 'Available now',
            workingHours: doctor.availableDays
        }
    }));
}

// ===== LAB TECHNICIAN FUNCTIONS =====

// Get all lab techs
function getLabTechs() {
    return getStorageData('labTechs') || [];
}

// Get pending lab orders
function getPendingLabOrders() {
    const visits = getStorageData('visits') || [];
    return visits
        .filter(v => 
            v.labTests && 
            v.labTests.tests && 
            v.labTests.tests.length > 0 &&
            v.labTests.status === 'Ordered'
        )
        .map(visit => ({
            orderId: visit.labTests.orderId,
            visitId: visit.visitId,
            patientId: visit.patientId,
            tests: visit.labTests.tests,
            orderedBy: visit.consultation.doctorName,
            orderedAt: visit.labTests.orderedAt
        }));
}

// Get lab order by ID
function getLabOrderById(orderId) {
    const visits = getStorageData('visits') || [];
    const visit = visits.find(v => v.labTests && v.labTests.orderId === orderId);
    
    if (!visit) return null;
    
    return {
        orderId: visit.labTests.orderId,
        visitId: visit.visitId,
        patientId: visit.patientId,
        tests: visit.labTests.tests,
        orderedBy: visit.consultation.doctorName,
        orderedAt: visit.labTests.orderedAt
    };
}

// Save lab results and notify doctor - UPDATED
function saveLabResults(orderId, visitId, results, technicianName, notes) {
    const visits = getStorageData('visits') || [];
    const visitIndex = visits.findIndex(v => v.visitId === visitId);
    
    if (visitIndex === -1) {
        return { success: false, message: 'Visit not found' };
    }
    
    // Update visit with results
    visits[visitIndex].labTests.status = 'Completed';
    visits[visitIndex].labTests.results = results;
    visits[visitIndex].labTests.technician = technicianName;
    visits[visitIndex].labTests.notes = notes;
    visits[visitIndex].labTests.completedAt = new Date().toISOString();
    
    setStorageData('visits', visits);
    
    // Update patient status
    updatePatient(visits[visitIndex].patientId, { 
        status: 'Lab Tests Complete - Awaiting Prescription' 
    });
    
    // Create notification for doctor
    createNotification(
        visits[visitIndex].doctorId,
        'Lab Results Ready',
        `Lab results completed for patient ${visits[visitIndex].patientId}. Click to review and prescribe treatment.`,
        visitId
    );
    
    return { success: true, message: 'Lab results submitted successfully' };
}

// Get completed lab tests
function getCompletedLabTests() {
    const visits = getStorageData('visits') || [];
    return visits
        .filter(v => v.labTests && v.labTests.status === 'Completed')
        .map(visit => ({
            orderId: visit.labTests.orderId,
            patientId: visit.patientId,
            completedAt: visit.labTests.completedAt,
            technician: visit.labTests.technician,
            testsCompleted: visit.labTests.results.length
        }));
}

// Re-queue patient from lab
function requeuePatientFromLab(visitId) {
    const visits = getStorageData('visits') || [];
    const visit = visits.find(v => v.visitId === visitId);
    
    if (!visit) {
        return { success: false, message: 'Visit not found' };
    }
    
    // Add patient back to queue
    return addToQueue(visit.patientId);
}

// ===== PHARMACIST FUNCTIONS - FIXED =====

// Get all pharmacists
function getPharmacists() {
    let pharmacists = getStorageData('pharmacists');
    if (!pharmacists || pharmacists.length === 0) {
        // Initialize with demo pharmacist
        pharmacists = [
            {
                id: 'PHARM001',
                username: 'pharm1',
                password: 'pharm123',
                name: 'Jane Pharmacist',
                email: 'pharmacist@mediqueue.com',
                phone: '+254712345678',
                createdAt: new Date().toISOString()
            }
        ];
        setStorageData('pharmacists', pharmacists);
    }
    return pharmacists;
}

// Get pending prescriptions for pharmacy - FIXED
function getPendingPrescriptions() {
    const visits = getStorageData('visits') || [];
    
    // Find visits that have medicines prescribed and are pending pharmacy
    const pendingPrescriptions = visits.filter(visit => {
        const hasMedicines = visit.medicines && visit.medicines.length > 0;
        const isPending = visit.pharmacyStatus === 'Pending';
        
        return hasMedicines && isPending;
    });
    
    return pendingPrescriptions.map(visit => ({
        visit: visit,
        patientId: visit.patientId,
        createdAt: visit.createdAt || visit.consultation?.completedAt
    }));
}

// Get all transactions
function getAllTransactions() {
    return getStorageData('transactions') || [];
}

// ===== NOTIFICATION FUNCTIONS =====

// Create notification
function createNotification(doctorId, title, message, visitId) {
    const notifications = getStorageData('notifications') || [];
    
    notifications.push({
        id: 'NOTIF' + Date.now(),
        doctorId: doctorId,
        title: title,
        message: message,
        visitId: visitId,
        read: false,
        timestamp: new Date().toISOString()
    });
    
    setStorageData('notifications', notifications);
}

// Get notifications for doctor
function getNotificationsForDoctor(doctorId) {
    const notifications = getStorageData('notifications') || [];
    return notifications
        .filter(n => n.doctorId === doctorId)
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

// Mark notifications as read
function markNotificationsAsRead(doctorId) {
    const notifications = getStorageData('notifications') || [];
    notifications.forEach(n => {
        if (n.doctorId === doctorId) {
            n.read = true;
        }
    });
    setStorageData('notifications', notifications);
}

// ===== ADMIN FUNCTIONS =====

// Verify admin login - FIXED!
function verifyAdminLogin(username, password) {
    // Simple admin credentials (in real app, this would be more secure)
    if (username === 'admin' && password === 'admin123') {
        localStorage.setItem('isAdmin', 'true');
        return { success: true };
    }
    return { success: false, message: 'Invalid admin credentials!' };
}

// Check if admin is logged in
function isAdminLoggedIn() {
    return localStorage.getItem('isAdmin') === 'true';
}

// Admin logout
function logoutAdmin() {
    localStorage.removeItem('isAdmin');
}

// ===== STATISTICS FUNCTIONS =====

// Update statistics on home page
function updateStats() {
    // Update total patients
    const totalPatientsEl = document.getElementById('total-patients');
    if (totalPatientsEl) {
        totalPatientsEl.textContent = getAllPatients().length;
    }
    
    // Update queue count
    const inQueueEl = document.getElementById('in-queue');
    if (inQueueEl) {
        const queues = getQueues();
        inQueueEl.textContent = queues.emergency.length + queues.normal.length;
    }
    
    // Update doctors count
    const doctorsEl = document.getElementById('doctors-available');
    if (doctorsEl) {
        doctorsEl.textContent = getAllDoctors().length;
    }
}

// Get today's statistics
function getTodayStats() {
    const patients = getAllPatients();
    const today = new Date().toDateString();
    
    return {
        totalPatients: patients.length,
        todayRegistrations: patients.filter(p => 
            new Date(p.registeredAt).toDateString() === today
        ).length,
        totalDoctors: getAllDoctors().length,
        queueCount: getQueues().emergency.length + getQueues().normal.length,
        emergencyCases: patients.filter(p => p.emergency).length,
        completedToday: patients.filter(p => 
            p.status === 'Treatment Complete' && 
            p.lastConsultation &&
            new Date(p.lastConsultation.date).toDateString() === today
        ).length
    };
}

// ===== TAB SWITCHING FUNCTIONS =====

// Switch between tabs (used in multiple pages)
function switchTab(tabName) {
    // Hide all tab contents
    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(tab => tab.classList.remove('active'));
    
    // Remove active class from all tab buttons
    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(btn => btn.classList.remove('active'));
    
    // Show selected tab
    const selectedTab = document.getElementById(`${tabName}-tab`);
    if (selectedTab) {
        selectedTab.classList.add('active');
    }
    
    // Add active class to clicked button
    if (event && event.target) {
        event.target.closest('.tab-btn').classList.add('active');
    }
}

// ===== DEBUGGING FUNCTIONS =====

// Debug prescription flow
function debugPrescriptions() {
    console.log('=== DEBUGGING PRESCRIPTION FLOW ===');
    
    const visits = getStorageData('visits') || [];
    console.log('Total visits:', visits.length);
    
    console.log('\n--- Visits with Medicines ---');
    const visitsWithMeds = visits.filter(v => v.medicines && v.medicines.length > 0);
    console.log('Count:', visitsWithMeds.length);
    visitsWithMeds.forEach((v, i) => {
        console.log(`${i + 1}.`, {
            visitId: v.visitId,
            patientId: v.patientId,
            medicineCount: v.medicines.length,
            pharmacyStatus: v.pharmacyStatus,
            status: v.status
        });
    });
    
    console.log('\n--- Pending Prescriptions ---');
    const pending = getPendingPrescriptions();
    console.log('Count:', pending.length);
    pending.forEach((p, i) => {
        console.log(`${i + 1}.`, {
            visitId: p.visit.visitId,
            patientId: p.patientId,
            medicines: p.visit.medicines.length
        });
    });
    
    console.log('\n--- All Visit Statuses ---');
    visits.forEach((v, i) => {
        if (v.consultation) {
            console.log(`Visit ${i + 1}:`, {
                visitId: v.visitId,
                patientId: v.patientId,
                hasMedicines: !!(v.medicines && v.medicines.length > 0),
                pharmacyStatus: v.pharmacyStatus || 'NOT SET',
                visitStatus: v.status
            });
        }
    });
}

// Fix existing prescriptions that don't have pharmacyStatus set
function fixExistingPrescriptions() {
    console.log('Fixing existing prescription data...');
    
    const visits = getStorageData('visits') || [];
    let fixedCount = 0;
    
    visits.forEach(visit => {
        // If visit has medicines but no pharmacyStatus, fix it
        if (visit.medicines && visit.medicines.length > 0 && !visit.pharmacyStatus) {
            visit.pharmacyStatus = 'Pending';
            fixedCount++;
            console.log('Fixed visit:', visit.visitId);
        }
    });
    
    if (fixedCount > 0) {
        setStorageData('visits', visits);
        console.log(`✅ Fixed ${fixedCount} prescriptions!`);
        showNotification(`Fixed ${fixedCount} prescriptions!`, 'success');
        return { success: true, fixed: fixedCount };
    } else {
        console.log('No prescriptions needed fixing.');
        showNotification('No prescriptions needed fixing', 'info');
        return { success: true, fixed: 0 };
    }
}

// ===== INITIALIZATION =====

// Run when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Update statistics
    updateStats();
    
    // Add smooth scrolling to anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
});

// Export ALL functions for use in other files - COMPLETE!
window.MediQueue = {
    // Data functions
    getStorageData,
    setStorageData,
    generateId,
    generatePatientId,
    formatDate,
    formatCurrency,
    
    // Validation
    validateEmail,
    validatePhone,
    validatePatientId,
    validateAge,
    validateName,
    
    // Notifications
    showNotification,
    
    // Patient functions
    addPatient,
    getPatientById,
    getAllPatients,
    updatePatient,
    
    // Queue functions
    addToQueue,
    callNextPatient,
    getQueues,
    getQueuePosition,
    
    // Visit functions
    createVisit,
    getVisitById,
    updateVisit,
    
    // Consultation
    saveConsultation,
    
    // Doctor functions
    getDoctors,
    getAllDoctors,
    getAvailableDoctors,
    addDoctor,
    
    // Lab technician functions
    getLabTechs,
    getPendingLabOrders,
    getLabOrderById,
    saveLabResults,
    getCompletedLabTests,
    requeuePatientFromLab,
    
    // Pharmacist functions
    getPharmacists,
    getPendingPrescriptions,
    getAllTransactions,
    
    // Notifications
    createNotification,
    getNotificationsForDoctor,
    markNotificationsAsRead,
    
    // Admin functions
    verifyAdminLogin,
    isAdminLoggedIn,
    logoutAdmin,
    
    // Statistics
    updateStats,
    getTodayStats,
    
    // Tab switching
    switchTab
};

