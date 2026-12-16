import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('attendance', '0003_secure_attendance_schema')]

    operations = [
        migrations.CreateModel(name='Department', fields=[('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')), ('name', models.CharField(max_length=100, unique=True)), ('description', models.TextField(blank=True)), ('is_active', models.BooleanField(default=True))]),
        migrations.AddField(model_name='employee', name='employee_id', field=models.CharField(blank=True, max_length=30, null=True, unique=True)),
        migrations.AddField(model_name='employee', name='phone', field=models.CharField(blank=True, max_length=30)),
        migrations.AddField(model_name='employee', name='department_record', field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='employees', to='attendance.department')),
        migrations.AddField(model_name='employee', name='position', field=models.CharField(default='Staff', max_length=100)),
        migrations.AddField(model_name='employee', name='employment_date', field=models.DateField(blank=True, null=True)),
        migrations.AddField(model_name='employee', name='profile_image', field=models.URLField(blank=True)),
        migrations.AddField(model_name='timesheetentry', name='period_start', field=models.DateField(blank=True, null=True)),
        migrations.AddField(model_name='timesheetentry', name='period_end', field=models.DateField(blank=True, null=True)),
        migrations.AddField(model_name='timesheetentry', name='hr_feedback', field=models.TextField(blank=True)),
        migrations.AddField(model_name='timesheetentry', name='reviewed_by', field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='reviewed_timesheets', to='attendance.employee')),
        migrations.CreateModel(name='SystemSettings', fields=[('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')), ('organization_name', models.CharField(default='Staff Attendance and Timesheet System', max_length=200)), ('organization_email', models.EmailField(blank=True, max_length=254)), ('organization_phone', models.CharField(blank=True, max_length=30)), ('standard_work_hours', models.DecimalField(decimal_places=2, default=8, max_digits=4)), ('overtime_threshold', models.DecimalField(decimal_places=2, default=8, max_digits=4)), ('attendance_start_time', models.TimeField(blank=True, null=True)), ('attendance_end_time', models.TimeField(blank=True, null=True)), ('notifications_enabled', models.BooleanField(default=True)), ('updated_at', models.DateTimeField(auto_now=True))]),
        migrations.CreateModel(name='Notification', fields=[('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')), ('title', models.CharField(max_length=160)), ('message', models.TextField()), ('is_read', models.BooleanField(default=False)), ('link', models.CharField(blank=True, max_length=255)), ('created_at', models.DateTimeField(auto_now_add=True)), ('employee', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='notifications', to='attendance.employee'))]),
        migrations.CreateModel(name='LeaveRequest', fields=[('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')), ('leave_type', models.CharField(choices=[('annual', 'Annual Leave'), ('sick', 'Sick Leave'), ('personal', 'Personal Leave'), ('maternity', 'Maternity Leave'), ('unpaid', 'Unpaid Leave')], max_length=30)), ('start_date', models.DateField()), ('end_date', models.DateField()), ('reason', models.TextField()), ('status', models.CharField(choices=[('pending', 'Pending'), ('approved', 'Approved'), ('rejected', 'Rejected')], default='pending', max_length=20)), ('hr_response', models.TextField(blank=True)), ('created_at', models.DateTimeField(auto_now_add=True)), ('employee', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='leave_requests', to='attendance.employee')), ('reviewed_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='reviewed_leave_requests', to='attendance.employee'))]),
        migrations.CreateModel(name='AuditLog', fields=[('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')), ('action', models.CharField(max_length=100)), ('entity_type', models.CharField(max_length=100)), ('entity_id', models.PositiveBigIntegerField(blank=True, null=True)), ('description', models.TextField()), ('ip_address', models.GenericIPAddressField(blank=True, null=True)), ('created_at', models.DateTimeField(auto_now_add=True)), ('actor', models.ForeignKey(null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='audit_actions', to='attendance.employee'))]),
        migrations.AlterModelOptions(name='notification', options={'ordering': ['-created_at']}),
        migrations.AlterModelOptions(name='leaverequest', options={'ordering': ['-created_at']}),
        migrations.AlterModelOptions(name='auditlog', options={'ordering': ['-created_at']}),
    ]
