"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

export default function TimesheetDetail() {
  const id = typeof window !== "undefined" ? window.location.pathname.split("/").filter(Boolean).pop() || "" : "";
  const [entry, setEntry] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) { setError("Please sign in again."); setLoading(false); return; }
      try {
        const response = await fetch(`${API_BASE}/timesheets/${id}/`, { headers: { Authorization: `Bearer ${data.session.access_token}` } });
        if (response.status === 404) throw new Error("Timesheet entry was not found.");
        if (!response.ok) throw new Error("Unable to load this timesheet entry.");
        setEntry(await response.json());
      } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to load timesheet."); }
      finally { setLoading(false); }
    });
  }, [id]);

  return <main className="detail-shell"><Link className="back-link" href="/">← Back to workspace</Link><section className="detail-card"><p className="eyebrow">Timesheet detail</p>{loading ? <div className="state-card"><span className="spinner" /><b>Loading entry</b></div> : error ? <div className="alert error"><b>Entry unavailable</b><span>{error}</span></div> : entry && <><div className="detail-header"><div className="detail-icon">▤</div><div><h1>{entry.task_title}</h1><p>{entry.employee_name}</p></div></div><div className="detail-grid"><div><small>Work date</small><b>{entry.work_date}</b></div><div><small>Hours</small><b>{entry.hours_worked}h</b></div><div><small>Status</small><b>{entry.status}</b></div><div><small>Description</small><b>{entry.description || "No description"}</b></div></div></>}</section></main>;
}
