from django.contrib import admin
from django.urls import include, path

from attendance.health import healthcheck

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/health/', healthcheck, name='healthcheck'),
    path('api/', include('attendance.urls')),
]
