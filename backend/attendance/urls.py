from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AttendanceRecordViewSet,
    EmployeeViewSet,
    TimesheetEntryViewSet,
    WeeklyHoursAnalyticsView,
    DepartmentViewSet,
    LeaveRequestViewSet,
    NotificationViewSet,
    SystemSettingsView,
    AuditLogViewSet,
    HRDashboardView,
)

router = DefaultRouter()
router.register(r'employees', EmployeeViewSet, basename='employee')
router.register(r'attendance', AttendanceRecordViewSet, basename='attendance')
router.register(r'timesheets', TimesheetEntryViewSet, basename='timesheet')
router.register(r'departments', DepartmentViewSet, basename='department')
router.register(r'leaves', LeaveRequestViewSet, basename='leave')
router.register(r'notifications', NotificationViewSet, basename='notification')
router.register(r'audit-logs', AuditLogViewSet, basename='audit-log')

urlpatterns = [
    path('', include(router.urls)),
    path('analytics/weekly-hours/', WeeklyHoursAnalyticsView.as_view(), name='weekly-hours'),
    path('settings/', SystemSettingsView.as_view(), name='system-settings'),
    path('dashboard/hr/', HRDashboardView.as_view(), name='hr-dashboard'),
]
