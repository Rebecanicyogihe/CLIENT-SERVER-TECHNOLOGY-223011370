"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

interface Employee {
  id: number;
  full_name: string;
  email: string;
  department: string;
  role: string;
}

interface AttendanceRecord {
  id: number;
  employee: number;
  employee_name?: string;
  date: string;
  clock_in: string;
  clock_out: string | null;
  status: string;
  notes: string;
}

interface TimesheetEntry {
  id: number;
  employee: number;
  employee_name?: string;
  work_date: string;
  task_title: string;
  hours_worked: string | number;
  description: string;
  status: string;
}

export default function AttendanceTimesheetWorkspace({
  userEmail,
}: {
  userEmail?: string;
}) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | "">("");
  const [attendanceList, setAttendanceList] = useState<AttendanceRecord[]>([]);
  const [timesheets, setTimesheets] = useState<TimesheetEntry[]>([]);

  const hasInitializedEmployee = useRef(false);

  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [workDate, setWorkDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [taskTitle, setTaskTitle] = useState("");
  const [hoursWorked, setHoursWorked] = useState("8.0");
  const [description, setDescription] = useState("");

  const loadAllData = useCallback(async () => {
    try {
      const [empRes, attRes, tsRes] = await Promise.all([
        fetch(`${API_BASE}/employees/`, { cache: "no-store" }),
        fetch(`${API_BASE}/attendance/`, { cache: "no-store" }),
        fetch(`${API_BASE}/timesheets/`, { cache: "no-store" }),
      ]);

      if (empRes.ok) {
        const empData = await empRes.json();
        const list: Employee[] = Array.isArray(empData) ? empData : [];
        setEmployees(list);

        if (!hasInitializedEmployee.current && list.length > 0) {
          const matched =
            list.find(
              (e) =>
                (e.email || "").toLowerCase() === (userEmail || "").toLowerCase()
            ) || list[0];
          if (matched) {
            setSelectedEmployeeId(matched.id);
            hasInitializedEmployee.current = true;
          }
        }
      }

      if (attRes.ok) {
        const attData = await attRes.json();
        setAttendanceList(Array.isArray(attData) ? attData : []);
      }

      if (tsRes.ok) {
        const tsData = await tsRes.json();
        setTimesheets(Array.isArray(tsData) ? tsData : []);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      setFeedback(`Failed to load workspace data: ${message}`);
    }
  }, [userEmail]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const activeShift =
    selectedEmployeeId !== ""
      ? attendanceList.find(
          (rec) =>
            Number(rec.employee) === Number(selectedEmployeeId) && !rec.clock_out
        )
      : null;

  async function handleClockIn() {
    if (!selectedEmployeeId) {
      setFeedback("Select or create an employee record first.");
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`${API_BASE}/attendance/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employee: Number(selectedEmployeeId),
          clock_in: new Date().toISOString(),
          status: "present",
          notes: notes.trim(),
        }),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Failed to clock in");
      }
      setNotes("");
      setFeedback("Clocked in successfully.");
      await loadAllData();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      setFeedback(`Clock-in error: ${message}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleClockOut(recordId: number) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`${API_BASE}/attendance/${recordId}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clock_out: new Date().toISOString(),
        }),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Failed to clock out");
      }
      setFeedback("Clocked out successfully.");
      await loadAllData();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      setFeedback(`Clock-out error: ${message}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleTimesheetSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEmployeeId) {
      setFeedback("Select or create an employee record first.");
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`${API_BASE}/timesheets/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employee: Number(selectedEmployeeId),
          work_date: workDate,
          task_title: taskTitle.trim(),
          hours_worked: Number(hoursWorked),
          description: description.trim(),
          status: "submitted",
        }),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Failed to submit timesheet");
      }
      setTaskTitle("");
      setDescription("");
      setFeedback("Timesheet entry saved.");
      await loadAllData();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      setFeedback(`Timesheet error: ${message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8 mt-6">
      {feedback && (
        <div className="p-3 rounded border text-sm bg-gray-50">{feedback}</div>
      )}

      <section className="p-4 border rounded space-y-4">
        <h2 className="text-lg font-semibold">Attendance &amp; Shift Controls</h2>
        <div className="flex flex-wrap gap-3 items-center">
          <label className="text-sm font-medium">Employee:</label>
          <select
            className="border rounded px-2 py-1 text-sm"
            value={selectedEmployeeId}
            onChange={(e) => {
              const val = e.target.value;
              setSelectedEmployeeId(val === "" ? "" : Number(val));
            }}
          >
            <option value="">-- Select Employee --</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.full_name} ({emp.email})
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Shift notes (optional)"
            className="border rounded px-2 py-1 text-sm flex-1 min-w-[200px]"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          {!activeShift ? (
            <button
              type="button"
              disabled={busy}
              onClick={handleClockIn}
              className="px-4 py-1.5 rounded bg-black text-white text-sm disabled:opacity-50"
            >
              Clock In
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => handleClockOut(activeShift.id)}
              className="px-4 py-1.5 rounded bg-red-600 text-white text-sm disabled:opacity-50"
            >
              Clock Out
            </button>
          )}
        </div>
      </section>

      <section className="p-4 border rounded space-y-4">
        <h2 className="text-lg font-semibold">Submit Timesheet Entry</h2>
        <form
          onSubmit={handleTimesheetSubmit}
          className="grid grid-cols-1 md:grid-cols-4 gap-3"
        >
          <input
            type="date"
            required
            className="border rounded px-2 py-1 text-sm"
            value={workDate}
            onChange={(e) => setWorkDate(e.target.value)}
          />
          <input
            type="text"
            required
            placeholder="Task title"
            className="border rounded px-2 py-1 text-sm"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
          />
          <input
            type="number"
            step="0.25"
            min="0.25"
            max="24"
            required
            className="border rounded px-2 py-1 text-sm"
            value={hoursWorked}
            onChange={(e) => setHoursWorked(e.target.value)}
          />
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-1.5 rounded bg-black text-white text-sm disabled:opacity-50"
          >
            Save Timesheet
          </button>
          <input
            type="text"
            placeholder="Description / deliverables (optional)"
            className="border rounded px-2 py-1 text-sm md:col-span-4"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </form>
      </section>

      <section className="p-4 border rounded space-y-3">
        <h2 className="text-lg font-semibold">Attendance Log</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b">
                <th className="py-2 pr-4">Staff</th>
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Clock In</th>
                <th className="py-2 pr-4">Clock Out</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Notes</th>
              </tr>
            </thead>
            <tbody>
              {attendanceList.map((rec) => (
                <tr key={rec.id} className="border-b">
                  <td className="py-2 pr-4">
                    {rec.employee_name || rec.employee}
                  </td>
                  <td className="py-2 pr-4">{rec.date}</td>
                  <td className="py-2 pr-4">
                    {new Date(rec.clock_in).toLocaleString()}
                  </td>
                  <td className="py-2 pr-4">
                    {rec.clock_out
                      ? new Date(rec.clock_out).toLocaleString()
                      : "Active"}
                  </td>
                  <td className="py-2 pr-4">{rec.status}</td>
                  <td className="py-2">{rec.notes}</td>
                </tr>
              ))}
              {attendanceList.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-3 text-gray-500">
                    No attendance records yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="p-4 border rounded space-y-3">
        <h2 className="text-lg font-semibold">Timesheet Entries</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b">
                <th className="py-2 pr-4">Staff</th>
                <th className="py-2 pr-4">Work Date</th>
                <th className="py-2 pr-4">Task</th>
                <th className="py-2 pr-4">Hours</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {timesheets.map((ts) => (
                <tr key={ts.id} className="border-b">
                  <td className="py-2 pr-4">{ts.employee_name || ts.employee}</td>
                  <td className="py-2 pr-4">{ts.work_date}</td>
                  <td className="py-2 pr-4">{ts.task_title}</td>
                  <td className="py-2 pr-4">{ts.hours_worked}h</td>
                  <td className="py-2">{ts.status}</td>
                </tr>
              ))}
              {timesheets.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-3 text-gray-500">
                    No timesheet entries yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}