"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

import BrandLogo from "../../../components/BrandLogo";
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

export default function EmployeeAttendancePage() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => { supabase.auth.getSession().then(async ({ data }) => { if (!data.session) { setError("Please sign in again."); setLoading(false); return; } try { const response = await fetch(`${API_BASE}/attendance/`, { headers: { Authorization: `Bearer ${data.session.access_token}` } }); if (!response.ok) throw new Error("Unable to load attendance history."); const payload = await response.json(); setRows(Array.isArray(payload) ? payload : payload.results || []); } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to load attendance."); } finally { setLoading(false); } }); }, []);
  return <main className="module-shell"><aside className="module-nav"><Link href="/dashboard" className="module-brand" aria-label="StaffPulse home"><BrandLogo tone="light" showWordmark subtitle="Attendance & timesheets" /></Link><Link href="/dashboard">Dashboard</Link><Link className="active" href="/employee/attendance">Attendance</Link><Link href="/employee/timesheets">Timesheets</Link><Link href="/employee/leaves">Leave requests</Link></aside><section className="module-content"><header className="module-header"><div><p className="eyebrow">Personal records</p><h1>My attendance</h1></div><Link href="/dashboard" className="module-back">← Dashboard</Link></header>{error && <div className="alert error"><b>Error</b><span>{error}</span></div>}<section className="panel"><div className="panel-heading"><div><p>Attendance history</p><h2>Your shifts</h2></div><span className="count-badge">{rows.length}</span></div>{loading ? <div className="empty-state"><span className="spinner" /></div> : rows.length === 0 ? <div className="empty-state"><span>◷</span><b>No attendance records</b><p>Your clock-in history will appear here.</p></div> : <div className="table-wrap"><table><thead><tr><th>Date</th><th>Check in</th><th>Check out</th><th>Hours</th><th>Status</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{row.date}</td><td>{new Date(row.clock_in).toLocaleTimeString()}</td><td>{row.clock_out ? new Date(row.clock_out).toLocaleTimeString() : "—"}</td><td>{row.hours_worked ? `${row.hours_worked}h` : "—"}</td><td><span className={row.clock_out ? "status-approved" : "status-submitted"}>{row.clock_out ? "Completed" : "Active"}</span></td></tr>)}</tbody></table></div>}</section></section></main>;
}
