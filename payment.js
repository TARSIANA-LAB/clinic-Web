/* ===============================================
   PAYMENT CENTER JAVASCRIPT - COMPLETE FIX
   Handles payment processing and receipt generation
   FIXED: Payment button functionality + correct flow
   =============================================== */

let currentPayment = null;

// ===== LOAD PENDING PAYMENTS =====

function loadPendingPayments() {
    const visits = MediQueue.getStorageData('visits') || [];
    const pendingPayments = visits.filter(v => 
        v.sentToPayment && 
        v.costs && 
        (!v.paymentStatus || v.paymentStatus !== 'Paid')
    );
    
    const pendingList = document.getElementById('pending-payments-list');
    
    if (!pendingList) return;
    
    if (pendingPayments.length === 0) {
        pendingList.innerHTML = `
            <div style="text-align: center; padding: 3rem; background: #f1f5f9; border-radius: 0.5rem;">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" style="margin: 0 auto 1rem;">
                    <rect x="1" y="4" width="22" height="16" rx="2" stroke-width="2"/>
                    <line x1="1" y1="10" x2="23" y2="10" stroke-width="2"/>
                </svg>
                <h3 style="color: #64748b; margin: 0; font-size: 20px;">No Pending Payments</h3>
                <p style="color: #94a3b8; margin: 0.5rem 0 0 0; font-size: 16px;">Patients sent from pharmacy will appear here</p>
            </div>
        `;
        return;
    }
    
    pendingList.innerHTML = '';
    
    pendingPayments.forEach(visit => {
        const patient = MediQueue.getPatientById(visit.patientId);
        
        const card = document.createElement('div');
        card.style.cssText = 'background: linear-gradient(135deg, #dbeafe 0%, #e0e7ff 100%); border: 2px solid #3b82f6; border-radius: 0.5rem; padding: 1.5rem; margin-bottom: 1rem;';
        
        card.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: start; gap: 1rem;">
                <div style="flex: 1;">
                    <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 1rem;">
                        <h3 style="margin: 0; color: #1e40af; font-size: 20px;">💳 ${patient.name}</h3>
                        <span style="background: #3b82f6; color: white; padding: 0.25rem 0.75rem; border-radius: 1rem; font-size: 13px; font-weight: 600;">PENDING</span>
                    </div>
                    
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1rem;">
                        <div>
                            <strong style="color: #1e40af; font-size: 14px;">Patient ID:</strong>
                            <p style="margin: 0.25rem 0 0 0; font-size: 18px; font-weight: 600; color: #1e293b;">${patient.patientId}</p>
                        </div>
                        <div>
                            <strong style="color: #1e40af; font-size: 14px;">Age:</strong>
                            <p style="margin: 0.25rem 0 0 0; font-size: 17px; color: #1e293b;">${patient.age} years</p>
                        </div>
                        <div>
                            <strong style="color: #1e40af; font-size: 14px;">Phone:</strong>
                            <p style="margin: 0.25rem 0 0 0; font-size: 16px; color: #1e293b;">${patient.phone}</p>
                        </div>
                    </div>
                    
                    <div style="background: white; padding: 1rem; border-radius: 0.5rem; margin-bottom: 1rem;">
                        <h4 style="margin: 0 0 0.5rem 0; color: #1e293b; font-size: 16px;">Bill Breakdown:</h4>
                        <div style="display: grid; gap: 0.5rem;">
                            <div style="display: flex; justify-content: space-between;">
                                <span style="color: #64748b;">Consultation Fee:</span>
                                <span style="font-weight: 600; color: #1e293b;">KES ${(visit.costs.consultation || 0).toLocaleString()}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between;">
                                <span style="color: #64748b;">Medicine Cost:</span>
                                <span style="font-weight: 600; color: #1e293b;">KES ${(visit.costs.medicine || 0).toLocaleString()}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between;">
                                <span style="color: #64748b;">Lab Tests:</span>
                                <span style="font-weight: 600; color: #1e293b;">KES ${(visit.costs.lab || 0).toLocaleString()}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; border-top: 2px solid #e2e8f0; padding-top: 0.5rem; margin-top: 0.5rem;">
                                <span style="color: #1e293b; font-weight: 700; font-size: 18px;">Total Amount:</span>
                                <span style="font-weight: 700; color: #059669; font-size: 20px;">KES ${(visit.costs.total || 0).toLocaleString()}</span>
                            </div>
                        </div>
                    </div>
                </div>
                
                <button type="button" class="btn btn-success" onclick="processPaymentForVisit('${visit.visitId}')" style="white-space: nowrap;">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <rect x="1" y="4" width="22" height="16" rx="2" stroke-width="2"/>
                        <line x1="1" y1="10" x2="23" y2="10" stroke-width="2"/>
                    </svg>
                    Process Payment
                </button>
            </div>
        `;
        
        pendingList.appendChild(card);
    });
}

// ===== PROCESS PAYMENT FOR VISIT =====

function processPaymentForVisit(visitId) {
    const visit = MediQueue.getVisitById(visitId);
    
    if (!visit || !visit.costs) {
        MediQueue.showNotification('Payment information not found', 'error');
        return;
    }
    
    const patient = MediQueue.getPatientById(visit.patientId);
    
    currentPayment = {
        visitId: visitId,
        patient: patient,
        visit: visit,
        costs: visit.costs
    };
    
    displayPaymentForm(patient, visit);
}

// ===== SEARCH PAYMENT =====

function searchPayment(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const patientId = formData.get('patientId').toUpperCase().trim();
    
    const patient = MediQueue.getPatientById(patientId);
    
    if (!patient) {
        MediQueue.showNotification('Patient not found!', 'error');
        return;
    }
    
    // Find pending visit for this patient
    const visits = MediQueue.getStorageData('visits') || [];
    const pendingVisit = visits.find(v => 
        v.patientId === patientId && 
        v.sentToPayment && 
        v.costs &&
        (!v.paymentStatus || v.paymentStatus !== 'Paid')
    );
    
    if (!pendingVisit) {
        MediQueue.showNotification('No pending payment found for this patient', 'error');
        return;
    }
    
    processPaymentForVisit(pendingVisit.visitId);
}

// ===== DISPLAY PAYMENT FORM =====

function displayPaymentForm(patient, visit) {
    // Show payment details card
    const detailsCard = document.getElementById('payment-details-card');
    detailsCard.style.display = 'block';
    detailsCard.scrollIntoView({ behavior: 'smooth' });
    
    // Fill patient information
    const patientInfo = document.getElementById('payment-patient-info');
    patientInfo.innerHTML = `
        <div class="info-item">
            <span class="label">Patient ID:</span>
            <span class="value">${patient.patientId}</span>
        </div>
        <div class="info-item">
            <span class="label">Name:</span>
            <span class="value">${patient.name}</span>
        </div>
        <div class="info-item">
            <span class="label">Age:</span>
            <span class="value">${patient.age} years</span>
        </div>
        <div class="info-item">
            <span class="label">Phone:</span>
            <span class="value">${patient.phone}</span>
        </div>
        <div class="info-item">
            <span class="label">Email:</span>
            <span class="value">${patient.email}</span>
        </div>
    `;
    
    // Fill visit summary
    const visitSummary = document.getElementById('payment-visit-summary');
    visitSummary.innerHTML = `
        <div class="info-grid">
            <div class="info-item">
                <span class="label">Diagnosis:</span>
                <span class="value">${visit.consultation.diagnosis}</span>
            </div>
            <div class="info-item">
                <span class="label">Doctor:</span>
                <span class="value">${visit.consultation.doctorName}</span>
            </div>
            <div class="info-item">
                <span class="label">Medicines:</span>
                <span class="value">${visit.medicines ? visit.medicines.length : 0} prescribed</span>
            </div>
            <div class="info-item">
                <span class="label">Lab Tests:</span>
                <span class="value">${visit.labTests ? 'Yes' : 'No'}</span>
            </div>
        </div>
    `;
    
    // Display billing breakdown
    const breakdown = document.getElementById('payment-breakdown');
    const consultationFee = visit.costs.consultation || 0;
    const medicineCost = visit.costs.medicine || 0;
    const labCost = visit.costs.lab || 0;
    const totalCost = visit.costs.total || 0;
    
    breakdown.innerHTML = `
        <div style="display: grid; gap: 1rem; margin-bottom: 1rem;">
            <div style="display: flex; justify-content: space-between; padding: 0.75rem; background: #f8fafc; border-radius: 0.5rem;">
                <span style="color: #64748b;">Consultation Fee:</span>
                <span style="font-weight: 600; color: #1e293b;">KES ${consultationFee.toLocaleString()}</span>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 0.75rem; background: #f8fafc; border-radius: 0.5rem;">
                <span style="color: #64748b;">Medicine Cost:</span>
                <span style="font-weight: 600; color: #1e293b;">KES ${medicineCost.toLocaleString()}</span>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 0.75rem; background: #f8fafc; border-radius: 0.5rem;">
                <span style="color: #64748b;">Lab Tests:</span>
                <span style="font-weight: 600; color: #1e293b;">KES ${labCost.toLocaleString()}</span>
            </div>
        </div>
    `;
    
    // Set total amount
    document.getElementById('total-amount').textContent = `KES ${totalCost.toLocaleString()}`;
    
    // Set hidden visit ID
    document.getElementById('current-visit-id').value = visit.visitId;
    
    // Set default amount received to total
    document.getElementById('amount-received').value = totalCost;
}

// ===== PROCESS PAYMENT =====

function processPayment(event) {
    event.preventDefault();
    
    if (!currentPayment) {
        MediQueue.showNotification('No payment information found', 'error');
        return;
    }
    
    const formData = new FormData(event.target);
    const paymentMethod = formData.get('paymentMethod');
    const amountReceived = parseFloat(formData.get('amountReceived'));
    const notes = formData.get('notes') || '';
    
    // Validate payment method
    if (!paymentMethod) {
        MediQueue.showNotification('Please select a payment method', 'error');
        return;
    }
    
    // Validate amount
    if (!amountReceived || amountReceived < currentPayment.costs.total) {
        MediQueue.showNotification('Amount received cannot be less than total amount', 'error');
        return;
    }
    
    // Calculate change
    const change = amountReceived - currentPayment.costs.total;
    
    // Create transaction
    const transactionId = MediQueue.generateId('TXN');
    const transaction = {
        id: transactionId,
        visitId: currentPayment.visitId,
        patientId: currentPayment.patient.patientId,
        patientName: currentPayment.patient.name,
        date: new Date().toISOString(),
        paymentMethod: paymentMethod,
        amountDue: currentPayment.costs.total,
        amountReceived: amountReceived,
        change: change,
        items: [
            { name: 'Consultation Fee', amount: currentPayment.costs.consultation || 0 },
            { name: 'Medicines', amount: currentPayment.costs.medicine || 0 },
            { name: 'Lab Tests', amount: currentPayment.costs.lab || 0 }
        ],
        total: currentPayment.costs.total,
        status: 'Completed',
        notes: notes,
        diagnosis: currentPayment.visit.consultation.diagnosis,
        doctor: currentPayment.visit.consultation.doctorName,
        medicinesCount: currentPayment.visit.medicines ? currentPayment.visit.medicines.length : 0
    };
    
    // Save transaction
    const transactions = MediQueue.getStorageData('transactions') || [];
    transactions.push(transaction);
    MediQueue.setStorageData('transactions', transactions);
    
    // Update visit with payment status
    const visits = MediQueue.getStorageData('visits') || [];
    const visitIndex = visits.findIndex(v => v.visitId === currentPayment.visitId);
    if (visitIndex !== -1) {
        visits[visitIndex].paymentStatus = 'Paid';
        visits[visitIndex].paymentMethod = paymentMethod;
        visits[visitIndex].transactionId = transactionId;
        visits[visitIndex].paidAt = new Date().toISOString();
        MediQueue.setStorageData('visits', visits);
    }
    
    // Update patient status
    MediQueue.updatePatient(currentPayment.patient.patientId, {
        status: 'Treatment Complete'
    });
    
    // Show success
    MediQueue.showNotification('Payment processed successfully!', 'success');
    
    // Display receipt
    displayReceipt(transaction, currentPayment.patient);
    
    // Hide payment form
    document.getElementById('payment-details-card').style.display = 'none';
    
    // Reload pending payments
    loadPendingPayments();
}

// ===== DISPLAY RECEIPT =====

function displayReceipt(transaction, patient) {
    const receiptCard = document.getElementById('payment-receipt-card');
    const receiptDisplay = document.getElementById('final-receipt-display');
    
    receiptDisplay.innerHTML = `
        <div style="max-width: 800px; margin: 0 auto; background: white; padding: 2rem; border-radius: 0.5rem; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <!-- Header -->
            <div style="text-align: center; border-bottom: 3px solid #2563eb; padding-bottom: 1.5rem; margin-bottom: 1.5rem;">
                <div style="display: flex; align-items: center; justify-content: center; gap: 1rem; margin-bottom: 1rem;">
                    <svg width="50" height="50" viewBox="0 0 40 40">
                        <rect x="8" y="8" width="24" height="24" rx="5" stroke="#2563eb" stroke-width="3" fill="none"/>
                        <path d="M20 13V27M13 20H27" stroke="#2563eb" stroke-width="3" stroke-linecap="round"/>
                    </svg>
                    <div>
                        <h1 style="margin: 0; color: #1e293b; font-size: 28px;">MediQueue</h1>
                        <p style="margin: 0; color: #64748b; font-size: 14px;">Modern Clinic Management</p>
                    </div>
                </div>
                <h2 style="margin: 1rem 0 0 0; color: #2563eb; font-size: 24px;">PAYMENT RECEIPT</h2>
            </div>
            
            <!-- Transaction Info -->
            <div style="background: #f1f5f9; padding: 1.5rem; border-radius: 0.5rem; margin-bottom: 1.5rem;">
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                    <div>
                        <p style="margin: 0; color: #64748b; font-size: 14px;">Transaction ID</p>
                        <p style="margin: 0.25rem 0 0 0; color: #1e293b; font-weight: 600; font-size: 16px;">${transaction.id}</p>
                    </div>
                    <div>
                        <p style="margin: 0; color: #64748b; font-size: 14px;">Date & Time</p>
                        <p style="margin: 0.25rem 0 0 0; color: #1e293b; font-weight: 600; font-size: 16px;">${MediQueue.formatDate(transaction.date)}</p>
                    </div>
                    <div>
                        <p style="margin: 0; color: #64748b; font-size: 14px;">Payment Method</p>
                        <p style="margin: 0.25rem 0 0 0; color: #1e293b; font-weight: 600; font-size: 16px;">${transaction.paymentMethod}</p>
                    </div>
                    <div>
                        <p style="margin: 0; color: #64748b; font-size: 14px;">Status</p>
                        <p style="margin: 0.25rem 0 0 0; color: #059669; font-weight: 700; font-size: 16px;">✓ ${transaction.status}</p>
                    </div>
                </div>
            </div>
            
            <!-- Patient Information -->
            <div style="margin-bottom: 1.5rem;">
                <h3 style="margin: 0 0 1rem 0; color: #1e293b; font-size: 18px; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.5rem;">Patient Information</h3>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                    <div>
                        <p style="margin: 0; color: #64748b; font-size: 14px;">Patient ID</p>
                        <p style="margin: 0.25rem 0 0 0; color: #1e293b; font-weight: 600;">${transaction.patientId}</p>
                    </div>
                    <div>
                        <p style="margin: 0; color: #64748b; font-size: 14px;">Patient Name</p>
                        <p style="margin: 0.25rem 0 0 0; color: #1e293b; font-weight: 600;">${transaction.patientName}</p>
                    </div>
                    <div>
                        <p style="margin: 0; color: #64748b; font-size: 14px;">Age</p>
                        <p style="margin: 0.25rem 0 0 0; color: #1e293b; font-weight: 600;">${patient.age} years</p>
                    </div>
                    <div>
                        <p style="margin: 0; color: #64748b; font-size: 14px;">Phone</p>
                        <p style="margin: 0.25rem 0 0 0; color: #1e293b; font-weight: 600;">${patient.phone}</p>
                    </div>
                </div>
            </div>
            
            <!-- Treatment Information -->
            <div style="margin-bottom: 1.5rem;">
                <h3 style="margin: 0 0 1rem 0; color: #1e293b; font-size: 18px; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.5rem;">Treatment Information</h3>
                <div>
                    <p style="margin: 0; color: #64748b; font-size: 14px;">Diagnosis</p>
                    <p style="margin: 0.25rem 0 1rem 0; color: #1e293b; font-weight: 600;">${transaction.diagnosis}</p>
                    <p style="margin: 0; color: #64748b; font-size: 14px;">Attended By</p>
                    <p style="margin: 0.25rem 0 1rem 0; color: #1e293b; font-weight: 600;">${transaction.doctor}</p>
                    <p style="margin: 0; color: #64748b; font-size: 14px;">Medicines Prescribed</p>
                    <p style="margin: 0.25rem 0 0 0; color: #1e293b; font-weight: 600;">${transaction.medicinesCount} medicine(s)</p>
                </div>
            </div>
            
            <!-- Bill Details -->
            <div style="margin-bottom: 1.5rem;">
                <h3 style="margin: 0 0 1rem 0; color: #1e293b; font-size: 18px; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.5rem;">Bill Details</h3>
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr style="background: #f8fafc;">
                            <th style="text-align: left; padding: 0.75rem; border-bottom: 2px solid #e2e8f0; color: #64748b; font-size: 14px;">Item</th>
                            <th style="text-align: right; padding: 0.75rem; border-bottom: 2px solid #e2e8f0; color: #64748b; font-size: 14px;">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${transaction.items.map(item => `
                            <tr>
                                <td style="padding: 0.75rem; border-bottom: 1px solid #f1f5f9; color: #1e293b;">${item.name}</td>
                                <td style="text-align: right; padding: 0.75rem; border-bottom: 1px solid #f1f5f9; color: #1e293b; font-weight: 600;">KES ${item.amount.toLocaleString()}</td>
                            </tr>
                        `).join('')}
                        <tr style="background: #dbeafe;">
                            <td style="padding: 1rem; font-weight: 700; color: #1e293b; font-size: 18px;">TOTAL AMOUNT</td>
                            <td style="text-align: right; padding: 1rem; font-weight: 700; color: #1e293b; font-size: 20px;">KES ${transaction.total.toLocaleString()}</td>
                        </tr>
                        <tr>
                            <td style="padding: 0.75rem; color: #64748b;">Amount Received</td>
                            <td style="text-align: right; padding: 0.75rem; color: #1e293b; font-weight: 600;">KES ${transaction.amountReceived.toLocaleString()}</td>
                        </tr>
                        <tr style="background: #dcfce7;">
                            <td style="padding: 0.75rem; font-weight: 600; color: #065f46;">Change</td>
                            <td style="text-align: right; padding: 0.75rem; font-weight: 700; color: #059669; font-size: 18px;">KES ${transaction.change.toLocaleString()}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            
            <!-- Footer -->
            <div style="text-align: center; padding-top: 1.5rem; border-top: 2px solid #e2e8f0; color: #64748b; font-size: 14px;">
                <p style="margin: 0;">Thank you for choosing MediQueue!</p>
                <p style="margin: 0.5rem 0 0 0;">For inquiries, contact us at info@mediqueue.com</p>
            </div>
        </div>
    `;
    
    receiptCard.style.display = 'block';
    receiptCard.scrollIntoView({ behavior: 'smooth' });
}

// ===== CANCEL PAYMENT =====

function cancelPayment() {
    if (confirm('Are you sure you want to cancel this payment?')) {
        document.getElementById('payment-details-card').style.display = 'none';
        document.getElementById('process-payment-form').reset();
        currentPayment = null;
        MediQueue.showNotification('Payment cancelled', 'info');
    }
}

// ===== PROCESS NEXT PATIENT =====

function processNextPatient() {
    document.getElementById('payment-receipt-card').style.display = 'none';
    document.getElementById('process-payment-form').reset();
    currentPayment = null;
    loadPendingPayments();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ===== PRINT RECEIPT =====

function printReceipt() {
    window.print();
}

// ===== DOWNLOAD RECEIPT PDF =====

function downloadFinalReceiptPDF() {
    const receiptContent = document.getElementById('final-receipt-display');
    const receiptHTML = receiptContent.innerHTML;
    
    const fullHTML = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>MediQueue Receipt</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; }
                @media print {
                    body { margin: 0; }
                }
            </style>
        </head>
        <body>
            ${receiptHTML}
        </body>
        </html>
    `;
    
    const blob = new Blob([fullHTML], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MediQueue_Receipt_${Date.now()}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    MediQueue.showNotification('Receipt downloaded!', 'success');
}

// ===== INITIALIZATION =====

document.addEventListener('DOMContentLoaded', function() {
    loadPendingPayments();
    
    // Auto-refresh every 15 seconds
    setInterval(() => {
        if (!currentPayment) {
            loadPendingPayments();
        }
    }, 15000);
});