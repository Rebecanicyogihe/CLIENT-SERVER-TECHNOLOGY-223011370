"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

import BrandLogo from "../../../components/BrandLogo";
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

export default function EmployeeTimesheetsPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => { supabase.auth.getSession().then(async ({ data }) => { if (!data.session) { setError("Please sign in again."); setLoading(false); return; } try { const response = await fetch(`${API_BASE}/timesheets/`, { headers: { Authorization: `Bearer ${data.session.access_token}` } }); if (!response.ok) throw new Error("Unable to load timesheets."); const payload = await response.json(); setRows(Array.isArray(payload) ? payload : payload.results || []); } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to load timesheets."); } finally { setLoading(false); } }); }, []);
  return <main className="module-shell"><aside className="module-nav"><Link href="/dashboard" className="module-brand" aria-label="StaffPulse home"><BrandLogo tone="light" showWordmark subtitle="Attendance & timesheets" /></Link><Link href="/dashboard">Dashboard</Link><Link href="/employee/attendance">Attendance</Link><Link className="active" href="/employee/timesheets">Timesheets</Link><Link href="/employee/leaves">Leave requests</Link></aside><section className="module-content"><header className="module-header"><div><p className="eyebrow">Personal records</p><h1>My timesheets</h1></div><Link href="/dashboard" className="module-back">Submit entry →</Link></header>{error && <div className="alert error"><b>Error</b><span>{error}</span></div>}<section className="panel"><div className="panel-heading"><div><p>Submission history</p><h2>Timesheet entries</h2></div><span className="count-badge">{rows.length}</span></div>{loading ? <div className="empty-state"><span className="spinner" /></div> : rows.length === 0 ? <div className="empty-state"><span>▤</span><b>No timesheets submitted</b><p>Submit your first timesheet from the dashboard.</p></div> : <div className="table-wrap"><table><thead><tr><th>Work date</th><th>Task</th><th>Hours</th><th>Status</th><th>Feedback</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{row.work_date}</td><td><b>{row.task_title}</b></td><td>{row.hours_worked}h</td><td><span className={`status-${row.status}`}>{row.status}</span></td><td>{row.hr_feedback || "—"}</td></tr>)}</tbody></table></div>}</section></section></main>;
}
