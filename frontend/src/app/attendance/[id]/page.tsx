"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

export default function AttendanceDetail() {
  const id = typeof window !== "undefined" ? window.location.pathname.split("/").filter(Boolean).pop() || "" : "";
  const [record, setRecord] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) { setError("Please sign in again."); setLoading(false); return; }
      try {
        const response = await fetch(`${API_BASE}/attendance/${id}/`, { headers: { Authorization: `Bearer ${data.session.access_token}` } });
        if (response.status === 404) throw new Error("Attendance record was not found.");
        if (!response.ok) throw new Error("Unable to load this attendance record.");
        setRecord(await response.json());
      } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to load record."); }
      finally { setLoading(false); }
    });
  }, [id]);

  return <main className="detail-shell"><Link className="back-link" href="/">← Back to workspace</Link><section className="detail-card"><p className="eyebrow">Attendance detail</p>{loading ? <div className="state-card"><span className="spinner" /><b>Loading record</b></div> : error ? <div className="alert error"><b>Record unavailable</b><span>{error}</span></div> : record && <><div className="detail-header"><div className="detail-icon">◷</div><div><h1>{record.clock_out ? "Completed shift" : "Active shift"}</h1><p>{record.employee_name}</p></div></div><div className="detail-grid"><div><small>Clock in</small><b>{new Date(record.clock_in).toLocaleString()}</b></div><div><small>Clock out</small><b>{record.clock_out ? new Date(record.clock_out).toLocaleString() : "Still active"}</b></div><div><small>Hours</small><b>{record.hours_worked ? `${record.hours_worked}h` : "Calculating"}</b></div><div><small>Overtime</small><b>{record.is_overtime ? "Overtime" : "No overtime"}</b></div></div>{record.notes && <div className="detail-notes"><small>Shift notes</small><p>{record.notes}</p></div>}</>}</section></main>;
}
