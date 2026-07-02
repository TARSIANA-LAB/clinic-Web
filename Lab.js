/* ===============================================
   LABORATORY JAVASCRIPT - UPDATED WITH:
   - Real-time order updates
   - Re-queue patient back to doctor
   - Doctor notifications
   =============================================== */

// Current lab technician session
let currentLabTech = null;
let currentOrder = null;

// ===== LAB TECHNICIAN LOGIN =====

function labLogin(event) {
    event.preventDefault();
    
    const form = event.target;
    const username = form.querySelector('[name="username"]').value.trim();
    const password = form.querySelector('[name="password"]').value;
    
    // Get lab technicians from localStorage
    const labTechs = MediQueue.getLabTechs();
    const labTech = labTechs.find(t => t.username === username && t.password === password);
    
    if (labTech) {
        currentLabTech = labTech;
        localStorage.setItem('currentLabTech', JSON.stringify(labTech));
        
        // Hide login, show lab section
        document.getElementById('login-section').style.display = 'none';
        document.getElementById('lab-section').style.display = 'block';
        document.getElementById('lab-tech-name').textContent = labTech.name;
        
        // Load pending orders
        loadPendingOrders();
        loadCompletedTests();
        
        MediQueue.showNotification(`Welcome, ${labTech.name}!`, 'success');
    } else {
        MediQueue.showNotification('Invalid credentials! Try: lab1 / lab123', 'error');
    }
}

function labLogout() {
    currentLabTech = null;
    currentOrder = null;
    localStorage.removeItem('currentLabTech');
    
    document.getElementById('lab-section').style.display = 'none';
    document.getElementById('login-section').style.display = 'block';
    document.getElementById('lab-login-form').reset();
    
    MediQueue.showNotification('Logged out successfully', 'success');
}

// ===== LOAD PENDING LAB ORDERS (REAL-TIME) =====

function loadPendingOrders() {
    const orders = MediQueue.getPendingLabOrders();
    const ordersList = document.getElementById('pending-orders-list');
    
    if (orders.length === 0) {
        ordersList.innerHTML = `
            <div style="text-align: center; padding: 2rem; background: #f1f5f9; border-radius: 0.5rem;">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" style="margin: 0 auto 1rem;">
                    <circle cx="12" cy="12" r="10" stroke-width="2"/>
                    <line x1="12" y1="8" x2="12" y2="12" stroke-width="2"/>
                    <line x1="12" y1="16" x2="12.01" y2="16" stroke-width="2"/>
                </svg>
                <h3 style="color: #64748b; margin: 0; font-size: 20px;">No Pending Lab Orders</h3>
                <p style="color: #94a3b8; margin: 0.5rem 0 0 0; font-size: 16px;">Orders from doctors will appear here automatically</p>
            </div>
        `;
        return;
    }
    
    ordersList.innerHTML = '';
    
    orders.forEach(order => {
        const patient = MediQueue.getPatientById(order.patientId);
        const visit = MediQueue.getVisitById(order.visitId);
        
        const orderCard = document.createElement('div');
        orderCard.className = 'order-card';
        orderCard.style.cssText = 'background: #fef3c7; border: 2px solid #f59e0b; border-radius: 0.5rem; padding: 1.5rem; margin-bottom: 1rem;';
        
        orderCard.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: start; gap: 1rem;">
                <div style="flex: 1;">
                    <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 1rem;">
                        <h3 style="margin: 0; color: #92400e; font-size: 20px;">🧪 Lab Order ${order.orderId}</h3>
                        <span style="background: #fbbf24; color: #78350f; padding: 0.25rem 0.75rem; border-radius: 1rem; font-size: 13px; font-weight: 600;">PENDING</span>
                    </div>
                    
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1rem;">
                        <div>
                            <strong style="color: #92400e; font-size: 14px;">Patient ID:</strong>
                            <p style="margin: 0.25rem 0 0 0; font-size: 18px; font-weight: 600; color: #78350f;">${patient.patientId}</p>
                        </div>
                        <div>
                            <strong style="color: #92400e; font-size: 14px;">Patient Name:</strong>
                            <p style="margin: 0.25rem 0 0 0; font-size: 18px; font-weight: 600; color: #78350f;">${patient.name}</p>
                        </div>
                        <div>
                            <strong style="color: #92400e; font-size: 14px;">Age:</strong>
                            <p style="margin: 0.25rem 0 0 0; font-size: 17px; color: #78350f;">${patient.age} years</p>
                        </div>
                        <div>
                            <strong style="color: #92400e; font-size: 14px;">Ordered By:</strong>
                            <p style="margin: 0.25rem 0 0 0; font-size: 16px; color: #78350f;">${order.orderedBy}</p>
                        </div>
                    </div>
                    
                    <div style="margin-bottom: 1rem;">
                        <strong style="color: #92400e; font-size: 15px;">Diagnosis:</strong>
                        <p style="margin: 0.25rem 0 0 0; font-size: 16px; color: #78350f; font-weight: 500;">${visit.consultation.diagnosis}</p>
                    </div>
                    
                    <div>
                        <strong style="color: #92400e; font-size: 15px;">Tests Ordered:</strong>
                        <ul style="margin: 0.5rem 0 0 0; padding-left: 1.5rem; color: #78350f; font-size: 16px;">
                            ${order.tests.map(test => `<li style="margin-bottom: 0.25rem;"><strong>${test}</strong></li>`).join('')}
                        </ul>
                    </div>
                </div>
                
                <button type="button" class="btn btn-primary" onclick="fillLabResults('${order.orderId}')" style="white-space: nowrap;">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke-width="2"/>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke-width="2"/>
                    </svg>
                    Fill Results
                </button>
            </div>
        `;
        
        ordersList.appendChild(orderCard);
    });
}

// ===== FILL LAB RESULTS =====

function fillLabResults(orderId) {
    const order = MediQueue.getLabOrderById(orderId);
    
    if (!order) {
        MediQueue.showNotification('Lab order not found', 'error');
        return;
    }
    
    currentOrder = order;
    const patient = MediQueue.getPatientById(order.patientId);
    const visit = MediQueue.getVisitById(order.visitId);
    
    // Display order info
    const orderInfo = document.getElementById('current-order-info');
    orderInfo.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; font-size: 16px;">
            <div>
                <strong style="color: #92400e;">Order ID:</strong>
                <p style="margin: 0.25rem 0 0 0; font-size: 18px; font-weight: 600; color: #78350f;">${order.orderId}</p>
            </div>
            <div>
                <strong style="color: #92400e;">Ordered By:</strong>
                <p style="margin: 0.25rem 0 0 0; font-size: 17px; color: #78350f;">${order.orderedBy}</p>
            </div>
            <div>
                <strong style="color: #92400e;">Date Ordered:</strong>
                <p style="margin: 0.25rem 0 0 0; font-size: 16px; color: #78350f;">${MediQueue.formatDate(order.orderedAt)}</p>
            </div>
        </div>
    `;
    
    // Display patient info
    const patientInfo = document.getElementById('patient-info-display');
    patientInfo.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; font-size: 16px;">
            <div>
                <strong style="color: #1e40af;">Patient ID:</strong>
                <p style="margin: 0.25rem 0 0 0; font-size: 18px; font-weight: 600; color: #1e293b;">${patient.patientId}</p>
            </div>
            <div>
                <strong style="color: #1e40af;">Name:</strong>
                <p style="margin: 0.25rem 0 0 0; font-size: 18px; font-weight: 600; color: #1e293b;">${patient.name}</p>
            </div>
            <div>
                <strong style="color: #1e40af;">Age:</strong>
                <p style="margin: 0.25rem 0 0 0; font-size: 17px; color: #1e293b;">${patient.age} years</p>
            </div>
            <div>
                <strong style="color: #1e40af;">Contact:</strong>
                <p style="margin: 0.25rem 0 0 0; font-size: 16px; color: #1e293b;">${patient.phone}</p>
            </div>
        </div>
        <div style="margin-top: 1rem;">
            <strong style="color: #1e40af;">Diagnosis:</strong>
            <p style="margin: 0.25rem 0 0 0; font-size: 17px; color: #dc2626; font-weight: 600;">${visit.consultation.diagnosis}</p>
        </div>
    `;
    
    // Display tests ordered
    const testsDisplay = document.getElementById('tests-ordered-display');
    testsDisplay.innerHTML = `
        <ul style="margin: 0; padding-left: 1.5rem;">
            ${order.tests.map(test => `
                <li style="margin-bottom: 0.5rem; font-size: 17px; color: #78350f; font-weight: 600;">
                    ✓ ${test}
                </li>
            `).join('')}
        </ul>
    `;
    
    // Generate test result input fields
    const resultsInputs = document.getElementById('test-results-inputs');
    resultsInputs.innerHTML = '';
    
    order.tests.forEach((test, index) => {
        const testDiv = document.createElement('div');
        testDiv.style.cssText = 'background: white; border: 2px solid #d1d5db; border-radius: 0.5rem; padding: 1.5rem; margin-bottom: 1.5rem;';
        
        // Determine input type based on test
        let inputField = '';
        
        if (test.includes('Malaria') || test.includes('HIV') || test.includes('Typhoid')) {
            // Positive/Negative tests
            inputField = `
                <div class="form-group">
                    <label style="font-size: 16px;">Test Result *</label>
                    <select name="test-result-${index}" required style="font-size: 18px; font-weight: 600;">
                        <option value="">Select result...</option>
                        <option value="Negative">✅ Negative</option>
                        <option value="Positive">⚠️ Positive</option>
                    </select>
                </div>
                <div class="form-group">
                    <label style="font-size: 16px;">Detailed Findings</label>
                    <textarea name="test-finding-${index}" rows="2" placeholder="Any additional details..." style="font-size: 16px;"></textarea>
                </div>
            `;
        } else if (test.includes('Blood Sugar')) {
            // Numeric with range
            inputField = `
                <div class="form-group">
                    <label style="font-size: 16px;">Blood Sugar Level (mg/dL) *</label>
                    <input type="number" name="test-result-${index}" required placeholder="e.g., 95" step="0.1" style="font-size: 18px; font-weight: 600;">
                    <small style="color: #64748b;">Normal range: 70-100 mg/dL (fasting)</small>
                </div>
                <div class="form-group">
                    <label style="font-size: 16px;">Interpretation</label>
                    <select name="test-finding-${index}" style="font-size: 16px;">
                        <option value="Normal">Normal</option>
                        <option value="Pre-diabetic">Pre-diabetic (100-125 mg/dL)</option>
                        <option value="Diabetic">Diabetic (>125 mg/dL)</option>
                        <option value="Hypoglycemic">Hypoglycemic (<70 mg/dL)</option>
                    </select>
                </div>
            `;
        } else {
            // General text result
            inputField = `
                <div class="form-group">
                    <label style="font-size: 16px;">Test Result *</label>
                    <textarea name="test-result-${index}" required rows="2" placeholder="Enter test findings..." style="font-size: 17px;"></textarea>
                </div>
                <div class="form-group">
                    <label style="font-size: 16px;">Status</label>
                    <select name="test-finding-${index}" style="font-size: 16px;">
                        <option value="Normal">Normal</option>
                        <option value="Abnormal">Abnormal</option>
                        <option value="Requires Further Testing">Requires Further Testing</option>
                    </select>
                </div>
            `;
        }
        
        testDiv.innerHTML = `
            <input type="hidden" name="test-name-${index}" value="${test}">
            <h4 style="margin: 0 0 1rem 0; color: #065f46; font-size: 19px;">
                ${index + 1}. ${test}
            </h4>
            ${inputField}
        `;
        
        resultsInputs.appendChild(testDiv);
    });
    
    // Set hidden fields
    document.getElementById('current-order-id').value = order.orderId;
    document.getElementById('current-visit-id').value = order.visitId;
    
    // Show form
    document.getElementById('lab-results-form-section').style.display = 'block';
    document.getElementById('lab-results-form-section').scrollIntoView({ behavior: 'smooth' });
}

// ===== SUBMIT LAB RESULTS =====

function submitLabResults(event) {
    event.preventDefault();
    event.stopPropagation();
    
    if (!currentOrder || !currentLabTech) {
        MediQueue.showNotification('No order selected or not logged in!', 'error');
        return false;
    }
    
    const form = event.target;
    const formData = new FormData(form);
    
    // Collect test results
    const results = [];
    
    for (let i = 0; i < currentOrder.tests.length; i++) {
        const testName = formData.get(`test-name-${i}`);
        const testResult = formData.get(`test-result-${i}`);
        const testFinding = formData.get(`test-finding-${i}`) || '';
        
        if (!testResult) {
            MediQueue.showNotification(`Please fill result for: ${testName}`, 'error');
            return false;
        }
        
        results.push({
            testName: testName,
            testType: testName,
            result: testResult,
            finding: testFinding,
            technician: currentLabTech.name,
            completedAt: new Date().toISOString()
        });
    }
    
    const notes = formData.get('notes') || '';
    
    // Save results
    const saveResult = MediQueue.saveLabResults(
        currentOrder.orderId,
        currentOrder.visitId,
        results,
        currentLabTech.name,
        notes
    );
    
    if (saveResult.success) {
        MediQueue.showNotification('✅ Lab results submitted! Doctor notified & patient re-queued.', 'success');
        
        // **RE-QUEUE PATIENT BACK TO DOCTOR**
        const requeueResult = MediQueue.requeuePatientFromLab(currentOrder.visitId);
        
        // Reset form
        form.reset();
        document.getElementById('lab-results-form-section').style.display = 'none';
        currentOrder = null;
        
        // Reload lists
        loadPendingOrders();
        loadCompletedTests();
        
        // Show success message
        setTimeout(() => {
            alert(`✅ LAB RESULTS SUBMITTED SUCCESSFULLY!

📋 Results recorded for all tests
📬 Doctor has been notified
🔄 Patient added back to doctor's queue

The doctor will review the results and prescribe treatment.`);
        }, 500);
    } else {
        MediQueue.showNotification(saveResult.message || 'Failed to submit results', 'error');
    }
    
    return false;
}

function cancelLabResults() {
    if (confirm('Cancel filling lab results?')) {
        document.getElementById('results-form').reset();
        document.getElementById('lab-results-form-section').style.display = 'none';
        currentOrder = null;
        MediQueue.showNotification('Cancelled', 'info');
    }
}

// ===== LOAD COMPLETED TESTS =====

function loadCompletedTests() {
    const completed = MediQueue.getCompletedLabTests();
    const completedList = document.getElementById('completed-tests-list');
    
    if (completed.length === 0) {
        completedList.innerHTML = `
            <p style="text-align: center; color: #64748b; padding: 2rem; font-size: 16px;">
                No completed tests yet
            </p>
        `;
        return;
    }
    
    completedList.innerHTML = '';
    
    // Show only last 10 completed tests
    completed.slice(-10).reverse().forEach(test => {
        const patient = MediQueue.getPatientById(test.patientId);
        
        const testCard = document.createElement('div');
        testCard.style.cssText = 'background: #f0fdf4; border: 2px solid #10b981; border-radius: 0.5rem; padding: 1.5rem; margin-bottom: 1rem;';
        
        testCard.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: start; gap: 1rem;">
                <div style="flex: 1;">
                    <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
                        <h4 style="margin: 0; color: #065f46; font-size: 18px;">Order ${test.orderId}</h4>
                        <span style="background: #10b981; color: white; padding: 0.25rem 0.75rem; border-radius: 1rem; font-size: 12px; font-weight: 600;">COMPLETED</span>
                    </div>
                    <p style="margin: 0.25rem 0; color: #059669; font-size: 16px;"><strong>Patient:</strong> ${patient.name} (${patient.patientId})</p>
                    <p style="margin: 0.25rem 0; color: #059669; font-size: 15px;"><strong>Completed:</strong> ${MediQueue.formatDate(test.completedAt)}</p>
                    <p style="margin: 0.25rem 0; color: #059669; font-size: 15px;"><strong>Tests:</strong> ${test.testsCompleted} test(s)</p>
                    <p style="margin: 0.25rem 0; color: #059669; font-size: 14px;"><strong>Technician:</strong> ${test.technician}</p>
                </div>
            </div>
        `;
        
        completedList.appendChild(testCard);
    });
}

// ===== INITIALIZATION =====

document.addEventListener('DOMContentLoaded', function() {
    // Check if lab tech already logged in
    const savedLabTech = localStorage.getItem('currentLabTech');
    if (savedLabTech) {
        try {
            currentLabTech = JSON.parse(savedLabTech);
            document.getElementById('login-section').style.display = 'none';
            document.getElementById('lab-section').style.display = 'block';
            document.getElementById('lab-tech-name').textContent = currentLabTech.name;
            loadPendingOrders();
            loadCompletedTests();
        } catch (e) {
            console.error('Error loading saved lab tech:', e);
            localStorage.removeItem('currentLabTech');
        }
    }
    
    // Auto-refresh pending orders every 10 seconds (REAL-TIME)
    setInterval(() => {
        if (currentLabTech && !currentOrder) {
            loadPendingOrders();
        }
    }, 10000);
    
    // Listen for storage events (cross-tab real-time updates)
    window.addEventListener('storage', function(e) {
        if (e.key === 'visits' && currentLabTech && !currentOrder) {
            loadPendingOrders();
        }
    });
});