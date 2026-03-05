from flask import Flask, render_template, request, jsonify, session
from flask_cors import CORS
from datetime import datetime
import json
import os

app = Flask(__name__)
app.secret_key = 'your-secret-key-here-change-in-production'
CORS(app)

# In-memory database (replace with real database in production)
class Database:
    def __init__(self):
        self.employees = [
            {
                'id': 'EMP001',
                'firstName': 'Alice',
                'lastName': 'Carter',
                'email': 'alice@hospital.com',
                'password': 'employee123',
                'department': 'Cardiology',
                'position': 'Cardiologist',
                'salary': 12000,
                'joinDate': '2023-01-15',
                'status': 'Active',
                'role': 'employee'
            },
            {
                'id': 'EMP002',
                'firstName': 'Bob',
                'lastName': 'Lee',
                'email': 'bob@hospital.com',
                'password': 'employee123',
                'department': 'Emergency',
                'position': 'Nurse',
                'salary': 6000,
                'joinDate': '2023-03-20',
                'status': 'Active',
                'role': 'employee'
            },
            {
                'id': 'EMP003',
                'firstName': 'Carol',
                'lastName': 'Evans',
                'email': 'carol@hospital.com',
                'password': 'employee123',
                'department': 'Pediatrics',
                'position': 'Pediatrician',
                'salary': 11000,
                'joinDate': '2023-06-10',
                'status': 'Active',
                'role': 'employee'
            },
            {
                'id': 'EMP004',
                'firstName': 'Dave',
                'lastName': 'Kim',
                'email': 'dave@hospital.com',
                'password': 'employee123',
                'department': 'Radiology',
                'position': 'Technician',
                'salary': 5000,
                'joinDate': '2023-02-01',
                'status': 'Active',
                'role': 'employee'
            },
            {
                'id': 'EMP005',
                'firstName': 'Emily',
                'lastName': 'Stone',
                'email': 'emily@hospital.com',
                'password': 'employee123',
                'department': 'Administration',
                'position': 'Administrator',
                'salary': 7000,
                'joinDate': '2023-08-15',
                'status': 'Active',
                'role': 'employee'
            }
        ]
        
        self.users = [
            {
                'email': 'admin@hospital.com',
                'password': 'admin123',
                'name': 'Admin User',
                'role': 'admin'
            }
        ]
        
        self.payroll_records = []
        self.attendance_records = []
        self.leave_requests = [
            {
                'id': 1,
                'employeeId': 'EMP002',
                'employee': 'Jane Smith',
                'type': 'Annual Leave',
                'from': '2026-03-01',
                'to': '2026-03-05',
                'days': 5,
                'status': 'Pending',
                'reason': 'Family vacation'
            },
            {
                'id': 2,
                'employeeId': 'EMP003',
                'employee': 'Mike Johnson',
                'type': 'Sick Leave',
                'from': '2026-02-25',
                'to': '2026-02-26',
                'days': 2,
                'status': 'Approved',
                'reason': 'Medical appointment'
            }
        ]
        
        self.departments = [
            {'name': 'Cardiology', 'budget': 120000, 'employees': 15},
            {'name': 'Emergency', 'budget': 90000, 'employees': 20},
            {'name': 'Pediatrics', 'budget': 80000, 'employees': 12},
            {'name': 'Radiology', 'budget': 60000, 'employees': 10},
            {'name': 'Administration', 'budget': 50000, 'employees': 8}
        ]
        
        self.initialize_attendance()

    def initialize_attendance(self):
        """Initialize sample attendance records"""
        today = datetime.now().strftime('%Y-%m-%d')
        for i, emp in enumerate(self.employees):
            status = 'Present' if i < 3 else ('Late' if i == 3 else 'Absent')
            check_in = '09:00' if status in ['Present', 'Late'] else '--'
            check_out = '18:00' if status in ['Present', 'Late'] else '--'
            hours = '9h' if status in ['Present', 'Late'] else '0h'
            
            self.attendance_records.append({
                'id': len(self.attendance_records) + 1,
                'employeeId': emp['id'],
                'employee': f"{emp['firstName']} {emp['lastName']}",
                'date': today,
                'checkIn': check_in,
                'checkOut': check_out,
                'status': status,
                'hours': hours
            })

db = Database()

# Helper Functions
def calculate_payroll(employee_id, month, bonus=0, overtime=0, deductions=0):
    """Calculate payroll for an employee"""
    emp = next((e for e in db.employees if e['id'] == employee_id), None)
    if not emp:
        return None
    
    base_salary = emp['salary']
    allowances = base_salary * 0.36  # 36% allowances
    standard_deductions = base_salary * 0.35  # 35% standard deductions
    
    # Overtime calculation (1.5x hourly rate)
    hourly_rate = base_salary / 160  # Assuming 160 hours/month
    overtime_pay = overtime * hourly_rate * 1.5
    
    gross_pay = base_salary + allowances + bonus + overtime_pay
    total_deductions = standard_deductions + deductions
    net_pay = gross_pay - total_deductions
    
    return {
        'employeeId': employee_id,
        'employeeName': f"{emp['firstName']} {emp['lastName']}",
        'department': emp['department'],
        'position': emp['position'],
        'month': month,
        'baseSalary': base_salary,
        'allowances': allowances,
        'bonus': bonus,
        'overtime': overtime,
        'overtimePay': overtime_pay,
        'grossPay': gross_pay,
        'standardDeductions': standard_deductions,
        'additionalDeductions': deductions,
        'totalDeductions': total_deductions,
        'netPay': net_pay,
        'processedDate': datetime.now().strftime('%Y-%m-%d')
    }

# Routes
@app.route('/')
def index():
    """Serve the main application"""
    return render_template('index.html')

# Authentication Routes
@app.route('/api/auth/login', methods=['POST'])
def login():
    """Authenticate user"""
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')
    
    # Check admin users
    user = next((u for u in db.users if u['email'] == email and u['password'] == password), None)
    if user:
        session['user'] = user
        return jsonify({
            'success': True,
            'user': {
                'email': user['email'],
                'name': user['name'],
                'role': user['role']
            }
        })
    
    # Check employees
    emp = next((e for e in db.employees if e['email'] == email and e['password'] == password), None)
    if emp:
        user_data = {
            'email': emp['email'],
            'name': f"{emp['firstName']} {emp['lastName']}",
            'role': 'employee',
            'employeeId': emp['id']
        }
        session['user'] = user_data
        return jsonify({
            'success': True,
            'user': user_data
        })
    
    return jsonify({'success': False, 'message': 'Invalid credentials'}), 401

@app.route('/api/auth/logout', methods=['POST'])
def logout():
    """Logout user"""
    session.pop('user', None)
    return jsonify({'success': True, 'message': 'Logged out successfully'})

@app.route('/api/auth/check', methods=['GET'])
def check_auth():
    """Check if user is authenticated"""
    if 'user' in session:
        return jsonify({'authenticated': True, 'user': session['user']})
    return jsonify({'authenticated': False}), 401

# Employee Routes
@app.route('/api/employees', methods=['GET'])
def get_employees():
    """Get all employees or single employee"""
    if 'user' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    user = session['user']
    
    # If employee, only return their own data
    if user['role'] == 'employee':
        emp = next((e for e in db.employees if e['email'] == user['email']), None)
        if emp:
            emp_data = emp.copy()
            emp_data.pop('password', None)  # Remove sensitive data
            return jsonify([emp_data])
        return jsonify([])
    
    # Admin gets all employees
    employees = []
    for emp in db.employees:
        emp_data = emp.copy()
        emp_data.pop('password', None)
        employees.append(emp_data)
    
    return jsonify(employees)

@app.route('/api/employees', methods=['POST'])
def create_employee():
    """Create new employee"""
    if 'user' not in session or session['user']['role'] != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json()
    
    # Generate employee ID
    emp_id = f"EMP{len(db.employees) + 1:03d}"
    
    new_employee = {
        'id': emp_id,
        'firstName': data.get('firstName'),
        'lastName': data.get('lastName'),
        'email': data.get('email'),
        'password': data.get('password') or 'employee123',  # allow custom password
        'department': data.get('department'),
        'position': data.get('position'),
        'salary': float(data.get('salary', 0)),
        'joinDate': data.get('joinDate'),
        'status': 'Active',
        'role': 'employee'
    }
    
    db.employees.append(new_employee)
    
    # Return without password
    response_data = new_employee.copy()
    response_data.pop('password', None)
    
    return jsonify({'success': True, 'employee': response_data}), 201

@app.route('/api/employees/<employee_id>', methods=['GET'])
def get_employee(employee_id):
    """Get single employee details"""
    if 'user' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    user = session['user']
    emp = next((e for e in db.employees if e['id'] == employee_id), None)
    
    if not emp:
        return jsonify({'error': 'Employee not found'}), 404
    
    # Check permissions
    if user['role'] == 'employee' and emp['email'] != user['email']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    emp_data = emp.copy()
    emp_data.pop('password', None)
    return jsonify(emp_data)

@app.route('/api/employees/<employee_id>', methods=['PUT'])
def update_employee(employee_id):
    """Update employee"""
    if 'user' not in session or session['user']['role'] != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    emp = next((e for e in db.employees if e['id'] == employee_id), None)
    if not emp:
        return jsonify({'error': 'Employee not found'}), 404
    
    data = request.get_json()
    
    emp['firstName'] = data.get('firstName', emp['firstName'])
    emp['lastName'] = data.get('lastName', emp['lastName'])
    emp['email'] = data.get('email', emp['email'])
    emp['department'] = data.get('department', emp['department'])
    emp['position'] = data.get('position', emp['position'])
    emp['salary'] = float(data.get('salary', emp['salary']))
    emp['status'] = data.get('status', emp['status'])
    
    emp_data = emp.copy()
    emp_data.pop('password', None)
    
    return jsonify({'success': True, 'employee': emp_data})

@app.route('/api/employees/<employee_id>', methods=['DELETE'])
def delete_employee(employee_id):
    """Delete employee"""
    if 'user' not in session or session['user']['role'] != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    emp_index = next((i for i, e in enumerate(db.employees) if e['id'] == employee_id), None)
    if emp_index is None:
        return jsonify({'error': 'Employee not found'}), 404
    
    db.employees.pop(emp_index)
    return jsonify({'success': True, 'message': 'Employee deleted'})

# Payroll Routes
@app.route('/api/payroll', methods=['GET'])
def get_payroll():
    """Get payroll records"""
    if 'user' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    user = session['user']
    month = request.args.get('month')
    
    records = db.payroll_records
    
    # Filter by employee if not admin
    if user['role'] == 'employee':
        records = [r for r in records if r.get('employeeId') == user.get('employeeId')]
    
    # Filter by month if specified
    if month:
        records = [r for r in records if r.get('month') == month]
    
    return jsonify(records)

@app.route('/api/payroll/process', methods=['POST'])
def process_payroll():
    """Process payroll for employee(s)"""
    if 'user' not in session or session['user']['role'] != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json()
    employee_id = data.get('employeeId')
    month = data.get('month', datetime.now().strftime('%B %Y'))
    bonus = float(data.get('bonus', 0))
    overtime = float(data.get('overtime', 0))
    deductions = float(data.get('deductions', 0))
    
    if employee_id == 'all':
        # Process all employees
        processed = []
        for emp in db.employees:
            # Check if already processed for this month
            existing = next((r for r in db.payroll_records 
                           if r['employeeId'] == emp['id'] and r['month'] == month), None)
            if not existing:
                payroll = calculate_payroll(emp['id'], month, bonus, overtime, deductions)
                if payroll:
                    payroll['id'] = f"PAY{len(db.payroll_records) + 1}"
                    db.payroll_records.append(payroll)
                    processed.append(payroll)
        
        return jsonify({
            'success': True,
            'message': f'Processed payroll for {len(processed)} employees',
            'processed': processed
        })
    else:
        # Process single employee
        payroll = calculate_payroll(employee_id, month, bonus, overtime, deductions)
        if not payroll:
            return jsonify({'error': 'Employee not found'}), 404
        
        payroll['id'] = f"PAY{len(db.payroll_records) + 1}"
        db.payroll_records.append(payroll)
        
        return jsonify({
            'success': True,
            'message': 'Payroll processed successfully',
            'payroll': payroll
        })

@app.route('/api/payroll/summary', methods=['GET'])
def get_payroll_summary():
    """Get payroll summary statistics"""
    if 'user' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    month = request.args.get('month', datetime.now().strftime('%B %Y'))
    
    records = [r for r in db.payroll_records if r['month'] == month]
    
    total_gross = sum(r['grossPay'] for r in records)
    total_deductions = sum(r['totalDeductions'] for r in records)
    total_net = sum(r['netPay'] for r in records)
    
    return jsonify({
        'month': month,
        'totalEmployees': len(db.employees),
        'processedCount': len(records),
        'pendingCount': len(db.employees) - len(records),
        'totalGross': total_gross,
        'totalDeductions': total_deductions,
        'totalNet': total_net
    })

# Payslip Routes
@app.route('/api/payslips/<employee_id>', methods=['GET'])
def get_payslips(employee_id):
    """Get payslips for employee"""
    if 'user' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    user = session['user']
    
    # Check permissions
    if user['role'] == 'employee' and employee_id != user.get('employeeId'):
        return jsonify({'error': 'Unauthorized'}), 403
    
    records = [r for r in db.payroll_records if r['employeeId'] == employee_id]
    return jsonify(records)

@app.route('/api/payslips/download/<payroll_id>', methods=['GET'])
def download_payslip(payroll_id):
    """Generate payslip PDF data"""
    if 'user' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    record = next((r for r in db.payroll_records if r['id'] == payroll_id), None)
    if not record:
        return jsonify({'error': 'Payslip not found'}), 404
    
    user = session['user']
    if user['role'] == 'employee' and record['employeeId'] != user.get('employeeId'):
        return jsonify({'error': 'Unauthorized'}), 403
    
    return jsonify({
        'success': True,
        'payslip': record
    })

# Attendance Routes
@app.route('/api/attendance', methods=['GET'])
def get_attendance():
    """Get attendance records"""
    if 'user' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    user = session['user']
    date = request.args.get('date')
    
    records = db.attendance_records
    
    # Filter by employee if not admin
    if user['role'] == 'employee':
        emp = next((e for e in db.employees if e['email'] == user['email']), None)
        if emp:
            records = [r for r in records if r['employeeId'] == emp['id']]
    
    # Filter by date if specified
    if date:
        records = [r for r in records if r['date'] == date]
    
    return jsonify(records)

@app.route('/api/attendance', methods=['POST'])
def mark_attendance():
    """Mark attendance"""
    if 'user' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    data = request.get_json()
    employee_id = data.get('employeeId')
    date = data.get('date', datetime.now().strftime('%Y-%m-%d'))
    status = data.get('status', 'Present')
    check_in = data.get('checkIn', '09:00')
    check_out = data.get('checkOut', '18:00')
    
    # Check if already marked
    existing = next((r for r in db.attendance_records 
                    if r['employeeId'] == employee_id and r['date'] == date), None)
    
    if existing:
        existing['status'] = status
        existing['checkIn'] = check_in
        existing['checkOut'] = check_out
        return jsonify({'success': True, 'attendance': existing, 'updated': True})
    
    emp = next((e for e in db.employees if e['id'] == employee_id), None)
    new_record = {
        'id': len(db.attendance_records) + 1,
        'employeeId': employee_id,
        'employee': f"{emp['firstName']} {emp['lastName']}" if emp else 'Unknown',
        'date': date,
        'checkIn': check_in,
        'checkOut': check_out,
        'status': status,
        'hours': '9h' if status in ['Present', 'Late'] else '0h'
    }
    
    db.attendance_records.append(new_record)
    return jsonify({'success': True, 'attendance': new_record}), 201

@app.route('/api/attendance/summary', methods=['GET'])
def get_attendance_summary():
    """Get attendance summary for today"""
    if 'user' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    today = datetime.now().strftime('%Y-%m-%d')
    today_records = [r for r in db.attendance_records if r['date'] == today]
    
    present = len([r for r in today_records if r['status'] == 'Present'])
    absent = len([r for r in today_records if r['status'] == 'Absent'])
    late = len([r for r in today_records if r['status'] == 'Late'])
    on_leave = len([r for r in today_records if r['status'] == 'On Leave'])
    
    return jsonify({
        'date': today,
        'present': present,
        'absent': absent,
        'late': late,
        'onLeave': on_leave,
        'total': len(db.employees)
    })

# Leave Management Routes
@app.route('/api/leaves', methods=['GET'])
def get_leaves():
    """Get leave requests"""
    if 'user' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    user = session['user']
    
    # Employees should only see their own leave requests; if none exist, return empty list
    if user['role'] == 'employee':
        emp = next((e for e in db.employees if e['email'] == user['email']), None)
        if emp:
            return jsonify([r for r in db.leave_requests if r['employeeId'] == emp['id']])
        return jsonify([])
    
    # Admins still see all requests
    return jsonify(db.leave_requests)

@app.route('/api/leaves', methods=['POST'])
def create_leave_request():
    """Create leave request"""
    if 'user' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    data = request.get_json()
    user = session['user']
    
    if user['role'] == 'employee':
        emp = next((e for e in db.employees if e['email'] == user['email']), None)
        employee_id = emp['id'] if emp else None
        employee_name = user['name']
    else:
        employee_id = data.get('employeeId')
        emp = next((e for e in db.employees if e['id'] == employee_id), None)
        employee_name = f"{emp['firstName']} {emp['lastName']}" if emp else 'Unknown'
    
    new_request = {
        'id': len(db.leave_requests) + 1,
        'employeeId': employee_id,
        'employee': employee_name,
        'type': data.get('type'),
        'from': data.get('from'),
        'to': data.get('to'),
        'days': data.get('days', 1),
        'reason': data.get('reason', ''),
        'status': 'Pending',
        'requestedOn': datetime.now().strftime('%Y-%m-%d')
    }
    
    db.leave_requests.append(new_request)
    return jsonify({'success': True, 'leave': new_request}), 201

@app.route('/api/leaves/<int:leave_id>', methods=['PUT'])
def update_leave(leave_id):
    """Update leave request (approve/reject or modify fields)"""
    if 'user' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    request_data = next((r for r in db.leave_requests if r['id'] == leave_id), None)
    if not request_data:
        return jsonify({'error': 'Leave request not found'}), 404
    
    data = request.get_json()
    # permit any authenticated user (admin or employee) to modify the request
    # update any provided fields
    for field in ['status', 'type', 'from', 'to', 'days', 'reason']:
        if field in data:
            request_data[field] = data[field]

    # record who made the change
    request_data['approvedBy'] = session['user']['name']
    request_data['approvedOn'] = datetime.now().strftime('%Y-%m-%d')
    
    return jsonify({'success': True, 'leave': request_data})

@app.route('/api/leaves/balance', methods=['GET'])
def get_leave_balance():
    """Get leave balance for current user"""
    if 'user' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    # Simplified balance calculation
    return jsonify({
        'annual': {'total': 20, 'used': 5, 'remaining': 15},
        'sick': {'total': 10, 'used': 2, 'remaining': 8},
        'casual': {'total': 5, 'used': 2, 'remaining': 3}
    })

# Department Routes
@app.route('/api/departments', methods=['GET'])
def get_departments():
    """Get all departments"""
    if 'user' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    if session['user']['role'] != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    # Calculate actual employee counts and budgets
    dept_data = []
    for dept in db.departments:
        emp_count = len([e for e in db.employees if e['department'] == dept['name']])
        total_salary = sum(e['salary'] for e in db.employees if e['department'] == dept['name'])
        
        dept_data.append({
            'name': dept['name'],
            'employeeCount': emp_count,
            'monthlyBudget': total_salary * 1.3,  # 30% overhead
            'status': 'Active'
        })
    
    return jsonify(dept_data)

# Reports Routes
@app.route('/api/reports/payroll', methods=['GET'])
def generate_payroll_report():
    """Generate payroll report"""
    if 'user' not in session or session['user']['role'] != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    month = request.args.get('month', datetime.now().strftime('%B %Y'))
    records = [r for r in db.payroll_records if r['month'] == month]
    
    return jsonify({
        'month': month,
        'generatedAt': datetime.now().isoformat(),
        'totalRecords': len(records),
        'totalPayout': sum(r['netPay'] for r in records),
        'byDepartment': {}
    })

# Dashboard Stats
@app.route('/api/dashboard/stats', methods=['GET'])
def get_dashboard_stats():
    """Get dashboard statistics"""
    if 'user' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    today = datetime.now().strftime('%Y-%m-%d')
    current_month = datetime.now().strftime('%B %Y')
    
    # Calculate stats
    total_employees = len(db.employees)
    active_employees = len([e for e in db.employees if e['status'] == 'Active'])
    
    # Monthly payroll
    monthly_records = [r for r in db.payroll_records if r['month'] == current_month]
    monthly_payroll = sum(r['netPay'] for r in monthly_records)
    
    # Pending payslips
    pending = total_employees - len(monthly_records)
    
    # Today's attendance
    today_attendance = [r for r in db.attendance_records if r['date'] == today]
    on_leave = len([r for r in today_attendance if r['status'] == 'On Leave'])
    
    return jsonify({
        'totalEmployees': total_employees,
        'activeEmployees': active_employees,
        'monthlyPayroll': monthly_payroll,
        'pendingPayslips': pending,
        'onLeaveToday': on_leave,
        'currentMonth': current_month
    })

# Error Handlers
@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    print("Starting Hospital Payroll Server...")
    # admin credentials stored in database; no default printed
    # employee logins are created by admin
    app.run(debug=True, host='0.0.0.0', port=5000)