from django.http import JsonResponse


def healthcheck(_request):
    return JsonResponse({"status": "ok", "service": "staff-attendance-backend"})
