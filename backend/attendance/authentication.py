import base64
import json
import os
from urllib.parse import urlparse

import requests
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed, PermissionDenied

from .models import Employee


def jwt_claims(token):
    try:
        payload = token.split(".")[1]
        payload += "=" * (-len(payload) % 4)
        return json.loads(base64.urlsafe_b64decode(payload))
    except (IndexError, TypeError, ValueError):
        return {}


def project_reference_from_url(url):
    hostname = (urlparse(url).hostname or "").lower()
    return hostname.split(".")[0] if hostname else ""


def project_reference_from_claims(claims):
    ref = claims.get("ref")
    if isinstance(ref, str) and ref:
        return ref.lower()

    issuer = claims.get("iss")
    if isinstance(issuer, str) and issuer:
        hostname = (urlparse(issuer).hostname or "").lower()
        if hostname:
            return hostname.split(".")[0]

    return ""


class SupabaseUser:
    is_authenticated = True

    def __init__(self, user_id, email, role, employee):
        self.id = user_id
        self.email = email
        self.supabase_role = role
        self.employee = employee
        self.pk = user_id


class SupabaseAuthentication(BaseAuthentication):
    keyword = 'Bearer'

    def authenticate(self, request):
        header = request.headers.get('Authorization', '')
        if not header:
            return None
        parts = header.split()
        if len(parts) != 2 or parts[0].lower() != self.keyword.lower():
            raise AuthenticationFailed('Invalid Authorization header.')

        token = parts[1]

        # Backend-specific variables take precedence. NEXT_PUBLIC_* are kept
        # only as a fallback for simple local setups.
        supabase_url = (
            os.getenv('SUPABASE_URL') or os.getenv('NEXT_PUBLIC_SUPABASE_URL') or ''
        ).strip()
        anon_key = (
            os.getenv('SUPABASE_ANON_KEY') or os.getenv('NEXT_PUBLIC_SUPABASE_ANON_KEY') or ''
        ).strip()

        if not supabase_url:
            raise AuthenticationFailed('SUPABASE_URL is missing on the Django server.')
        if not anon_key:
            raise AuthenticationFailed('SUPABASE_ANON_KEY is missing on the Django server.')

        configured_ref = project_reference_from_url(supabase_url)
        token_ref = project_reference_from_claims(jwt_claims(token))
        if configured_ref and token_ref and configured_ref != token_ref:
            raise AuthenticationFailed(
                f'This login token belongs to Supabase project "{token_ref}", '
                f'but the Django backend is configured for "{configured_ref}". '
                'Use the same Supabase project on Vercel and Render.'
            )

        try:
            response = requests.get(
                f'{supabase_url.rstrip("/")}/auth/v1/user',
                headers={'Authorization': f'Bearer {token}', 'apikey': anon_key},
                timeout=10,
            )
        except requests.RequestException:
            raise AuthenticationFailed(
                'The Django server could not reach Supabase. Check SUPABASE_URL and network access.'
            )

        if response.status_code != 200:
            try:
                error_payload = response.json()
                supabase_detail = (
                    error_payload.get('msg')
                    or error_payload.get('message')
                    or error_payload.get('error_description')
                    or str(error_payload)
                )
            except ValueError:
                supabase_detail = response.text[:200] or 'no error details returned'

            raise AuthenticationFailed(
                f'Supabase rejected the token: {supabase_detail}. '
                'Check SUPABASE_URL, SUPABASE_ANON_KEY, and that Vercel/Render use the same project.'
            )

        payload = response.json()
        email = payload.get('email')
        user_id = payload.get('id')
        metadata = payload.get('user_metadata') or {}
        role = metadata.get('role', 'employee')
        if role not in ('employee', 'HR'):
            role = 'employee'

        if not email or not user_id:
            raise AuthenticationFailed('Supabase user information is incomplete.')

        employee = Employee.objects.filter(supabase_user_id=user_id).first()
        if employee is None:
            employee = Employee.objects.filter(email__iexact=email).first()
        if employee is None:
            full_name = metadata.get('name') or metadata.get('full_name') or email.split('@')[0].replace('.', ' ').title()
            employee = Employee.objects.create(
                supabase_user_id=user_id,
                full_name=full_name,
                email=email,
                department='General',
                role='employee',
                is_active=True,
            )

        if not employee.is_active:
            raise PermissionDenied(
                'Your employee account is inactive. Contact HR or an administrator to reactivate it.'
            )

        role = employee.role
        employee.supabase_user_id = user_id
        if employee.email.lower() != email.lower():
            employee.email = email
        employee.role = role
        employee.save(update_fields=['supabase_user_id', 'email', 'role'])

        return SupabaseUser(user_id, email, role, employee), token
