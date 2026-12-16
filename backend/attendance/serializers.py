from rest_framework import serializers
from .models import Employee, AttendanceRecord, TimesheetEntry, Department, LeaveRequest, Notification, SystemSettings, AuditLog


class EmployeeSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source='full_name', max_length=120)

    class Meta:
        model = Employee
        fields = ['id', 'name', 'full_name', 'employee_id', 'email', 'phone', 'department', 'department_record', 'position', 'employment_date', 'role', 'is_active', 'profile_image', 'created_at', 'supabase_user_id']
        read_only_fields = ['id', 'created_at', 'supabase_user_id']

    def validate_email(self, value):
        if not value:
            raise serializers.ValidationError('Email is required.')
        return value.lower()


class AttendanceRecordSerializer(serializers.ModelSerializer):
    employee_name = serializers.ReadOnlyField(source='employee.full_name')

    class Meta:
        model = AttendanceRecord
        fields = '__all__'
        read_only_fields = ['id', 'date', 'hours_worked', 'is_overtime']

    def validate(self, attrs):
        clock_in = attrs.get('clock_in')
        clock_out = attrs.get('clock_out')
        if clock_out and clock_in and clock_out < clock_in:
            raise serializers.ValidationError({'clock_out': 'Clock-out cannot be earlier than clock-in.'})
        return attrs


class TimesheetEntrySerializer(serializers.ModelSerializer):
    employee_name = serializers.ReadOnlyField(source='employee.full_name')

    class Meta:
        model = TimesheetEntry
        fields = '__all__'

    def validate_hours_worked(self, value):
        if value <= 0:
            raise serializers.ValidationError('Hours worked must be greater than zero.')
        if value > 24:
            raise serializers.ValidationError('Hours worked cannot exceed 24 per entry.')
        return value


class DepartmentSerializer(serializers.ModelSerializer):
    employee_count = serializers.SerializerMethodField()

    class Meta:
        model = Department
        fields = ['id', 'name', 'description', 'is_active', 'employee_count']

    def get_employee_count(self, obj):
        return obj.employees.count()


class LeaveRequestSerializer(serializers.ModelSerializer):
    employee_name = serializers.ReadOnlyField(source='employee.full_name')
    number_of_days = serializers.ReadOnlyField()

    class Meta:
        model = LeaveRequest
        fields = '__all__'
        read_only_fields = ['id', 'employee', 'status', 'hr_response', 'reviewed_by', 'created_at']

    def validate(self, attrs):
        if attrs['end_date'] < attrs['start_date']:
            raise serializers.ValidationError({'end_date': 'End date cannot be earlier than start date.'})
        return attrs


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = '__all__'
        read_only_fields = ['id', 'employee', 'created_at']


class SystemSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = SystemSettings
        fields = '__all__'


class AuditLogSerializer(serializers.ModelSerializer):
    actor_name = serializers.ReadOnlyField(source='actor.full_name')

    class Meta:
        model = AuditLog
        fields = '__all__'
        read_only_fields = ['id', 'actor', 'created_at']
