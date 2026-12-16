"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

export default function EmployeeLeavesPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [leaveType, setLeaveType] = useState("annual");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");

  async function load(accessToken: string) {
    const response = await fetch(`${API_BASE}/leaves/`, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!response.ok) throw new Error("Unable to load leave requests.");
    const payload = await response.json();
    setRows(Array.isArray(payload) ? payload : payload.results || []);
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) { setError("Please sign in again."); setLoading(false); return; }
      setToken(data.session.access_token);
      try { await load(data.session.access_token); } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to load leaves."); }
      finally { setLoading(false); }
    });
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(""); setMessage("");
    try {
      const response = await fetch(`${API_BASE}/leaves/`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ leave_type: leaveType, start_date: startDate, end_date: endDate, reason }) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || "Unable to submit leave request.");
      setLeaveType("annual"); setStartDate(""); setEndDate(""); setReason(""); setMessage("Leave request submitted successfully."); await load(token);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to submit leave request."); }
  }

  return <main className="module-shell"><aside className="module-nav"><Link href="/dashboard" className="brand-mark" aria-label="Staff Attendance home"><svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="brand-logo-mark"><defs><linearGradient id="saG" x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse"><stop stopColor="#8A8CF6"/><stop offset="1" stopColor="#5759CA"/></linearGradient></defs><rect x="4" y="4" width="40" height="40" rx="14" fill="url(#saG)"/><circle cx="23.5" cy="24" r="10" stroke="white" strokeWidth="2.1"/><path d="M23.5 17.8V24L27.8 27" stroke="white" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"/><circle cx="34.5" cy="33.8" r="5.2" fill="#F5F6FF"/><path d="M32.3 33.8L33.9 35.4L36.9 32.1" stroke="#5C5ECF" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></Link><Link href="/dashboard">Dashboard</Link><Link href="/employee/attendance">Attendance</Link><Link href="/employee/timesheets">Timesheets</Link><Link className="active" href="/employee/leaves">Leave requests</Link><Link href="/employee/notifications">Notifications</Link></aside><section className="module-content"><header className="module-header"><div><p className="eyebrow">Employee services</p><h1>Leave requests</h1></div><Link href="/dashboard" className="module-back">← Dashboard</Link></header>{error && <div className="alert error"><b>Error</b><span>{error}</span></div>}{message && <div className="alert success"><b>Success</b><span>{message}</span></div>}<div className="module-grid"><section className="panel"><div className="panel-heading"><div><p>New request</p><h2>Request leave</h2></div></div><form className="module-form" onSubmit={submit}><label>Leave type<select value={leaveType} onChange={(event) => setLeaveType(event.target.value)}><option value="annual">Annual leave</option><option value="sick">Sick leave</option><option value="personal">Personal leave</option><option value="maternity">Maternity leave</option><option value="unpaid">Unpaid leave</option></select></label><div className="form-row"><label>Start date<input type="date" required value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label><label>End date<input type="date" required value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label></div><label>Reason<textarea required value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Explain the reason for leave" /></label><button className="primary-button" type="submit">Submit request</button></form></section><section className="panel"><div className="panel-heading"><div><p>History</p><h2>Your leave requests</h2></div><span className="count-badge">{rows.length}</span></div>{loading ? <div className="empty-state"><span className="spinner" /></div> : rows.length === 0 ? <div className="empty-state"><span>◌</span><b>No leave requests</b><p>Your submitted requests will appear here.</p></div> : <div className="table-wrap"><table><thead><tr><th>Type</th><th>Dates</th><th>Days</th><th>Status</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{row.leave_type}</td><td>{row.start_date} – {row.end_date}</td><td>{row.number_of_days}</td><td><span className={`status-${row.status}`}>{row.status}</span></td></tr>)}</tbody></table></div>}</section></div></section></main>;
}
