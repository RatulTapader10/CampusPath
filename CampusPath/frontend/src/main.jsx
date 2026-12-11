import React, {useEffect, useState} from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowRight, ArrowUpRight, Bell, BriefcaseBusiness, Building2, CalendarDays,
  ChartNoAxesCombined, Check, ChevronDown, ChevronRight, CircleHelp, ClipboardList, Clock, Compass,
  FileCheck2, GraduationCap, LayoutDashboard, LogOut, MapPin, Menu, Plus, Search, Sparkles, Target,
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

function Brand() {
  return <div className="brand"><div className="brand-mark"><Compass size={25}/></div><div>Campus<span>Path</span><small>PLACEMENT PORTAL</small></div></div>;
}

function Auth({onSession, demoEnabled, initialError}) {
  const [register,setRegister] = useState(false);
  const [role,setRole] = useState('STUDENT');
  const [error,setError] = useState(initialError || '');
  const [busy,setBusy] = useState(false);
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
  async function run(path,data) {
    setBusy(true);
    setError('');
    try { onSession(await request(path,{data})); }
    catch(e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <main className="auth-layout">
    <aside className="auth-art"><Brand/><div className="auth-copy"><GraduationCap size={44}/><h1>Find your first<br/>career opportunity.</h1><p>Discover campus drives, prepare for assessments, and follow your progress from application to offer.</p></div></aside>
    <section className="auth-main"><div className="auth-card"><h2>{register ? 'Create your account' : 'Welcome back'}</h2><p>{register ? 'Join your campus placement portal.' : 'Sign in to CampusPath to continue.'}</p>
      <form onSubmit={submit} className="form">
        {register && <><Field label="Account type"><select value={role} onChange={e=>setRole(e.target.value)}><option value="STUDENT">Student</option><option value="COMPANY">Company</option></select></Field><Field label="Full name"><input name="name" required autoComplete="name"/></Field></>}
        <Field label="Email address"><input type="email" name="email" required autoComplete="email"/></Field>
        <Field label="Password"><input type="password" name="password" required minLength={register ? 8 : undefined} autoComplete={register ? 'new-password' : 'current-password'}/></Field>
        {register && (role === 'STUDENT' ? <>
          <Field label="Department"><Department/></Field>
          <div className="form-grid"><Field label="CGPA"><input name="cgpa" type="number" min="0" max="10" step=".01" required/></Field><Field label="Graduation year"><input name="graduationYear" type="number" min="2000" max="2100" required/></Field></div>
        </> : <Field label="Company name"><input name="company" required/></Field>)}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button primary" disabled={busy}>{register ? 'Create account' : 'Sign in'} <ArrowRight size={17}/></button>
      </form>
      <div className="auth-links"><button className="text-button" onClick={()=>{setRegister(!register);setError('');}}>{register ? 'Already registered? Sign in' : 'New here? Create an account'}</button>
      {demoEnabled && <button className="text-button" disabled={busy} onClick={()=>run('/auth/demo',{})}>Explore student demo</button>}</div>
    </div></section>
  </main>;
}

function Field({label,children}) { return <label className="field"><span>{label}</span>{children}</label>; }
function Department({all}) { return <select name="department">{(all ? ['All departments', ...departments] : departments).map(d=><option key={d}>{d}</option>)}</select>; }

function Logo({company}) {
  const key = company.toLowerCase();
  if (key === 'google') return <div className="company-logo google" aria-label={company}><b>G</b></div>;
  if (key === 'microsoft') return <div className="company-logo microsoft" aria-label={company}><span><i/><i/><i/><i/></span></div>;
  if (key === 'amazon') return <div className="company-logo amazon" aria-label={company}><b>a</b></div>;
  return <div className="company-logo generic" aria-label={company}>{initials(company)}</div>;
}

function Badge({children, tone='neutral'}) { return <span className={'badge '+tone}>{children}</span>; }

function JobCard({job, application, student, open}) {
  return <article className="job-card">
    <div className="job-top"><Logo company={job.company}/><Badge tone={application || job.eligible ? 'green' : 'neutral'}>{application ? 'Applied' : student ? (job.eligible ? <><Check size={12}/> Eligible</> : 'Ineligible') : job.type}</Badge></div>
    <div className="job-copy"><span>{job.company}</span><h3>{job.title}</h3></div>
    <div className="job-meta"><span><MapPin size={15}/>{job.location}</span><span><BriefcaseBusiness size={15}/>{job.type}</span></div>
    <div className="job-foot"><span><Clock size={15}/> Closes {shortDate(job.deadline)}</span><button className="text-button" onClick={()=>open({type:'job',job})}>View drive <ArrowUpRight size={15}/></button></div>
  </article>;
}

function Empty({title,children}) {
  return <div className="empty"><div><ClipboardList size={22}/></div><h3>{title}</h3>{children && <p>{children}</p>}</div>;
}

function Stats({items}) {
  return <div className="stats">{items.map(({label,value,detail,icon:Icon,tone})=><article className="stat" key={label}>
    <div className={'stat-icon '+tone}><Icon size={20}/></div><span>{label}</span><strong>{value}</strong><small>{detail}</small>
  </article>)}</div>;
}

function Overview({data, go, open, applicationFor}) {
  const {user,jobs,applications,students,companies,placed} = data;
  const student = user.role === 'STUDENT';
  const admin = user.role === 'ADMIN';
  const interviews = applications.filter(a=>a.status==='Interview scheduled');
  const scheduled = interviews.filter(a=>new Date(a.interviewAt) >= new Date()).sort((a,b)=>a.interviewAt.localeCompare(b.interviewAt));
  const active = jobs.filter(j=>j.deadline>=today);
  const statItems = [
    {label:'Active Drives', value:active.length, detail:student ? active.filter(j=>j.eligible).length + ' match your profile' : 'Open for applications', icon:BriefcaseBusiness, tone:'orange'},
    {label:student ? 'My Applications' : 'Applications', value:applications.length, detail:student ? 'Across all drives' : 'Across placement drives', icon:ClipboardList,tone:'blue'},
    {label:'Upcoming Interviews',value:scheduled.length,detail:scheduled.length ? 'Next on '+fullDate(scheduled[0].interviewAt).split(',').slice(0,2).join(',') : 'No upcoming interviews',icon:CalendarDays,tone:'purple'},
    {label:student ? 'Offers Received' : 'Students Placed',value:student ? applications.filter(a=>a.status==='Selected').length : placed,detail:admin && students.length ? Math.round(100*placed/students.length)+'% placement rate' : 'Published selections',icon:Trophy,tone:'green'},
  ];
  return <>
    <section className="hero">
      <div className="hero-rings"><i/><i/><i/></div><div className="hero-icon"><GraduationCap size={45} strokeWidth={1.45}/></div><Sparkles className="hero-spark" size={23}/><Plus className="hero-plus" size={20}/>
      <div className="hero-content">
        <div className="hero-label"><span/> {student ? 'STUDENT DASHBOARD' : admin ? 'ADMIN DASHBOARD' : 'COMPANY DASHBOARD'}</div>
        <h1>{student ? <>Welcome back, <em>{user.name.split(' ')[0]}.</em></> : admin ? <>Placement <em>overview.</em></> : <>Welcome, <em>{user.company}.</em></>}</h1>
        <p>{student ? 'Track your applications and discover your next campus opportunity.' : 'Manage campus drives, applicants, and placement outcomes from one place.'}</p>
        <button className="button primary" onClick={()=>go('Placement Drives')}>{student ? 'Explore drives' : 'View placement drives'} <ArrowRight size={16}/></button>
      </div>
    </section>
    {user.role === 'COMPANY' && !user.approved && <div className="notice"><Clock size={18}/> Your company registration is awaiting administrator approval.</div>}
    <div className="section-title summary-title"><h2>Placement overview</h2><span><CalendarDays size={15}/>{new Date().toLocaleDateString('en-US',{month:'long',year:'numeric'})}</span></div>
    <Stats items={statItems}/>
    <div className="section-title drive-title"><div><h2>{student ? 'Open placement drives' : 'Placement drives'}</h2><p>{student ? 'Explore roles and check your eligibility.' : 'Review current campus opportunities.'}</p></div><button className="button subtle" onClick={()=>go('Placement Drives')}>View all drives <ChevronRight size={16}/></button></div>
    {active.length ? <div className="job-grid">{active.slice(0,3).map(job=><JobCard key={job._id} job={job} student={student} application={applicationFor(job)} open={open}/>)}</div> : <Empty title="No active drives">New opportunities will appear here.</Empty>}
    <div className="overview-bottom">
      <section className="panel"><div className="panel-title"><h2>{admin ? 'Company approvals' : 'Recent applications'}</h2><button className="text-button" onClick={()=>go(admin ? 'Companies' : student ? 'My Applications' : 'Applications')}>View all <ChevronRight size={14}/></button></div>
        {admin ? (companies.filter(c=>!c.approved).length ? companies.filter(c=>!c.approved).slice(0,3).map(c=><div className="mini-row" key={c._id}><Logo company={c.company}/><div><strong>{c.company}</strong><small>{c.email}</small></div><Badge tone="orange">Pending</Badge></div>) : <Empty title="No pending companies"/>)
          : (applications.length ? [...applications].sort((a,b)=>b.created.localeCompare(a.created)).slice(0,3).map(a=><div className="mini-row" key={a._id}><Logo company={a.company}/><div><strong>{a.title}</strong><small>{a.company}</small></div><Status app={a}/></div>) : <Empty title="No applications yet"/>)}
      </section>
      <section className="panel"><div className="panel-title"><h2>Upcoming interviews</h2><button className="text-button" onClick={()=>go('Interviews')}>View schedule <ChevronRight size={14}/></button></div>
        {scheduled.length ? scheduled.slice(0,3).map(a=><div className="mini-row" key={a._id}><div className="date-tile"><CalendarDays size={19}/></div><div><strong>{a.company} · {student ? a.title : a.studentName}</strong><small>{fullDate(a.interviewAt)}</small></div></div>) : <Empty title="No upcoming interviews"/>}
      </section>
    </div>
  </>;
}

function Status({app}) {
  const tone = {'Selected':'green','Not selected':'orange','Interview scheduled':'purple','Test completed':'blue'}[app.status];
  return <Badge tone={tone}>{app.status}</Badge>;
}

function PageTitle({title,description,children}) {
  return <header className="page-title"><div><h1>{title}</h1><p>{description}</p></div>{children}</header>;
}

function Content({page,data,go,open,action,token}) {
  const [query,setQuery] = useState('');
  const [filter,setFilter] = useState('All drives');
  const {user,jobs,applications,companies,students,placed} = data;
  const student = user.role==='STUDENT';
  const applicationFor = job => applications.find(a=>a.job===job._id && a.student===user._id);
  if (page==='Overview') return <Overview {...{data,go,open,applicationFor}}/>;
  if (page==='Placement Drives') {
    const visible = jobs.filter(j=>[j.title,j.company,j.location].some(s=>s.toLowerCase().includes(query.toLowerCase())) &&
      (filter==='All drives' || (filter==='Open' && j.deadline>=today) || (filter==='Eligible' && j.eligible)));
    return <><PageTitle title={page} description="Browse campus hiring opportunities and review drive requirements.">
      {!student && (user.role==='ADMIN'||user.approved) && <button className="button primary" onClick={()=>open({type:'post'})}><Plus size={17}/> Post a drive</button>}
    </PageTitle><div className="filters"><label className="search"><Search size={17}/><input placeholder="Search by role, company, or location" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <select aria-label="Filter drives" value={filter} onChange={e=>setFilter(e.target.value)}><option>All drives</option><option>Open</option>{student&&<option>Eligible</option>}</select></div>
      {visible.length ? <div className="job-grid">{visible.map(job=><JobCard key={job._id} {...{job,student,open}} application={applicationFor(job)}/>)}</div> : <Empty title="No drives found">Try a different search or filter.</Empty>}</>;
  }
  if (page==='Companies') return <><PageTitle title={page} description="Review and approve employers registered for campus placement."/>
    <div className="record-list">{companies.length ? companies.map(c=><article className="record" key={c._id}><Logo company={c.company}/><div className="record-main"><h3>{c.company}</h3><p>{c.name} · {c.email}</p></div>
      <Badge tone={c.approved?'green':'orange'}>{c.approved?'Approved':'Pending approval'}</Badge>
      {!c.approved&&<button className="button subtle" onClick={()=>action('/companies/'+c._id+'/approve',{},'Company approved.')}>Approve</button>}</article>) : <Empty title="No companies registered"/>}</div></>;
  if (page==='Statistics') {
    const rate = students.length ? Math.round(100*placed/students.length) : 0;
    const groups = [...new Set(students.map(s=>s.department))];
    const selected = new Set(applications.filter(a=>a.status==='Selected').map(a=>a.student));
    return <><PageTitle title="Placement Statistics" description="Track unique students placed across campus drives."/>
      <Stats items={[
        {label:'Registered Students',value:students.length,detail:'Across departments',icon:Users,tone:'blue'},
        {label:'Students Placed',value:placed,detail:'Unique students selected',icon:Trophy,tone:'green'},
        {label:'Placement Rate',value:rate+'%',detail:'Share of registered students',icon:Target,tone:'orange'},
        {label:'Participating Companies',value:companies.filter(c=>c.approved).length,detail:'Approved employers',icon:Building2,tone:'purple'}
      ]}/><section className="panel department-panel"><h2>Placement by department</h2>{groups.length ? groups.map(department=>{
        const group = students.filter(s=>s.department===department);
        const count = group.filter(s=>selected.has(s._id)).length;
        return <div className="bar-row" key={department}><div><strong>{department}</strong><span>{count} of {group.length} placed</span></div><progress max={group.length} value={count}/></div>;
      }) : <Empty title="No registered students"/>}</section></>;
  }
  const tests = page==='Aptitude Tests';
  const interviews = page==='Interviews';
  const results = page==='Results';
  const visible = [...applications].filter(a=>tests ? jobs.find(j=>j._id===a.job)?.hasTest
    : interviews ? Boolean(a.interviewAt) : results ? ['Selected','Not selected'].includes(a.status) : true)
    .sort((a,b)=>interviews ? a.interviewAt.localeCompare(b.interviewAt) : b.created.localeCompare(a.created));
  const description = tests ? 'Take assessments for the drives you have applied to.' : interviews ? 'Review interview dates, times, and venues.'
    : results ? 'View published placement decisions.' : student ? 'Follow your progress across campus placement drives.' : 'Review applicants, schedule interviews, and publish decisions.';
  return <><PageTitle title={page} description={description}/>
    <div className="record-list">{visible.length ? visible.map(a=>{
      const job = jobs.find(j=>j._id===a.job);
      const path = '/applications/'+a._id;
      return <article className="record" key={a._id}><Logo company={a.company}/><div className="record-main"><h3>{a.title}</h3><p>{a.company}{!student && ' · '+a.studentName}</p>
        {a.interviewAt && <small><CalendarDays size={14}/> {fullDate(a.interviewAt)} · {a.venue}</small>}
        {a.score!==undefined && <small><FileCheck2 size={14}/> Aptitude score {a.score}/{a.total}</small>}</div><Status app={a}/>
        {student && job?.hasTest && a.status==='Applied' && <button className="button subtle" onClick={async ()=>{
          try {open({type:'test',app:a,questions:await request(path+'/test',{token})});}
          catch(e) {open({type:'message',title:'Aptitude test',message:e.message});}
        }}>Start test <ArrowRight size={15}/></button>}
        {!student && !results && !['Selected','Not selected'].includes(a.status) && <div className="row-buttons">
          {(a.status==='Test completed'||a.status==='Interview scheduled'||(a.status==='Applied'&&!job?.hasTest)) && <button className="button subtle" onClick={()=>open({type:'interview',app:a})}>{a.interviewAt?'Reschedule':'Schedule'}</button>}
          <button className="button subtle" onClick={()=>open({type:'result',app:a})}>Publish result</button>
        </div>}
      </article>;
    }) : <Empty title={tests ? 'No aptitude tests yet' : interviews ? 'No interviews scheduled' : results ? 'No results published' : 'No applications yet'}>
      {student && !interviews && !results && <button className="text-button" onClick={()=>go('Placement Drives')}>Explore placement drives <ArrowRight size={15}/></button>}
    </Empty>}</div></>;
}

const blankQuestion = () => ({prompt:'',options:['','','',''],correct:0});
function Modal({modal,close,data,action}) {
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [questions,setQuestions] = useState([]);
  const {type,job,app} = modal;
  const student = data.user.role==='STUDENT';
  const alreadyApplied = job && data.applications.some(a=>a.job===job._id && a.student===data.user._id);
  const titles = {job:job?.title,post:'Post a placement drive',test:'Aptitude Test',interview:'Schedule an interview',result:'Publish placement result',message:modal.title};
  useEffect(()=>{
    const handle=e=>{if(e.key==='Escape') close();};
    window.addEventListener('keydown',handle);
    return ()=>window.removeEventListener('keydown',handle);
  },[close]);
  async function save(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.target));
    const path = app && '/applications/'+app._id;
    setBusy(true);
    setError('');
    try {
      if(type==='job') await action('/jobs/'+job._id+'/apply',{},'Application submitted.',true);
      if(type==='post') await action('/jobs',{...fields,minCgpa:Number(fields.minCgpa),questions},'Drive published.',true);
      if(type==='test') {
        const result = await action(path+'/test',{answers:modal.questions.map((_,i)=>Number(fields['q'+i]))},null,true);
        setError('');
        setBusy(false);
        modal.showScore(result);
        return;
      }
      if(type==='interview') await action(path+'/interview',{...fields,interviewAt:new Date(fields.interviewAt).toISOString()},'Interview scheduled.',true);
      if(type==='result') await action(path+'/result',fields,'Placement result published.',true);
      close();
    } catch(e) {setError(e.message);}
    finally {setBusy(false);}
  }
  function changeQuestion(index, update) {
    setQuestions(items=>items.map((q,i)=>i===index?{...q,...update}:q));
  }
  let interviewLocal = '';
  if (app?.interviewAt) {
    const date = new Date(app.interviewAt);
    interviewLocal = new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
  }
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)close();}}>
    <section className="dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header><h2 id="modal-title">{titles[type]}</h2><button className="icon-button" aria-label="Close dialog" onClick={close}><X size={20}/></button></header>
      {type==='message' ? <><p>{modal.message}</p><button className="button primary" onClick={close}>Done</button></> : <form className="form" onSubmit={save}>
        {type==='job' && <><div className="modal-company"><Logo company={job.company}/><strong>{job.company}</strong><Badge>{job.type}</Badge></div><p>{job.description}</p>
          <dl className="details"><dt>Location</dt><dd>{job.location}</dd><dt>Department</dt><dd>{job.department}</dd><dt>Minimum CGPA</dt><dd>{job.minCgpa}</dd><dt>Apply by</dt><dd>{shortDate(job.deadline)}</dd><dt>Aptitude test</dt><dd>{job.hasTest?'Required':'Not required'}</dd></dl>
          {student && <Badge tone={alreadyApplied || job.eligible?'green':'orange'}>{alreadyApplied?'Application submitted':job.eligible?'You meet the eligibility criteria':'You are ineligible for this drive'}</Badge>}</>}
        {type==='post' && <>{data.user.role==='ADMIN'&&<Field label="Company"><input name="company" required/></Field>}
          <Field label="Role title"><input name="title" required/></Field>
          <div className="form-grid"><Field label="Location"><input name="location" required/></Field><Field label="Employment type"><select name="type"><option>Full-time</option><option>Internship</option><option>Part-time</option></select></Field></div>
          <Field label="Description"><textarea name="description" required/></Field>
          <div className="form-grid"><Field label="Deadline"><input type="date" name="deadline" min={today} required/></Field><Field label="Minimum CGPA"><input type="number" name="minCgpa" min="0" max="10" step=".01" required/></Field></div>
          <Field label="Eligible department"><Department all/></Field>
          <div className="question-heading"><h3>Aptitude test</h3><button type="button" className="button subtle" disabled={questions.length>=50} onClick={()=>setQuestions([...questions,blankQuestion()])}><Plus size={16}/> Add question</button></div>
          {questions.map((q,i)=><fieldset key={i}><legend>Question {i+1}</legend><button type="button" className="text-button" onClick={()=>setQuestions(questions.filter((_,n)=>n!==i))}>Remove question</button>
            <Field label="Prompt"><input required value={q.prompt} onChange={e=>changeQuestion(i,{prompt:e.target.value})}/></Field>
            {q.options.map((choice,n)=><Field key={n} label={'Option '+(n+1)}><input required value={choice} onChange={e=>changeQuestion(i,{options:q.options.map((v,k)=>k===n?e.target.value:v)})}/></Field>)}
            <Field label="Correct option"><select value={q.correct} onChange={e=>changeQuestion(i,{correct:Number(e.target.value)})}>{q.options.map((_,n)=><option key={n} value={n}>{n+1}</option>)}</select></Field>
          </fieldset>)}</>}
        {type==='test' && <><p>{app.company} · {app.title}</p>{modal.questions.map((q,i)=><fieldset key={i}><legend>{i+1}. {q.prompt}</legend>
          {q.options.map((option,n)=><label className="radio-option" key={n}><input type="radio" required name={'q'+i} value={n}/>{option}</label>)}</fieldset>)}</>}
        {type==='interview' && <><p>{app.studentName} · {app.title}</p><Field label="Date and time (local)"><input name="interviewAt" type="datetime-local" defaultValue={interviewLocal} required/></Field><Field label="Venue or meeting link"><input name="venue" defaultValue={app.venue} required/></Field></>}
        {type==='result' && <><p>{app.studentName} · {app.title}</p><Field label="Decision"><select name="result">{app.status==='Interview scheduled'&&<option>Selected</option>}<option>Not selected</option></select></Field></>}
        {error && <p className="error" role="alert">{error}</p>}
        {(type!=='job' || (student && job.eligible && !alreadyApplied))&&<button className="button primary" disabled={busy}>{({job:'Apply for this drive',post:'Publish drive',test:'Submit answers',interview:'Save schedule',result:'Publish result'})[type]} <ArrowRight size={16}/></button>}
      </form>}
    </section></div>;
}

function Dashboard({session,logout}) {
  const [page,setPage] = useState('Overview');
  const [data,setData] = useState(null);
  const [loadError,setLoadError] = useState('');
  const [feedback,setFeedback] = useState(null);
  const [modal,setModal] = useState(null);
  const [drawer,setDrawer] = useState(false);
  const [account,setAccount] = useState(false);
  const [notifications,setNotifications] = useState(false);
  const {token,user}=session;
  const student=user.role==='STUDENT';
  const admin=user.role==='ADMIN';
  const roleLabel=student?'Student':admin?'Administrator':'Company';
  async function refresh() {
    try {setData(await request('/dashboard',{token}));}
    catch(e){if(e.status===401) logout();else throw e;}
  }
  function loadDashboard() {
    setLoadError('');
    refresh().catch(e=>setLoadError(e.message));
  }
  useEffect(loadDashboard,[token]);
  useEffect(()=>{
    if(!feedback)return;
    const timer=setTimeout(()=>setFeedback(null),4500);
    return ()=>clearTimeout(timer);
  },[feedback]);
  async function action(path,body,message,propagate) {
    try {
      const result = await request(path,{token,data:body});
      await refresh();
      if(message) setFeedback({text:message});
      return result;
    } catch(e) {
      if(e.status===401) logout();
      if(propagate) throw e;
      setFeedback({text:e.message,error:true});
    }
  }
  function go(next){setPage(next);setDrawer(false);setAccount(false);setNotifications(false);window.scrollTo(0,0);}
  const nav = student ? studentNav : admin ? [...managerNav,['Companies',Building2],['Statistics',ChartNoAxesCombined]] : managerNav;
  const updates = data?.applications.filter(a=>['Interview scheduled','Selected','Not selected'].includes(a.status)) || [];
  return <div className="shell">
    {drawer && <button className="drawer-overlay" aria-label="Close menu" onClick={()=>setDrawer(false)}/>}
    <aside className={'sidebar '+(drawer?'visible':'')}>
      <button className="brand-button" aria-label="CampusPath home" onClick={()=>go('Overview')}><Brand/></button>
      <div className="workspace-label">WORKSPACE</div>
      <nav aria-label="Workspace">{nav.map(([label,Icon])=><button key={label} className={page===label?'nav-button active':'nav-button'} aria-current={page===label?'page':undefined} onClick={()=>go(label)}><Icon size={19}/><span>{label}</span>{page===label&&<span className="active-dot"/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><strong>Need a hand?</strong><p>Find your way around the placement portal.</p><button className="text-button" onClick={()=>setModal({type:'message',title:'Placement help',message:student?'Open Placement Drives to find eligible roles. After applying, check Aptitude Tests, Interviews, and Results for your next steps.':'Open Placement Drives to post a job. Use Applications to review applicants, schedule interviews, and publish results.'})}>Placement help <ArrowUpRight size={14}/></button></div>
      <button className="nav-button signout" onClick={logout}><LogOut size={18}/> Sign out</button></div>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <button className="icon-button mobile-menu" aria-label="Open menu" onClick={()=>setDrawer(true)}><Menu size={22}/></button>
        <div className="breadcrumb"><span>{roleLabel} Portal</span><ChevronRight size={15}/><strong>{page}</strong></div>
        <div className="top-actions">
          <div className="popover-root"><button className="icon-button bell" aria-label="Notifications" aria-expanded={notifications} onClick={()=>{setNotifications(!notifications);setAccount(false);}}><Bell size={20}/>{updates.length>0&&<i/>}</button>
          {notifications&&<div className="popover"><strong>Placement updates</strong>{updates.length ? updates.slice(0,5).map(a=><button key={a._id} onClick={()=>go(a.status==='Interview scheduled'?'Interviews':'Results')}>{a.company} · {a.status}</button>) : <p>No interview or result updates.</p>}</div>}</div>
          <div className="top-divider"/>
          <div className="popover-root"><button className="profile-button" aria-expanded={account} onClick={()=>{setAccount(!account);setNotifications(false);}}><span className="avatar">{initials(user.name)}</span><span className="profile-name"><strong>{user.name}</strong><small>{roleLabel}</small></span><ChevronDown size={15}/></button>
          {account&&<div className="popover"><strong>{user.name}</strong><p>{user.email}</p>{student&&<p>{user.department} · CGPA {user.cgpa}</p>}<button onClick={logout}><LogOut size={15}/> Sign out</button></div>}</div>
        </div>
      </header>
      <main className="main-content">
        {data ? <Content key={page} {...{page,data,go,token,action}} open={setModal}/> :
          <Empty title={loadError?'Could not load your dashboard':'Loading dashboard'}>{loadError&&<button className="text-button" onClick={loadDashboard}>Retry</button>}</Empty>}
        <footer><span>CampusPath · Campus Placement Portal</span><GraduationCap size={17}/></footer>
      </main>
    </div>
    {feedback&&<div role="status" className={'toast '+(feedback.error?'toast-error':'')}>{feedback.error?<CircleHelp size={18}/>:<Check size={18}/>} {feedback.text}</div>}
    {modal&&data&&<Modal key={modal.type} modal={{...modal,showScore:r=>setModal({type:'message',title:'Assessment submitted',message:'You scored '+r.score+' out of '+r.total+'.'})}} close={()=>setModal(null)} {...{data,action}}/>}
  </div>;
}

function App() {
  const [session,setSession]=useState(()=>{
    try{return JSON.parse(sessionStorage.getItem('campus-session'));}catch{return null;}
  });
  const [ready,setReady]=useState(Boolean(session));
  const [demoEnabled,setDemoEnabled]=useState(false);
  const [error,setError]=useState('');
  function save(value){sessionStorage.setItem('campus-session',JSON.stringify(value));setSession(value);}
  function logout(){sessionStorage.removeItem('campus-session');sessionStorage.setItem('campus-signed-out','1');setSession(null);}
  useEffect(()=>{
    async function enter(){
      try {
        const options=await request('/auth/options');
        setDemoEnabled(options.demoEnabled);
        if (options.demoEnabled&&!session&&!sessionStorage.getItem('campus-signed-out')) save(await request('/auth/demo',{data:{}}));
      } catch(e){setError(e.message);}
      finally {setReady(true);}
    }
    enter();
  },[]);
  if(!ready)return <div className="loading"><Brand/><p>Loading placement portal…</p></div>;
  return session?<Dashboard {...{session,logout}}/>:<Auth onSession={save} initialError={error} demoEnabled={demoEnabled}/>;
}

createRoot(document.getElementById('root')).render(<App/>);
