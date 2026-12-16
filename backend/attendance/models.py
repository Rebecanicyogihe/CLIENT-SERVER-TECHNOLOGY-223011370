import uuid

from django.db import models


class Department(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class Employee(models.Model):
    ROLE_CHOICES = [('employee', 'Employee'), ('HR', 'HR'), ('admin', 'Admin'), ('manager', 'Manager')]
    supabase_user_id = models.UUIDField(unique=True, null=True, blank=True)
    employee_id = models.CharField(max_length=30, unique=True, blank=True, null=True)
    full_name = models.CharField(max_length=120, default="Staff")
    email = models.EmailField(unique=True, default="staff@example.com")
    phone = models.CharField(max_length=30, blank=True)
    department = models.CharField(max_length=100, default='General')
    department_record = models.ForeignKey(Department, on_delete=models.SET_NULL, null=True, blank=True, related_name='employees')
    position = models.CharField(max_length=100, default='Staff')
    employment_date = models.DateField(null=True, blank=True)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='employee')
    is_active = models.BooleanField(default=True)
    profile_image = models.URLField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['full_name']

    def __str__(self):
        return f'{self.full_name} ({self.email})'


class AttendanceRecord(models.Model):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='attendance_records')
    date = models.DateField()
    clock_in = models.DateTimeField()
    clock_out = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=30, default='present')
    notes = models.TextField(blank=True)
    hours_worked = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    is_overtime = models.BooleanField(default=False)

    class Meta:
        ordering = ['-clock_in']
        constraints = [
            models.CheckConstraint(
                condition=models.Q(clock_out__isnull=True) | models.Q(clock_out__gte=models.F('clock_in')),
                name='attendance_clockout_after_clockin',
            )
        ]

    def __str__(self):
        return f'{self.employee.full_name} - {self.date}'


class TimesheetEntry(models.Model):
    STATUS_CHOICES = [('draft', 'Draft'), ('submitted', 'Submitted'), ('approved', 'Approved'), ('rejected', 'Rejected')]
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='timesheets')
    work_date = models.DateField()
    task_title = models.CharField(max_length=200)
    hours_worked = models.DecimalField(max_digits=5, decimal_places=2)
    description = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='submitted')
    period_start = models.DateField(null=True, blank=True)
    period_end = models.DateField(null=True, blank=True)
    hr_feedback = models.TextField(blank=True)
    reviewed_by = models.ForeignKey(Employee, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_timesheets')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.employee.full_name} - {self.task_title} ({self.hours_worked}h)'


class LeaveRequest(models.Model):
    LEAVE_TYPES = [('annual', 'Annual Leave'), ('sick', 'Sick Leave'), ('personal', 'Personal Leave'), ('maternity', 'Maternity Leave'), ('unpaid', 'Unpaid Leave')]
    STATUS_CHOICES = [('pending', 'Pending'), ('approved', 'Approved'), ('rejected', 'Rejected')]
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='leave_requests')
    leave_type = models.CharField(max_length=30, choices=LEAVE_TYPES)
    start_date = models.DateField()
    end_date = models.DateField()
    reason = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    hr_response = models.TextField(blank=True)
    reviewed_by = models.ForeignKey(Employee, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_leave_requests')
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def number_of_days(self):
        return (self.end_date - self.start_date).days + 1

    class Meta:
        ordering = ['-created_at']


class Notification(models.Model):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='notifications')
    title = models.CharField(max_length=160)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    link = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']


class SystemSettings(models.Model):
    organization_name = models.CharField(max_length=200, default='Staff Attendance and Timesheet System')
    organization_email = models.EmailField(blank=True)
    organization_phone = models.CharField(max_length=30, blank=True)
    standard_work_hours = models.DecimalField(max_digits=4, decimal_places=2, default=8)
    overtime_threshold = models.DecimalField(max_digits=4, decimal_places=2, default=8)
    attendance_start_time = models.TimeField(null=True, blank=True)
    attendance_end_time = models.TimeField(null=True, blank=True)
    notifications_enabled = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)


class AuditLog(models.Model):
    actor = models.ForeignKey(Employee, on_delete=models.SET_NULL, null=True, related_name='audit_actions')
    action = models.CharField(max_length=100)
    entity_type = models.CharField(max_length=100)
    entity_id = models.PositiveBigIntegerField(null=True, blank=True)
    description = models.TextField()
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
