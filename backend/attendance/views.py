from datetime import timedelta
from decimal import Decimal, ROUND_HALF_UP

from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Employee, AttendanceRecord, TimesheetEntry, Department, LeaveRequest, Notification, SystemSettings, AuditLog
from .serializers import (
    EmployeeSerializer,
    AttendanceRecordSerializer,
    TimesheetEntrySerializer,
    DepartmentSerializer,
    LeaveRequestSerializer,
    NotificationSerializer,
    SystemSettingsSerializer,
    AuditLogSerializer,
)


def is_hr(user):
    return getattr(user, 'supabase_role', None) in ('HR', 'admin', 'manager')


def current_employee(user):
    return getattr(user, 'employee', None)


class EmployeeViewSet(viewsets.ModelViewSet):
    serializer_class = EmployeeSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        employee = current_employee(self.request.user)
        if is_hr(self.request.user):
            return Employee.objects.all().order_by('full_name')
        if employee:
            return Employee.objects.filter(pk=employee.pk)
        return Employee.objects.none()

    def create(self, request, *args, **kwargs):
        if not is_hr(request.user):
            return Response({'detail': 'Only HR can create employee records.'}, status=status.HTTP_403_FORBIDDEN)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        requested_role = request.data.get('role', 'employee')
        role = requested_role if requested_role in ('employee', 'HR') else 'employee'
        employee = serializer.save(role=role)
        return Response(EmployeeSerializer(employee).data, status=status.HTTP_201_CREATED)

    def destroy(self, request, *args, **kwargs):
        if not is_hr(request.user):
            return Response({'detail': 'Only HR can delete employee records.'}, status=status.HTTP_403_FORBIDDEN)
        return super().destroy(request, *args, **kwargs)


class AttendanceRecordViewSet(viewsets.ModelViewSet):
    serializer_class = AttendanceRecordSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        employee = current_employee(self.request.user)
        queryset = AttendanceRecord.objects.select_related('employee').all()
        if not is_hr(self.request.user) and employee:
            queryset = queryset.filter(employee=employee)
        return queryset.order_by('-clock_in')

    def create(self, request, *args, **kwargs):
        return Response(
            {'detail': 'Use POST /api/attendance/clock-in/ to start a shift.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    def partial_update(self, request, *args, **kwargs):
        record = self.get_queryset().filter(pk=kwargs.get('pk')).first()
        if record is None:
            return Response({'detail': 'Attendance record not found.'}, status=status.HTTP_404_NOT_FOUND)
        if not is_hr(request.user):
            forbidden_fields = {'employee', 'hours_worked', 'is_overtime', 'date'} & set(request.data.keys())
            if forbidden_fields:
                return Response({'detail': 'You cannot modify protected attendance fields.'}, status=403)
        if 'clock_out' not in request.data:
            return super().partial_update(request, *args, **kwargs)
        if record.clock_out is not None:
            return Response({'detail': 'This shift is already clocked out.'}, status=status.HTTP_400_BAD_REQUEST)
        now = timezone.now()
        if now < record.clock_in:
            return Response({'detail': 'Clock-out cannot be earlier than clock-in.'}, status=status.HTTP_400_BAD_REQUEST)
        hours = (Decimal(max(0, int((now - record.clock_in).total_seconds()))) / Decimal(3600)).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
        record.clock_out = now
        record.hours_worked = hours
        record.is_overtime = hours > Decimal('8.00')
        record.save(update_fields=['clock_out', 'hours_worked', 'is_overtime'])
        return Response(AttendanceRecordSerializer(record).data)

    def update(self, request, *args, **kwargs):
        return self.partial_update(request, *args, **kwargs)

    @action(detail=False, methods=['post'], url_path='clock-in')
    def clock_in(self, request):
        employee = current_employee(request.user)
        requested_id = request.data.get('employee')
        if is_hr(request.user) and requested_id:
            try:
                employee = Employee.objects.get(pk=requested_id)
            except (Employee.DoesNotExist, TypeError, ValueError):
                return Response({'detail': 'Employee not found.'}, status=status.HTTP_404_NOT_FOUND)
        if employee is None:
            return Response({'detail': 'Employee record not found.'}, status=status.HTTP_404_NOT_FOUND)

        notes = str(request.data.get('notes', '')).strip()
        with transaction.atomic():
            locked_employee = Employee.objects.select_for_update().get(pk=employee.pk)
            open_shift = AttendanceRecord.objects.select_for_update().filter(
                employee=locked_employee, clock_out__isnull=True
            ).first()
            if open_shift:
                return Response(
                    {'detail': 'You are already clocked in. Clock out before starting another shift.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            now = timezone.now()
            record = AttendanceRecord.objects.create(
                employee=locked_employee,
                date=now.date(),
                clock_in=now,
                status='present',
                notes=notes,
            )
        return Response(AttendanceRecordSerializer(record).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='clock-out')
    def clock_out_action(self, request, pk=None):
        record = self.get_queryset().filter(pk=pk).first()
        if record is None:
            return Response({'detail': 'Attendance record not found.'}, status=status.HTTP_404_NOT_FOUND)
        if record.clock_out is not None:
            return Response({'detail': 'This shift is already clocked out.'}, status=status.HTTP_400_BAD_REQUEST)

        now = timezone.now()
        if now < record.clock_in:
            return Response({'detail': 'Clock-out cannot be earlier than clock-in.'}, status=status.HTTP_400_BAD_REQUEST)

        seconds = max(0, int((now - record.clock_in).total_seconds()))
        hours = (Decimal(seconds) / Decimal(3600)).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
        record.clock_out = now
        record.hours_worked = hours
        record.is_overtime = hours > Decimal('8.00')
        record.save(update_fields=['clock_out', 'hours_worked', 'is_overtime'])
        return Response(AttendanceRecordSerializer(record).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='correct')
    def correct(self, request, pk=None):
        if not is_hr(request.user):
            return Response({'detail': 'Only HR can correct attendance records.'}, status=403)
        record = self.get_queryset().filter(pk=pk).first()
        if record is None:
            return Response({'detail': 'Attendance record not found.'}, status=404)
        clock_in = request.data.get('clock_in')
        clock_out = request.data.get('clock_out')
        reason = str(request.data.get('reason', '')).strip()
        if not reason:
            return Response({'detail': 'A correction reason is required.'}, status=400)
        if clock_in:
            record.clock_in = clock_in
        if clock_out:
            record.clock_out = clock_out
        if record.clock_out and record.clock_out < record.clock_in:
            return Response({'detail': 'Clock-out cannot be earlier than clock-in.'}, status=400)
        if record.clock_out:
            seconds = max(0, int((record.clock_out - record.clock_in).total_seconds()))
            record.hours_worked = (Decimal(seconds) / Decimal(3600)).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
            record.is_overtime = record.hours_worked > Decimal('8.00')
        record.save()
        AuditLog.objects.create(actor=current_employee(request.user), action='correct_attendance', entity_type='attendance', entity_id=record.pk, description=f'Attendance record corrected. Reason: {reason}', ip_address=request.META.get('REMOTE_ADDR'))
        return Response(AttendanceRecordSerializer(record).data)


class TimesheetEntryViewSet(viewsets.ModelViewSet):
    serializer_class = TimesheetEntrySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        employee = current_employee(self.request.user)
        queryset = TimesheetEntry.objects.select_related('employee').all()
        if not is_hr(self.request.user) and employee:
            queryset = queryset.filter(employee=employee)
        return queryset.order_by('-work_date', '-created_at')

    def perform_create(self, serializer):
        employee = current_employee(self.request.user)
        requested = serializer.validated_data.get('employee')
        if not is_hr(self.request.user):
            serializer.save(employee=employee, status='submitted')
        elif requested:
            serializer.save(status='submitted')
        else:
            serializer.save(employee=employee, status='submitted')

    def update(self, request, *args, **kwargs):
        if not is_hr(request.user) and ('status' in request.data or 'employee' in request.data):
            return Response({'detail': 'Employees cannot change the employee or approval status.'}, status=status.HTTP_403_FORBIDDEN)
        if not is_hr(request.user):
            protected = {'status', 'employee', 'hr_feedback', 'reviewed_by'} & set(request.data.keys())
            if protected:
                return Response({'detail': 'Employees cannot change employee or approval fields.'}, status=403)
        return super().update(request, *args, **kwargs)

    @action(detail=True, methods=['post'])
    def review(self, request, pk=None):
        if not is_hr(request.user):
            return Response({'detail': 'Only HR can review timesheets.'}, status=403)
        sheet = self.get_queryset().filter(pk=pk).first()
        if not sheet:
            return Response({'detail': 'Timesheet not found.'}, status=404)
        decision = request.data.get('status')
        if decision not in ('approved', 'rejected'):
            return Response({'detail': 'Status must be approved or rejected.'}, status=400)
        sheet.status = decision
        sheet.hr_feedback = str(request.data.get('hr_feedback', '')).strip()
        sheet.reviewed_by = current_employee(request.user)
        sheet.save(update_fields=['status', 'hr_feedback', 'reviewed_by'])
        AuditLog.objects.create(actor=current_employee(request.user), action=f'timesheet_{decision}', entity_type='timesheet', entity_id=sheet.pk, description=f'Timesheet {decision}. Feedback: {sheet.hr_feedback or "None"}', ip_address=request.META.get('REMOTE_ADDR'))
        Notification.objects.create(employee=sheet.employee, title=f'Timesheet {decision}', message=sheet.hr_feedback or f'Your timesheet was {decision}.', link=f'/employee/timesheets/{sheet.pk}')
        return Response(TimesheetEntrySerializer(sheet).data)


class DepartmentViewSet(viewsets.ModelViewSet):
    serializer_class = DepartmentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Department.objects.all().order_by('name')

    def create(self, request, *args, **kwargs):
        if not is_hr(request.user):
            return Response({'detail': 'Only HR can manage departments.'}, status=403)
        return super().create(request, *args, **kwargs)


class LeaveRequestViewSet(viewsets.ModelViewSet):
    serializer_class = LeaveRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        employee = current_employee(self.request.user)
        queryset = LeaveRequest.objects.select_related('employee', 'reviewed_by').all()
        if not is_hr(self.request.user) and employee:
            queryset = queryset.filter(employee=employee)
        return queryset

    def perform_create(self, serializer):
        employee = current_employee(self.request.user)
        leave = serializer.save(employee=employee, status='pending')
        for hr in Employee.objects.filter(role__in=['HR', 'admin', 'manager'], is_active=True):
            Notification.objects.create(employee=hr, title='New leave request', message=f'{employee.full_name} submitted a leave request.', link=f'/hr/leaves/{leave.pk}')

    def update(self, request, *args, **kwargs):
        if not is_hr(request.user):
            return Response({'detail': 'Only HR can review leave requests.'}, status=403)
        return super().update(request, *args, **kwargs)

    @action(detail=True, methods=['post'])
    def review(self, request, pk=None):
        if not is_hr(request.user):
            return Response({'detail': 'Only HR can review leave requests.'}, status=403)
        leave = self.get_queryset().filter(pk=pk).first()
        if not leave:
            return Response({'detail': 'Leave request not found.'}, status=404)
        decision = request.data.get('status')
        if decision not in ('approved', 'rejected'):
            return Response({'detail': 'Status must be approved or rejected.'}, status=400)
        leave.status = decision
        leave.hr_response = str(request.data.get('hr_response', '')).strip()
        leave.reviewed_by = current_employee(request.user)
        leave.save(update_fields=['status', 'hr_response', 'reviewed_by'])
        AuditLog.objects.create(actor=current_employee(request.user), action=f'leave_{decision}', entity_type='leave', entity_id=leave.pk, description=f'Leave request {decision}. Response: {leave.hr_response or "None"}', ip_address=request.META.get('REMOTE_ADDR'))
        Notification.objects.create(employee=leave.employee, title=f'Leave request {decision}', message=leave.hr_response or f'Your leave request was {decision}.', link=f'/employee/leaves/{leave.pk}')
        return Response(LeaveRequestSerializer(leave).data)


class NotificationViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        employee = current_employee(self.request.user)
        return Notification.objects.filter(employee=employee).order_by('-created_at') if employee else Notification.objects.none()

    @action(detail=True, methods=['post'])
    def read(self, request, pk=None):
        notification = self.get_queryset().filter(pk=pk).first()
        if not notification:
            return Response({'detail': 'Notification not found.'}, status=404)
        notification.is_read = True
        notification.save(update_fields=['is_read'])
        return Response(NotificationSerializer(notification).data)


class SystemSettingsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        settings_row, _ = SystemSettings.objects.get_or_create(pk=1)
        return Response(SystemSettingsSerializer(settings_row).data)

    def patch(self, request):
        if not is_hr(request.user):
            return Response({'detail': 'Only HR can manage system settings.'}, status=403)
        settings_row, _ = SystemSettings.objects.get_or_create(pk=1)
        serializer = SystemSettingsSerializer(settings_row, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        AuditLog.objects.create(actor=current_employee(request.user), action='update_settings', entity_type='settings', entity_id=settings_row.pk, description='System settings updated.', ip_address=request.META.get('REMOTE_ADDR'))
        return Response(serializer.data)


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AuditLogSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if not is_hr(self.request.user):
            return AuditLog.objects.none()
        return AuditLog.objects.select_related('actor').all()


class HRDashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if not is_hr(request.user):
            return Response({'detail': 'HR access required.'}, status=403)
        today = timezone.now().date()
        today_records = AttendanceRecord.objects.filter(date=today)
        employees = Employee.objects.filter(is_active=True)
        return Response({
            'total_employees': employees.count(),
            'present_today': today_records.filter(clock_in__isnull=False).values('employee').distinct().count(),
            'absent_today': max(0, employees.count() - today_records.values('employee').distinct().count()),
            'late_today': today_records.filter(status='late').count(),
            'pending_timesheets': TimesheetEntry.objects.filter(status='submitted').count(),
            'pending_leaves': LeaveRequest.objects.filter(status='pending').count(),
            'recent_attendance': AttendanceRecordSerializer(today_records.select_related('employee').order_by('-clock_in')[:8], many=True).data,
            'pending_approvals': TimesheetEntrySerializer(TimesheetEntry.objects.filter(status='submitted').select_related('employee')[:8], many=True).data,
        })

    def post(self, request):
        if not is_hr(request.user):
            return Response({'detail': 'HR access required.'}, status=403)
        # HR-specific data processing can be added here
        return Response({'detail': 'HR data processed.'}, status=200)


class WeeklyHoursAnalyticsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        records = AttendanceRecord.objects.filter(clock_out__isnull=False).select_related('employee')
        employee = current_employee(request.user)
        if not is_hr(request.user) and employee:
            records = records.filter(employee=employee)

        employee_id = request.query_params.get('employee')
        if employee_id:
            try:
                employee_id = int(employee_id)
            except (TypeError, ValueError):
                return Response({'detail': 'employee must be an integer.'}, status=400)
            if not is_hr(request.user) and employee and employee.pk != employee_id:
                return Response({'detail': 'You cannot view another employee.'}, status=403)
            records = records.filter(employee_id=employee_id)

        totals = {}
        for record in records:
            week = record.clock_in.date() - timedelta(days=record.clock_in.date().weekday())
            key = (record.employee_id, week)
            totals[key] = totals.get(key, Decimal('0.00')) + (record.hours_worked or Decimal('0.00'))

        response = []
        for (record_employee_id, week), hours in sorted(totals.items(), key=lambda item: (item[0][1], item[0][0])):
            emp = Employee.objects.filter(pk=record_employee_id).first()
            response.append({
                'employee_id': record_employee_id,
                'employee_name': emp.full_name if emp else 'Unknown',
                'week_start': week.isoformat(),
                'hours': str(hours.quantize(Decimal('0.01'))),
                'overtime': str(max(Decimal('0.00'), hours - Decimal('40.00'))),
                'is_overtime': hours > Decimal('40.00'),
            })
        return Response({'count': len(response), 'results': response})
