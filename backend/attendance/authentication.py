import os

import requests
from django.conf import settings
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed

from .models import Employee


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
        supabase_url = os.getenv('NEXT_PUBLIC_SUPABASE_URL') or os.getenv('SUPABASE_URL', '')
        anon_key = os.getenv('NEXT_PUBLIC_SUPABASE_ANON_KEY') or os.getenv('SUPABASE_ANON_KEY', '')
        if not supabase_url:
            raise AuthenticationFailed('Supabase is not configured on the server.')

        response = requests.get(
            f'{supabase_url.rstrip("/")}/auth/v1/user',
            headers={'Authorization': f'Bearer {token}', 'apikey': anon_key},
            timeout=10,
        )
        if response.status_code != 200:
            raise AuthenticationFailed('Supabase access token is invalid or expired.')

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

        role = employee.role
        employee.supabase_user_id = user_id
        if employee.email.lower() != email.lower():
            employee.email = email
        employee.role = role
        employee.save(update_fields=['supabase_user_id', 'email', 'role'])

        return SupabaseUser(user_id, email, role, employee), token
