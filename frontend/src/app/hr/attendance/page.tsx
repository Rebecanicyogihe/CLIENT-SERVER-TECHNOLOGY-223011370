"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

export default function HRAttendancePage() {
  const [rows, setRows] = useState<any[]>([]);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  async function load(accessToken: string) {
    const response = await fetch(`${API_BASE}/attendance/`, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!response.ok) throw new Error("Unable to load attendance records.");
    const payload = await response.json(); setRows(Array.isArray(payload) ? payload : payload.results || []);
  }

  useEffect(() => { supabase.auth.getSession().then(async ({ data }) => { if (!data.session) { setError("Please sign in again."); setLoading(false); return; } setToken(data.session.access_token); try { await load(data.session.access_token); } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to load attendance."); } finally { setLoading(false); } }); }, []);

  async function correct(row: any) {
    const clockOut = window.prompt("Correct clock-out time (leave blank to keep unchanged)", row.clock_out ? new Date(row.clock_out).toISOString().slice(0, 16) : "") ?? undefined;
    const reason = window.prompt("Reason for attendance correction", "") || "";
    if (!reason) { setError("A correction reason is required."); return; }
    const body: any = { reason };
    if (clockOut) body.clock_out = new Date(clockOut).toISOString();
    const response = await fetch(`${API_BASE}/attendance/${row.id}/correct/`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) { setError(payload.detail || "Unable to correct attendance."); return; }
    await load(token);
  }

  function exportCSV() {
    const csv = ["Employee,Date,Check In,Check Out,Hours,Status", ...filtered.map((row) => `"${row.employee_name || row.employee}",${row.date},${row.clock_in},${row.clock_out || ""},${row.hours_worked || ""},${row.status}`)].join("\n");
    const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); link.download = "attendance-records.csv"; link.click();
  }

  const filtered = rows.filter((row) => `${row.employee_name || ""} ${row.date} ${row.status}`.toLowerCase().includes(search.toLowerCase()));

  return <main className="module-shell"><aside className="module-nav"><Link href="/hr/dashboard" className="brand-mark" aria-label="Staff Attendance home"><svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="brand-logo-mark"><defs><linearGradient id="saG" x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse"><stop stopColor="#8A8CF6"/><stop offset="1" stopColor="#5759CA"/></linearGradient></defs><rect x="4" y="4" width="40" height="40" rx="14" fill="url(#saG)"/><circle cx="23.5" cy="24" r="10" stroke="white" strokeWidth="2.1"/><path d="M23.5 17.8V24L27.8 27" stroke="white" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"/><circle cx="34.5" cy="33.8" r="5.2" fill="#F5F6FF"/><path d="M32.3 33.8L33.9 35.4L36.9 32.1" stroke="#5C5ECF" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></Link><Link href="/hr/dashboard">Dashboard</Link><Link href="/hr/staff">Manage staff</Link><Link href="/hr/leaves">Leave approvals</Link><Link href="/hr/timesheets">Timesheets</Link><Link className="active" href="/hr/attendance">Attendance</Link><Link href="/hr/reports">Reports</Link><Link href="/hr/settings">Settings</Link></aside><section className="module-content"><header className="module-header"><div><p className="eyebrow">HR management</p><h1>Attendance records</h1></div><div className="header-actions"><input className="module-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search records" /><button className="module-back" onClick={exportCSV}>Export CSV</button></div></header>{error && <div className="alert error"><b>Error</b><span>{error}</span></div>}<section className="panel"><div className="panel-heading"><div><p>All employee shifts</p><h2>Attendance register</h2></div><span className="count-badge">{filtered.length}</span></div>{loading ? <div className="empty-state"><span className="spinner" /></div> : filtered.length === 0 ? <div className="empty-state"><span>◷</span><b>No attendance records</b></div> : <div className="table-wrap"><table><thead><tr><th>Employee</th><th>Date</th><th>Check in</th><th>Check out</th><th>Hours</th><th>Status</th><th>Action</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.id}><td><b>{row.employee_name || row.employee}</b></td><td>{row.date}</td><td>{new Date(row.clock_in).toLocaleString()}</td><td>{row.clock_out ? new Date(row.clock_out).toLocaleString() : "Active"}</td><td>{row.hours_worked ? `${row.hours_worked}h` : "—"}</td><td><span className={row.clock_out ? "status-approved" : "status-submitted"}>{row.status}</span></td><td><button className="table-icon-button" onClick={() => correct(row)}>Correct</button></td></tr>)}</tbody></table></div>}</section></section></main>;
}
