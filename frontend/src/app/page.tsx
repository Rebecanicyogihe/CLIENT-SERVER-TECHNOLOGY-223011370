"use client";

import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="landing-page">
      <nav className="landing-nav">
        <Link href="/" className="landing-logo">
          <span className="brand-mark">
            <span>SA</span>
          </span>
          <b>Staff Attendance</b>
        </Link>
        <div className="landing-links">
          <a href="#features">Features</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </div>
        <Link href="/login" className="landing-signin">
          Sign in
        </Link>
      </nav>

      <section className="landing-hero">
        <div className="landing-copy">
          <p className="landing-kicker">Workforce operations, simplified</p>
          <h1>
            Track attendance.
            <br />
            <span>Power better work.</span>
          </h1>
          <p>
            One secure platform for employee attendance, timesheets, leave requests
            and HR operations.
          </p>
          <div className="landing-actions">
            <Link href="/login" className="landing-primary">
              Get started <span>→</span>
            </Link>
            <a href="#features" className="landing-secondary">
              Explore features
            </a>
          </div>
          <div className="landing-trust">
            <div>
              <b>2</b>
              <small>Role-based portals</small>
            </div>
            <div>
              <b>24/7</b>
              <small>Digital access</small>
            </div>
            <div>
              <b>100%</b>
              <small>Secure & auditable</small>
            </div>
          </div>
        </div>
        <div className="landing-visual">
          <div className="landing-window">
            <div className="window-top">
              <i />
              <i />
              <i />
            </div>
            <div className="window-body">
              <aside>
                <div className="window-logo">SA</div>
                <span />
                <span />
                <span />
                <span />
              </aside>
              <div className="window-content">
                <div className="window-greeting">
                  <div>
                    <small>Employee workspace</small>
                    <b>Good morning</b>
                  </div>
                  <div className="window-avatar">AM</div>
                </div>
                <div className="window-clock">
                  <small>Current shift</small>
                  <strong>04:32:18</strong>
                  <button>Clock out</button>
                </div>
                <div className="window-grid">
                  <div />
                  <div />
                  <div />
                </div>
              </div>
            </div>
            <div className="floating-card">
              <span>✓</span>
              <div>
                <b>Shift completed</b>
                <small>Hours calculated</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-features" id="features">
        <p className="landing-kicker">Everything in one place</p>
        <h2>Built for employees and HR teams</h2>
        <div className="feature-grid">
          <article>
            <span>◷</span>
            <h3>Digital attendance</h3>
            <p>
              Clock in, clock out and monitor working hours with server-side
              validation.
            </p>
          </article>
          <article>
            <span>▤</span>
            <h3>Timesheets</h3>
            <p>
              Submit daily work, track hours and receive clear approval feedback.
            </p>
          </article>
          <article>
            <span>◎</span>
            <h3>Employee management</h3>
            <p>
              Maintain staff records, departments, roles and account status.
            </p>
          </article>
          <article>
            <span>◌</span>
            <h3>Leave management</h3>
            <p>
              Create leave requests and approve or reject them from the HR portal.
            </p>
          </article>
          <article>
            <span>↗</span>
            <h3>Reports</h3>
            <p>
              Review attendance, overtime and weekly hours with real dashboard
              data.
            </p>
          </article>
          <article>
            <span>🔔</span>
            <h3>Notifications</h3>
            <p>
              Stay informed about submissions, approvals, rejections and
              reminders.
            </p>
          </article>
        </div>
      </section>

      <section className="landing-about" id="about">
        <div>
          <p className="landing-kicker">About the system</p>
          <h2>Clearer workforce records. Better operational decisions.</h2>
        </div>
        <p>
          Staff Attendance and Timesheet System combines attendance, timesheets,
          leave and reporting in a professional role-based workspace designed for
          modern teams.
        </p>
      </section>

      <footer className="landing-footer" id="contact">
        <div>
          <div className="landing-logo">
            <span className="brand-mark">
              <span>SA</span>
            </span>
            <b>Staff Attendance</b>
          </div>
          <p>Smart attendance and timesheet management.</p>
        </div>
        <div>
          <small>Contact</small>
          <p>support@staffattendance.local</p>
        </div>
        <div>
          <small>Access</small>
          <Link href="/login">Sign in to your account</Link>
        </div>
      </footer>
    </main>
  );
}