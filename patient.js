/* ===============================================
   PATIENT PORTAL JAVASCRIPT
   With Auto ID Generation and Doctor Selection
   FIXED: Only shows doctors available on current day
   =============================================== */

// ===== TAB SWITCHING =====

function switchTab(tabName) {
    // Hide all tab contents
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active class from all buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    document.getElementById(tabName + '-tab').classList.add('active');
    
    // Add active class to clicked button
    event.target.closest('.tab-btn').classList.add('active');
}

// ===== MINOR/GUARDIAN HANDLING =====

function checkIfMinor() {
    const age = parseInt(document.getElementById('age').value);
    const guardianSection = document.getElementById('guardian-section');
    const guardianInputs = guardianSection.querySelectorAll('input, select');
    
    if (age > 0 && age < 18) {
        // Show guardian section
        guardianSection.style.display = 'block';
        
        // Make guardian fields required
        guardianInputs.forEach(input => {
            input.required = true;
        });
    } else {
        // Hide guardian section
        guardianSection.style.display = 'none';
        
        // Make guardian fields not required
        guardianInputs.forEach(input => {
            input.required = false;
            input.value = '';
        });
    }
}

// ===== LOAD AVAILABLE DOCTORS (FIXED - Only shows doctors available TODAY) =====

document.addEventListener('DOMContentLoaded', function() {
    loadAvailableDoctors();
});

function loadAvailableDoctors() {
    // Get current day of week
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const today = days[new Date().getDay()];
    
    // Get all doctors
    const allDoctors = MediQueue.getAvailableDoctors();
    
    // Filter doctors available today
    const doctorsAvailableToday = allDoctors.filter(doctor => {
        // Check if doctor's availableDays contains today
        const doctorDays = doctor.availableDays || doctor.days || '';
        return doctorDays.toLowerCase().includes(today.toLowerCase()) || 
               doctorDays.toLowerCase().includes(today.substring(0, 3).toLowerCase()); // Also check for "Mon", "Tue", etc.
    });
    
    const select = document.getElementById('preferred-doctor');
    
    // Clear existing options (except first one)
    while (select.options.length > 1) {
        select.remove(1);
    }
    
    // Check if any doctors are available today
    if (doctorsAvailableToday.length === 0) {
        const option = document.createElement('option');
        option.value = '';
        option.textContent = `⚠️ No doctors available on ${today}`;
        option.disabled = true;
        select.appendChild(option);
        return;
    }
    
    // Add doctors available today with availability status
    doctorsAvailableToday.forEach(doctor => {
        const option = document.createElement('option');
        option.value = doctor.id;
        
        const statusEmoji = doctor.isAvailableNow ? '✅' : '❌';
        option.textContent = `${statusEmoji} ${doctor.name} - ${doctor.specialization}`;
        
        // Add data attribute for availability
        option.dataset.available = doctor.isAvailableNow;
        option.dataset.status = doctor.availabilityStatus.reason;
        option.dataset.hours = doctor.availabilityStatus.workingHours || '';
        
        select.appendChild(option);
    });
}

// ===== SHOW DOCTOR AVAILABILITY STATUS =====

function showDoctorAvailability() {
    const select = document.getElementById('preferred-doctor');
    const statusDiv = document.getElementById('doctor-availability-status');
    const selectedOption = select.options[select.selectedIndex];
    
    if (select.value === '') {
        statusDiv.style.display = 'none';
        return;
    }
    
    const isAvailable = selectedOption.dataset.available === 'true';
    const status = selectedOption.dataset.status;
    const hours = selectedOption.dataset.hours;
    
    statusDiv.style.display = 'block';
    
    if (isAvailable) {
        statusDiv.innerHTML = `
            <div style="background: #dcfce7; border: 2px solid #10b981; padding: 1rem; border-radius: 0.5rem;">
                <p style="margin: 0; color: #065f46; font-size: 16px; font-weight: 600;">
                    ✅ <strong>${status}</strong>
                </p>
                <p style="margin: 0.5rem 0 0 0; color: #059669; font-size: 15px;">
                    Working hours today: ${hours}
                </p>
            </div>
        `;
    } else {
        statusDiv.innerHTML = `
            <div style="background: #fee2e2; border: 2px solid #ef4444; padding: 1rem; border-radius: 0.5rem;">
                <p style="margin: 0; color: #991b1b; font-size: 16px; font-weight: 600;">
                    ❌ ${status}
                </p>
                <p style="margin: 0.5rem 0 0 0; color: #dc2626; font-size: 15px;">
                    You can still select this doctor, but they may not be available immediately.
                </p>
            </div>
        `;
    }
}

// ===== CHECK EXISTING PATIENT =====

function checkExistingPatient(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const patientId = formData.get('checkPatientId').toUpperCase();
    
    const patient = MediQueue.getPatientById(patientId);
    const resultDiv = document.getElementById('existing-patient-result');
    
    if (patient) {
        resultDiv.style.display = 'block';
        resultDiv.innerHTML = `
            <div style="background: #dcfce7; border: 2px solid #10b981; padding: 1.5rem; border-radius: 0.5rem;">
                <h4 style="margin: 0 0 1rem 0; color: #065f46; font-size: 20px;">✅ Patient Record Found!</h4>
                <div style="color: #059669; font-size: 16px; line-height: 1.8;">
                    <p style="margin: 0.5rem 0;"><strong>Patient ID:</strong> ${patient.patientId}</p>
                    <p style="margin: 0.5rem 0;"><strong>Name:</strong> ${patient.name}</p>
                    <p style="margin: 0.5rem 0;"><strong>Age:</strong> ${patient.age} years</p>
                    <p style="margin: 0.5rem 0;"><strong>Status:</strong> ${patient.status}</p>
                    <p style="margin: 0.5rem 0;"><strong>Registered:</strong> ${MediQueue.formatDate(patient.registeredAt)}</p>
                </div>
                <div style="margin-top: 1rem;">
                    <button onclick="switchTab('queue')" class="btn btn-success">Join Queue</button>
                    <button onclick="switchTab('info')" class="btn btn-primary" style="margin-left: 0.5rem;">View Full Info</button>
                </div>
            </div>
        `;
    } else {
        resultDiv.style.display = 'block';
        resultDiv.innerHTML = `
            <div style="background: #fee2e2; border: 2px solid #ef4444; padding: 1.5rem; border-radius: 0.5rem;">
                <h4 style="margin: 0 0 0.5rem 0; color: #991b1b; font-size: 18px;">❌ No Record Found</h4>
                <p style="margin: 0; color: #dc2626; font-size: 16px;">
                    Patient ID "${patientId}" not found. Please register as a new patient below.
                </p>
            </div>
        `;
    }
}

// ===== REGISTER PATIENT (AUTO ID GENERATION) =====

function registerPatient(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const age = parseInt(formData.get('age'));
    
    // Build patient data object (NO MANUAL ID!)
    const patientData = {
        // patientId is generated automatically in MediQueue.addPatient()
        name: formData.get('name'),
        age: age,
        gender: formData.get('gender'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        condition: formData.get('condition'),
        emergency: formData.get('emergency') === 'true',
        preferredDoctor: formData.get('preferredDoctor') || null,
        isMinor: age < 18
    };
    
    // Add guardian info if minor
    if (age < 18) {
        patientData.guardianName = formData.get('guardianName');
        patientData.guardianRelationship = formData.get('guardianRelationship');
        patientData.guardianPhone = formData.get('guardianPhone');
    } else {
        patientData.guardianName = null;
        patientData.guardianRelationship = null;
        patientData.guardianPhone = null;
    }
    
    // Register patient (ID generated automatically!)
    const result = MediQueue.addPatient(patientData);
    
    if (result.success) {
        // Show success with generated Patient ID
        const patientId = result.patientId;
        
        MediQueue.showNotification(`✅ Registered successfully! Your Patient ID: ${patientId}`, 'success');
        
        // Show detailed success message
        setTimeout(() => {
            alert(`✅ REGISTRATION SUCCESSFUL!

📋 Your Patient ID: ${patientId}

⚠️ IMPORTANT: Please save this ID for future visits!

✨ What's next?
1. Go to "Join Queue" tab
2. Enter your Patient ID: ${patientId}
3. Join the waiting queue

Your registration is complete!`);
            
            // Reset form
            event.target.reset();
            document.getElementById('guardian-section').style.display = 'none';
            document.getElementById('doctor-availability-status').style.display = 'none';
            
            // Switch to queue tab
            setTimeout(() => {
                switchTab('queue');
                document.getElementById('queue-patient-id').value = patientId;
                document.getElementById('queue-patient-id').focus();
            }, 500);
            
        }, 500);
        
    } else {
        // Show error (e.g., duplicate email)
        MediQueue.showNotification(result.message, 'error');
        
        if (result.patientId) {
            alert(`⚠️ ${result.message}

Your existing Patient ID is: ${result.patientId}

Please use this ID to join the queue.`);
        }
    }
}

// ===== JOIN QUEUE =====

function joinQueue(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const patientId = formData.get('patientId').toUpperCase();
    
    // Validate patient exists
    const patient = MediQueue.getPatientById(patientId);
    
    if (!patient) {
        MediQueue.showNotification('Patient ID not found! Please register first.', 'error');
        return;
    }
    
    // Add to queue
    const result = MediQueue.addToQueue(patientId);
    const resultDiv = document.getElementById('queue-result');
    
    if (result.success) {
        // Determine actual queue type from result or patient emergency status
        const actualQueueType = result.queueType || (patient.emergency ? 'Emergency' : 'Regular');
        const isEmergency = actualQueueType === 'Emergency' || patient.emergency;
        
        resultDiv.innerHTML = `
            <div style="background: #dcfce7; border: 2px solid #10b981; padding: 2rem; border-radius: 0.5rem; text-align: center;">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#10b981" style="margin: 0 auto 1rem;">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke-width="2"/>
                    <polyline points="22 4 12 14.01 9 11.01" stroke-width="2"/>
                </svg>
                <h3 style="margin: 0 0 1rem 0; color: #065f46; font-size: 24px;">✅ Successfully Joined Queue!</h3>
                <div style="background: white; padding: 1.5rem; border-radius: 0.5rem; margin-bottom: 1rem;">
                    <p style="margin: 0.5rem 0; color: #059669; font-size: 18px;"><strong>Patient:</strong> ${patient.name}</p>
                    <p style="margin: 0.5rem 0; color: #059669; font-size: 18px;"><strong>Patient ID:</strong> ${patient.patientId}</p>
                    <p style="margin: 0.5rem 0; color: #059669; font-size: 18px;"><strong>Queue Type:</strong> ${actualQueueType}</p>
                    <p style="margin: 0.5rem 0; color: #059669; font-size: 20px; font-weight: 700;"><strong>Your Position:</strong> #${result.position}</p>
                </div>
                <p style="margin: 0; color: #065f46; font-size: 16px;">
                    ${isEmergency ? 
                        '🚨 <strong>Emergency priority</strong> - You will be called soon!' : 
                        '⏱️ Please wait for your turn. The doctor will call you soon.'}
                </p>
            </div>
        `;
        
        MediQueue.showNotification(`Joined ${actualQueueType} queue at position #${result.position}`, 'success');
        
        // Reset form
        event.target.reset();
        
    } else {
        resultDiv.innerHTML = `
            <div style="background: #fee2e2; border: 2px solid #ef4444; padding: 1.5rem; border-radius: 0.5rem; text-align: center;">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ef4444" style="margin: 0 auto 1rem;">
                    <circle cx="12" cy="12" r="10" stroke-width="2"/>
                    <line x1="15" y1="9" x2="9" y2="15" stroke-width="2"/>
                    <line x1="9" y1="9" x2="15" y2="15" stroke-width="2"/>
                </svg>
                <h4 style="margin: 0 0 0.5rem 0; color: #991b1b; font-size: 20px;">❌ ${result.message}</h4>
            </div>
        `;
        
        MediQueue.showNotification(result.message, 'error');
    }
}

// ===== CHECK PATIENT INFO =====

function checkPatientInfo(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const patientId = formData.get('patientId').toUpperCase();
    
    const patient = MediQueue.getPatientById(patientId);
    const resultDiv = document.getElementById('patient-info-result');
    
    if (!patient) {
        resultDiv.innerHTML = `
            <div style="background: #fee2e2; border: 2px solid #ef4444; padding: 1.5rem; border-radius: 0.5rem;">
                <h4 style="margin: 0 0 0.5rem 0; color: #991b1b; font-size: 18px;">❌ Patient Not Found</h4>
                <p style="margin: 0; color: #dc2626; font-size: 16px;">
                    No patient record found for ID: ${patientId}
                </p>
            </div>
        `;
        MediQueue.showNotification('Patient not found!', 'error');
        return;
    }
    
    // Display patient information
    resultDiv.innerHTML = `
        <div class="form-card" style="background: #eff6ff; border: 2px solid #3b82f6;">
            <h3 style="color: #1e40af; margin-bottom: 1.5rem; font-size: 22px;">📋 Patient Information</h3>
            
            <div style="background: white; padding: 1.5rem; border-radius: 0.5rem; margin-bottom: 1rem;">
                <h4 style="margin: 0 0 1rem 0; color: #1e293b; font-size: 18px;">Personal Details</h4>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; font-size: 16px;">
                    <div>
                        <strong style="color: #64748b;">Patient ID:</strong>
                        <p style="margin: 0.25rem 0; font-size: 20px; font-weight: 700; color: #2563eb;">${patient.patientId}</p>
                    </div>
                    <div>
                        <strong style="color: #64748b;">Name:</strong>
                        <p style="margin: 0.25rem 0; font-size: 18px; color: #1e293b;">${patient.name}</p>
                    </div>
                    <div>
                        <strong style="color: #64748b;">Age:</strong>
                        <p style="margin: 0.25rem 0; color: #1e293b;">${patient.age} years ${patient.isMinor ? '(Minor)' : ''}</p>
                    </div>
                    <div>
                        <strong style="color: #64748b;">Gender:</strong>
                        <p style="margin: 0.25rem 0; color: #1e293b;">${patient.gender || 'N/A'}</p>
                    </div>
                </div>
            </div>
            
            <div style="background: white; padding: 1.5rem; border-radius: 0.5rem; margin-bottom: 1rem;">
                <h4 style="margin: 0 0 1rem 0; color: #1e293b; font-size: 18px;">Contact Information</h4>
                <div style="font-size: 16px;">
                    <p style="margin: 0.5rem 0;"><strong style="color: #64748b;">Email:</strong> ${patient.email}</p>
                    <p style="margin: 0.5rem 0;"><strong style="color: #64748b;">Phone:</strong> ${patient.phone}</p>
                </div>
            </div>
            
            ${patient.guardianName ? `
            <div style="background: #fef3c7; padding: 1.5rem; border-radius: 0.5rem; margin-bottom: 1rem;">
                <h4 style="margin: 0 0 1rem 0; color: #92400e; font-size: 18px;">👨‍👩‍👧‍👦 Guardian Information</h4>
                <div style="font-size: 16px; color: #78350f;">
                    <p style="margin: 0.5rem 0;"><strong>Name:</strong> ${patient.guardianName}</p>
                    <p style="margin: 0.5rem 0;"><strong>Relationship:</strong> ${patient.guardianRelationship}</p>
                    <p style="margin: 0.5rem 0;"><strong>Phone:</strong> ${patient.guardianPhone}</p>
                </div>
            </div>
            ` : ''}
            
            <div style="background: white; padding: 1.5rem; border-radius: 0.5rem; margin-bottom: 1rem;">
                <h4 style="margin: 0 0 1rem 0; color: #1e293b; font-size: 18px;">Status & History</h4>
                <div style="font-size: 16px;">
                    <p style="margin: 0.5rem 0;"><strong style="color: #64748b;">Current Status:</strong> 
                        <span style="background: #dcfce7; color: #065f46; padding: 0.25rem 0.75rem; border-radius: 1rem; font-weight: 600;">
                            ${patient.status}
                        </span>
                    </p>
                    <p style="margin: 0.5rem 0;"><strong style="color: #64748b;">Registered:</strong> ${MediQueue.formatDate(patient.registeredAt)}</p>
                    <p style="margin: 0.5rem 0;"><strong style="color: #64748b;">Total Visits:</strong> ${patient.visits ? patient.visits.length : 0}</p>
                </div>
            </div>
            
            <div style="background: white; padding: 1.5rem; border-radius: 0.5rem;">
                <h4 style="margin: 0 0 1rem 0; color: #1e293b; font-size: 18px;">Current Condition</h4>
                <p style="margin: 0; color: #dc2626; font-size: 16px; font-weight: 600;">${patient.condition}</p>
                ${patient.emergency ? '<p style="margin: 0.5rem 0 0 0; color: #ef4444; font-weight: 700;">🚨 EMERGENCY CASE</p>' : ''}
            </div>
        </div>
    `;
    
    MediQueue.showNotification('Patient information loaded', 'success');
}