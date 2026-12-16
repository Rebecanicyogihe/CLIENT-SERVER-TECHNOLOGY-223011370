"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

export default function EmployeeDetail() {
  const id = typeof window !== "undefined" ? window.location.pathname.split("/").filter(Boolean).pop() || "" : "";
  const [employee, setEmployee] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) { setError("Please sign in again."); setLoading(false); return; }
      try {
        const response = await fetch(`${API_BASE}/employees/${id}/`, { headers: { Authorization: `Bearer ${data.session.access_token}` } });
        if (response.status === 404) throw new Error("Employee was not found.");
        if (!response.ok) throw new Error("Unable to load this employee.");
        setEmployee(await response.json());
      } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to load employee."); }
      finally { setLoading(false); }
    });
  }, [id]);

  return <main className="detail-shell"><Link className="back-link" href="/">← Back to workspace</Link><section className="detail-card"><p className="eyebrow">Employee profile</p>{loading ? <div className="state-card"><span className="spinner" /><b>Loading employee</b></div> : error ? <div className="alert error"><b>Employee unavailable</b><span>{error}</span></div> : employee && <><div className="detail-header"><div className="avatar large">{(employee.full_name || employee.name || "S")[0]}</div><div><h1>{employee.full_name || employee.name}</h1><p>{employee.email}</p></div></div><div className="detail-grid"><div><small>Role</small><b>{employee.role}</b></div><div><small>Department</small><b>{employee.department}</b></div><div><small>Status</small><b>{employee.is_active ? "Active" : "Inactive"}</b></div><div><small>Employee ID</small><b>#{employee.id}</b></div></div></>}</section></main>;
}
