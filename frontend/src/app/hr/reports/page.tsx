"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

import BrandLogo from "../../../components/BrandLogo";
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

export default function HRReportsPage() {
  const [weekly, setWeekly] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => { supabase.auth.getSession().then(async ({ data }) => { if (!data.session) { setError("Please sign in again."); setLoading(false); return; } try { const response = await fetch(`${API_BASE}/analytics/weekly-hours/`, { headers: { Authorization: `Bearer ${data.session.access_token}` } }); if (!response.ok) throw new Error("Unable to load reports."); const payload = await response.json(); setWeekly(payload.results || []); } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to load reports."); } finally { setLoading(false); } }); }, []);

  function exportCSV() {
    const csv = ["Employee,Week,Hours,Overtime", ...weekly.map((row) => `"${row.employee_name}",${row.week_start},${row.hours},${row.overtime}`)].join("\n");
    const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); link.download = "weekly-hours-report.csv"; link.click();
  }

  return <main className="module-shell"><aside className="module-nav"><Link href="/dashboard" className="module-brand" aria-label="StaffPulse home"><BrandLogo tone="light" showWordmark subtitle="Attendance & timesheets" /></Link><Link href="/dashboard">HR dashboard</Link><Link href="/hr/staff">Manage staff</Link><Link href="/hr/leaves">Leave approvals</Link><Link className="active" href="/hr/reports">Reports</Link></aside><section className="module-content"><header className="module-header"><div><p className="eyebrow">Real database analytics</p><h1>Reports</h1></div><button className="module-back" onClick={exportCSV}>Export CSV</button></header>{error && <div className="alert error"><b>Error</b><span>{error}</span></div>}<section className="panel"><div className="panel-heading"><div><p>Hours summary</p><h2>Weekly employee hours</h2></div><span className="count-badge">{weekly.length}</span></div>{loading ? <div className="empty-state"><span className="spinner" /></div> : weekly.length === 0 ? <div className="empty-state"><span>↗</span><b>No completed attendance hours</b><p>Reports appear after employees clock out.</p></div> : <div className="table-wrap"><table><thead><tr><th>Employee</th><th>Week starting</th><th>Total hours</th><th>Overtime</th><th>Status</th></tr></thead><tbody>{weekly.map((row, index) => <tr key={index}><td><b>{row.employee_name}</b></td><td>{row.week_start}</td><td>{row.hours}h</td><td>{row.overtime}h</td><td><span className={row.is_overtime ? "status-rejected" : "status-approved"}>{row.is_overtime ? "Overtime" : "Within limit"}</span></td></tr>)}</tbody></table></div>}</section></section></main>;
}
