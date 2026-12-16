"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import ModernAttendanceWorkspace from "../../components/ModernAttendanceWorkspace";

export default function DashboardPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const session = data.session;
      if (!session) {
        router.replace("/login");
        return;
      }
      setToken(session.access_token);
      setEmail(session.user.email || "");
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api"}/employees/`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        if (response.ok) {
          const payload = await response.json();
          const employees = Array.isArray(payload) ? payload : payload.results || [];
          const profile = employees.find((employee: any) => employee.email?.toLowerCase() === session.user.email?.toLowerCase()) || employees[0];
          if (profile?.role === "HR" || profile?.role === "admin" || profile?.role === "manager") {
            router.replace("/hr/dashboard");
            return;
          }
        }
      } catch {
        // The employee dashboard remains the safe fallback.
      }
      setReady(true);
    });
  }, [router]);

  if (!ready) {
    return <main className="auth-loading"><div className="brand-mark" aria-label="Staff Attendance"><svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="brand-logo-mark"><defs><linearGradient id="saGDash" x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse"><stop stopColor="#8A8CF6"/><stop offset="1" stopColor="#5759CA"/></linearGradient></defs><rect x="4" y="4" width="40" height="40" rx="14" fill="url(#saGDash)"/><circle cx="23.5" cy="24" r="10" stroke="white" strokeWidth="2.1"/><path d="M23.5 17.8V24L27.8 27" stroke="white" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"/><circle cx="34.5" cy="33.8" r="5.2" fill="#F5F6FF"/><path d="M32.3 33.8L33.9 35.4L36.9 32.1" stroke="#5C5ECF" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></div><span className="spinner" /><p>Preparing your workspace…</p></main>;
  }

  return <ModernAttendanceWorkspace token={token} email={email} />;
}
