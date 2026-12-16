"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

export default function HRDashboardPage() {
  const [token, setToken] = useState("");
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) { setError("Please sign in again."); setLoading(false); return; }
      setToken(data.session.access_token);
      try {
        const response = await fetch(`${API_BASE}/dashboard/hr/`, { headers: { Authorization: `Bearer ${data.session.access_token}` } });
        if (response.status === 403) throw new Error("This account does not have HR permissions.");
        if (!response.ok) throw new Error("Unable to load HR dashboard.");
        setMetrics(await response.json());
      } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to load dashboard."); }
      finally { setLoading(false); }
    });
  }, []);

  async function signOut() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  return <main className="module-shell"><aside className="module-nav"><Link href="/hr/dashboard" className="brand-mark" aria-label="Staff Attendance home"><svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="brand-logo-mark"><defs><linearGradient id="saG" x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse"><stop stopColor="#8A8CF6"/><stop offset="1" stopColor="#5759CA"/></linearGradient></defs><rect x="4" y="4" width="40" height="40" rx="14" fill="url(#saG)"/><circle cx="23.5" cy="24" r="10" stroke="white" strokeWidth="2.1"/><path d="M23.5 17.8V24L27.8 27" stroke="white" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"/><circle cx="34.5" cy="33.8" r="5.2" fill="#F5F6FF"/><path d="M32.3 33.8L33.9 35.4L36.9 32.1" stroke="#5C5ECF" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></Link><Link className="active" href="/hr/dashboard">Dashboard</Link><Link href="/hr/staff">Manage staff</Link><Link href="/hr/leaves">Leave approvals</Link><Link href="/hr/timesheets">Timesheets</Link><Link href="/hr/attendance">Attendance</Link><Link href="/hr/reports">Reports</Link><Link href="/hr/settings">Settings</Link><button className="module-signout" onClick={signOut}>Sign out</button></aside><section className="module-content"><header className="module-header"><div><p className="eyebrow">Human resources</p><h1>HR overview</h1></div><button className="module-back" onClick={signOut}>Sign out</button></header>{error && <div className="alert error"><b>Access issue</b><span>{error}</span></div>}<section className="hr-stat-grid">{loading ? <div className="panel"><span className="spinner" /></div> : [
    ["Total employees", metrics?.total_employees || 0, "◎"],
    ["Present today", metrics?.present_today || 0, "✓"],
    ["Absent today", metrics?.absent_today || 0, "—"],
    ["Late today", metrics?.late_today || 0, "◷"],
    ["Pending timesheets", metrics?.pending_timesheets || 0, "▤"],
    ["Pending leaves", metrics?.pending_leaves || 0, "◌"],
  ].map(([label, value, icon]) => <div className="hr-stat-card" key={String(label)}><span>{icon}</span><div><small>{label}</small><b>{value}</b></div></div>)}</section><div className="module-grid hr-dashboard-grid"><section className="panel"><div className="panel-heading"><div><p>Today</p><h2>Recent attendance</h2></div><Link href="/hr/attendance">View all</Link></div>{metrics?.recent_attendance?.length ? <div className="record-list">{metrics.recent_attendance.map((row: any) => <div className="record-row" key={row.id}><div className="record-icon">◷</div><div><b>{row.employee_name}</b><small>{new Date(row.clock_in).toLocaleTimeString()}</small></div><span className={row.clock_out ? "tag" : "tag overtime"}>{row.clock_out ? "Completed" : "Active"}</span></div>)}</div> : <div className="empty-state"><span>◷</span><b>No attendance today</b></div>}</section><section className="panel"><div className="panel-heading"><div><p>Pending</p><h2>Timesheet approvals</h2></div><Link href="/hr/timesheets">Review</Link></div>{metrics?.pending_approvals?.length ? <div className="record-list">{metrics.pending_approvals.map((row: any) => <div className="record-row" key={row.id}><div className="record-icon">▤</div><div><b>{row.employee_name}</b><small>{row.work_date} · {row.hours_worked}h</small></div><span className="status-submitted">submitted</span></div>)}</div> : <div className="empty-state"><span>▤</span><b>No pending timesheets</b></div>}</section></div></section></main>;
}
