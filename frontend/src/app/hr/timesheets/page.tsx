"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

import BrandLogo from "../../../components/BrandLogo";
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

export default function HRTimesheetsPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load(accessToken: string) {
    const response = await fetch(`${API_BASE}/timesheets/`, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!response.ok) throw new Error("Unable to load timesheets.");
    const payload = await response.json();
    setRows(Array.isArray(payload) ? payload : payload.results || []);
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) { setError("Please sign in again."); setLoading(false); return; }
      setToken(data.session.access_token);
      try { await load(data.session.access_token); } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to load timesheets."); }
      finally { setLoading(false); }
    });
  }, []);

  async function review(id: number, status: "approved" | "rejected") {
    const feedback = window.prompt(status === "approved" ? "Optional approval feedback" : "Reason for rejection", "") || "";
    const response = await fetch(`${API_BASE}/timesheets/${id}/review/`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ status, hr_feedback: feedback }) });
    if (!response.ok) { setError("Unable to review this timesheet."); return; }
    await load(token);
  }

  return <main className="module-shell"><aside className="module-nav"><Link href="/hr/dashboard" className="module-brand" aria-label="StaffPulse home"><BrandLogo tone="light" showWordmark subtitle="Attendance & timesheets" /></Link><Link href="/hr/dashboard">Dashboard</Link><Link href="/hr/staff">Manage staff</Link><Link href="/hr/leaves">Leave approvals</Link><Link className="active" href="/hr/timesheets">Timesheets</Link><Link href="/hr/attendance">Attendance</Link><Link href="/hr/reports">Reports</Link><Link href="/hr/settings">Settings</Link></aside><section className="module-content"><header className="module-header"><div><p className="eyebrow">HR management</p><h1>Timesheet approvals</h1></div><Link href="/hr/dashboard" className="module-back">← Dashboard</Link></header>{error && <div className="alert error"><b>Error</b><span>{error}</span></div>}<section className="panel"><div className="panel-heading"><div><p>Review queue</p><h2>Submitted timesheets</h2></div><span className="count-badge">{rows.length}</span></div>{loading ? <div className="empty-state"><span className="spinner" /></div> : rows.length === 0 ? <div className="empty-state"><span>▤</span><b>No timesheets found</b></div> : <div className="table-wrap"><table><thead><tr><th>Employee</th><th>Work date</th><th>Task</th><th>Hours</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td><b>{row.employee_name}</b></td><td>{row.work_date}</td><td>{row.task_title}</td><td>{row.hours_worked}h</td><td><span className={`status-${row.status}`}>{row.status}</span></td><td>{row.status === "submitted" ? <div className="table-actions"><button className="approve" onClick={() => review(row.id, "approved")}>Approve</button><button className="reject" onClick={() => review(row.id, "rejected")}>Reject</button></div> : row.hr_feedback || "Reviewed"}</td></tr>)}</tbody></table></div>}</section></section></main>;
}
