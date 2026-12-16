from datetime import timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from .authentication import SupabaseUser
from .models import Employee, AttendanceRecord, TimesheetEntry


class AttendanceApiTests(TestCase):
    def setUp(self):
        self.employee = Employee.objects.create(full_name='Jane Employee', email='jane@example.com', role='employee')
        self.hr = Employee.objects.create(full_name='Hannah HR', email='hr@example.com', role='HR')
        self.employee_user = SupabaseUser('11111111-1111-1111-1111-111111111111', self.employee.email, 'employee', self.employee)
        self.hr_user = SupabaseUser('22222222-2222-2222-2222-222222222222', self.hr.email, 'HR', self.hr)

    def client_as(self, user):
        client = APIClient()
        client.force_authenticate(user=user)
        return client

    def test_clock_in_success(self):
        response = self.client_as(self.employee_user).post('/api/attendance/clock-in/', {'notes': 'Morning'}, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertTrue(AttendanceRecord.objects.filter(employee=self.employee, clock_out__isnull=True).exists())

    def test_duplicate_clock_in_returns_400(self):
        client = self.client_as(self.employee_user)
        first = client.post('/api/attendance/clock-in/', {}, format='json')
        second = client.post('/api/attendance/clock-in/', {}, format='json')
        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 400)
        self.assertIn('already clocked in', str(second.data['detail']).lower())

    def test_bad_clock_out_has_clear_400(self):
        record = AttendanceRecord.objects.create(employee=self.employee, date=timezone.now().date(), clock_in=timezone.now())
        record.clock_out = timezone.now()
        record.save()
        response = self.client_as(self.employee_user).post(f'/api/attendance/{record.pk}/clock-out/', {}, format='json')
        self.assertEqual(response.status_code, 400)

    def test_wrong_role_cannot_create_employee(self):
        response = self.client_as(self.employee_user).post('/api/employees/', {
            'name': 'Not Allowed', 'email': 'new@example.com', 'department': 'Sales'
        }, format='json')
        self.assertEqual(response.status_code, 403)

    def test_weekly_hours_analytics_success(self):
        now = timezone.now()
        AttendanceRecord.objects.create(
            employee=self.employee,
            date=now.date(),
            clock_in=now - timedelta(hours=9),
            clock_out=now,
            hours_worked=9,
            is_overtime=True,
        )
        response = self.client_as(self.employee_user).get('/api/analytics/weekly-hours/')
        self.assertEqual(response.status_code, 200)
        self.assertGreaterEqual(response.data['count'], 1)
