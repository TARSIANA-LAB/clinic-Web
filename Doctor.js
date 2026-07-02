/* ===============================================
   DOCTOR PORTAL JAVASCRIPT - COMPLETE INTEGRATED WORKFLOW
   Handles: Login, Queue, Consultations, Lab Orders, Notifications, Prescriptions
   UPDATED: Fixed consultation completion to update patient status even without lab tests/prescriptions
   =============================================== */

// Current doctor session
let currentDoctor = null;
let currentPatient = null;
let currentVisitId = null;
let medicineCount = 0;

// ===== DOCTOR LOGIN =====

function doctorLogin(event) {
    event.preventDefault();
    
    const form = event.target;
    const username = form.querySelector('[name="username"]').value.trim();
    const password = form.querySelector('[name="password"]').value;
    
    // Get doctors from localStorage
    const doctors = MediQueue.getDoctors();
    const doctor = doctors.find(d => d.username === username && d.password === password);
    
    if (doctor) {
        currentDoctor = doctor;
        localStorage.setItem('currentDoctor', JSON.stringify(doctor));
        
        // Hide login, show doctor section
        document.getElementById('login-section').style.display = 'none';
        document.getElementById('doctor-section').style.display = 'block';
        document.getElementById('doctor-name').textContent = doctor.name;
        
        // Load initial data
        loadQueueDisplay();
        checkForNotifications();
        
        MediQueue.showNotification(`Welcome, Dr. ${doctor.name}!`, 'success');
    } else {
        MediQueue.showNotification('Invalid credentials! Try: doctor1 / doctor123', 'error');
    }
}

function doctorLogout() {
    currentDoctor = null;
    currentPatient = null;
    localStorage.removeItem('currentDoctor');
    
    document.getElementById('doctor-section').style.display = 'none';
    document.getElementById('login-section').style.display = 'block';
    document.getElementById('doctor-login-form').reset();
    
    MediQueue.showNotification('Logged out successfully', 'success');
}

// ===== QUEUE MANAGEMENT =====

function loadQueueDisplay() {
    const queues = MediQueue.getQueues();
    const queueDisplay = document.getElementById('queue-display');
    
    const emergencyCount = queues.emergency.length;
    const normalCount = queues.normal.length;
    const totalCount = emergencyCount + normalCount;
    
    if (totalCount === 0) {
        queueDisplay.innerHTML = `
            <div style="text-align: center; padding: 2rem; background: #f1f5f9; border-radius: 0.5rem;">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" style="margin: 0 auto 1rem;">
                    <path d="M9 11l3 3L22 4" stroke-width="2"/>
                    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" stroke-width="2"/>
                </svg>
                <h3 style="color: #64748b; margin: 0; font-size: 20px;">No patients in queue</h3>
                <p style="color: #94a3b8; margin: 0.5rem 0 0 0; font-size: 16px;">Queue is empty. Patients will appear here when they join.</p>
            </div>
        `;
        return;
    }
    
    queueDisplay.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
            <div style="background: #fee2e2; padding: 1.5rem; border-radius: 0.5rem; border-left: 4px solid #ef4444;">
                <h4 style="margin: 0; color: #991b1b; font-size: 15px;">🚨 Emergency Queue</h4>
                <p style="margin: 0.5rem 0 0 0; font-size: 36px; font-weight: 700; color: #dc2626;">${emergencyCount}</p>
            </div>
            <div style="background: #dbeafe; padding: 1.5rem; border-radius: 0.5rem; border-left: 4px solid #3b82f6;">
                <h4 style="margin: 0; color: #1e40af; font-size: 15px;">👥 Normal Queue</h4>
                <p style="margin: 0.5rem 0 0 0; font-size: 36px; font-weight: 700; color: #2563eb;">${normalCount}</p>
            </div>
            <div style="background: #dcfce7; padding: 1.5rem; border-radius: 0.5rem; border-left: 4px solid #10b981;">
                <h4 style="margin: 0; color: #065f46; font-size: 15px;">📊 Total Waiting</h4>
                <p style="margin: 0.5rem 0 0 0; font-size: 36px; font-weight: 700; color: #059669;">${totalCount}</p>
            </div>
        </div>
    `;
}

function callNextPatient() {
    if (!currentDoctor) {
        MediQueue.showNotification('Please log in first', 'error');
        return;
    }
    
    const result = MediQueue.callNextPatient();
    
    if (!result.success) {
        MediQueue.showNotification(result.message, 'warning');
        return;
    }
    
    currentPatient = result.patient;
    
    // Create or get visit ID
    currentVisitId = MediQueue.createVisit(currentPatient.patientId, currentDoctor.id);
    
    // Display patient information
    displayCurrentPatient(currentPatient);
    
    // Show consultation section
    document.getElementById('consultation-section').style.display = 'block';
    document.getElementById('consultation-section').scrollIntoView({ behavior: 'smooth' });
    
    // Update queue display
    loadQueueDisplay();
    
    MediQueue.showNotification(`Now seeing: ${currentPatient.name}`, 'success');
}

function displayCurrentPatient(patient) {
    const patientInfo = document.getElementById('current-patient-info');
    
    patientInfo.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; font-size: 16px;">
            <div>
                <strong style="color: #1e40af; font-size: 14px;">Patient ID:</strong>
                <p style="margin: 0.25rem 0 0 0; font-size: 20px; font-weight: 600; color: #1e293b;">${patient.patientId}</p>
            </div>
            <div>
                <strong style="color: #1e40af; font-size: 14px;">Name:</strong>
                <p style="margin: 0.25rem 0 0 0; font-size: 20px; font-weight: 600; color: #1e293b;">${patient.name}</p>
            </div>
            <div>
                <strong style="color: #1e40af; font-size: 14px;">Age:</strong>
                <p style="margin: 0.25rem 0 0 0; font-size: 18px; color: #1e293b;">${patient.age} years ${patient.isMinor ? '(Minor)' : ''}</p>
            </div>
            <div>
                <strong style="color: #1e40af; font-size: 14px;">Contact:</strong>
                <p style="margin: 0.25rem 0 0 0; font-size: 16px; color: #1e293b;">${patient.phone}</p>
            </div>
            ${patient.guardianName ? `
            <div>
                <strong style="color: #1e40af; font-size: 14px;">Guardian:</strong>
                <p style="margin: 0.25rem 0 0 0; font-size: 16px; color: #1e293b;">${patient.guardianName} (${patient.guardianRelationship})</p>
            </div>
            ` : ''}
            <div>
                <strong style="color: #1e40af; font-size: 14px;">Condition:</strong>
                <p style="margin: 0.25rem 0 0 0; font-size: 17px; color: #dc2626; font-weight: 600;">${patient.condition}</p>
            </div>
            <div>
                <strong style="color: #1e40af; font-size: 14px;">Emergency:</strong>
                <p style="margin: 0.25rem 0 0 0; font-size: 18px; font-weight: 600;">${patient.emergency ? '🚨 YES' : '✅ No'}</p>
            </div>
        </div>
    `;
    
    document.getElementById('current-patient-id').value = patient.patientId;
    document.getElementById('current-visit-id').value = currentVisitId;
}

// ===== LAB TESTS SECTION =====

function toggleLabSection() {
    const checkbox = document.getElementById('needs-lab-tests');
    const labSection = document.getElementById('lab-tests-section');
    const labFeeInput = document.getElementById('lab-fee');
    
    if (checkbox.checked) {
        labSection.style.display = 'block';
        labFeeInput.required = true;
    } else {
        labSection.style.display = 'none';
        labFeeInput.required = false;
        // Uncheck all lab tests
        document.querySelectorAll('input[name="lab-test"]').forEach(cb => cb.checked = false);
    }
}

// ===== MEDICINE PRESCRIPTION =====

function addMedicinePrescription() {
    medicineCount++;
    const medicinesList = document.getElementById('medicines-list');
    
    // Remove "no medicines" message if exists
    if (medicineCount === 1) {
        medicinesList.innerHTML = '';
    }
    
    const medicineEntry = document.createElement('div');
    medicineEntry.className = 'medicine-entry';
    medicineEntry.id = `medicine-${medicineCount}`;
    medicineEntry.innerHTML = `
        <div style="background: white; padding: 1.5rem; border-radius: 0.5rem; border: 2px solid #e2e8f0; margin-bottom: 1rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                <h4 style="margin: 0; color: #1e293b; font-size: 18px;">💊 Medicine #${medicineCount}</h4>
                <button type="button" class="btn btn-outline" style="padding: 0.5rem 1rem; color: #ef4444; border-color: #ef4444;" onclick="removeMedicine(${medicineCount})">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <line x1="18" y1="6" x2="6" y2="18" stroke-width="2"/>
                        <line x1="6" y1="6" x2="18" y2="18" stroke-width="2"/>
                    </svg>
                    Remove
                </button>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label style="font-size: 15px;">Medicine Name *</label>
                    <input type="text" name="medicine-name-${medicineCount}" required placeholder="e.g., Paracetamol" style="font-size: 17px;">
                </div>
                <div class="form-group">
                    <label style="font-size: 15px;">Strength *</label>
                    <input type="text" name="medicine-strength-${medicineCount}" required placeholder="e.g., 500mg" style="font-size: 17px;">
                </div>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label style="font-size: 15px;">Dosage * <small style="color: #64748b; font-weight: normal;">(e.g., 2x3, 1*2, 2X3)</small></label>
                    <input type="text" name="medicine-dosage-${medicineCount}" required placeholder="e.g., 2x3, 1*2, 1X3" style="font-size: 20px; font-weight: 700; color: #059669;">
                    <small class="form-hint" style="font-size: 14px;">Format: tablets × times per day (e.g., 2x3 = 2 tablets, 3 times daily). Accepts: x, X, ×, *</small>
                </div>
                <div class="form-group">
                    <label style="font-size: 15px;">Duration *</label>
                    <input type="text" name="medicine-duration-${medicineCount}" required placeholder="e.g., 5 days" style="font-size: 17px;">
                </div>
            </div>
            
            <div class="form-group">
                <label style="font-size: 15px;">Instructions (Optional)</label>
                <textarea name="medicine-instructions-${medicineCount}" rows="2" placeholder="e.g., Take with food, avoid alcohol..." style="font-size: 16px;"></textarea>
            </div>
        </div>
    `;
    
    medicinesList.appendChild(medicineEntry);
}

function removeMedicine(medicineId) {
    const medicineEntry = document.getElementById(`medicine-${medicineId}`);
    if (medicineEntry) {
        medicineEntry.remove();
        
        // Check if any medicines left
        const allMedicines = document.querySelectorAll('.medicine-entry');
        if (allMedicines.length === 0) {
            medicineCount = 0;
            document.getElementById('medicines-list').innerHTML = `
                <p style="color: #64748b; text-align: center; padding: 2rem; font-size: 16px;">No medicines prescribed yet. Click "Add Medicine" to prescribe.</p>
            `;
        }
    }
}

// ===== SUBMIT CONSULTATION =====

function submitConsultation(event) {
    event.preventDefault();
    event.stopPropagation();
    
    if (!currentPatient || !currentDoctor) {
        MediQueue.showNotification('No patient selected or not logged in!', 'error');
        return false;
    }
    
    const form = event.target;
    const formData = new FormData(form);
    
    // Get basic consultation data
    const consultationData = {
        patientId: currentPatient.patientId,
        doctorId: currentDoctor.id,
        doctorName: currentDoctor.name,
        diagnosis: formData.get('diagnosis').trim(),
        notes: formData.get('notes').trim(),
        consultationFee: parseFloat(formData.get('consultationFee')) || 0
    };
    
    // Check if lab tests ordered
    const needsLabTests = document.getElementById('needs-lab-tests').checked;
    let labTests = null;
    
    if (needsLabTests) {
        const selectedTests = [];
        document.querySelectorAll('input[name="lab-test"]:checked').forEach(checkbox => {
            selectedTests.push(checkbox.value);
        });
        
        if (selectedTests.length === 0) {
            MediQueue.showNotification('Please select at least one lab test or uncheck "Order Lab Tests"', 'error');
            return false;
        }
        
        const labFee = parseFloat(formData.get('labFee')) || 0;
        if (labFee <= 0) {
            MediQueue.showNotification('Please enter lab tests fee', 'error');
            return false;
        }
        
        labTests = {
            tests: selectedTests,
            fee: labFee,
            orderedBy: currentDoctor.name,
            orderedAt: new Date().toISOString()
        };
    }
    
    // Get prescribed medicines
    const medicines = [];
    for (let i = 1; i <= 100; i++) {
        const name = formData.get(`medicine-name-${i}`);
        if (name) {
            const dosage = formData.get(`medicine-dosage-${i}`).trim();
            
            // Validate dosage has some content (but accept any format)
            if (!dosage) {
                MediQueue.showNotification(`Please enter dosage for ${name.trim()}`, 'error');
                return false;
            }
            
            medicines.push({
                name: name.trim(),
                strength: formData.get(`medicine-strength-${i}`).trim(),
                dosage: dosage,
                duration: formData.get(`medicine-duration-${i}`).trim(),
                instructions: formData.get(`medicine-instructions-${i}`)?.trim() || ''
            });
        }
    }
    
    // Save consultation
    const result = MediQueue.saveConsultation(currentVisitId, consultationData, labTests, medicines);
    
    if (result.success) {
        MediQueue.showNotification(result.message, 'success');
        
        // CRITICAL FIX: Update patient status to "Treatment Complete" if no lab tests and no medicines
        if (!needsLabTests && medicines.length === 0) {
            // Patient has completed consultation but needs no further treatment
            const patient = MediQueue.getPatientById(currentPatient.patientId);
            if (patient) {
                patient.status = 'Treatment Complete';
                // Save the updated patient back to storage
                const allPatients = MediQueue.getAllPatients();
                const patientIndex = allPatients.findIndex(p => p.patientId === currentPatient.patientId);
                if (patientIndex !== -1) {
                    allPatients[patientIndex] = patient;
                    localStorage.setItem('patients', JSON.stringify(allPatients));
                }
            }
        }
        
        // Reset form and state
        form.reset();
        document.getElementById('consultation-section').style.display = 'none';
        document.getElementById('medicines-list').innerHTML = `
            <p style="color: #64748b; text-align: center; padding: 2rem; font-size: 16px;">No medicines prescribed yet. Click "Add Medicine" to prescribe.</p>
        `;
        medicineCount = 0;
        currentPatient = null;
        currentVisitId = null;
        
        // Reload queue
        loadQueueDisplay();
        
        // Show next steps message
        if (needsLabTests) {
            setTimeout(() => {
                alert('✅ Patient sent to laboratory for tests.\n\n📬 You will be notified when results are ready.');
            }, 1000);
        } else if (medicines.length > 0) {
            setTimeout(() => {
                alert('✅ Prescription sent to pharmacy.\n\n💊 Patient can proceed to pharmacy for medicines.');
            }, 1000);
        } else {
            setTimeout(() => {
                alert('✅ Consultation completed.\n\n✔️ No further treatment required. Patient is free to go.');
            }, 1000);
        }
    } else {
        MediQueue.showNotification(result.message || 'Failed to save consultation', 'error');
    }
    
    return false;
}

function cancelConsultation() {
    if (confirm('Are you sure you want to cancel this consultation?')) {
        document.getElementById('consultation-form').reset();
        document.getElementById('consultation-section').style.display = 'none';
        document.getElementById('medicines-list').innerHTML = `
            <p style="color: #64748b; text-align: center; padding: 2rem; font-size: 16px;">No medicines prescribed yet. Click "Add Medicine" to prescribe.</p>
        `;
        medicineCount = 0;
        
        // Return patient to queue
        if (currentPatient) {
            MediQueue.addToQueue(currentPatient.patientId);
            currentPatient = null;
            currentVisitId = null;
            loadQueueDisplay();
        }
        
        MediQueue.showNotification('Consultation cancelled', 'info');
    }
}

// ===== NOTIFICATIONS =====

function checkForNotifications() {
    if (!currentDoctor) return;
    
    const notifications = MediQueue.getNotificationsForDoctor(currentDoctor.id);
    const unreadCount = notifications.filter(n => !n.read).length;
    
    const badge = document.getElementById('notification-badge');
    if (unreadCount > 0) {
        badge.textContent = unreadCount;
        badge.style.display = 'block';
    } else {
        badge.style.display = 'none';
    }
}

function toggleNotifications() {
    const panel = document.getElementById('notifications-panel');
    const list = document.getElementById('notifications-list');
    
    if (panel.style.display === 'none' || !panel.style.display) {
        // Show notifications
        const notifications = MediQueue.getNotificationsForDoctor(currentDoctor.id);
        
        if (notifications.length === 0) {
            list.innerHTML = '<p style="text-align: center; color: #92400e; padding: 1rem; font-size: 16px;">No new notifications</p>';
        } else {
            list.innerHTML = '';
            notifications.forEach(notif => {
                const notifCard = document.createElement('div');
                notifCard.style.cssText = 'background: white; padding: 1.5rem; border-radius: 0.5rem; margin-bottom: 1rem; border-left: 4px solid #f59e0b;';
                notifCard.innerHTML = `
                    <div style="display: flex; justify-content: space-between; align-items: start; gap: 1rem;">
                        <div style="flex: 1;">
                            <h4 style="margin: 0 0 0.5rem 0; color: #92400e; font-size: 17px;">${notif.title || '📬 Notification'}</h4>
                            <p style="margin: 0; color: #78350f; font-size: 16px;">${notif.message}</p>
                            <small style="color: #a16207; font-size: 14px;">${MediQueue.formatDate(notif.timestamp)}</small>
                        </div>
                        ${notif.visitId ? `
                        <button type="button" class="btn btn-primary" onclick="viewLabResults('${notif.visitId}')" style="white-space: nowrap;">
                            View Results
                        </button>
                        ` : ''}
                    </div>
                `;
                list.appendChild(notifCard);
            });
            
            // Mark all as read
            MediQueue.markNotificationsAsRead(currentDoctor.id);
            checkForNotifications();
        }
        
        panel.style.display = 'block';
        panel.scrollIntoView({ behavior: 'smooth' });
    } else {
        panel.style.display = 'none';
    }
}

function viewLabResults(visitId) {
    const visit = MediQueue.getVisitById(visitId);
    
    if (!visit || !visit.labTests || !visit.labTests.results) {
        MediQueue.showNotification('No lab results found', 'error');
        return;
    }
    
    // Display lab results for review
    const reviewSection = document.getElementById('lab-results-review-section');
    const resultsDisplay = document.getElementById('lab-results-display');
    
    const patient = MediQueue.getPatientById(visit.patientId);
    
    resultsDisplay.innerHTML = `
        <div class="info-card" style="margin-bottom: 2rem;">
            <h3 style="font-size: 20px;">👤 Patient Information</h3>
            <div class="info-grid">
                <div class="info-item">
                    <span class="label" style="font-size: 15px;">Patient ID:</span>
                    <span class="value" style="font-size: 18px; font-weight: 600;">${patient.patientId}</span>
                </div>
                <div class="info-item">
                    <span class="label" style="font-size: 15px;">Name:</span>
                    <span class="value" style="font-size: 18px; font-weight: 600;">${patient.name}</span>
                </div>
                <div class="info-item">
                    <span class="label" style="font-size: 15px;">Age:</span>
                    <span class="value" style="font-size: 17px;">${patient.age} years</span>
                </div>
            </div>
        </div>
        
        <div class="info-card" style="margin-bottom: 2rem; background: #fef3c7; border: 2px solid #f59e0b;">
            <h3 style="font-size: 20px; color: #92400e;">📋 Original Diagnosis</h3>
            <p style="font-size: 17px; color: #78350f; margin: 0; font-weight: 500;">${visit.consultation.diagnosis}</p>
        </div>
        
        <div class="info-card">
            <h3 style="font-size: 20px; color: #059669;">🧪 Laboratory Results</h3>
            ${visit.labTests.results.map((result, index) => `
                <div style="background: #f8fafc; padding: 1.5rem; border-radius: 0.5rem; margin-bottom: 1rem; border-left: 4px solid #10b981;">
                    <h4 style="margin: 0 0 0.5rem 0; color: #059669; font-size: 18px;">${index + 1}. ${result.testName}</h4>
                    <p style="margin: 0.5rem 0 0 0; font-size: 16px;"><strong>Type:</strong> ${result.testType}</p>
                    <p style="margin: 0.5rem 0 0 0; font-size: 16px;"><strong>Result:</strong> <span style="color: #1e293b; font-weight: 600;">${result.result}</span></p>
                </div>
            `).join('')}
            <p style="margin-top: 1rem; color: #64748b; font-size: 15px;"><small>Technician: ${visit.labTests.technician}</small></p>
        </div>
    `;
    
    // Set current patient and visit for prescribing
    currentPatient = patient;
    currentVisitId = visitId;
    
    reviewSection.style.display = 'block';
    reviewSection.scrollIntoView({ behavior: 'smooth' });
    
    // Hide notifications panel
    document.getElementById('notifications-panel').style.display = 'none';
}

function proceedToPrescribe() {
    // Hide lab results review
    document.getElementById('lab-results-review-section').style.display = 'none';
    
    // Show consultation section for prescribing
    displayCurrentPatient(currentPatient);
    document.getElementById('consultation-section').style.display = 'block';
    document.getElementById('consultation-section').scrollIntoView({ behavior: 'smooth' });
    
    // Pre-fill consultation data from existing visit
    const visit = MediQueue.getVisitById(currentVisitId);
    if (visit && visit.consultation) {
        document.getElementById('diagnosis').value = visit.consultation.diagnosis;
        document.getElementById('doctor-notes').value = visit.consultation.notes || '';
        document.getElementById('consultation-fee').value = visit.consultation.consultationFee || 1500;
    }
    
    // Change submit button text
    document.getElementById('submit-button-text').textContent = 'Prescribe & Send to Pharmacy';
    
    MediQueue.showNotification('Review lab results and prescribe appropriate treatment', 'info');
}

// ===== INITIALIZATION =====

document.addEventListener('DOMContentLoaded', function() {
    // Check if doctor already logged in
    const savedDoctor = localStorage.getItem('currentDoctor');
    if (savedDoctor) {
        try {
            currentDoctor = JSON.parse(savedDoctor);
            document.getElementById('login-section').style.display = 'none';
            document.getElementById('doctor-section').style.display = 'block';
            document.getElementById('doctor-name').textContent = currentDoctor.name;
            loadQueueDisplay();
            checkForNotifications();
        } catch (e) {
            console.error('Error loading saved doctor:', e);
            localStorage.removeItem('currentDoctor');
        }
    }
    
    // Auto-refresh notifications every 30 seconds
    setInterval(() => {
        if (currentDoctor) {
            checkForNotifications();
        }
    }, 30000);
    
    // Auto-refresh queue every 10 seconds
    setInterval(() => {
        if (currentDoctor && !currentPatient) {
            loadQueueDisplay();
        }
    }, 10000);
});