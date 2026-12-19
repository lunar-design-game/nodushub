"use client";

import { useMemo, useState } from "react";
import {
  Activity, ArrowDown, ArrowRight, Bell, Blocks, Bot, Box, Check,
  ChevronDown, CircleHelp, Cloud, Code2, Command, Cpu, Database,
  FileCode2, FolderGit2, GitBranch, Globe2, LayoutDashboard, LifeBuoy,
  Menu, MoreHorizontal, Plus, Search, Settings2, ShieldCheck, Sparkles,
  TerminalSquare, Users, X, Zap
} from "lucide-react";

type Project = { name: string; description: string; language: string; color: string; updated: string; status: string };

const initialProjects: Project[] = [
  { name: "atlas-commerce", description: "A headless commerce experience built for speed.", language: "TypeScript", color: "#60a5fa", updated: "12 minutes ago", status: "Ready" },
  { name: "orbit-dashboard", description: "Analytics and operations in one clear workspace.", language: "React", color: "#c084fc", updated: "Yesterday", status: "Ready" },
  { name: "kinetic-ui", description: "A flexible component system for modern products.", language: "CSS", color: "#fbbf24", updated: "2 days ago", status: "Draft" },
];

const navigation = [
  { title: "WORKSPACE", items: [{ label: "Overview", icon: LayoutDashboard }, { label: "Projects", icon: Box }, { label: "Repositories", icon: FolderGit2 }, { label: "Deployments", icon: Cloud }] },
  { title: "BUILD", items: [{ label: "Studio", icon: Code2 }, { label: "AI Assistant", icon: Bot }, { label: "Marketplace", icon: Blocks }] },
  { title: "COLLABORATE", items: [{ label: "Team", icon: Users }, { label: "Activity", icon: Activity }] },
];

export default function Home() {
  const [active, setActive] = useState("Overview");
  const [query, setQuery] = useState("");
  const [projects, setProjects] = useState(initialProjects);
  const [showCreate, setShowCreate] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [notice, setNotice] = useState("");
  const filtered = useMemo(() => projects.filter((p) => (p.name + p.description + p.language).toLowerCase().includes(query.toLowerCase())), [projects, query]);

  function createProject(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const clean = projectName.trim();
    if (!clean) return;
    setProjects([{ name: clean.toLowerCase().replace(/\s+/g, "-"), description: "Your new NodusHub project.", language: "TypeScript", color: "#34d399", updated: "Just now", status: "Draft" }, ...projects]);
    setProjectName("");
    setShowCreate(false);
    setActive("Projects");
    setNotice("Project created in this preview. Connect the backend to persist it.");
  }

  return (
    <main className="app-shell">
      {mobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand"><div className="brand-mark"><span /></div><span>nodus<span className="brand-light">hub</span></span><span className="brand-beta">BETA</span></div>
        <button className="workspace-switch"><div className="workspace-avatar">L</div><span><strong>Personal workspace</strong><small>Free plan</small></span><ChevronDown size={15}/></button>
        <nav className="side-nav">
          {navigation.map((group) => <div className="nav-group" key={group.title}><p className="nav-heading">{group.title}</p>{group.items.map(({label, icon: Icon}) => <button key={label} onClick={() => {setActive(label);setMobileNav(false);}} className={`nav-link ${active === label ? "active" : ""}`}><Icon size={17}/><span>{label}</span>{label === "AI Assistant" && <span className="nav-new">NEW</span>}</button>)}</div>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="usage-card"><div className="usage-top"><span>Workspace usage</span><span>12%</span></div><div className="usage-track"><span/></div><small>2.4 GB of 20 GB storage used</small><button onClick={() => setNotice("Plan management will be available when billing is connected.")}>View usage <ArrowRight size={13}/></button></div>
          <button className="nav-link"><Settings2 size={17}/>Settings</button><button className="nav-link"><CircleHelp size={17}/>Help & support</button>
          <div className="profile-row"><div className="profile-avatar">LD</div><span><strong>Developer</strong><small>developer@nodushub.dev</small></span><MoreHorizontal size={18}/></div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open menu"><Menu size={19}/></button><div className="breadcrumb">Workspace <span>/</span> <strong>{active}</strong></div></div><div className="topbar-actions"><div className="command-search"><Search size={15}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search projects..." aria-label="Search projects"/><kbd>⌘ K</kbd></div><button className="icon-button" aria-label="Notifications" onClick={() => setNotice("You're all caught up. Notifications will appear here.")}><Bell size={18}/><i/></button><button className="top-avatar" aria-label="Account">LD</button></div></header>

        <div className="page-content">
          <div className="welcome-row"><div><div className="eyebrow"><span className="live-dot"/> YOUR DEVELOPMENT WORKSPACE</div><h1>Build something <span>remarkable.</span></h1><p className="welcome-subtitle">Everything you need to create, ship, and scale software — connected in one place.</p></div><button className="primary-button" onClick={() => setShowCreate(true)}><Plus size={17}/> New project</button></div>

          {notice && <div className="notice"><Check size={16}/>{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={15}/></button></div>}

          <div className="stats-grid">
            <div className="stat-card"><div className="stat-icon purple"><FolderGit2 size={18}/></div><div className="stat-label">Total projects</div><div className="stat-value">{projects.length}<span className="stat-trend">+1 this week</span></div><div className="stat-foot">Across your workspace</div></div>
            <div className="stat-card"><div className="stat-icon blue"><Cloud size={18}/></div><div className="stat-label">Active deployments</div><div className="stat-value">—</div><div className="stat-foot">Connect Deploy to get started</div></div>
            <div className="stat-card"><div className="stat-icon green"><GitBranch size={18}/></div><div className="stat-label">Commits this month</div><div className="stat-value">—</div><div className="stat-foot">Connect a repository</div></div>
            <div className="stat-card"><div className="stat-icon orange"><Zap size={18}/></div><div className="stat-label">Build minutes</div><div className="stat-value">0<span className="stat-unit"> min</span></div><div className="stat-foot">Your build activity</div></div>
          </div>

          <div className="content-grid">
            <section className="panel projects-panel"><div className="panel-heading"><div><div className="section-kicker">YOUR WORK</div><h2>Recent projects</h2><p>Pick up where you left off.</p></div><button className="text-button" onClick={() => setActive("Projects")}>All projects <ArrowRight size={14}/></button></div>
              <div className="project-list">{filtered.length ? filtered.map((p) => <div className="project-row" key={p.name}><div className="project-symbol" style={{"--project-color":p.color} as React.CSSProperties}><FileCode2 size={20}/></div><div className="project-info"><strong>{p.name}</strong><span>{p.description}</span><div className="project-meta"><span className="language-dot" style={{background:p.color}}/>{p.language}<i/>Updated {p.updated}</div></div><span className={`status-pill ${p.status === "Ready" ? "status-ready" : "status-draft"}`}>{p.status}</span><button className="row-more" aria-label={`More options for ${p.name}`} onClick={() => setNotice(`Project actions for ${p.name} will be available with repository integration.`)}><MoreHorizontal size={18}/></button></div>) : <div className="empty-state">No projects match “{query}”.</div>}</div>
              <button className="create-project-row" onClick={() => setShowCreate(true)}><span><Plus size={16}/></span>Create a new project</button>
            </section>
            <section className="panel launch-panel"><div className="section-kicker">QUICK START</div><h2>Make your next move.</h2><p className="launch-copy">Jump straight into the tools that turn ideas into shipped products.</p>
              <button className="launch-item" onClick={() => setActive("Studio")}><div className="launch-icon violet"><Code2 size={18}/></div><span><strong>Open Studio</strong><small>Write and run code in the cloud</small></span><ArrowRight size={16}/></button>
              <button className="launch-item" onClick={() => setActive("AI Assistant")}><div className="launch-icon cyan"><Sparkles size={18}/></div><span><strong>Ask Nodus AI</strong><small>Plan, build, and debug with AI</small></span><ArrowRight size={16}/></button>
              <button className="launch-item" onClick={() => setActive("Repositories")}><div className="launch-icon amber"><GitBranch size={18}/></div><span><strong>Connect a repository</strong><small>Bring your code into NodusHub</small></span><ArrowRight size={16}/></button>
              <div className="launch-footer"><ShieldCheck size={15}/> Your workspace, your code. Always.</div>
            </section>
          </div>

          <section className="bottom-grid"><div className="panel activity-panel"><div className="panel-heading compact"><div><div className="section-kicker">WORKSPACE PULSE</div><h2>Recent activity</h2></div><button className="icon-button subtle" onClick={() => setNotice("Activity feed is ready for event integration.")}><MoreHorizontal size={18}/></button></div><div className="activity-empty"><div className="activity-orbit"><Activity size={21}/></div><strong>Your activity starts here</strong><span>Project updates, commits, deployments, and team events will show up here.</span></div></div>
          <div className="ai-banner"><div className="ai-glow"/><div className="ai-label"><Sparkles size={14}/> INTRODUCING NODUS AI</div><h2>Your ideas.<br/>A little more <span>unstoppable.</span></h2><p>An intelligent teammate for the entire development lifecycle.</p><button onClick={() => setActive("AI Assistant")}>Explore AI tools <ArrowRight size={15}/></button><div className="ai-decoration"><Bot size={90}/></div></div></section>
          <footer className="footer"><span>© 2026 NodusHub. Build without boundaries.</span><span><span className="footer-status"/> All systems operational <i/> v0.1.0-preview</span></footer>
        </div>
      </section>

      {showCreate && <div className="modal-backdrop" onClick={() => setShowCreate(false)}><form className="create-modal" onSubmit={createProject} onClick={(e) => e.stopPropagation()}><div className="modal-top"><div className="modal-icon"><Plus size={19}/></div><button type="button" className="icon-button" onClick={() => setShowCreate(false)} aria-label="Close"><X size={18}/></button></div><h2>Create a project</h2><p>Give your next idea a home in NodusHub.</p><label htmlFor="project-name">Project name</label><input id="project-name" autoFocus value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="my-awesome-project" required/><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setShowCreate(false)}>Cancel</button><button type="submit" className="primary-button"><Plus size={16}/> Create project</button></div><small className="modal-note">Preview only — projects are stored in this browser session until the database is connected.</small></form></div>}
    </main>
  );
}
