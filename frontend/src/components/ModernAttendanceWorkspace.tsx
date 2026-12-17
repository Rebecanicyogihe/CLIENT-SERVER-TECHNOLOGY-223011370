"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import BrandLogo from "./BrandLogo";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

interface Employee { id: number; name?: string; full_name: string; email: string; department: string; role: string }
interface Punch { id: number; employee: number; employee_name?: string; date: string; clock_in: string; clock_out: string | null; status: string; notes: string; hours_worked: string | null; is_overtime: boolean }
interface Timesheet { id: number; employee: number; employee_name?: string; work_date: string; task_title: string; hours_worked: string | number; description: string; status: string }

export default function ModernAttendanceWorkspace({ token, email }: { token: string; email: string }) {
  const router = useRouter();
  const [profileOpen, setProfileOpen] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [punches, setPunches] = useState<Punch[]>([]);
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(new Date());
  const [activePunch, setActivePunch] = useState<Punch | null>(null);
  const [notes, setNotes] = useState("");
  const [task, setTask] = useState("");
  const [hours, setHours] = useState("8");
  const [workDate, setWorkDate] = useState(new Date().toISOString().slice(0, 10));

  const headers = useMemo(() => ({
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  }), [token]);

  const readList = (payload: unknown): never[] => {
    if (Array.isArray(payload)) return payload as never[];
    if (payload && typeof payload === "object" && "results" in payload) {
      const results = (payload as { results?: unknown }).results;
      return Array.isArray(results) ? results as never[] : [];
    }
    return [];
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const responses = await Promise.all([
        fetch(`${API_BASE}/employees/`, { headers }),
        fetch(`${API_BASE}/attendance/`, { headers }),
        fetch(`${API_BASE}/timesheets/`, { headers }),
      ]);
      const failed = responses.find((response) => !response.ok);
      if (failed) {
        const detail = await failed.json().catch(() => null);
        const raw = typeof detail === "string" ? detail : detail?.detail;
        const message = typeof raw === "string" && raw
          ? raw
          : detail
            ? JSON.stringify(detail)
            : `The Django API returned ${failed.status}.`;
        throw new Error(`${message} (status ${failed.status})`);
      }
      const [employeesPayload, punchesPayload, timesheetsPayload] = await Promise.all(responses.map((response) => response.json()));
      const employeeList = readList(employeesPayload) as Employee[];
      const punchList = readList(punchesPayload) as Punch[];
      const timesheetList = readList(timesheetsPayload) as Timesheet[];
      setEmployees(employeeList);
      setPunches(punchList);
      setTimesheets(timesheetList);
      const me = employeeList.find((employee) => employee.email.toLowerCase() === email.toLowerCase());
      setActivePunch(punchList.find((punch) => punch.employee === me?.id && !punch.clock_out) || null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load workspace.");
    } finally {
      setLoading(false);
    }
  }, [email, headers]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const elapsed = useMemo(() => {
    if (!activePunch) return "00:00:00";
    const seconds = Math.max(0, Math.floor((now.getTime() - new Date(activePunch.clock_in).getTime()) / 1000));
    const h = Math.floor(seconds / 3600).toString().padStart(2, "0");
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${h}:${m}:${s}`;
  }, [activePunch, now]);

  async function clockAction() {
    setBusy(true); setError(null); setMessage(null);
    try {
      const url = activePunch
        ? `${API_BASE}/attendance/${activePunch.id}/clock-out/`
        : `${API_BASE}/attendance/clock-in/`;
      const response = await fetch(url, {
        method: "POST",
        headers,
        body: activePunch ? undefined : JSON.stringify({ notes }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || payload.clock_out?.[0] || "Clock action failed.");
      setMessage(activePunch ? "Shift completed and hours calculated." : "You are clocked in.");
      setNotes("");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Clock action failed.");
    } finally { setBusy(false); }
  }

  async function submitTimesheet(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError(null); setMessage(null);
    try {
      const me = employees.find((employee) => employee.email.toLowerCase() === email.toLowerCase());
      if (!me) throw new Error("No employee profile is linked to this account.");
      const response = await fetch(`${API_BASE}/timesheets/`, {
        method: "POST", headers,
        body: JSON.stringify({ employee: me.id, work_date: workDate, task_title: task, hours_worked: Number(hours), description: "" }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || "Timesheet could not be submitted.");
      setTask(""); setHours("8"); setMessage("Timesheet entry submitted."); await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Timesheet submission failed.");
    } finally { setBusy(false); }
  }

  const me = employees.find((employee) => employee.email.toLowerCase() === email.toLowerCase());

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <BrandLogo showWordmark tone="light" subtitle="Attendance & timesheets" />
        </div>
        <nav className="sidebar-nav" aria-label="Primary">
          <a className="nav-item active" href="#"><span>◫</span>Overview</a>
          <Link className="nav-item" href="/employee/attendance"><span>◷</span>Attendance</Link>
          <Link className="nav-item" href="/employee/timesheets"><span>▤</span>Timesheets</Link>
          <Link className="nav-item" href="/employee/leaves"><span>◌</span>Leave requests</Link>
          <Link className="nav-item" href="/employee/notifications"><span>🔔</span>Notifications</Link>
          <Link className="nav-item" href="/employee/profile"><span>◎</span>My profile</Link>
          {me?.role === "HR" && <><Link className="nav-item" href="/hr/staff"><span>◎</span>Manage staff</Link><Link className="nav-item" href="/hr/leaves"><span>✓</span>Leave approvals</Link><Link className="nav-item" href="/hr/reports"><span>↗</span>Reports</Link></>}
        </nav>
        <div className="sidebar-profile"><div className="avatar">{me?.full_name?.[0] || email[0]?.toUpperCase()}</div><div><b>{me?.full_name || "Staff member"}</b><small>{me?.role || "employee"}</small></div><button type="button" className="sidebar-signout" onClick={signOut} aria-label="Sign out">↗</button></div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">{me?.role === "HR" ? "Human Resources workspace" : "Employee workspace"} · Staff attendance</p>
            <h1>{me?.role === "HR" ? `Good ${now.getHours() < 12 ? "morning" : now.getHours() < 18 ? "afternoon" : "evening"}, ${me.full_name.split(" ")[0]}` : `Good ${now.getHours() < 12 ? "morning" : now.getHours() < 18 ? "afternoon" : "evening"}`}</h1>
          </div>
          <div className="account-menu">
            <button className="profile-pill" type="button" onClick={() => setProfileOpen((open) => !open)} aria-expanded={profileOpen}>
              <span className="avatar small">{me?.full_name?.[0] || email[0]?.toUpperCase()}</span>
              <span className="profile-pill-text"><b>{me?.full_name || "Staff member"}</b><small>{me?.role || "employee"}</small></span>
              <span>⌄</span>
            </button>
            {profileOpen && (
              <div className="profile-dropdown">
                <div className="profile-dropdown-head">
                  <span className="avatar">{me?.full_name?.[0] || email[0]?.toUpperCase()}</span>
                  <div>
                    <b>{me?.full_name || "Staff member"}</b>
                    <small>{email}</small>
                  </div>
                </div>
                <Link href="/employee/profile" className="profile-action">My profile</Link>
                <button type="button" className="profile-action signout" onClick={signOut}>Sign out</button>
              </div>
            )}
          </div>
        </header>

        {loading ? <div className="state-card"><span className="spinner" /><b>Loading workspace</b><p>Fetching attendance and timesheet records…</p></div> : (
          <>
            {error && <div className="alert error"><b>Something went wrong</b><span>{error}</span></div>}
            {message && <div className="alert success"><b>Done</b><span>{message}</span></div>}

            <section className="hero-grid">
              <div className={`clock-card ${activePunch ? "active" : ""}`}>
                <svg className="clock-illustration" viewBox="0 0 220 180" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <circle cx="164" cy="42" r="86" fill="rgba(255,255,255,0.10)" />
                  <circle cx="72" cy="142" r="66" fill="rgba(255,255,255,0.07)" />
                  <rect x="102" y="18" width="92" height="112" rx="18" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.25)" />
                  <rect x="118" y="9" width="60" height="18" rx="8" fill="rgba(255,255,255,0.25)" />
                  <rect x="121" y="54" width="54" height="7" rx="3.5" fill="rgba(255,255,255,0.28)" />
                  <rect x="121" y="72" width="38" height="7" rx="3.5" fill="rgba(255,255,255,0.20)" />
                  <circle cx="151" cy="103" r="15" stroke="rgba(255,255,255,0.75)" strokeWidth="2.5" />
                  <path d="M151 95v8l5 3" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                  <rect x="22" y="79" width="76" height="58" rx="12" fill="rgba(255,255,255,0.10)" stroke="rgba(255,255,255,0.18)" />
                  <path d="M36 96h34M36 108h22" stroke="rgba(255,255,255,0.35)" strokeWidth="4" strokeLinecap="round" />
                  <circle cx="82" cy="126" r="9" fill="rgba(255,255,255,0.32)" />
                </svg>
                <div className="clock-heading"><div><p>Current shift</p><h2>{activePunch ? "You're on the clock" : "Ready to start?"}</h2></div><span className="live-pill"><i />LIVE</span></div>
                <div className="timer">{elapsed}</div>
                <div className="clock-meta"><span>{activePunch ? `Started ${new Date(activePunch.clock_in).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "No active shift"}</span><span>{now.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}</span></div>
                <div className="clock-controls">
                  <input value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add shift notes (optional)" disabled={busy || !!activePunch} />
                  <button className={activePunch ? "clock-out" : "clock-in"} onClick={clockAction} disabled={busy}>{busy ? "Please wait…" : activePunch ? "Clock Out" : "Clock In"}</button>
                </div>
              </div>

              <div className="summary-card">
                <div className="summary-title"><p>Today&apos;s summary</p><span>•••</span></div>
                <div className="metric"><span className="metric-icon purple">H</span><div><small>Hours worked</small><b>{punches.reduce((sum, punch) => sum + (punch.hours_worked ? Number(punch.hours_worked) : 0), 0).toFixed(2)}h</b></div></div>
                <div className="metric"><span className="metric-icon blue">T</span><div><small>Timesheets</small><b>{timesheets.length}</b></div></div>
                <div className="metric"><span className="metric-icon amber">!</span><div><small>Overtime shifts</small><b>{punches.filter((punch) => punch.is_overtime).length}</b></div></div>
              </div>
            </section>

            <section className="content-grid">
              <div className="panel timesheet-form">
                <div className="panel-heading"><div><p>Quick entry</p><h2>Submit timesheet</h2></div><span className="panel-icon">＋</span></div>
                <form onSubmit={submitTimesheet}>
                  <label>Task name<input required value={task} onChange={(event) => setTask(event.target.value)} placeholder="What did you work on?" /></label>
                  <div className="form-row"><label>Date<input type="date" required value={workDate} onChange={(event) => setWorkDate(event.target.value)} /></label><label>Hours<input type="number" min="0.25" max="24" step="0.25" required value={hours} onChange={(event) => setHours(event.target.value)} /></label></div>
                  <button className="primary-button" type="submit" disabled={busy}>Submit entry</button>
                </form>
              </div>

              <div className="panel" id="punches">
                <div className="panel-heading"><div><p>Recent activity</p><h2>Attendance</h2></div><span className="count-badge">{punches.length}</span></div>
                {punches.length === 0 ? <div className="empty-state"><svg className="empty-illustration" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="12" y="16" width="72" height="66" rx="14" fill="#EFEFFD" stroke="#DDE0F8"/><rect x="26" y="10" width="44" height="14" rx="7" fill="#C9CBF7"/><circle cx="48" cy="52" r="20" fill="#fff" stroke="#8A8CF6" strokeWidth="2.5"/><path d="M48 41v12l8 5" stroke="#6264D2" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M24 72h48" stroke="#DADFF0" strokeWidth="3" strokeLinecap="round"/></svg><b>No punches yet</b><p>Your shifts will appear here.</p></div> : <div className="record-list">{punches.slice(0, 5).map((punch) => <Link href={`/attendance/${punch.id}`} className="record-row" key={punch.id}><div className="record-icon">◷</div><div><b>{punch.clock_out ? "Completed shift" : "Active shift"}</b><small>{new Date(punch.clock_in).toLocaleString()}</small></div><span className={punch.is_overtime ? "tag overtime" : "tag"}>{punch.hours_worked ? `${punch.hours_worked}h` : "Live"}</span></Link>)}</div>}
              </div>

              <div className="panel" id="timesheets">
                <div className="panel-heading"><div><p>Your entries</p><h2>Timesheets</h2></div><span className="count-badge">{timesheets.length}</span></div>
                {timesheets.length === 0 ? <div className="empty-state"><svg className="empty-illustration" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="18" y="12" width="60" height="72" rx="12" fill="#FFF" stroke="#DDE0F8" strokeWidth="2"/><rect x="28" y="24" width="40" height="6" rx="3" fill="#C9CBF7"/><rect x="28" y="38" width="32" height="6" rx="3" fill="#E2E4F8"/><rect x="28" y="52" width="40" height="6" rx="3" fill="#E2E4F8"/><circle cx="68" cy="68" r="14" fill="#EFEFFD" stroke="#8A8CF6" strokeWidth="2"/><path d="M62 68l4 4 8-9" stroke="#6264D2" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg><b>No timesheets yet</b><p>Create your first entry above.</p></div> : <div className="record-list">{timesheets.slice(0, 5).map((sheet) => <div className="record-row" key={sheet.id}><div className="record-icon">▤</div><div><b>{sheet.task_title}</b><small>{sheet.work_date} · {sheet.hours_worked}h</small></div><span className={`status-${sheet.status}`}>{sheet.status}</span></div>)}</div>}
              </div>
            </section>

            {me?.role === "HR" && <section className="panel team-panel" id="team"><div className="panel-heading"><div><p>Directory</p><h2>Team</h2></div><span className="count-badge">{employees.length}</span></div><div className="team-grid">{employees.map((employee) => <Link href={`/employees/${employee.id}`} className="team-card" key={employee.id}><div className="avatar">{employee.full_name[0]}</div><div><b>{employee.full_name}</b><small>{employee.department} · {employee.role}</small></div></Link>)}</div></section>}
          </>
        )}
      </section>
    </main>
  );
}
