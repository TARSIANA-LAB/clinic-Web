/* ===============================================
   PHARMACY JAVASCRIPT - UPDATED WITH:
   - Medication checklist with individual prices
   - Dynamic pricing based on quantity
   - Real-time total calculation
   - Automatic payment center integration
   =============================================== */

let currentPharmacist = null;
let currentPrescription = null;

// Medicine pricing database (base prices per unit)
const MEDICINE_BASE_PRICES = {
    // Common medicines with base prices
    'paracetamol': 5,
    'ibuprofen': 8,
    'amoxicillin': 15,
    'ciprofloxacin': 20,
    'metformin': 12,
    'aspirin': 6,
    'omeprazole': 18,
    'vitamin': 10,
    'antibiotic': 25,
    'painkiller': 10,
    'default': 15 // Default price if medicine not found
};

// ===== PHARMACIST LOGIN =====

function pharmacyLogin(event) {
    event.preventDefault();
    
    const form = event.target;
    const username = form.querySelector('[name="username"]').value.trim();
    const password = form.querySelector('[name="password"]').value;
    
    // Get pharmacists from localStorage
    const pharmacists = MediQueue.getPharmacists();
    const pharmacist = pharmacists.find(p => p.username === username && p.password === password);
    
    if (pharmacist) {
        currentPharmacist = pharmacist;
        localStorage.setItem('currentPharmacist', JSON.stringify(pharmacist));
        
        // Hide login, show pharmacy section
        document.getElementById('login-section').style.display = 'none';
        document.getElementById('pharmacy-section').style.display = 'block';
        document.getElementById('pharmacist-name').textContent = pharmacist.name;
        
        // Load pending prescriptions
        loadPendingPrescriptions();
        loadRecentTransactions();
        
        MediQueue.showNotification(`Welcome, ${pharmacist.name}!`, 'success');
    } else {
        MediQueue.showNotification('Invalid credentials! Try: pharm1 / pharm123', 'error');
    }
}

function pharmacyLogout() {
    currentPharmacist = null;
    currentPrescription = null;
    localStorage.removeItem('currentPharmacist');
    
    document.getElementById('pharmacy-section').style.display = 'none';
    document.getElementById('login-section').style.display = 'block';
    document.getElementById('pharmacy-login-form').reset();
    
    MediQueue.showNotification('Logged out successfully', 'success');
}

// ===== CALCULATE MEDICINE PRICE =====

function calculateMedicinePrice(medicineName, dosage, duration) {
    // Find base price
    const nameKey = medicineName.toLowerCase().split(' ')[0]; // Get first word
    let basePrice = MEDICINE_BASE_PRICES[nameKey] || MEDICINE_BASE_PRICES['default'];
    
    // Parse dosage (e.g., "2x3" means 2 tablets, 3 times per day = 6 tablets per day)
    let tabletsPerDay = 1;
    try {
        const dosageParts = dosage.toLowerCase().replace(/×/g, 'x').replace(/\*/g, 'x').split('x');
        if (dosageParts.length === 2) {
            const tablets = parseInt(dosageParts[0]) || 1;
            const timesPerDay = parseInt(dosageParts[1]) || 1;
            tabletsPerDay = tablets * timesPerDay;
        } else {
            tabletsPerDay = parseInt(dosage) || 1;
        }
    } catch (e) {
        tabletsPerDay = 3; // Default to 3 if parsing fails
    }
    
    // Parse duration (e.g., "5 days" or "1 week")
    let days = 5; // Default
    try {
        const durationLower = duration.toLowerCase();
        if (durationLower.includes('week')) {
            const weeks = parseInt(durationLower) || 1;
            days = weeks * 7;
        } else if (durationLower.includes('month')) {
            const months = parseInt(durationLower) || 1;
            days = months * 30;
        } else {
            days = parseInt(durationLower) || 5;
        }
    } catch (e) {
        days = 5;
    }
    
    // Calculate total: base price × tablets per day × number of days
    const totalQuantity = tabletsPerDay * days;
    const totalPrice = basePrice * totalQuantity;
    
    return {
        basePrice: basePrice,
        tabletsPerDay: tabletsPerDay,
        days: days,
        totalQuantity: totalQuantity,
        totalPrice: Math.round(totalPrice)
    };
}

// ===== LOAD PENDING PRESCRIPTIONS (REAL-TIME) =====

function loadPendingPrescriptions() {
    const prescriptions = MediQueue.getPendingPrescriptions();
    const listContainer = document.getElementById('pending-prescriptions-list');
    
    if (prescriptions.length === 0) {
        listContainer.innerHTML = `
            <div style="text-align: center; padding: 2rem; background: #f1f5f9; border-radius: 0.5rem;">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" style="margin: 0 auto 1rem;">
                    <rect x="3" y="11" width="18" height="11" rx="2" stroke-width="2"/>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" stroke-width="2"/>
                </svg>
                <h3 style="color: #64748b; margin: 0; font-size: 20px;">No Pending Prescriptions</h3>
                <p style="color: #94a3b8; margin: 0.5rem 0 0 0; font-size: 16px;">Prescriptions from doctors will appear here automatically</p>
            </div>
        `;
        return;
    }
    
    listContainer.innerHTML = '';
    
    prescriptions.forEach(prescription => {
        const patient = MediQueue.getPatientById(prescription.patientId);
        
        const card = document.createElement('div');
        card.style.cssText = 'background: #e0e7ff; border: 2px solid #6366f1; border-radius: 0.5rem; padding: 1.5rem; margin-bottom: 1rem;';
        
        card.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: start; gap: 1rem;">
                <div style="flex: 1;">
                    <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 1rem;">
                        <h3 style="margin: 0; color: #3730a3; font-size: 20px;">💊 ${patient.name}</h3>
                        <span style="background: #6366f1; color: white; padding: 0.25rem 0.75rem; border-radius: 1rem; font-size: 13px; font-weight: 600;">NEW</span>
                    </div>
                    
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1rem;">
                        <div>
                            <strong style="color: #3730a3; font-size: 14px;">Patient ID:</strong>
                            <p style="margin: 0.25rem 0 0 0; font-size: 18px; font-weight: 600; color: #4338ca;">${patient.patientId}</p>
                        </div>
                        <div>
                            <strong style="color: #3730a3; font-size: 14px;">Age:</strong>
                            <p style="margin: 0.25rem 0 0 0; font-size: 17px; color: #4338ca;">${patient.age} years</p>
                        </div>
                        <div>
                            <strong style="color: #3730a3; font-size: 14px;">Doctor:</strong>
                            <p style="margin: 0.25rem 0 0 0; font-size: 16px; color: #4338ca;">${prescription.visit.consultation.doctorName}</p>
                        </div>
                    </div>
                    
                    <div style="margin-bottom: 1rem;">
                        <strong style="color: #3730a3; font-size: 15px;">Diagnosis:</strong>
                        <p style="margin: 0.25rem 0 0 0; font-size: 16px; color: #4338ca; font-weight: 500;">${prescription.visit.consultation.diagnosis}</p>
                    </div>
                    
                    <div>
                        <strong style="color: #3730a3; font-size: 15px;">Medicines Prescribed:</strong>
                        <ul style="margin: 0.5rem 0 0 0; padding-left: 1.5rem; color: #4338ca; font-size: 16px;">
                            ${prescription.visit.medicines.slice(0, 3).map(m => `<li style="margin-bottom: 0.25rem;">${m.name} - ${m.strength}</li>`).join('')}
                            ${prescription.visit.medicines.length > 3 ? `<li style="color: #6366f1;">...and ${prescription.visit.medicines.length - 3} more</li>` : ''}
                        </ul>
                    </div>
                </div>
                
                <button type="button" class="btn btn-primary" onclick="dispensePrescription('${prescription.visit.visitId}')" style="white-space: nowrap;">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <rect x="3" y="11" width="18" height="11" rx="2" stroke-width="2"/>
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" stroke-width="2"/>
                    </svg>
                    Dispense
                </button>
            </div>
        `;
        
        listContainer.appendChild(card);
    });
}

// ===== DISPENSE PRESCRIPTION =====

function dispensePrescription(visitId) {
    const visits = MediQueue.getStorageData('visits');
    const visit = visits.find(v => v.visitId === visitId);
    
    if (!visit) {
        MediQueue.showNotification('Visit not found', 'error');
        return;
    }
    
    const patient = MediQueue.getPatientById(visit.patientId);
    
    currentPrescription = {
        patient: patient,
        visit: visit
    };
    
    displayPrescription(patient, visit);
}

// ===== DISPLAY PRESCRIPTION WITH CHECKLIST =====

function displayPrescription(patient, visit) {
    // Show prescription panel
    document.getElementById('prescription-panel').style.display = 'block';
    document.getElementById('prescription-panel').scrollIntoView({ behavior: 'smooth' });
    
    // Fill patient information
    document.getElementById('pharm-patient-id').textContent = patient.patientId;
    document.getElementById('pharm-patient-name').textContent = patient.name;
    document.getElementById('pharm-patient-age').textContent = `${patient.age} years`;
    document.getElementById('pharm-patient-phone').textContent = patient.phone;
    document.getElementById('pharm-diagnosis').textContent = visit.consultation.diagnosis;
    document.getElementById('pharm-doctor').textContent = visit.consultation.doctorName;
    
    // Display prescribed medicines as checklist with prices
    const medicinesList = document.getElementById('prescribed-medicines-list');
    medicinesList.innerHTML = '';
    
    let totalMedicineCost = 0;
    
    visit.medicines.forEach((medicine, index) => {
        const pricing = calculateMedicinePrice(medicine.name, medicine.dosage, medicine.duration);
        totalMedicineCost += pricing.totalPrice;
        
        const medicineCard = document.createElement('div');
        medicineCard.className = 'medicine-card';
        medicineCard.innerHTML = `
            <div style="background: #f8fafc; padding: 1.5rem; border-radius: 0.5rem; margin-bottom: 1rem; border-left: 4px solid #10b981;">
                <div style="display: flex; justify-content: space-between; align-items: start; gap: 1rem; margin-bottom: 1rem;">
                    <div style="display: flex; align-items: start; gap: 1rem; flex: 1;">
                        <label class="checkbox-container" style="margin-top: 0.25rem;">
                            <input type="checkbox" class="medicine-checkbox" checked data-price="${pricing.totalPrice}" onchange="updateTotalCost()">
                            <span class="checkmark"></span>
                        </label>
                        <div style="flex: 1;">
                            <h4 style="margin: 0 0 0.5rem 0; color: #1e293b; font-size: 18px;">💊 ${medicine.name} - ${medicine.strength}</h4>
                            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0.75rem; font-size: 15px;">
                                <div>
                                    <strong style="color: #64748b;">Dosage:</strong>
                                    <p style="margin: 0.25rem 0 0 0; color: #059669; font-weight: 700; font-size: 17px;">${medicine.dosage}</p>
                                </div>
                                <div>
                                    <strong style="color: #64748b;">Duration:</strong>
                                    <p style="margin: 0.25rem 0 0 0; color: #1e293b; font-weight: 600;">${medicine.duration}</p>
                                </div>
                                <div>
                                    <strong style="color: #64748b;">Quantity:</strong>
                                    <p style="margin: 0.25rem 0 0 0; color: #1e293b; font-weight: 600;">${pricing.totalQuantity} tablets</p>
                                </div>
                            </div>
                            ${medicine.instructions ? `
                            <div style="margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid #e2e8f0;">
                                <strong style="color: #64748b; font-size: 14px;">Instructions:</strong>
                                <p style="margin: 0.25rem 0 0 0; color: #1e293b; font-size: 15px;">${medicine.instructions}</p>
                            </div>
                            ` : ''}
                        </div>
                    </div>
                    <div style="text-align: right; min-width: 120px;">
                        <div style="background: #dcfce7; padding: 0.75rem 1rem; border-radius: 0.5rem; border: 2px solid #10b981;">
                            <p style="margin: 0; font-size: 12px; color: #065f46; font-weight: 600;">PRICE</p>
                            <p style="margin: 0.25rem 0 0 0; font-size: 22px; font-weight: 700; color: #059669;">KES ${pricing.totalPrice}</p>
                        </div>
                        <p style="margin: 0.5rem 0 0 0; font-size: 13px; color: #64748b;">
                            @${pricing.basePrice}/tablet
                        </p>
                    </div>
                </div>
            </div>
        `;
        medicinesList.appendChild(medicineCard);
    });
    
    // Calculate and display costs
    const consultationFee = visit.consultation.consultationFee || 0;
    const labFee = (visit.labTests && visit.labTests.fee) ? visit.labTests.fee : 0;
    
    document.getElementById('consultation-fee-display').textContent = MediQueue.formatCurrency(consultationFee);
    document.getElementById('medicine-cost-display').textContent = MediQueue.formatCurrency(totalMedicineCost);
    document.getElementById('lab-cost-display').textContent = MediQueue.formatCurrency(labFee);
    document.getElementById('total-cost-display').textContent = MediQueue.formatCurrency(consultationFee + totalMedicineCost + labFee);
    
    // Store costs for later
    currentPrescription.costs = {
        consultation: consultationFee,
        medicine: totalMedicineCost,
        lab: labFee,
        total: consultationFee + totalMedicineCost + labFee
    };
}

// ===== UPDATE TOTAL COST (when checkboxes change) =====

function updateTotalCost() {
    if (!currentPrescription) return;
    
    let medicineCost = 0;
    const checkboxes = document.querySelectorAll('.medicine-checkbox');
    
    checkboxes.forEach(checkbox => {
        if (checkbox.checked) {
            medicineCost += parseFloat(checkbox.dataset.price) || 0;
        }
    });
    
    const consultationFee = currentPrescription.costs.consultation;
    const labFee = currentPrescription.costs.lab;
    const totalCost = consultationFee + medicineCost + labFee;
    
    document.getElementById('medicine-cost-display').textContent = MediQueue.formatCurrency(medicineCost);
    document.getElementById('total-cost-display').textContent = MediQueue.formatCurrency(totalCost);
    
    // Update stored costs
    currentPrescription.costs.medicine = medicineCost;
    currentPrescription.costs.total = totalCost;
}

// ===== DISPENSE MEDICINES =====

function dispenseMedicines(event) {
    event.preventDefault();
    
    if (!currentPrescription || !currentPharmacist) {
        MediQueue.showNotification('No prescription selected or not logged in', 'error');
        return;
    }
    
    // Get selected medicines
    const selectedMedicines = [];
    const checkboxes = document.querySelectorAll('.medicine-checkbox');
    
    checkboxes.forEach((checkbox, index) => {
        if (checkbox.checked) {
            selectedMedicines.push(currentPrescription.visit.medicines[index]);
        }
    });
    
    if (selectedMedicines.length === 0) {
        MediQueue.showNotification('Please select at least one medicine to dispense', 'error');
        return;
    }
    
    const formData = new FormData(event.target);
    const notes = formData.get('notes').trim();
    
    // Update visit with pharmacy information
    const visits = MediQueue.getStorageData('visits');
    const visitIndex = visits.findIndex(v => v.visitId === currentPrescription.visit.visitId);
    
    if (visitIndex !== -1) {
        visits[visitIndex].pharmacyStatus = 'Dispensed';
        visits[visitIndex].pharmacist = currentPharmacist.name;
        visits[visitIndex].pharmacyNotes = notes;
        visits[visitIndex].dispensedAt = new Date().toISOString();
        visits[visitIndex].dispensedMedicines = selectedMedicines;
        visits[visitIndex].costs = currentPrescription.costs;
        
        // **SEND TO PAYMENT CENTER AUTOMATICALLY**
        visits[visitIndex].sentToPayment = true;
        visits[visitIndex].sentToPaymentAt = new Date().toISOString();
        
        MediQueue.setStorageData('visits', visits);
    }
    
    // Update patient status to "Ready for Payment"
    MediQueue.updatePatient(currentPrescription.patient.patientId, {
        status: 'Ready for Payment'
    });
    
    // Show success message
    MediQueue.showNotification('✅ Medicines dispensed! Sent to Payment Center.', 'success');
    
    setTimeout(() => {
        alert(`✅ MEDICINES DISPENSED SUCCESSFULLY!

📋 Patient: ${currentPrescription.patient.name} (${currentPrescription.patient.patientId})
👨‍⚕️ Pharmacist: ${currentPharmacist.name}
💊 Medicines Dispensed: ${selectedMedicines.length} item(s)

💰 COST BREAKDOWN:
   • Consultation Fee: ${MediQueue.formatCurrency(currentPrescription.costs.consultation)}
   • Medicines Cost: ${MediQueue.formatCurrency(currentPrescription.costs.medicine)}
   • Lab Tests Fee: ${MediQueue.formatCurrency(currentPrescription.costs.lab)}
   ─────────────────────
   • TOTAL AMOUNT: ${MediQueue.formatCurrency(currentPrescription.costs.total)}

✅ AUTOMATICALLY SENT TO PAYMENT CENTER

➡️ Patient information now appears in Payment Center.
The patient can proceed to make payment.`);
    }, 1000);
    
    // Clear form and prescription
    event.target.reset();
    document.getElementById('prescription-panel').style.display = 'none';
    currentPrescription = null;
    
    // Reload lists
    loadPendingPrescriptions();
    loadRecentTransactions();
}

// ===== LOAD RECENT TRANSACTIONS =====

function loadRecentTransactions() {
    const visits = MediQueue.getStorageData('visits');
    const recentDispensed = visits
        .filter(v => v.pharmacyStatus === 'Dispensed')
        .sort((a, b) => new Date(b.dispensedAt) - new Date(a.dispensedAt))
        .slice(0, 10);
    
    const transactionsList = document.getElementById('recent-transactions');
    
    if (recentDispensed.length === 0) {
        transactionsList.innerHTML = '<p class="empty-state">No transactions yet</p>';
        return;
    }
    
    transactionsList.innerHTML = '';
    
    recentDispensed.forEach(visit => {
        const patient = MediQueue.getPatientById(visit.patientId);
        const medicineCount = visit.dispensedMedicines ? visit.dispensedMedicines.length : visit.medicines.length;
        
        const transactionCard = document.createElement('div');
        transactionCard.style.cssText = 'background: white; padding: 1.5rem; border-radius: 0.5rem; border: 1px solid #e2e8f0; margin-bottom: 1rem;';
        transactionCard.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: start;">
                <div>
                    <h4 style="margin: 0 0 0.5rem 0; color: #1e293b; font-size: 17px;">
                        ${patient.name} (${patient.patientId})
                    </h4>
                    <p style="margin: 0; color: #64748b; font-size: 15px;">
                        Dispensed by: ${visit.pharmacist}
                    </p>
                    <p style="margin: 0.25rem 0 0 0; color: #64748b; font-size: 14px;">
                        ${MediQueue.formatDate(visit.dispensedAt)}
                    </p>
                </div>
                <div style="text-align: right;">
                    <p style="margin: 0; font-size: 20px; font-weight: 700; color: #2563eb;">
                        ${MediQueue.formatCurrency(visit.costs.total)}
                    </p>
                    <span style="background: #dcfce7; color: #065f46; padding: 0.25rem 0.75rem; border-radius: 1rem; font-size: 13px; font-weight: 600;">
                        ${medicineCount} medicine${medicineCount !== 1 ? 's' : ''}
                    </span>
                </div>
            </div>
        `;
        transactionsList.appendChild(transactionCard);
    });
}

// ===== INITIALIZATION =====

document.addEventListener('DOMContentLoaded', function() {
    // Check if pharmacist already logged in
    const savedPharmacist = localStorage.getItem('currentPharmacist');
    if (savedPharmacist) {
        try {
            currentPharmacist = JSON.parse(savedPharmacist);
            document.getElementById('login-section').style.display = 'none';
            document.getElementById('pharmacy-section').style.display = 'block';
            document.getElementById('pharmacist-name').textContent = currentPharmacist.name;
            loadPendingPrescriptions();
            loadRecentTransactions();
        } catch (e) {
            console.error('Error loading saved pharmacist:', e);
            localStorage.removeItem('currentPharmacist');
        }
    }
    
    // Auto-refresh pending prescriptions every 10 seconds (REAL-TIME)
    setInterval(() => {
        if (currentPharmacist && !currentPrescription) {
            loadPendingPrescriptions();
        }
    }, 10000);
    
    // Listen for storage events (cross-tab real-time updates)
    window.addEventListener('storage', function(e) {
        if (e.key === 'visits' && currentPharmacist && !currentPrescription) {
            loadPendingPrescriptions();
        }
    });
});