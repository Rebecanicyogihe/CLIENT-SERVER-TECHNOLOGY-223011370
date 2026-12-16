"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

export default function AuditPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) { setError("Please sign in again."); setLoading(false); return; }
      try {
        const response = await fetch(`${API_BASE}/audit-logs/`, { headers: { Authorization: `Bearer ${data.session.access_token}` } });
        if (!response.ok) throw new Error("Only HR can view audit logs.");
        const payload = await response.json(); setRows(Array.isArray(payload) ? payload : payload.results || []);
      } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to load audit logs."); }
      finally { setLoading(false); }
    });
  }, []);

  return <main className="module-shell"><aside className="module-nav"><Link href="/hr/dashboard" className="brand-mark" aria-label="Staff Attendance home"><svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="brand-logo-mark"><defs><linearGradient id="saG" x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse"><stop stopColor="#8A8CF6"/><stop offset="1" stopColor="#5759CA"/></linearGradient></defs><rect x="4" y="4" width="40" height="40" rx="14" fill="url(#saG)"/><circle cx="23.5" cy="24" r="10" stroke="white" strokeWidth="2.1"/><path d="M23.5 17.8V24L27.8 27" stroke="white" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"/><circle cx="34.5" cy="33.8" r="5.2" fill="#F5F6FF"/><path d="M32.3 33.8L33.9 35.4L36.9 32.1" stroke="#5C5ECF" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></Link><Link href="/hr/dashboard">Dashboard</Link><Link href="/hr/staff">Manage staff</Link><Link href="/hr/leaves">Leave approvals</Link><Link href="/hr/timesheets">Timesheets</Link><Link href="/hr/attendance">Attendance</Link><Link className="active" href="/hr/audit">Audit log</Link><Link href="/hr/settings">Settings</Link></aside><section className="module-content"><header className="module-header"><div><p className="eyebrow">Security history</p><h1>Audit log</h1></div><Link href="/hr/dashboard" className="module-back">← Dashboard</Link></header>{error && <div className="alert error"><b>Error</b><span>{error}</span></div>}<section className="panel"><div className="panel-heading"><div><p>Recorded actions</p><h2>System audit trail</h2></div><span className="count-badge">{rows.length}</span></div>{loading ? <div className="empty-state"><span className="spinner" /></div> : rows.length === 0 ? <div className="empty-state"><span>✓</span><b>No audit entries yet</b></div> : <div className="table-wrap"><table><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Entity</th><th>Description</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{new Date(row.created_at).toLocaleString()}</td><td>{row.actor_name || "System"}</td><td><b>{row.action}</b></td><td>{row.entity_type}{row.entity_id ? ` #${row.entity_id}` : ""}</td><td>{row.description}</td></tr>)}</tbody></table></div>}</section></section></main>;
}
