from django.contrib import admin
from .models import Employee, AttendanceRecord, TimesheetEntry

admin.site.register(Employee)
admin.site.register(AttendanceRecord)
admin.site.register(TimesheetEntry)