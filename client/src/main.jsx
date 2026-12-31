
import React,{useEffect,useState} from 'react';
import{createRoot}from'react-dom/client';
import{LayoutDashboard,Users,GraduationCap,CalendarCheck,BookOpen,Building2,Briefcase,ShieldCheck,Bell,Search,Menu,LogOut,Plus,Trash2,Edit3,ArrowUpRight,ChevronRight,Activity,Library,Bus,Wallet,CalendarDays,Settings, Sparkles}from'lucide-react';
import'./style.css';

const API=import.meta.env.VITE_API_URL||'http://localhost:5000/api';

const groups=[
{name:'Overview',items:[['Dashboard',LayoutDashboard]]},
{name:'Academic Management',items:[['Students',GraduationCap],['Faculty',Users],['Attendance',CalendarCheck],['Departments',Building2],['Timetables',CalendarDays],['Examinations & Results',BookOpen],['Assignments',BookOpen],['Syllabus',BookOpen],['Academic Calendar',CalendarDays]]},
{name:'Campus Facilities',items:[['Library',Library],['Laboratories',Activity],['Sports',Activity],['Hostel',Building2],['Transport',Bus],['Canteen',Wallet],['Inventory',Settings],['Room Booking',CalendarDays],['Maintenance',Settings]]},
{name:'Student Development',items:[['Cultural Events',Sparkles],['Symposium & Hackathon',Sparkles],['Clubs & Associations',Users],['Placement & Internship',Briefcase],['Scholarships',Wallet],['Achievements',GraduationCap],['Alumni',Users]]},
{name:'Administration',items:[['Gate & Visitors',ShieldCheck],['Digital Campus Pass',ShieldCheck],['Fees',Wallet],['Certificates',BookOpen],['Complaints',Bell],['Feedback',Bell],['Notifications',Bell],['Documents',BookOpen]]},
{name:'Smart Innovations',items:[['AI Campus Assistant',Sparkles],['AI Timetable Generator',CalendarDays],['Digital Twin Campus',Building2],['Smart Lost & Found',Search],['Sustainability Dashboard',Activity],['Student Activity Passport',GraduationCap],['Equipment Tracking',Settings],['Digital Archive',Library]]}
];

function App(){
const[token,setToken]=useState(localStorage.getItem('scms_token')||'');
const[user,setUser]=useState(JSON.parse(localStorage.getItem('scms_user')||'null'));
const[page,setPage]=useState('Dashboard');
const[navOpen,setNavOpen]=useState(false);
const[stats,setStats]=useState({students:0,faculty:0,attendance:0});
const[students,setStudents]=useState([]);
const[faculty,setFaculty]=useState([]);
const[attendance,setAttendance]=useState([]);
const[notice,setNotice]=useState('');
const[modal,setModal]=useState(false);
const[form,setForm]=useState({name:'',email:'',department:'Computer Science',year:'2nd Year',designation:'Assistant Professor',student_id:'',date:new Date().toISOString().slice(0,10),status:'Present'});
const[query,setQuery]=useState('');
const[busy,setBusy]=useState(false);

const req=async(path,opts={})=>{
const r=await fetch(API+path,{...opts,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(opts.headers||{})}});
const d=await r.json().catch(()=>({}));
if(!r.ok)throw Error(d.message||'Request failed');
return d;
};

const load=async()=>{
try{
const[s,f,a,d]=await Promise.all([req('/students'),req('/faculty'),req('/attendance'),req('/dashboard')]);
setStudents(s);
setFaculty(f);
setAttendance(a);
setStats(d);
}catch(e){setNotice(e.message)}
};

useEffect(()=>{if(token)load()},[token]);

const login=async e=>{
e.preventDefault();
setBusy(true);
try{
const d=await req('/auth/login',{method:'POST',body:JSON.stringify({email:e.target.email.value,password:e.target.password.value})});
setToken(d.token);
setUser(d.user);
localStorage.setItem('scms_token',d.token);
localStorage.setItem('scms_user',JSON.stringify(d.user));
setNotice('Welcome to your campus dashboard.');
}catch(err){setNotice(err.message)}
finally{setBusy(false)}
};

const logout=()=>{
localStorage.removeItem('scms_token');
localStorage.removeItem('scms_user');
setToken('');
setUser(null);
};

const save=async()=>{
try{
let path=page.toLowerCase();
if(page==='Students'||page==='Faculty'){
await req('/'+path,{method:'POST',body:JSON.stringify(form)});
}else if(page==='Attendance'){
await req('/attendance',{method:'POST',body:JSON.stringify(form)});
}
setModal(false);
setForm({name:'',email:'',department:'Computer Science',year:'2nd Year',designation:'Assistant Professor',student_id:'',date:new Date().toISOString().slice(0,10),status:'Present'});
await load();
setNotice('Saved successfully.');
}catch(e){setNotice(e.message)}
};

const remove=async(path,id)=>{
if(!confirm('Delete this record?'))return;
try{
await req('/'+path+'/'+id,{method:'DELETE'});
load();
}catch(e){setNotice(e.message)}
};

if(!token)return <div className="login-wrap">
<div className="login-art">
<div className="brand-mark">SC</div>
<span className="eyebrow">OPENVERSE '26 · IDEA BYTE</span>
<h1>One campus.<br/><em>One connected</em><br/>experience.</h1>
<p>A smarter way to manage academics, people and campus life.</p>
<div className="login-foot">SMART COLLEGE MANAGEMENT SYSTEM</div>
</div>

<form className="login-card" onSubmit={login}>
<div className="brand-mark small">SC</div>
<span className="eyebrow">WELCOME BACK</span>
<h2>Sign in to your portal</h2>
<p className="muted">Use your assigned college account to continue.</p>
<label>Email address</label>
<input name="email" type="email" placeholder="admin@college.edu" required/>
<label>Password</label>
<input name="password" type="password" placeholder="Enter password" required/>
<button className="primary full" disabled={busy}>
{busy?'Signing in…':'Sign in'} <ArrowUpRight size={17}/>
</button>
</form>
</div>;

const navItems=groups.flatMap(g=>g.items);
const activeGroup=groups.find(g=>g.items.some(i=>i[0]===page))?.name||'Overview';
const rows=page==='Students'?students:page==='Faculty'?faculty:attendance;
const filtered=rows.filter(x=>JSON.stringify(x).toLowerCase().includes(query.toLowerCase()));

return <div className="app-shell">
<aside className={'sidebar '+(navOpen?'open':'')}>
<div className="side-brand">
<div className="brand-mark small">SC</div>
<div><b>CampusFlow</b><small>SMART COLLEGE</small></div>
<button className="icon-btn mobile-close" onClick={()=>setNavOpen(false)}>×</button>
</div>

<div className="side-scroll">
{groups.map(g=><div className="nav-group" key={g.name}>
<div className="nav-label">{g.name}</div>
{g.items.map(([n,I])=><button key={n} className={'nav-link '+(page===n?'active':'')} onClick={()=>{setPage(n);setNavOpen(false)}}>
<I size={17}/><span>{n}</span>{page===n&&<ChevronRight size={15}/>}
</button>)}
</div>)}
</div>

<div className="side-bottom">
<div className="user-mini">
<div className="avatar">{user?.name?.[0]||'A'}</div>
<div><b>{user?.name}</b><small>{user?.role}</small></div>
</div>
<button className="logout" onClick={logout}><LogOut size={16}/> Sign out</button>
</div>
</aside>

<main className="main">
<header className="topbar">
<button className="icon-btn menu-btn" onClick={()=>setNavOpen(!navOpen)}><Menu/></button>
<div className="crumb">Workspace <span>/</span> <b>{page}</b></div>
<div className="top-actions">
<div className="top-date">{new Date().toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</div>
<button className="round-icon"><Bell size={18}/><i/></button>
<div className="avatar">{user?.name?.[0]||'A'}</div>
</div>
</header>

<div className="content">
<div className="welcome-row">
<div>
<span className="eyebrow">{activeGroup.toUpperCase()}</span>
<h1>{page==='Dashboard'?'Good day, '+(user?.name?.split(' ')[0]||'Admin')+' 👋':page}</h1>
<p>{page==='Dashboard'?'Here’s what’s happening across your campus today.':'Manage and organize your college information in one place.'}</p>
</div>
{['Students','Faculty','Attendance'].includes(page)&&<button className="primary" onClick={()=>setModal(true)}>
<Plus size={17}/> Add {page==='Attendance'?'record':page.slice(0,-1)}
</button>}
</div>

{notice&&<div className="notice" onClick={()=>setNotice('')}>{notice} <span>×</span></div>}

{page==='Dashboard'?<>
<div className="hero">
<div>
<span className="hero-tag"><Sparkles size={14}/> CAMPUS AT A GLANCE</span>
<h2>Everything connected.<br/><em>Every day, made simpler.</em></h2>
<p>Bring your campus operations together with a single, organized digital workspace.</p>
<button onClick={()=>setPage('Students')} className="hero-btn">Explore student records <ArrowUpRight size={16}/></button>
</div>
<div className="hero-orb"><div className="orb-inner"><GraduationCap size={58}/><span>SCMS</span></div></div>
<div className="hero-lines"/>
</div>

<div className="section-heading">
<div><h3>Campus overview</h3><p>Live counts from your management database</p></div>
<span className="live-pill"><i/> SYSTEM ACTIVE</span>
</div>

<div className="stats-grid">
<Stat icon={GraduationCap} label="Total students" value={stats.students} note="Registered student records"/>
<Stat icon={Users} label="Faculty members" value={stats.faculty} note="Faculty profiles maintained"/>
<Stat icon={CalendarCheck} label="Attendance entries" value={stats.attendance} note="Today's recorded entries"/>
<Stat icon={Building2} label="Connected modules" value="35+" note="Across five campus areas"/>
</div>

<div className="lower-grid">
<div className="panel">
<div className="panel-head"><div><h3>Quick access</h3><p>Jump into your frequently used modules</p></div></div>
<div className="quick-grid">
{[['Students',GraduationCap,'Manage student profiles'],['Faculty',Users,'Faculty directory'],['Attendance',CalendarCheck,'Track daily attendance'],['Library',Library,'Library services']].map(([n,I,d])=><button className="quick-card" key={n} onClick={()=>setPage(n)}>
<span className="quick-icon"><I size={20}/></span>
<b>{n}</b><small>{d}</small><ArrowUpRight size={16}/>
</button>)}
</div>
</div>

<div className="panel activity-panel">
<div className="panel-head"><div><h3>Platform highlights</h3><p>Designed for the campus community</p></div></div>
{[['Academic management','Students, faculty, attendance & more',GraduationCap],['Campus facilities','Library, transport, labs & services',Building2],['Student development','Events, placements & achievements',Briefcase],['Administration','Fees, passes, feedback & records',ShieldCheck]].map(([n,d,I])=><div className="highlight" key={n}>
<span><I size={18}/></span><div><b>{n}</b><small>{d}</small></div><ChevronRight size={16}/>
</div>)}
</div>
</div>
</>:['Students','Faculty','Attendance'].includes(page)?
<div className="panel data-panel">
<div className="panel-head">
<div><h3>{page} directory</h3><p>{page==='Students'?'Student information and academic details':page==='Faculty'?'Faculty profiles and department details':'Daily presence and absence records'}</p></div>
<div className="searchbox"><Search size={16}/><input placeholder="Search records…" value={query} onChange={e=>setQuery(e.target.value)}/></div>
</div>

{page==='Attendance'&&<div className="inline-tip">Select a student and record their daily status using Add record.</div>}

<div className="table-wrap">
<table>
<thead><tr>{(page==='Students'?['ID','Student name','Email','Department','Year','Action']:page==='Faculty'?['ID','Faculty name','Email','Department','Designation','Action']:['ID','Student','Department','Date','Status','Action']).map(x=><th key={x}>{x}</th>)}</tr></thead>
<tbody>
{filtered.map(x=><tr key={x.id}>
{page==='Students'?<>
<td>ST-{String(x.id).padStart(3,'0')}</td><td><b>{x.name}</b></td><td>{x.email||'—'}</td><td>{x.department||'—'}</td><td>{x.year||'—'}</td>
</>:page==='Faculty'?<>
<td>FC-{String(x.id).padStart(3,'0')}</td><td><b>{x.name}</b></td><td>{x.email||'—'}</td><td>{x.department||'—'}</td><td>{x.designation||'—'}</td>
</>:<>
<td>AT-{x.id}</td><td><b>{x.name}</b></td><td>{x.department}</td><td>{x.date}</td><td><span className={'status '+x.status.toLowerCase()}>{x.status}</span></td>
</>}
<td><button className="delete-btn" onClick={()=>remove(page.toLowerCase(),x.id)} title="Delete"><Trash2 size={16}/></button></td>
</tr>)}
</tbody>
</table>
{filtered.length===0&&<div className="empty">
<div className="empty-icon"><Search/></div>
<b>No records found</b>
<p>Add a record or try a different search.</p>
</div>}
</div>
</div>
:
<div className="module-preview">
<div className="preview-icon"><Sparkles size={28}/></div>
<span className="eyebrow">CAMPUS MODULE</span>
<h2>{page}</h2>
<p>This module is included in the proposed Smart College Management System. It is organized here as part of the unified campus workspace and can be implemented in the next development phase.</p>
<div className="preview-note"><ShieldCheck size={18}/> Role-based access and connected campus data are part of the platform design.</div>
<button className="secondary" onClick={()=>setPage('Dashboard')}>Back to dashboard</button>
</div>}

<footer>© 2026 CampusFlow · Idea Byte · OpenVerse '26 <span>Built for a smarter campus</span></footer>
</div>
</main>

{modal&&<div className="modal-backdrop" onClick={()=>setModal(false)}>
<div className="modal" onClick={e=>e.stopPropagation()}>
<div className="modal-head">
<div><span className="eyebrow">NEW ENTRY</span><h2>Add {page==='Attendance'?'attendance':page.slice(0,-1)}</h2></div>
<button className="icon-btn" onClick={()=>setModal(false)}>×</button>
</div>

{page==='Attendance'?<>
<label>Student</label>
<select value={form.student_id} onChange={e=>setForm({...form,student_id:e.target.value})}>
<option value="">Choose student</option>
{students.map(s=><option value={s.id} key={s.id}>{s.name} · {s.department}</option>)}
</select>
<label>Date</label>
<input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/>
<label>Status</label>
<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>
<option>Present</option><option>Absent</option>
</select>
</>:<>
<label>Full name</label>
<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Enter full name"/>
<label>Email</label>
<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="name@college.edu"/>
<label>Department</label>
<input value={form.department} onChange={e=>setForm({...form,department:e.target.value})}/>
{page==='Students'?<>
<label>Year</label>
<select value={form.year} onChange={e=>setForm({...form,year:e.target.value})}>
{['1st Year','2nd Year','3rd Year','4th Year'].map(x=><option>{x}</option>)}
</select>
</>:<>
<label>Designation</label>
<input value={form.designation} onChange={e=>setForm({...form,designation:e.target.value})}/>
</>}
</>}

<div className="modal-actions">
<button className="secondary" onClick={()=>setModal(false)}>Cancel</button>
<button className="primary" onClick={save}>Save record</button>
</div>
</div>
</div>}
</div>;
}

function Stat({icon:Icon,label,value,note}){
return <div className="stat-card">
<div className="stat-top"><span className="stat-icon"><Icon size={19}/></span><span className="stat-arrow"><ArrowUpRight size={16}/></span></div>
<div className="stat-value">{value}</div>
<b>{label}</b>
<small>{note}</small>
</div>
}

createRoot(document.getElementById('root')).render(<App/>);
