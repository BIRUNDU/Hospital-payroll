// Payroll Management System - Main JavaScript File

// Application State
let currentUser = null;
let employees = [
    { 
        id: 'EMP001', 
        firstName: 'Alice', 
        lastName: 'Carter', 
        email: 'alice@hospital.com', 
        password: 'employee123',
        department: 'Cardiology', 
        position: 'Cardiologist', 
        salary: 12000, 
        joinDate: '2023-01-15', 
        status: 'Active' 
    },
    { 
        id: 'EMP002', 
        firstName: 'Bob', 
        lastName: 'Lee', 
        email: 'bob@hospital.com', 
        password: 'employee123',
        department: 'Emergency', 
        position: 'Nurse', 
        salary: 6000, 
        joinDate: '2023-03-20', 
        status: 'Active' 
    },
    { 
        id: 'EMP003', 
        firstName: 'Carol', 
        lastName: 'Evans', 
        email: 'carol@hospital.com', 
        password: 'employee123',
        department: 'Pediatrics', 
        position: 'Pediatrician', 
        salary: 11000, 
        joinDate: '2023-06-10', 
        status: 'Active' 
    },
    { 
        id: 'EMP004', 
        firstName: 'Dave', 
        lastName: 'Kim', 
        email: 'dave@hospital.com', 
        password: 'employee123',
        department: 'Radiology', 
        position: 'Technician', 
        salary: 5000, 
        joinDate: '2023-02-01', 
        status: 'Active' 
    },
    { 
        id: 'EMP005', 
        firstName: 'Emily', 
        lastName: 'Stone', 
        email: 'emily@hospital.com', 
        password: 'employee123',
        department: 'Administration', 
        position: 'Administrator', 
        salary: 7000, 
        joinDate: '2023-08-15', 
        status: 'Active' 
    }
];

let payrollRecords = [];
let attendanceRecords = [];
let leaveRequests = [
    { 
        id: 1, 
        employee: 'Jane Smith', 
        type: 'Annual Leave', 
        from: '2026-03-01', 
        to: '2026-03-05', 
        days: 5, 
        status: 'Pending', 
        reason: 'Family vacation' 
    },
    { 
        id: 2, 
        employee: 'Mike Johnson', 
        type: 'Sick Leave', 
        from: '2026-02-25', 
        to: '2026-02-26', 
        days: 2, 
        status: 'Approved', 
        reason: 'Medical appointment' 
    }
];

let currentPayslip = null;

// Initialize Application
document.addEventListener('DOMContentLoaded', function() {
    updateDate();
    setInterval(updateDate, 60000);
    generateSampleData();
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    // Payroll processing inputs
    const bonusInput = document.getElementById('processBonus');
    const deductionsInput = document.getElementById('processDeductions');
    const overtimeInput = document.getElementById('processOvertime');
    const employeeSelect = document.getElementById('processEmployeeSelect');
    
    if (bonusInput) bonusInput.addEventListener('input', updatePreviewNetPay);
    if (deductionsInput) deductionsInput.addEventListener('input', updatePreviewNetPay);
    if (overtimeInput) overtimeInput.addEventListener('input', updatePreviewNetPay);
    if (employeeSelect) employeeSelect.addEventListener('change', updatePreviewNetPay);
    
    // Close modals on outside click
    window.onclick = function(event) {
        if (event.target.id === 'addEmployeeModal') closeAddEmployee();
        if (event.target.id === 'payslipModal') closePayslipModal();
        if (event.target.id === 'processPayrollModal') closeProcessPayroll();
    };
}

// Update Date Display
function updateDate() {
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    const dateElement = document.getElementById('currentDate');
    if (dateElement) {
        dateElement.textContent = new Date().toLocaleDateString('en-US', options);
    }
}

// Generate Sample Data
function generateSampleData() {
    employees.forEach((emp, index) => {
        attendanceRecords.push({
            employee: emp.firstName + ' ' + emp.lastName,
            date: '2026-02-26',
            checkIn: index < 3 ? '09:00' : (index === 3 ? '09:30' : '--'),
            checkOut: index < 3 ? '18:00' : (index === 3 ? '18:30' : '--'),
            status: index < 3 ? 'Present' : (index === 3 ? 'Late' : 'Absent'),
            hours: index < 3 ? '9h' : (index === 3 ? '9h' : '0h')
        });
    });
    
    renderAttendance();
    renderLeaveRequests();
    renderRecentActivity();
}

// Authentication Functions
function togglePassword() {
    const passwordInput = document.getElementById('loginPassword');
    const eyeIcon = document.getElementById('eyeIcon');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        eyeIcon.classList.remove('fa-eye');
        eyeIcon.classList.add('fa-eye-slash');
    } else {
        passwordInput.type = 'password';
        eyeIcon.classList.remove('fa-eye-slash');
        eyeIcon.classList.add('fa-eye');
    }
}

async function loadEmployees() {
    // fetch employee list from the server; admin sees all, employee sees only self
    try {
        const resp = await fetch('/api/employees');
        if (!resp.ok) throw new Error('Failed to load employees');
        const data = await resp.json();
        employees = data;
        renderEmployees();
    } catch (err) {
        console.error('Error loading employees:', err);
    }
}

async function handleLogin() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    if (!email || !password) {
        showToast('Please enter both email and password', 'error');
        return;
    }

    // attempt authentication via backend
    try {
        const resp = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'Login failed');
        currentUser = data.user;
    } catch (err) {
        showToast(err.message || 'Invalid credentials', 'error');
        return;
    }

    // load employee data after login
    await loadEmployees();

    // Update UI based on role
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('userEmail').textContent = currentUser.email;
    document.getElementById('userRoleDisplay').textContent = 
        currentUser.role === 'admin' ? 'Administrator' : 'Employee';
    document.getElementById('userAvatar').src = 
        `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name)}&background=random`;
    
    // Hide admin features for employees
    if (currentUser.role === 'employee') {
        document.querySelectorAll('.admin-only').forEach(el => {
            el.style.display = 'none';
        });
    }
    
    // Show main app
    document.getElementById('loginScreen').classList.add('hidden');
    const mainApp = document.getElementById('mainApp');
    mainApp.classList.remove('hidden');
    mainApp.classList.add('flex');
    
    showToast(`Welcome back, ${currentUser.name}!`);
    renderEmployees();
    renderPayroll();
    renderPayslips();
}

function logout() {
    currentUser = null;
    const mainApp = document.getElementById('mainApp');
    mainApp.classList.add('hidden');
    mainApp.classList.remove('flex');
    
    document.getElementById('loginScreen').classList.remove('hidden');
    document.getElementById('loginEmail').value = '';
    document.getElementById('loginPassword').value = '';
    
    // Reset admin-only visibility
    document.querySelectorAll('.admin-only').forEach(el => {
        el.style.display = '';
    });
}

// Navigation
function showSection(sectionId) {
    // Hide all sections
    const sections = ['dashboard', 'profile', 'employees', 'payroll', 'payslips', 
                      'attendance', 'leaves', 'departments', 'reports', 'contact', 'settings'];
    
    sections.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.classList.remove('active-section');
            el.classList.add('hidden-section');
        }
    });
    
    // Show selected section
    const selectedSection = document.getElementById(sectionId);
    if (selectedSection) {
        selectedSection.classList.remove('hidden-section');
        selectedSection.classList.add('active-section');
    }
    
    // Update page title
    const titles = {
        'dashboard': 'Dashboard',
        'profile': 'My Profile',
        'employees': 'Employee Management',
        'payroll': 'Payroll Processing',
        'payslips': 'Payslip History',
        'attendance': 'Attendance Tracking',
        'leaves': 'Leave Management',
        'contact': 'Contact Administrator',
        'departments': 'Departments',
        'reports': 'Reports & Analytics',
        'settings': 'System Settings'
    };
    
    const pageTitle = document.getElementById('pageTitle');
    if (pageTitle) {
        pageTitle.textContent = titles[sectionId] || 'Dashboard';
    }
    
    // Update nav active state
    document.querySelectorAll('.nav-item').forEach(nav => {
        nav.classList.remove('bg-white/10', 'border-blue-400', 'text-white');
        nav.classList.add('border-transparent', 'text-gray-300');
    });
    
    const activeNav = document.getElementById('nav-' + sectionId);
    if (activeNav) {
        activeNav.classList.add('bg-white/10', 'border-blue-400', 'text-white');
        activeNav.classList.remove('border-transparent', 'text-gray-300');
    }
    
    // Load data on section change
    if (sectionId === 'profile') loadProfile();
    if (sectionId === 'contact') displayContactHistory();
    if (sectionId === 'employees') renderEmployees();
    if (sectionId === 'payroll') renderPayroll();
    if (sectionId === 'payslips') renderPayslips();
}

// Profile Management
function loadProfile() {
    // Admin users don't have profiles in employee database
    if (currentUser.role === 'admin') {
        document.getElementById('profileName').textContent = currentUser.name;
        document.getElementById('profilePosition').textContent = 'Administrator';
        document.getElementById('profileId').textContent = 'ADMIN';
        document.getElementById('profileDept').textContent = 'Administration';
        document.getElementById('profileEmail').textContent = currentUser.email;
        document.getElementById('profileJoinDate').textContent = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
        document.getElementById('profileSalary').textContent = 'N/A';
        document.getElementById('profileStatus').textContent = 'Active';
        document.getElementById('profileMemberSince').textContent = new Date().getFullYear();
        document.getElementById('profileAvatar').src = `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name)}&background=random`;
        return;
    }
    
    const emp = employees.find(e => e.email === currentUser.email);
    if (!emp) {
        showToast('Profile not found', 'error');
        return;
    }
    
    document.getElementById('profileName').textContent = emp.firstName + ' ' + emp.lastName;
    document.getElementById('profilePosition').textContent = emp.position;
    document.getElementById('profileId').textContent = emp.id;
    document.getElementById('profileDept').textContent = emp.department;
    document.getElementById('profileEmail').textContent = emp.email;
    document.getElementById('profileJoinDate').textContent = new Date(emp.joinDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    document.getElementById('profileSalary').textContent = 'KES ' + emp.salary.toLocaleString();
    document.getElementById('profileStatus').textContent = emp.status || 'Active';
    document.getElementById('profileMemberSince').textContent = new Date(emp.joinDate).getFullYear();
    document.getElementById('profileAvatar').src = `https://ui-avatars.com/api/?name=${encodeURIComponent(emp.firstName + ' ' + emp.lastName)}&background=random`;
}

// Contact Admin
let contactMessages = [];

function sendContactMessage(event) {
    event.preventDefault();
    
    const subject = document.getElementById('contactSubject').value;
    const category = document.getElementById('contactCategory').value;
    const message = document.getElementById('contactMessage').value;
    
    if (!subject || !category || !message) {
        showToast('Please fill in all fields', 'error');
        return;
    }
    
    const msg = {
        id: Date.now(),
        employeeId: currentUser.employeeId,
        employeeName: currentUser.name,
        subject,
        category,
        message,
        timestamp: new Date().toISOString(),
        status: 'Sent'
    };
    
    contactMessages.push(msg);
    showToast('Message sent to administrator successfully!');
    
    event.target.reset();
    displayContactHistory();
}

function displayContactHistory() {
    const historyList = document.getElementById('contactHistoryList');
    if (!historyList) return;
    
    if (contactMessages.length === 0) {
        historyList.innerHTML = '<p class="text-gray-500 text-sm">No previous messages</p>';
        return;
    }
    
    historyList.innerHTML = contactMessages.map(msg => `
        <div class="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <div class="flex justify-between items-start mb-2">
                <div>
                    <p class="font-medium text-gray-800">${msg.subject}</p>
                    <p class="text-xs text-gray-500">${msg.category}</p>
                </div>
                <span class="status-badge bg-blue-100 text-blue-800">${msg.status}</span>
            </div>
            <p class="text-sm text-gray-600 mb-2">${msg.message}</p>
            <p class="text-xs text-gray-400">${new Date(msg.timestamp).toLocaleString()}</p>
        </div>
    `).join('');
}

// Employee Management
function renderEmployees() {
    const tbody = document.getElementById('employeeTableBody');
    if (!tbody) return;
    
    const searchTerm = document.getElementById('employeeSearch')?.value?.toLowerCase() || '';
    const deptFilter = document.getElementById('deptFilter')?.value || '';
    
    let filtered = employees.filter(emp => {
        const matchesSearch = (
            emp.firstName + ' ' + 
            emp.lastName + ' ' + 
            emp.email
        ).toLowerCase().includes(searchTerm);
        
        const matchesDept = !deptFilter || emp.department === deptFilter;
        return matchesSearch && matchesDept;
    });
    
    // If employee role, only show own record
    if (currentUser?.role === 'employee') {
        filtered = employees.filter(emp => emp.email === currentUser.email);
    }
    
    tbody.innerHTML = filtered.map(emp => `
        <tr class="hover:bg-gray-50 transition">
            <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                    <img class="h-10 w-10 rounded-full bg-gray-300" 
                         src="https://ui-avatars.com/api/?name=${emp.firstName}+${emp.lastName}&background=random" 
                         alt="">
                    <div class="ml-4">
                        <div class="text-sm font-medium text-gray-900">
                            ${emp.firstName} ${emp.lastName}
                        </div>
                        <div class="text-sm text-gray-500">${emp.email}</div>
                    </div>
                </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                    ${emp.department}
                </span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                ${emp.position}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                ${emp.password || ''}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                KES ${emp.salary.toLocaleString()}
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <span class="status-badge ${emp.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}">
                    ${emp.status}
                </span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                <button onclick="viewEmployee('${emp.id}')" class="text-blue-600 hover:text-blue-900 mr-3">
                    <i class="fas fa-eye"></i>
                </button>
                ${currentUser?.role === 'admin' ? `
                <button onclick="editEmployee('${emp.id}')" class="text-indigo-600 hover:text-indigo-900 mr-3">
                    <i class="fas fa-edit"></i>
                </button>
                <button onclick="deleteEmployee('${emp.id}')" class="text-red-600 hover:text-red-900">
                    <i class="fas fa-trash"></i>
                </button>
                ` : ''}
            </td>
        </tr>
    `).join('');
    
    const totalEmployeesEl = document.getElementById('totalEmployees');
    if (totalEmployeesEl) {
        totalEmployeesEl.textContent = employees.length;
    }
}

function filterEmployees() {
    renderEmployees();
}

function openAddEmployee() {
    const modal = document.getElementById('addEmployeeModal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
}

function closeAddEmployee() {
    const modal = document.getElementById('addEmployeeModal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}

async function saveEmployee(event) {
    event.preventDefault();
    const formData = new FormData(event.target);
    
    const payload = {
        firstName: formData.get('firstName'),
        lastName: formData.get('lastName'),
        email: formData.get('email'),
        password: formData.get('password'),
        department: formData.get('department'),
        position: formData.get('position'),
        salary: formData.get('salary'),
        joinDate: formData.get('joinDate')
    };

    try {
        const resp = await fetch('/api/employees', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'Failed to create employee');

        showToast('Employee added successfully!');
        closeAddEmployee();
        event.target.reset();

        // reload list from server to reflect new user
        await loadEmployees();
    } catch (err) {
        console.error('Error creating employee:', err);
        showToast(err.message || 'Could not add employee', 'error');
    }
}

function deleteEmployee(id) {
    if (confirm('Are you sure you want to delete this employee?')) {
        employees = employees.filter(emp => emp.id !== id);
        renderEmployees();
        showToast('Employee deleted successfully');
    }
}

function viewEmployee(id) {
    const emp = employees.find(e => e.id === id);
    if (emp) {
        showToast(`Viewing ${emp.firstName} ${emp.lastName}'s profile`);
    }
}

function editEmployee(id) {
    const emp = employees.find(e => e.id === id);
    if (emp) {
        showToast(`Editing ${emp.firstName} ${emp.lastName}'s profile`);
        // Implement edit modal logic here
    }
}

// Payroll Processing
function renderPayroll() {
    const tbody = document.getElementById('payrollTableBody');
    if (!tbody) return;
    
    let totalGross = 0;
    let totalDeductions = 0;
    let totalNet = 0;
    
    // Filter for employee view
    let payrollEmployees = employees;
    if (currentUser?.role === 'employee') {
        payrollEmployees = employees.filter(emp => emp.email === currentUser.email);
    }
    
    tbody.innerHTML = payrollEmployees.map(emp => {
        const allowances = emp.salary * 0.36; // 36% allowances
        const deductions = emp.salary * 0.35; // 35% deductions
        const netPay = emp.salary + allowances - deductions;
        
        totalGross += (emp.salary + allowances);
        totalDeductions += deductions;
        totalNet += netPay;
        
        return `
            <tr class="hover:bg-gray-50 transition">
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex items-center">
                        <div class="text-sm font-medium text-gray-900">
                            ${emp.firstName} ${emp.lastName}
                        </div>
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    KES ${emp.salary.toLocaleString()}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-green-600">
                    KES ${allowances.toLocaleString()}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-red-600">
                    KES ${deductions.toLocaleString()}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                    KES ${netPay.toLocaleString()}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button onclick="processIndividualPayroll('${emp.id}')" 
                            class="text-blue-600 hover:text-blue-900 mr-2">
                        <i class="fas fa-calculator"></i> Process
                    </button>
                </td>
            </tr>
        `;
    }).join('');
    
    const totalGrossEl = document.getElementById('totalGrossPay');
    const totalDeductionsEl = document.getElementById('totalDeductions');
    const totalNetEl = document.getElementById('totalNetPay');
    
    if (totalGrossEl) totalGrossEl.textContent = 'KES ' + totalGross.toLocaleString();
    if (totalDeductionsEl) totalDeductionsEl.textContent = 'KES ' + totalDeductions.toLocaleString();
    if (totalNetEl) totalNetEl.textContent = 'KES ' + totalNet.toLocaleString();
}

function openProcessPayroll() {
    if (currentUser?.role !== 'admin') {
        showToast('Only administrators can process payroll', 'error');
        return;
    }
    
    const select = document.getElementById('processEmployeeSelect');
    if (select) {
        select.innerHTML = employees.map(emp => 
            `<option value="${emp.id}">${emp.firstName} ${emp.lastName} - ${emp.position}</option>`
        ).join('');
    }
    
    const modal = document.getElementById('processPayrollModal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
    
    updatePreviewNetPay();
}

function closeProcessPayroll() {
    const modal = document.getElementById('processPayrollModal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}

function processIndividualPayroll(empId) {
    openProcessPayroll();
    const select = document.getElementById('processEmployeeSelect');
    if (select) select.value = empId;
    updatePreviewNetPay();
}

function updatePreviewNetPay() {
    const empId = document.getElementById('processEmployeeSelect')?.value;
    const emp = employees.find(e => e.id === empId);
    
    if (emp) {
        const bonus = parseFloat(document.getElementById('processBonus')?.value) || 0;
        const deductions = parseFloat(document.getElementById('processDeductions')?.value) || 0;
        const overtime = parseFloat(document.getElementById('processOvertime')?.value) || 0;
        const overtimePay = overtime * (emp.salary / 160) * 1.5;
        
        const netPay = emp.salary + (emp.salary * 0.36) + bonus + overtimePay - 
                       (emp.salary * 0.35) - deductions;
        
        const previewEl = document.getElementById('previewNetPay');
        if (previewEl) {
            previewEl.textContent = 'KES ' + netPay.toLocaleString(undefined, {
                minimumFractionDigits: 2, 
                maximumFractionDigits: 2
            });
        }
    }
}

function confirmProcessPayroll() {
    const empId = document.getElementById('processEmployeeSelect')?.value;
    const emp = employees.find(e => e.id === empId);
    
    if (!emp) return;
    
    const record = {
        id: 'PAY' + Date.now(),
        employeeId: empId,
        employeeName: emp.firstName + ' ' + emp.lastName,
        month: document.getElementById('payrollMonth')?.value || 'February 2024',
        baseSalary: emp.salary,
        bonus: parseFloat(document.getElementById('processBonus')?.value) || 0,
        overtime: parseFloat(document.getElementById('processOvertime')?.value) || 0,
        deductions: parseFloat(document.getElementById('processDeductions')?.value) || 0,
        processedDate: new Date().toISOString().split('T')[0]
    };
    
    payrollRecords.push(record);
    closeProcessPayroll();
    renderPayroll();
    renderPayslips();
    showToast(`Payroll processed for ${emp.firstName} ${emp.lastName}`);
}

function processAllPayroll() {
    const month = document.getElementById('payrollMonth')?.value || 'February 2026';
    
    if (confirm(`Process payroll for all employees for ${month}?`)) {
        showToast('Processing payroll for all employees...');
        
        setTimeout(() => {
            employees.forEach(emp => {
                const exists = payrollRecords.find(r => 
                    r.employeeId === emp.id && r.month === month
                );
                
                if (!exists) {
                    payrollRecords.push({
                        id: 'PAY' + Date.now() + Math.random(),
                        employeeId: emp.id,
                        employeeName: emp.firstName + ' ' + emp.lastName,
                        month: month,
                        baseSalary: emp.salary,
                        bonus: 0,
                        overtime: 0,
                        deductions: 0,
                        processedDate: new Date().toISOString().split('T')[0]
                    });
                }
            });
            
            renderPayroll();
            renderPayslips();
            showToast('All payrolls processed successfully!');
        }, 1500);
    }
}

// Payslips
function renderPayslips() {
    const grid = document.getElementById('payslipsGrid');
    if (!grid) return;
    
    const monthFilter = document.getElementById('payslipMonthFilter')?.value || 'all';
// month names updated elsewhere if needed
    
    let records = payrollRecords;
    if (currentUser?.role === 'employee') {
        const emp = employees.find(e => e.email === currentUser.email);
        records = payrollRecords.filter(r => r.employeeId === emp?.id);
    }
    
    if (monthFilter !== 'all') {
        records = records.filter(r => r.month === monthFilter);
    }
    
    // If no records, show sample payslip for demo
    if (records.length === 0) {
        if (currentUser?.role === 'employee') {
            const emp = employees.find(e => e.email === currentUser.email);
            if (emp) {
                records = [{
                    employeeId: emp.id,
                    employeeName: emp.firstName + ' ' + emp.lastName,
                    month: 'February 2026',
                    baseSalary: emp.salary,
                    bonus: 0,
                    overtime: 0,
                    deductions: 0
                }];
            }
        } else {
            records = employees.map(emp => ({
                employeeId: emp.id,
                employeeName: emp.firstName + ' ' + emp.lastName,
                month: 'February 2024',
                baseSalary: emp.salary,
                bonus: 0,
                overtime: 0,
                deductions: 0
            }));
        }
    }
    
    grid.innerHTML = records.map(record => {
        const emp = employees.find(e => e.id === record.employeeId) || {};
        const allowances = record.baseSalary * 0.36;
        const deductions = record.baseSalary * 0.35 + record.deductions;
        const netPay = record.baseSalary + allowances + record.bonus - deductions;
        
        return `
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6 card-hover cursor-pointer" 
                 onclick="viewPayslip('${record.employeeId}', '${record.month}')">
                <div class="flex justify-between items-start mb-4">
                    <div class="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                        <i class="fas fa-file-invoice text-white"></i>
                    </div>
                    <span class="status-badge bg-blue-100 text-blue-800">${record.month}</span>
                </div>
                <h4 class="font-bold text-gray-800 mb-1">${record.employeeName}</h4>
                <p class="text-sm text-gray-500 mb-3">${emp.department || 'Department'} • ${emp.position || 'Position'}</p>
                <div class="border-t border-gray-100 pt-3">
                    <div class="flex justify-between items-center mb-2">
                        <span class="text-sm text-gray-600">Net Pay</span>
                        <span class="text-lg font-bold text-green-600">KES ${netPay.toLocaleString()}</span>
                    </div>
                    <div class="flex justify-between text-xs text-gray-500">
                        <span>Gross: KES ${(record.baseSalary + allowances).toLocaleString()}</span>
                        <span>Deductions: KES ${deductions.toLocaleString()}</span>
                    </div>
                </div>
                <button class="w-full mt-4 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 rounded-lg text-sm font-medium transition flex items-center justify-center gap-2">
                    <i class="fas fa-eye"></i> View Details
                </button>
            </div>
        `;
    }).join('');
    
    const pendingEl = document.getElementById('pendingPayslips');
    if (pendingEl) {
        if (currentUser?.role === 'employee') {
            // pending if no payslip generated for the employee
            pendingEl.textContent = records.length === 0 ? 1 : 0;
        } else {
            pendingEl.textContent = employees.length - payrollRecords.length;
        }
    }
}

function filterPayslips() {
    renderPayslips();
}

function viewPayslip(employeeId, month) {
    // prevent employees from viewing others' payslips
    if (currentUser?.role === 'employee') {
        const myEmp = employees.find(e => e.email === currentUser.email);
        if (myEmp && myEmp.id !== employeeId) {
            showToast('Access denied', 'error');
            return;
        }
    }

    const emp = employees.find(e => e.id === employeeId);
    const record = payrollRecords.find(r => 
        r.employeeId === employeeId && r.month === month
    ) || {
        baseSalary: emp.salary,
        bonus: 0,
        overtime: 0,
        deductions: 0
    };
    
    currentPayslip = { ...record, ...emp, month };
    
    // Populate payslip modal
    document.getElementById('payslipEmployeeName').textContent = 
        emp.firstName + ' ' + emp.lastName;
    document.getElementById('payslipEmployeeId').textContent = 'ID: ' + emp.id;
    document.getElementById('payslipPeriod').textContent = month;
    document.getElementById('payslipDate').textContent = 
        'Date: ' + new Date().toLocaleDateString();
    
    const basic = record.baseSalary;
    const hra = basic * 0.20;
    const transport = basic * 0.10;
    const medical = basic * 0.06;
    const gross = basic + hra + transport + medical;
    
    const tax = basic * 0.17;
    const ss = basic * 0.08;
    const insurance = basic * 0.04;
    const pension = basic * 0.06;
    const totalDeductions = tax + ss + insurance + pension + record.deductions;
    const net = gross - totalDeductions + record.bonus;
    
    document.getElementById('payslipBasic').textContent = 'KES ' + basic.toLocaleString();
    document.getElementById('payslipHRA').textContent = 'KES ' + hra.toLocaleString();
    document.getElementById('payslipTransport').textContent = 'KES ' + transport.toLocaleString();
    document.getElementById('payslipMedical').textContent = 'KES ' + medical.toLocaleString();
    document.getElementById('payslipGross').textContent = 'KES ' + gross.toLocaleString();
    
    document.getElementById('payslipTax').textContent = 'KES ' + tax.toLocaleString();
    document.getElementById('payslipSS').textContent = 'KES ' + ss.toLocaleString();
    document.getElementById('payslipInsurance').textContent = 'KES ' + insurance.toLocaleString();
    document.getElementById('payslipPension').textContent = 'KES ' + pension.toLocaleString();
    document.getElementById('payslipTotalDeductions').textContent = 'KES ' + totalDeductions.toLocaleString();
    document.getElementById('payslipNet').textContent = 'KES ' + net.toLocaleString();
    
    const modal = document.getElementById('payslipModal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
}

function closePayslipModal() {
    const modal = document.getElementById('payslipModal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}

async function downloadPayslipPDF() {
    const element = document.getElementById('payslipContent');
    if (!element) return;
    
    try {
        const canvas = await html2canvas(element, { scale: 2 });
        const imgData = canvas.toDataURL('image/png');
        
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');
        const imgWidth = 210;
        const imgHeight = canvas.height * imgWidth / canvas.width;
        
        pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
        pdf.save(`Payslip_${currentPayslip?.firstName || 'Employee'}_${currentPayslip?.month || 'Month'}.pdf`);
        
        showToast('Payslip downloaded successfully!');
    } catch (error) {
        console.error('PDF generation failed:', error);
        showToast('Failed to generate PDF', 'error');
    }
}

// Attendance
function renderAttendance() {
    const tbody = document.getElementById('attendanceTableBody');
    if (!tbody) return;
    
    // Filter for employee view
    let records = attendanceRecords;
    if (currentUser?.role === 'employee') {
        records = attendanceRecords.filter(r => r.employee === currentUser.name);
    }
    
    tbody.innerHTML = records.map(record => `
        <tr class="hover:bg-gray-50 transition">
            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                ${record.employee}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${record.date}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${record.checkIn}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${record.checkOut}</td>
            <td class="px-6 py-4 whitespace-nowrap">
                <span class="status-badge ${
                    record.status === 'Present' ? 'bg-green-100 text-green-800' :
                    record.status === 'Late' ? 'bg-yellow-100 text-yellow-800' :
                    record.status === 'Absent' ? 'bg-red-100 text-red-800' :
                    'bg-purple-100 text-purple-800'
                }">${record.status}</span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${record.hours}</td>
        </tr>
    `).join('');
    
    // Update stats
    const present = attendanceRecords.filter(r => r.status === 'Present').length;
    const absent = attendanceRecords.filter(r => r.status === 'Absent').length;
    const late = attendanceRecords.filter(r => r.status === 'Late').length;
    const leave = attendanceRecords.filter(r => r.status === 'On Leave').length;
    
    const presentEl = document.getElementById('presentCount');
    const absentEl = document.getElementById('absentCount');
    const lateEl = document.getElementById('lateCount');
    const leaveEl = document.getElementById('leaveCount');
    
    if (presentEl) presentEl.textContent = present;
    if (absentEl) absentEl.textContent = absent;
    if (lateEl) lateEl.textContent = late;
    if (leaveEl) leaveEl.textContent = leave;
}

function markAttendance() {
    if (currentUser?.role !== 'admin') {
        showToast('Only administrators can mark attendance', 'error');
        return;
    }
    showToast('Attendance marked for today');
}

// Leave Management
function renderLeaveRequests() {
    const container = document.getElementById('leaveRequestsList');
    if (!container) return;
    
    // Filter for employee view
    let requests = leaveRequests;
    if (currentUser?.role === 'employee') {
        requests = leaveRequests.filter(r => r.employee === currentUser.name);
    }
    
    container.innerHTML = requests.map(req => `
        <div class="border border-gray-200 rounded-lg p-4 hover:shadow-md transition bg-white">
            <div class="flex justify-between items-start mb-2">
                <div>
                    <h4 class="font-semibold text-gray-800">${req.employee}</h4>
                    <p class="text-sm text-gray-500">${req.type} • ${req.days} days</p>
                </div>
                <span class="status-badge ${
                    req.status === 'Approved' ? 'bg-green-100 text-green-800' :
                    req.status === 'Rejected' ? 'bg-red-100 text-red-800' :
                    'bg-yellow-100 text-yellow-800'
                }">${req.status}</span>
            </div>
            <div class="flex items-center gap-4 text-sm text-gray-600 mb-2">
                <span><i class="fas fa-calendar mr-1"></i> ${req.from} to ${req.to}</span>
            </div>
            <p class="text-sm text-gray-600 mb-3">${req.reason}</p>
            ${currentUser?.role === 'admin' && req.status === 'Pending' ? `
            <div class="flex gap-2">
                <button onclick="updateLeaveStatus(${req.id}, 'Approved')" 
                        class="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition">
                    Approve
                </button>
                <button onclick="updateLeaveStatus(${req.id}, 'Rejected')" 
                        class="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition">
                    Reject
                </button>
            </div>
            ` : ''}
        </div>
    `).join('');
}

function updateLeaveStatus(id, status) {
    const req = leaveRequests.find(r => r.id === id);
    if (req) {
        req.status = status;
        renderLeaveRequests();
        showToast(`Leave request ${status.toLowerCase()}`);
    }
}

function submitLeaveRequest(event) {
    event.preventDefault();
    showToast('Leave request submitted successfully!');
    event.target.reset();
}

// Utilities
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    const icon = toast?.querySelector('i');
    
    if (!toast || !toastMessage) return;
    
    toastMessage.textContent = message;
    
    if (type === 'error') {
        icon.className = 'fas fa-exclamation-circle text-red-400';
    } else {
        icon.className = 'fas fa-check-circle text-green-400';
    }
    
    toast.classList.remove('translate-y-20', 'opacity-0');
    
    setTimeout(() => {
        toast.classList.add('translate-y-20', 'opacity-0');
    }, 3000);
}

function renderRecentActivity() {
    const container = document.getElementById('recentActivity');
    if (!container) return;
    
    const activities = [
        { 
            icon: 'fa-user-plus', 
            color: 'blue', 
            text: 'New employee added: Alice Cooper', 
            time: '2 hours ago' 
        },
        { 
            icon: 'fa-calculator', 
            color: 'green', 
            text: 'Payroll processed for February 2026', 
            time: '5 hours ago' 
        },
        { 
            icon: 'fa-check-circle', 
            color: 'purple', 
            text: 'Leave approved for Mike Johnson', 
            time: '1 day ago' 
        },
        { 
            icon: 'fa-file-invoice', 
            color: 'yellow', 
            text: 'Payslip generated for 24 employees', 
            time: '2 days ago' 
        }
    ];
    
    container.innerHTML = activities.map(act => `
        <div class="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 transition">
            <div class="w-8 h-8 bg-${act.color}-100 rounded-full flex items-center justify-center flex-shrink-0">
                <i class="fas ${act.icon} text-${act.color}-600 text-sm"></i>
            </div>
            <div class="flex-1">
                <p class="text-sm text-gray-800">${act.text}</p>
                <p class="text-xs text-gray-500 mt-1">${act.time}</p>
            </div>
        </div>
    `).join('');
}