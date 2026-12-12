import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig, motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle, ArrowRight, ArrowUpRight, Bell, BriefcaseBusiness, Building2, CalendarDays,
  ChartNoAxesCombined, Check, ChevronDown, ChevronRight, ClipboardList, Clock,
  FileCheck2, LayoutDashboard, LogOut, MapPin, Menu, Plus, Search,
  Trophy, Users, X
} from 'lucide-react';
import './style.css';

const departments = ['Computer Science', 'Information Technology', 'Electronics', 'Electrical', 'Mechanical', 'Civil', 'Other'];
const studentNav = [
  ['Overview', LayoutDashboard], ['Placement Drives', BriefcaseBusiness], ['My Applications', ClipboardList],
  ['Aptitude Tests', FileCheck2], ['Interviews', CalendarDays], ['Results', Trophy]
];
const managerNav = [
  ['Overview', LayoutDashboard], ['Placement Drives', BriefcaseBusiness], ['Applications', ClipboardList],
  ['Interviews', CalendarDays], ['Results', Trophy]
];
const shortDate = (date) => new Date(date.length === 10 ? date + 'T00:00:00' : date).toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
const fullDate = (date) => new Date(date).toLocaleString([], {dateStyle:'medium', timeStyle:'short'});
const initials = (value) => value.trim().split(/\s+/).slice(0, 2).map(v => v[0].toUpperCase()).join('');
const today = new Date().toISOString().slice(0,10);

async function request(path, { token, data } = {}) {
  const response = await fetch('/api' + path, {
    method: data === undefined ? 'GET' : 'POST',
    headers: {...(token ? {Authorization: 'Bearer ' + token} : {}), ...(data === undefined ? {} : {'Content-Type':'application/json'})},
    body: data === undefined ? undefined : JSON.stringify(data)
  });
  const payload = await response.text();
  const parsed = payload && response.headers.get('content-type')?.includes('json') ? JSON.parse(payload) : null;
  if (!response.ok) {
    const error = new Error(parsed?.message || (response.status === 401 ? 'Please sign in again.' : 'Something went wrong. Please try again.'));
    error.status = response.status;
    throw error;
  }
  return parsed;
}

function Brand({ variant = 'dark', compact = false }) {
  return (
    <div className={`brand ${variant === 'light' ? 'brand-light' : ''}`}>
      <div className="brand-row">
        <span className="brand-wordmark">CampusPath</span>
        <span className="brand-dot" aria-hidden="true" />
      </div>
      {!compact && <span className="brand-tag">PLACEMENT CELL</span>}
    </div>
  );
}

const authIndexRows = [
  ['01 / ELIGIBILITY', 'Automated CGPA & branch filtering'],
  ['02 / SCREENING', 'Timed online aptitude evaluation'],
  ['03 / SCHEDULING', 'Direct interview slots & selection logs'],
];

function Auth({ onSession, demoEnabled, initialError }) {
  const [register, setRegister] = useState(false);
  const [role, setRole] = useState('STUDENT');
  const [error, setError] = useState(initialError || '');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.target));
    if (register) data.role = role;
    if (register && role === 'STUDENT') {
      data.cgpa = Number(data.cgpa);
      data.graduationYear = Number(data.graduationYear);
    }
    await run(register ? '/auth/register' : '/auth/login', data);
  }

  async function run(path, data) {
    setBusy(true);
    setError('');
    try {
      onSession(await request(path, { data }));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function switchMode(nextRegister) {
    setRegister(nextRegister);
    setError('');
  }

  return (
    <main className="auth-layout">
      <aside className="auth-left">
        <Brand />
        <div className="auth-editorial">
          <span className="auth-kicker">TRAINING &amp; PLACEMENT CELL</span>
          <h1>Campus recruitment, structured.</h1>
          <p>
            Institutional recruitment administration for students, employers, and placement officers—covering eligibility verification, MCQ screening, and interview scheduling.
          </p>
        </div>
        <div className="auth-index" aria-label="System capabilities">
          {authIndexRows.map(([code, desc]) => (
            <div className="auth-index-row" key={code}>
              <span className="auth-index-code">{code}</span>
              <span className="auth-index-desc">{desc}</span>
            </div>
          ))}
        </div>
      </aside>

      <section className="auth-right">
        <motion.div
          className="auth-panel"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="segmented-toggle" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={!register}
              className={`segmented-button ${!register ? 'active' : ''}`}
              onClick={() => switchMode(false)}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={register}
              className={`segmented-button ${register ? 'active' : ''}`}
              onClick={() => switchMode(true)}
            >
              Create account
            </button>
          </div>

          <div className="auth-panel-header">
            <h2>{register ? 'Create account' : 'Sign in to portal'}</h2>
            <p>
              {register
                ? 'Register as a student candidate or recruiting employer.'
                : 'Enter your institutional or employer credentials.'}
            </p>
          </div>

          <form onSubmit={submit} className="form">
            {register && (
              <>
                <Field label="Account type">
                  <select value={role} onChange={(e) => setRole(e.target.value)}>
                    <option value="STUDENT">Student</option>
                    <option value="COMPANY">Company</option>
                  </select>
                </Field>
                <Field label="Full name">
                  <input name="name" required autoComplete="name" />
                </Field>
              </>
            )}

            <Field label="Email address">
              <input type="email" name="email" required autoComplete="email" />
            </Field>
            <Field label="Password">
              <input
                type="password"
                name="password"
                required
                minLength={register ? 8 : undefined}
                autoComplete={register ? 'new-password' : 'current-password'}
              />
            </Field>

            {register &&
              (role === 'STUDENT' ? (
                <>
                  <Field label="Department">
                    <Department />
                  </Field>
                  <div className="form-grid">
                    <Field label="CGPA">
                      <input name="cgpa" type="number" min="0" max="10" step=".01" required />
                    </Field>
                    <Field label="Graduation year">
                      <input name="graduationYear" type="number" min="2000" max="2100" required />
                    </Field>
                  </div>
                </>
              ) : (
                <Field label="Company name">
                  <input name="company" required />
                </Field>
              ))}

            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}

            <button className="button primary" disabled={busy}>
              {register ? 'Create account' : 'Sign in'} <ArrowRight size={16} />
            </button>
          </form>

          {demoEnabled && (
            <div className="auth-footer">
              <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted-light)' }}>
                DEMO ACCESS
              </span>
              <button
                type="button"
                className="text-button"
                disabled={busy}
                onClick={() => run('/auth/demo', {})}
              >
                Load demo session <ArrowUpRight size={14} />
              </button>
            </div>
          )}
        </motion.div>
      </section>
    </main>
  );
}

function Field({label,children}) { return <label className="field"><span>{label}</span>{children}</label>; }
function Department({all}) { return <select name="department">{(all ? ['All departments', ...departments] : departments).map(d=><option key={d}>{d}</option>)}</select>; }

function Logo({ company }) {
  return (
    <div className="company-logo" aria-label={company}>
      {initials(company)}
    </div>
  );
}

function Badge({ children, tone = 'neutral' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

function JobCard({ job, application, student, open }) {
  const statusTone = application ? 'neutral' : student ? (job.eligible ? 'scheduled' : 'muted') : 'neutral';
  const statusLabel = application
    ? 'Applied'
    : student
    ? job.eligible
      ? (
        <>
          <Check size={12} /> Eligible
        </>
      )
      : 'Ineligible'
    : job.type;

  return (
    <article className="job-card">
      <div className="job-top">
        <Logo company={job.company} />
        <Badge tone={statusTone}>{statusLabel}</Badge>
      </div>
      <div className="job-copy">
        <span className="job-company">{job.company}</span>
        <h3>{job.title}</h3>
      </div>
      <div className="job-meta">
        <span>
          <MapPin size={14} /> {job.location}
        </span>
        <span>
          <BriefcaseBusiness size={14} /> {job.type}
        </span>
        <span className="mono">CGPA &ge; {job.minCgpa}</span>
      </div>
      <div className="job-foot">
        <span className="job-deadline">
          <Clock size={14} /> Closes {shortDate(job.deadline)}
        </span>
        <button type="button" className="text-button" onClick={() => open({ type: 'job', job })}>
          View drive <ArrowUpRight size={15} />
        </button>
      </div>
    </article>
  );
}

function Empty({ title, children }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <ClipboardList size={19} />
      </div>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
    </div>
  );
}

function Stats({ items }) {
  return (
    <div className="metric-strip">
      {items.map(({ code, label, value, detail }) => (
        <article className="metric-cell" key={label}>
          <div className="metric-head">
            <span>{label}</span>
            <span className="metric-code">{code}</span>
          </div>
          <strong className="metric-value">{value}</strong>
          <small className="metric-detail">{detail}</small>
        </article>
      ))}
    </div>
  );
}

function Overview({ data, go, open, applicationFor }) {
  const { user, jobs, applications, students, companies, placed } = data;
  const student = user.role === 'STUDENT';
  const admin = user.role === 'ADMIN';
  const canPost = admin || (user.role === 'COMPANY' && user.approved);
  const interviews = applications.filter((a) => a.status === 'Interview scheduled');
  const scheduled = interviews
    .filter((a) => new Date(a.interviewAt) >= new Date())
    .sort((a, b) => a.interviewAt.localeCompare(b.interviewAt));
  const active = jobs.filter((j) => j.deadline >= today);
  const currentPeriod = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const roleHeader = student ? 'Student Candidate' : admin ? 'Placement Administrator' : user.company;
  const roleTag = student ? 'STUDENT' : admin ? 'ADMINISTRATOR' : 'EMPLOYER';

  const statItems = [
    {
      code: '01',
      label: 'Active Drives',
      value: active.length,
      detail: student ? `${active.filter((j) => j.eligible).length} eligible for profile` : 'Open for applications',
    },
    {
      code: '02',
      label: student ? 'My Applications' : 'Applications',
      value: applications.length,
      detail: student ? 'Submitted across drives' : 'Total candidate entries',
    },
    {
      code: '03',
      label: 'Upcoming Interviews',
      value: scheduled.length,
      detail: scheduled.length
        ? 'Next: ' + fullDate(scheduled[0].interviewAt).split(',').slice(0, 2).join(',')
        : 'No interviews scheduled',
    },
    {
      code: '04',
      label: student ? 'Offers Received' : 'Students Placed',
      value: student ? applications.filter((a) => a.status === 'Selected').length : placed,
      detail:
        admin && students.length
          ? `${Math.round((100 * placed) / students.length)}% placement rate`
          : 'Published selections',
    },
  ];

  return (
    <>
      <section className="cycle-header">
        <div>
          <div className="cycle-eyebrow">
            <i aria-hidden="true" />
            <span>{roleTag}</span>
            <span>/</span>
            <span>{currentPeriod}</span>
          </div>
          <h1>{roleHeader}</h1>
          <p>
            {student
              ? 'Review eligible recruitment drives, submit aptitude tests, and track interview schedules.'
              : 'Administer campus recruitment drives, candidate evaluations, and selection logs.'}
          </p>
        </div>
        {canPost ? (
          <button type="button" className="button primary" onClick={() => open({ type: 'post' })}>
            <Plus size={16} /> Post Drive
          </button>
        ) : student ? (
          <button type="button" className="button primary" onClick={() => go('Placement Drives', 'Eligible')}>
            Browse Eligible Drives <ArrowRight size={16} />
          </button>
        ) : (
          <button type="button" className="button primary" onClick={() => go('Placement Drives')}>
            View Placement Drives <ArrowRight size={16} />
          </button>
        )}
      </section>

      {user.role === 'COMPANY' && !user.approved && (
        <div className="notice" role="status">
          <Clock size={17} />
          <span>Company registration is pending administrator approval before posting drives.</span>
        </div>
      )}

      <Stats items={statItems} />

      <div className="section-header">
        <div>
          <h2>Active Drives</h2>
          <p>{student ? 'Current campus postings and eligibility status.' : 'Open campus recruitment postings.'}</p>
        </div>
        <button type="button" className="button subtle" onClick={() => go('Placement Drives')}>
          View all drives <ChevronRight size={15} />
        </button>
      </div>

      {active.length ? (
        <div className="job-grid">
          {active.slice(0, 3).map((job) => (
            <JobCard key={job._id} job={job} student={student} application={applicationFor(job)} open={open} />
          ))}
        </div>
      ) : (
        <Empty title="No active drives">New placement drives will appear here.</Empty>
      )}

      <div className="operational-grid">
        <section className="panel">
          <div className="panel-title">
            <h2>{admin ? 'Pending Approvals' : 'Recent Applications'}</h2>
            <button
              type="button"
              className="text-button"
              onClick={() => go(admin ? 'Companies' : student ? 'My Applications' : 'Applications')}
            >
              View all <ChevronRight size={14} />
            </button>
          </div>
          {admin ? (
            companies.filter((c) => !c.approved).length ? (
              companies
                .filter((c) => !c.approved)
                .slice(0, 4)
                .map((c) => (
                  <div className="mini-row" key={c._id}>
                    <Logo company={c.company} />
                    <div className="mini-row-body">
                      <strong>{c.company}</strong>
                      <small>{c.email}</small>
                    </div>
                    <Badge tone="neutral">Pending</Badge>
                  </div>
                ))
            ) : (
              <Empty title="No pending approvals" />
            )
          ) : applications.length ? (
            [...applications]
              .sort((a, b) => b.created.localeCompare(a.created))
              .slice(0, 4)
              .map((a) => (
                <div className="mini-row" key={a._id}>
                  <Logo company={a.company} />
                  <div className="mini-row-body">
                    <strong>{a.title}</strong>
                    <small>{student ? a.company : `${a.company} · ${a.studentName}`}</small>
                  </div>
                  <Status app={a} />
                </div>
              ))
          ) : (
            <Empty title="No applications recorded" />
          )}
        </section>

        <section className="panel">
          <div className="panel-title">
            <h2>Upcoming Interviews</h2>
            <button type="button" className="text-button" onClick={() => go('Interviews')}>
              View schedule <ChevronRight size={14} />
            </button>
          </div>
          {scheduled.length ? (
            scheduled.slice(0, 4).map((a) => (
              <div className="mini-row" key={a._id}>
                <div className="date-tile">
                  <CalendarDays size={17} />
                </div>
                <div className="mini-row-body">
                  <strong>
                    {a.company} · {student ? a.title : a.studentName}
                  </strong>
                  <small>
                    {fullDate(a.interviewAt)} · {a.venue}
                  </small>
                </div>
              </div>
            ))
          ) : (
            <Empty title="No upcoming interviews" />
          )}
        </section>
      </div>
    </>
  );
}

function Status({ app }) {
  const tone =
    {
      Selected: 'selected',
      'Interview scheduled': 'scheduled',
      'Test completed': 'completed',
      'Not selected': 'muted',
    }[app.status] || 'neutral';
  return <Badge tone={tone}>{app.status}</Badge>;
}

function PageTitle({ title, description, eyebrow, children }) {
  return (
    <header className="page-title">
      <div>
        {eyebrow && (
          <div className="cycle-eyebrow">
            <i aria-hidden="true" />
            <span>{eyebrow}</span>
          </div>
        )}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </header>
  );
}

function Content({ page, data, go, open, action, token, searchFocusNonce, initialDriveFilter }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(initialDriveFilter || 'All drives');
  const searchRef = useRef(null);

  useEffect(() => {
    if (initialDriveFilter) setFilter(initialDriveFilter);
  }, [initialDriveFilter]);

  useEffect(() => {
    if (page === 'Placement Drives' && searchFocusNonce > 0) {
      const id = requestAnimationFrame(() => searchRef.current?.focus());
      return () => cancelAnimationFrame(id);
    }
  }, [page, searchFocusNonce]);

  const { user, jobs, applications, companies, students, placed } = data;
  const student = user.role === 'STUDENT';
  const applicationFor = (job) => applications.find((a) => a.job === job._id && a.student === user._id);

  if (page === 'Overview') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        <Overview {...{ data, go, open, applicationFor }} />
      </motion.div>
    );
  }

  if (page === 'Placement Drives') {
    const visible = jobs.filter(
      (j) =>
        [j.title, j.company, j.location].some((s) => s.toLowerCase().includes(query.toLowerCase())) &&
        (filter === 'All drives' || (filter === 'Open' && j.deadline >= today) || (filter === 'Eligible' && j.eligible))
    );
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        <PageTitle
          eyebrow="RECRUITMENT DIRECTORY"
          title={page}
          description="Browse active campus drives, review CGPA cutoffs, and verify department eligibility."
        >
          {!student && (user.role === 'ADMIN' || user.approved) && (
            <button type="button" className="button primary" onClick={() => open({ type: 'post' })}>
              <Plus size={16} /> Post Drive
            </button>
          )}
        </PageTitle>
        <div className="filters">
          <label className="search">
            <Search size={17} />
            <input
              ref={searchRef}
              placeholder="Search by role, company, or location"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select aria-label="Filter drives" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option>All drives</option>
            <option>Open</option>
            {student && <option>Eligible</option>}
          </select>
        </div>
        {visible.length ? (
          <div className="job-grid">
            {visible.map((job) => (
              <JobCard key={job._id} {...{ job, student, open }} application={applicationFor(job)} />
            ))}
          </div>
        ) : (
          <Empty title="No drives match criteria">Adjust the search query or filter selection.</Empty>
        )}
      </motion.div>
    );
  }

  if (page === 'Companies') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        <PageTitle
          eyebrow="EMPLOYER REGISTRY"
          title={page}
          description="Verify and approve employer accounts registered for campus placement."
        />
        {companies.length ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Representative</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {companies.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Logo company={c.company} />
                        <strong>{c.company}</strong>
                      </div>
                    </td>
                    <td>{c.name}</td>
                    <td className="mono">{c.email}</td>
                    <td>
                      <Badge tone={c.approved ? 'completed' : 'neutral'}>
                        {c.approved ? 'Approved' : 'Pending'}
                      </Badge>
                    </td>
                    <td>
                      {!c.approved ? (
                        <button
                          type="button"
                          className="button subtle"
                          onClick={() => action('/companies/' + c._id + '/approve', {}, 'Company approved.')}
                        >
                          Approve
                        </button>
                      ) : (
                        <span className="mono" style={{ fontSize: '11.5px', color: 'var(--text-muted-light)' }}>
                          Verified
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No companies registered" />
        )}
      </motion.div>
    );
  }

  if (page === 'Statistics') {
    const rate = students.length ? Math.round((100 * placed) / students.length) : 0;
    const groups = [...new Set(students.map((s) => s.department))];
    const selected = new Set(applications.filter((a) => a.status === 'Selected').map((a) => a.student));
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        <PageTitle
          eyebrow="CYCLE ANALYTICS"
          title="Placement Statistics"
          description="Department-level placement counts and unique student selection rates."
        />
        <Stats
          items={[
            { code: '01', label: 'Registered Students', value: students.length, detail: 'Across departments' },
            { code: '02', label: 'Students Placed', value: placed, detail: 'Unique students selected' },
            { code: '03', label: 'Placement Rate', value: `${rate}%`, detail: 'Share of registered batch' },
            {
              code: '04',
              label: 'Approved Employers',
              value: companies.filter((c) => c.approved).length,
              detail: 'Active recruiting companies',
            },
          ]}
        />
        <section className="panel department-panel">
          <div className="panel-title">
            <h2>Placement by Department</h2>
            <span className="mono" style={{ fontSize: '11.5px', color: 'var(--text-muted-light)' }}>
              {groups.length} DEPARTMENTS
            </span>
          </div>
          {groups.length ? (
            groups.map((department) => {
              const group = students.filter((s) => s.department === department);
              const count = group.filter((s) => selected.has(s._id)).length;
              const pct = group.length ? Math.round((100 * count) / group.length) : 0;
              return (
                <div className="bar-row" key={department}>
                  <div className="bar-row-head">
                    <strong>{department}</strong>
                    <span>
                      {count} / {group.length} placed ({pct}%)
                    </span>
                  </div>
                  <div className="progress-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })
          ) : (
            <Empty title="No registered students" />
          )}
        </section>
      </motion.div>
    );
  }

  const tests = page === 'Aptitude Tests';
  const interviews = page === 'Interviews';
  const results = page === 'Results';
  const visible = [...applications]
    .filter((a) =>
      tests
        ? jobs.find((j) => j._id === a.job)?.hasTest
        : interviews
        ? Boolean(a.interviewAt)
        : results
        ? ['Selected', 'Not selected'].includes(a.status)
        : true
    )
    .sort((a, b) => (interviews ? a.interviewAt.localeCompare(b.interviewAt) : b.created.localeCompare(a.created)));

  const description = tests
    ? 'Complete timed online aptitude screenings for applied drives.'
    : interviews
    ? 'Scheduled interview slots, timestamps, and venues.'
    : results
    ? 'Published final selection outcomes.'
    : student
    ? 'Track application status, test scores, and scheduled interviews.'
    : 'Review applicant records, assign interview slots, and record final decisions.';

  const eyebrow = tests
    ? 'SCREENING LOG'
    : interviews
    ? 'INTERVIEW SCHEDULE'
    : results
    ? 'SELECTION OUTCOMES'
    : 'APPLICATION LEDGER';

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <PageTitle eyebrow={eyebrow} title={page} description={description} />
      {visible.length ? (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Role &amp; Employer</th>
                {!student && <th>Candidate</th>}
                <th>Evaluation / Schedule</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((a) => {
                const job = jobs.find((j) => j._id === a.job);
                const path = '/applications/' + a._id;
                const canStartTest = student && job?.hasTest && a.status === 'Applied';
                const canManage = !student && !results && !['Selected', 'Not selected'].includes(a.status);
                const canSchedule =
                  a.status === 'Test completed' ||
                  a.status === 'Interview scheduled' ||
                  (a.status === 'Applied' && !job?.hasTest);

                return (
                  <tr key={a._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Logo company={a.company} />
                        <div className="table-cell-stack">
                          <strong>{a.title}</strong>
                          <small>{a.company}</small>
                        </div>
                      </div>
                    </td>
                    {!student && (
                      <td>
                        <strong>{a.studentName}</strong>
                      </td>
                    )}
                    <td>
                      <div className="table-cell-stack">
                        {a.interviewAt ? (
                          <>
                            <strong>{fullDate(a.interviewAt)}</strong>
                            <small>{a.venue}</small>
                          </>
                        ) : a.score !== undefined ? (
                          <>
                            <strong className="mono">
                              Score {a.score}/{a.total}
                            </strong>
                            <small>Aptitude assessment</small>
                          </>
                        ) : (
                          <small>{job?.hasTest ? 'Aptitude test pending' : 'Direct screening'}</small>
                        )}
                      </div>
                    </td>
                    <td>
                      <Status app={a} />
                    </td>
                    <td>
                      {canStartTest ? (
                        <button
                          type="button"
                          className="button subtle"
                          onClick={async () => {
                            try {
                              open({ type: 'test', app: a, questions: await request(path + '/test', { token }) });
                            } catch (e) {
                              open({ type: 'message', title: 'Aptitude test', message: e.message });
                            }
                          }}
                        >
                          Start test <ArrowRight size={15} />
                        </button>
                      ) : canManage ? (
                        <div className="row-buttons">
                          {canSchedule && (
                            <button
                              type="button"
                              className="button subtle"
                              onClick={() => open({ type: 'interview', app: a })}
                            >
                              {a.interviewAt ? 'Reschedule' : 'Schedule'}
                            </button>
                          )}
                          <button
                            type="button"
                            className="button subtle"
                            onClick={() => open({ type: 'result', app: a })}
                          >
                            Publish result
                          </button>
                        </div>
                      ) : (
                        <span className="mono" style={{ fontSize: '11.5px', color: 'var(--text-muted-light)' }}>
                          —
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          title={
            tests
              ? 'No aptitude tests assigned'
              : interviews
              ? 'No interviews scheduled'
              : results
              ? 'No results published'
              : 'No applications recorded'
          }
        >
          {student && !interviews && !results && (
            <button type="button" className="text-button" onClick={() => go('Placement Drives')}>
              Browse placement drives <ArrowRight size={15} />
            </button>
          )}
        </Empty>
      )}
    </motion.div>
  );
}

const blankQuestion = () => ({ prompt: '', options: ['', '', '', ''], correct: 0 });

function Modal({ modal, close, data, action }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [questions, setQuestions] = useState([]);
  const { type, job, app } = modal;
  const student = data.user.role === 'STUDENT';
  const alreadyApplied = job && data.applications.some((a) => a.job === job._id && a.student === data.user._id);
  const titles = {
    job: job?.title,
    post: 'Post a placement drive',
    test: 'Aptitude Test',
    interview: 'Schedule an interview',
    result: 'Publish placement result',
    message: modal.title,
  };

  useEffect(() => {
    const handle = (e) => {
      if (e.key === 'Escape' && !busy) close();
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [close, busy]);

  async function save(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.target));
    const path = app && '/applications/' + app._id;
    setBusy(true);
    setError('');
    try {
      if (type === 'job') await action('/jobs/' + job._id + '/apply', {}, 'Application submitted.', true);
      if (type === 'post')
        await action('/jobs', { ...fields, minCgpa: Number(fields.minCgpa), questions }, 'Drive published.', true);
      if (type === 'test') {
        const result = await action(
          path + '/test',
          { answers: modal.questions.map((_, i) => Number(fields['q' + i])) },
          null,
          true
        );
        setError('');
        setBusy(false);
        modal.showScore(result);
        return;
      }
      if (type === 'interview')
        await action(
          path + '/interview',
          { ...fields, interviewAt: new Date(fields.interviewAt).toISOString() },
          'Interview scheduled.',
          true
        );
      if (type === 'result') await action(path + '/result', fields, 'Placement result published.', true);
      close();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function changeQuestion(index, update) {
    setQuestions((items) => items.map((q, i) => (i === index ? { ...q, ...update } : q)));
  }

  let interviewLocal = '';
  if (app?.interviewAt) {
    const date = new Date(app.interviewAt);
    interviewLocal = new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }

  const showSubmit = type !== 'job' || (student && job.eligible && !alreadyApplied);
  const submitLabel = {
    job: 'Apply for this drive',
    post: 'Publish drive',
    test: 'Submit answers',
    interview: 'Save schedule',
    result: 'Publish result',
  }[type];

  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) close();
      }}
    >
      <motion.section
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 12 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        <header className="dialog-header">
          <h2 id="modal-title">{titles[type]}</h2>
          <button type="button" className="icon-button" aria-label="Close dialog" onClick={close} disabled={busy}>
            <X size={20} />
          </button>
        </header>

        {type === 'message' ? (
          <>
            <div className="dialog-body">
              <p>{modal.message}</p>
            </div>
            <footer className="dialog-footer">
              <button type="button" className="button primary" onClick={close}>
                Done
              </button>
            </footer>
          </>
        ) : (
          <form className="dialog-form" onSubmit={save}>
            <div className="dialog-body">
              {type === 'job' && (
                <>
                  <div className="modal-company">
                    <Logo company={job.company} />
                    <div>
                      <strong style={{ display: 'block', fontSize: '15px' }}>{job.company}</strong>
                      <span className="mono" style={{ fontSize: '11.5px', color: 'var(--text-muted-light)' }}>
                        {job.type}
                      </span>
                    </div>
                    {student && (
                      <div style={{ marginLeft: 'auto' }}>
                        <Badge tone={alreadyApplied ? 'neutral' : job.eligible ? 'scheduled' : 'muted'}>
                          {alreadyApplied ? 'Applied' : job.eligible ? 'Eligible' : 'Ineligible'}
                        </Badge>
                      </div>
                    )}
                  </div>
                  <p>{job.description}</p>
                  <dl className="details">
                    <div>
                      <dt>Location</dt>
                      <dd>{job.location}</dd>
                    </div>
                    <div>
                      <dt>Department</dt>
                      <dd>{job.department}</dd>
                    </div>
                    <div>
                      <dt>Minimum CGPA</dt>
                      <dd className="mono">{job.minCgpa}</dd>
                    </div>
                    <div>
                      <dt>Apply by</dt>
                      <dd className="mono">{shortDate(job.deadline)}</dd>
                    </div>
                    <div>
                      <dt>Aptitude test</dt>
                      <dd>{job.hasTest ? 'Required' : 'Not required'}</dd>
                    </div>
                  </dl>
                </>
              )}

              {type === 'post' && (
                <>
                  {data.user.role === 'ADMIN' && (
                    <Field label="Company">
                      <input name="company" required />
                    </Field>
                  )}
                  <Field label="Role title">
                    <input name="title" required />
                  </Field>
                  <div className="form-grid">
                    <Field label="Location">
                      <input name="location" required />
                    </Field>
                    <Field label="Employment type">
                      <select name="type">
                        <option>Full-time</option>
                        <option>Internship</option>
                        <option>Part-time</option>
                      </select>
                    </Field>
                  </div>
                  <Field label="Description">
                    <textarea name="description" required />
                  </Field>
                  <div className="form-grid">
                    <Field label="Deadline">
                      <input type="date" name="deadline" min={today} required />
                    </Field>
                    <Field label="Minimum CGPA">
                      <input type="number" name="minCgpa" min="0" max="10" step=".01" required />
                    </Field>
                  </div>
                  <Field label="Eligible department">
                    <Department all />
                  </Field>
                  <div className="question-heading">
                    <h3>Aptitude test ({questions.length})</h3>
                    <button
                      type="button"
                      className="button subtle"
                      disabled={questions.length >= 50}
                      onClick={() => setQuestions([...questions, blankQuestion()])}
                    >
                      <Plus size={15} /> Add question
                    </button>
                  </div>
                  {questions.map((q, i) => (
                    <fieldset key={i}>
                      <legend>Question {i + 1}</legend>
                      <div className="question-card-head">
                        <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted-light)' }}>
                          MCQ ITEM #{i + 1}
                        </span>
                        <button
                          type="button"
                          className="text-button"
                          onClick={() => setQuestions(questions.filter((_, n) => n !== i))}
                        >
                          Remove question
                        </button>
                      </div>
                      <Field label="Prompt">
                        <input
                          required
                          value={q.prompt}
                          onChange={(e) => changeQuestion(i, { prompt: e.target.value })}
                        />
                      </Field>
                      {q.options.map((choice, n) => (
                        <Field key={n} label={'Option ' + (n + 1)}>
                          <input
                            required
                            value={choice}
                            onChange={(e) =>
                              changeQuestion(i, {
                                options: q.options.map((v, k) => (k === n ? e.target.value : v)),
                              })
                            }
                          />
                        </Field>
                      ))}
                      <Field label="Correct option">
                        <select
                          value={q.correct}
                          onChange={(e) => changeQuestion(i, { correct: Number(e.target.value) })}
                        >
                          {q.options.map((_, n) => (
                            <option key={n} value={n}>
                              Option {n + 1}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </fieldset>
                  ))}
                </>
              )}

              {type === 'test' && (
                <>
                  <p className="mono" style={{ fontSize: '12px' }}>
                    {app.company} · {app.title}
                  </p>
                  {modal.questions.map((q, i) => (
                    <fieldset key={i}>
                      <legend>
                        {i + 1}. {q.prompt}
                      </legend>
                      {q.options.map((option, n) => (
                        <label className="radio-option" key={n}>
                          <input type="radio" required name={'q' + i} value={n} />
                          <span>{option}</span>
                        </label>
                      ))}
                    </fieldset>
                  ))}
                </>
              )}

              {type === 'interview' && (
                <>
                  <p className="mono" style={{ fontSize: '12px' }}>
                    {app.studentName} · {app.title}
                  </p>
                  <Field label="Date and time (local)">
                    <input name="interviewAt" type="datetime-local" defaultValue={interviewLocal} required />
                  </Field>
                  <Field label="Venue or meeting link">
                    <input name="venue" defaultValue={app.venue} required />
                  </Field>
                </>
              )}

              {type === 'result' && (
                <>
                  <p className="mono" style={{ fontSize: '12px' }}>
                    {app.studentName} · {app.title}
                  </p>
                  <Field label="Decision">
                    <select name="result">
                      {app.status === 'Interview scheduled' && <option>Selected</option>}
                      <option>Not selected</option>
                    </select>
                  </Field>
                </>
              )}

              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
            </div>

            <footer className="dialog-footer">
              <button type="button" className="button subtle" onClick={close} disabled={busy}>
                Cancel
              </button>
              {showSubmit && (
                <button type="submit" className="button primary" disabled={busy}>
                  {submitLabel} <ArrowRight size={16} />
                </button>
              )}
            </footer>
          </form>
        )}
      </motion.section>
    </motion.div>
  );
}

function Dashboard({ session, logout }) {
  const [page, setPage] = useState('Overview');
  const [driveFilter, setDriveFilter] = useState('All drives');
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [modal, setModal] = useState(null);
  const [drawer, setDrawer] = useState(false);
  const [account, setAccount] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [searchFocusNonce, setSearchFocusNonce] = useState(0);
  const topActionsRef = useRef(null);

  const { token, user } = session;
  const student = user.role === 'STUDENT';
  const admin = user.role === 'ADMIN';
  const roleLabel = student ? 'Student' : admin ? 'Administrator' : 'Company';
  const roleUpper = roleLabel.toUpperCase();

  async function refresh() {
    try {
      setData(await request('/dashboard', { token }));
    } catch (e) {
      if (e.status === 401) logout();
      else throw e;
    }
  }

  function loadDashboard() {
    setLoadError('');
    refresh().catch((e) => setLoadError(e.message));
  }

  useEffect(loadDashboard, [token]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4500);
    return () => clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        jumpToDrivesSearch();
      } else if (e.key === 'Escape') {
        setDrawer(false);
        setAccount(false);
        setNotifications(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    function handlePointerDown(e) {
      if (topActionsRef.current && !topActionsRef.current.contains(e.target)) {
        setAccount(false);
        setNotifications(false);
      }
    }
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  async function action(path, body, message, propagate) {
    try {
      const result = await request(path, { token, data: body });
      await refresh();
      if (message) setFeedback({ text: message });
      return result;
    } catch (e) {
      if (e.status === 401) logout();
      if (propagate) throw e;
      setFeedback({ text: e.message, error: true });
    }
  }

  function go(next, nextFilter) {
    setDriveFilter(nextFilter || 'All drives');
    setPage(next);
    setDrawer(false);
    setAccount(false);
    setNotifications(false);
    window.scrollTo(0, 0);
  }

  function jumpToDrivesSearch() {
    setDriveFilter('All drives');
    setPage('Placement Drives');
    setDrawer(false);
    setAccount(false);
    setNotifications(false);
    setSearchFocusNonce((n) => n + 1);
  }

  const nav = student
    ? studentNav
    : admin
    ? [...managerNav, ['Companies', Building2], ['Statistics', ChartNoAxesCombined]]
    : managerNav;
  const updates =
    data?.applications.filter((a) => ['Interview scheduled', 'Selected', 'Not selected'].includes(a.status)) || [];
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || '');

  return (
    <div className="shell">
      {drawer && (
        <button
          type="button"
          className="drawer-overlay"
          aria-label="Close navigation menu"
          onClick={() => setDrawer(false)}
        />
      )}

      <aside className={`sidebar ${drawer ? 'visible' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-header">
          <button type="button" className="brand-button" aria-label="CampusPath overview" onClick={() => go('Overview')}>
            <Brand />
          </button>
          <button
            type="button"
            className="icon-button drawer-close"
            aria-label="Close menu"
            onClick={() => setDrawer(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>
        <nav aria-label="Workspace">
          {nav.map(([label, Icon]) => (
            <button
              type="button"
              key={label}
              className={page === label ? 'nav-button active' : 'nav-button'}
              aria-current={page === label ? 'page' : undefined}
              onClick={() => go(label)}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <span className="sidebar-user-avatar">{initials(user.name)}</span>
            <div className="sidebar-user-meta">
              <strong>{user.name}</strong>
              <small>{roleLabel}</small>
            </div>
          </div>
          <button type="button" className="nav-button signout" onClick={logout}>
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-button mobile-menu"
              aria-label="Open navigation menu"
              aria-expanded={drawer}
              onClick={() => setDrawer(true)}
            >
              <Menu size={20} />
            </button>
            <button
              type="button"
              className="brand-button mobile-brand"
              aria-label="CampusPath overview"
              onClick={() => go('Overview')}
            >
              <Brand variant="light" compact />
            </button>
            <div className="breadcrumb" aria-label="Breadcrumb">
              <span>{roleUpper}</span>
              <span aria-hidden="true">/</span>
              <strong>{page.toUpperCase()}</strong>
            </div>
          </div>

          <div className="top-actions" ref={topActionsRef}>
            <button
              type="button"
              className="cmd-trigger"
              onClick={jumpToDrivesSearch}
              aria-label="Quick search placement drives"
            >
              <Search size={15} />
              <span>Search drives</span>
              <kbd className="cmd-kbd">{isMac ? '⌘K' : 'Ctrl+K'}</kbd>
            </button>

            <button
              type="button"
              className="icon-button mobile-search-btn"
              aria-label="Search placement drives"
              onClick={jumpToDrivesSearch}
            >
              <Search size={19} />
            </button>

            <div className="popover-root">
              <button
                type="button"
                className="icon-button"
                aria-label="Notifications"
                aria-expanded={notifications}
                onClick={() => {
                  setNotifications(!notifications);
                  setAccount(false);
                }}
              >
                <Bell size={19} />
                {updates.length > 0 && <span className="bell-dot" aria-hidden="true" />}
              </button>
              {notifications && (
                <div className="popover" role="region" aria-label="Placement updates">
                  <span className="popover-title">Placement updates</span>
                  {updates.length ? (
                    updates.slice(0, 5).map((a) => (
                      <button
                        type="button"
                        className="popover-action"
                        key={a._id}
                        onClick={() => go(a.status === 'Interview scheduled' ? 'Interviews' : 'Results')}
                      >
                        <span>{a.company}</span>
                        <span className="mono" style={{ fontSize: '11px' }}>{a.status}</span>
                      </button>
                    ))
                  ) : (
                    <p>No interview or result updates.</p>
                  )}
                </div>
              )}
            </div>

            <div className="top-divider" />

            <div className="popover-root">
              <button
                type="button"
                className="profile-button"
                aria-label="Account menu"
                aria-expanded={account}
                onClick={() => {
                  setAccount(!account);
                  setNotifications(false);
                }}
              >
                <span className="avatar">{initials(user.name)}</span>
                <span className="profile-name">
                  <strong>{user.name}</strong>
                  <small>{roleLabel}</small>
                </span>
                <ChevronDown size={15} />
              </button>
              {account && (
                <div className="popover" role="region" aria-label="Account details">
                  <span className="popover-title">{roleLabel} account</span>
                  <strong style={{ display: 'block', fontSize: '14px' }}>{user.name}</strong>
                  <p>{user.email}</p>
                  {student && (
                    <p className="mono" style={{ fontSize: '11.5px' }}>
                      {user.department} · CGPA {user.cgpa}
                    </p>
                  )}
                  <button type="button" className="popover-action" onClick={logout}>
                    <span>Sign out</span>
                    <LogOut size={15} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="main-content">
          {data ? (
            <Content
              key={page}
              {...{ page, data, go, token, action, searchFocusNonce }}
              initialDriveFilter={driveFilter}
              open={setModal}
            />
          ) : (
            <Empty title={loadError ? 'Could not load dashboard' : 'Loading dashboard'}>
              {loadError && (
                <button type="button" className="text-button" onClick={loadDashboard}>
                  Retry
                </button>
              )}
            </Empty>
          )}
          <footer className="workspace-footer">
            <div className="workspace-footer-inner">
              <span>CampusPath · Training &amp; Placement Cell</span>
              <span>{new Date().getFullYear()} Academic Cycle</span>
            </div>
          </footer>
        </main>
      </div>

      <AnimatePresence>
        {feedback && (
          <motion.div
            role="status"
            className={`toast ${feedback.error ? 'toast-error' : ''}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            {feedback.error ? <AlertCircle size={17} /> : <Check size={17} />}
            <span>{feedback.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {modal && data && (
          <Modal
            key={modal.type}
            modal={{
              ...modal,
              showScore: (r) =>
                setModal({
                  type: 'message',
                  title: 'Assessment submitted',
                  message: 'Score recorded: ' + r.score + ' out of ' + r.total + '.',
                }),
            }}
            close={() => setModal(null)}
            {...{ data, action }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function App() {
  const [session, setSession] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('campus-session'));
    } catch {
      return null;
    }
  });
  const [ready, setReady] = useState(Boolean(session));
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [error, setError] = useState('');

  function save(value) {
    sessionStorage.setItem('campus-session', JSON.stringify(value));
    setSession(value);
  }

  function logout() {
    sessionStorage.removeItem('campus-session');
    sessionStorage.setItem('campus-signed-out', '1');
    setSession(null);
  }

  useEffect(() => {
    async function enter() {
      try {
        const options = await request('/auth/options');
        setDemoEnabled(options.demoEnabled);
        if (options.demoEnabled && !session && !sessionStorage.getItem('campus-signed-out')) {
          save(await request('/auth/demo', { data: {} }));
        }
      } catch (e) {
        setError(e.message);
      } finally {
        setReady(true);
      }
    }
    enter();
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      {!ready ? (
        <div className="loading">
          <Brand variant="light" />
          <p>Loading placement portal…</p>
        </div>
      ) : session ? (
        <Dashboard {...{ session, logout }} />
      ) : (
        <Auth onSession={save} initialError={error} demoEnabled={demoEnabled} />
      )}
    </MotionConfig>
  );
}

createRoot(document.getElementById('root')).render(<App />);
