"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

import BrandLogo from "../../../components/BrandLogo";
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) { setError("Please sign in again."); setLoading(false); return; }
      setToken(data.session.access_token);
      try {
        const response = await fetch(`${API_BASE}/notifications/`, { headers: { Authorization: `Bearer ${data.session.access_token}` } });
        if (!response.ok) throw new Error("Unable to load notifications.");
        const payload = await response.json();
        setNotifications(Array.isArray(payload) ? payload : payload.results || []);
      } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to load notifications."); }
      finally { setLoading(false); }
    });
  }, []);

  async function markRead(id: number) {
    await fetch(`${API_BASE}/notifications/${id}/read/`, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
    setNotifications((items) => items.map((item) => item.id === id ? { ...item, is_read: true } : item));
  }

  return <main className="module-shell"><aside className="module-nav"><Link href="/dashboard" className="module-brand" aria-label="StaffPulse home"><BrandLogo tone="light" showWordmark subtitle="Attendance & timesheets" /></Link><Link href="/dashboard">Dashboard</Link><Link href="/employee/leaves">Leave requests</Link><Link className="active" href="/employee/notifications">Notifications</Link></aside><section className="module-content"><header className="module-header"><div><p className="eyebrow">Your updates</p><h1>Notifications</h1></div><Link href="/dashboard" className="module-back">← Dashboard</Link></header>{error && <div className="alert error"><b>Error</b><span>{error}</span></div>}<section className="panel notification-panel">{loading ? <div className="empty-state"><span className="spinner" /></div> : notifications.length === 0 ? <div className="empty-state"><span>🔔</span><b>You&apos;re all caught up</b><p>New attendance and approval updates appear here.</p></div> : notifications.map((item) => <button type="button" className={`notification-row ${item.is_read ? "read" : "unread"}`} key={item.id} onClick={() => markRead(item.id)}><span className="notification-icon">{item.is_read ? "✓" : "!"}</span><div><b>{item.title}</b><p>{item.message}</p><small>{new Date(item.created_at).toLocaleString()}</small></div>{!item.is_read && <i />}</button>)}</section></section></main>;
}
