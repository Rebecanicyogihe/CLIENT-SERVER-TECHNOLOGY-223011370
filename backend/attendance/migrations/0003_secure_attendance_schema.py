from django.db import migrations, models
import django.db.models


class Migration(migrations.Migration):

    dependencies = [('attendance', '0002_alter_employee_options_remove_employee_name_and_more')]

    operations = [
        migrations.AddField(model_name='employee', name='supabase_user_id', field=models.UUIDField(blank=True, null=True, unique=True)),
        migrations.AlterField(model_name='employee', name='role', field=models.CharField(choices=[('employee', 'Employee'), ('HR', 'HR'), ('admin', 'Admin'), ('manager', 'Manager')], default='employee', max_length=20)),
        migrations.AlterModelOptions(name='employee', options={'ordering': ['full_name']}),
        migrations.AddField(model_name='attendancerecord', name='hours_worked', field=models.DecimalField(blank=True, decimal_places=2, max_digits=6, null=True)),
        migrations.AddField(model_name='attendancerecord', name='is_overtime', field=models.BooleanField(default=False)),
        migrations.AlterField(model_name='attendancerecord', name='date', field=models.DateField()),
        migrations.AlterModelOptions(name='attendancerecord', options={'ordering': ['-clock_in']}),
        migrations.AddConstraint(
            model_name='attendancerecord',
            constraint=models.CheckConstraint(condition=models.Q(('clock_out__isnull', True), ('clock_out__gte', django.db.models.F('clock_in')), _connector='OR'), name='attendance_clockout_after_clockin'),
        ),
    ]
