"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import ModernAttendanceWorkspace from "../../components/ModernAttendanceWorkspace";

import BrandLogo from "../../components/BrandLogo";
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
    return <main className="auth-loading"><div className="module-brand"><BrandLogo tone="light" showWordmark subtitle="Attendance & timesheets" /></div><span className="spinner" /><p>Preparing your workspace…</p></main>;
  }

  return <ModernAttendanceWorkspace token={token} email={email} />;
}
