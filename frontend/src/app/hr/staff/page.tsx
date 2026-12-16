"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

export default function HRStaffPage() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => { supabase.auth.getSession().then(async ({ data }) => { if (!data.session) { setError("Please sign in again."); setLoading(false); return; } setToken(data.session.access_token); try { const response = await fetch(`${API_BASE}/employees/`, { headers: { Authorization: `Bearer ${data.session.access_token}` } }); if (!response.ok) throw new Error("HR access required."); const payload = await response.json(); setEmployees(Array.isArray(payload) ? payload : payload.results || []); } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to load staff."); } finally { setLoading(false); } }); }, []);

  async function toggleStatus(employee: any) {
    const response = await fetch(`${API_BASE}/employees/${employee.id}/`, { method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !employee.is_active }) });
    if (!response.ok) { setError("Unable to update employee status."); return; }
    setEmployees((items) => items.map((item) => item.id === employee.id ? { ...item, is_active: !item.is_active } : item));
  }

  const filtered = employees.filter((employee) => `${employee.full_name || employee.name} ${employee.email} ${employee.department}`.toLowerCase().includes(search.toLowerCase()));

  return <main className="module-shell"><aside className="module-nav"><Link href="/dashboard" className="brand-mark" aria-label="Staff Attendance home"><svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="brand-logo-mark"><defs><linearGradient id="saG" x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse"><stop stopColor="#8A8CF6"/><stop offset="1" stopColor="#5759CA"/></linearGradient></defs><rect x="4" y="4" width="40" height="40" rx="14" fill="url(#saG)"/><circle cx="23.5" cy="24" r="10" stroke="white" strokeWidth="2.1"/><path d="M23.5 17.8V24L27.8 27" stroke="white" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"/><circle cx="34.5" cy="33.8" r="5.2" fill="#F5F6FF"/><path d="M32.3 33.8L33.9 35.4L36.9 32.1" stroke="#5C5ECF" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></Link><Link href="/dashboard">HR dashboard</Link><Link className="active" href="/hr/staff">Manage staff</Link><Link href="/hr/leaves">Leave approvals</Link><Link href="/hr/reports">Reports</Link></aside><section className="module-content"><header className="module-header"><div><p className="eyebrow">Employee directory</p><h1>Manage staff</h1></div><Link href="/dashboard" className="module-back">← Dashboard</Link></header>{error && <div className="alert error"><b>Error</b><span>{error}</span></div>}<section className="panel"><div className="panel-heading"><div><p>All employees</p><h2>Staff directory</h2></div><input className="module-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search staff" /></div>{loading ? <div className="empty-state"><span className="spinner" /></div> : filtered.length === 0 ? <div className="empty-state"><span>◎</span><b>No staff found</b></div> : <div className="table-wrap"><table><thead><tr><th>Employee</th><th>Employee ID</th><th>Department</th><th>Position</th><th>Role</th><th>Status</th><th>Action</th></tr></thead><tbody>{filtered.map((employee) => <tr key={employee.id}><td><b>{employee.full_name || employee.name}</b><small>{employee.email}</small></td><td>{employee.employee_id || `EMP-${String(employee.id).padStart(4,"0")}`}</td><td>{employee.department}</td><td>{employee.position}</td><td>{employee.role}</td><td><span className={employee.is_active ? "status-approved" : "status-rejected"}>{employee.is_active ? "Active" : "Inactive"}</span></td><td><button className="table-icon-button" onClick={() => toggleStatus(employee)}>{employee.is_active ? "Deactivate" : "Activate"}</button></td></tr>)}</tbody></table></div>}</section></section></main>;
}
