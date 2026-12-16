import hashlib
import os
from urllib.parse import urlparse

from django.http import JsonResponse


def healthcheck(_request):
    supabase_url = (
        os.getenv('SUPABASE_URL') or os.getenv('NEXT_PUBLIC_SUPABASE_URL') or ''
    ).strip()
    supabase_key = (
        os.getenv('SUPABASE_ANON_KEY') or os.getenv('NEXT_PUBLIC_SUPABASE_ANON_KEY') or ''
    ).strip()

    hostname = (urlparse(supabase_url).hostname or '').lower()
    project_ref = hostname.split('.')[0] if hostname else None
    key_fingerprint = (
        hashlib.sha256(supabase_key.encode('utf-8')).hexdigest()[:8]
        if supabase_key
        else None
    )

    return JsonResponse({
        "status": "ok",
        "service": "staff-attendance-backend",
        "supabase_configured": bool(supabase_url and supabase_key),
        "supabase_project_ref": project_ref,
        "supabase_anon_key_fingerprint": key_fingerprint,
    })
