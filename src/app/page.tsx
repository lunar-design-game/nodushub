"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity, ArrowRight, ArrowUpRight, Bell, BookOpen,
  Bot, Box, ChevronDown, CircleHelp, Cloud, Code2, Command, Cpu, FileCode2,
  FolderGit2, GitBranch, Globe2, LayoutDashboard, LifeBuoy, Plus, Search,
  Settings2, ShieldCheck, Sparkles, TerminalSquare, Users, Workflow, Zap,
} from "lucide-react";

const nav: { title: string; items: { label: string; icon: typeof LayoutDashboard; count?: string; tag?: string }[] }[] = [
  { title: "WORKSPACE", items: [
    { label: "Overview", icon: LayoutDashboard },
    { label: "Projects", icon: FolderGit2, count: "4" },
    { label: "Code", icon: Code2 },
    { label: "Deployments", icon: Cloud },
  ]},
  { title: "BUILD", items: [
    { label: "AI Studio", icon: Bot, tag: "NEW" },
    { label: "Environments", icon: TerminalSquare },
    { label: "Workflows", icon: Workflow },
    { label: "Marketplace", icon: Box },
  ]},
  { title: "COLLABORATE", items: [
    { label: "Team", icon: Users },
    { label: "Activity", icon: Activity },
    { label: "Documentation", icon: BookOpen },
  ]},
];

const projects = [
  { name: "orbit-commerce", description: "Headless commerce platform", language: "TypeScript", color: "blue", status: "Production", updated: "12 min ago", branch: "main", progress: 82 },
  { name: "atlas-dashboard", description: "Analytics and data visualization", language: "React", color: "violet", status: "Building", updated: "1 hour ago", branch: "develop", progress: 64 },
  { name: "northstar-api", description: "Core application API", language: "Node.js", color: "green", status: "Production", updated: "Yesterday", branch: "main", progress: 93 },
  { name: "pixel-playground", description: "Creative experiments and prototypes", language: "Next.js", color: "orange", status: "Draft", updated: "2 days ago", branch: "prototype", progress: 28 },
];

const activity = [
  { icon: GitBranch, title: "Pushed 3 commits to", target: "orbit-commerce", time: "12 min ago", tone: "blue" },
  { icon: Cloud, title: "Deployment completed for", target: "northstar-api", time: "Yesterday", tone: "green" },
  { icon: Users, title: "Workspace invitation accepted", target: "by Jordan Lee", time: "Yesterday", tone: "violet" },
  { icon: ShieldCheck, title: "Security scan passed for", target: "atlas-dashboard", time: "2 days ago", tone: "green" },
];

export default function Home() {
  const router = useRouter();
  const [active, setActive] = useState("Overview");
  useEffect(() => {
    let mounted = true;
    fetch("/api/auth/me").then((response) => {
      if (mounted && response.status === 401) router.replace("/login");
    }).catch(() => {
      if (mounted) router.replace("/login");
    });
    return () => { mounted = false; };
  }, [router]);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const filtered = useMemo(() => projects.filter((p) => (p.name + " " + p.description).toLowerCase().includes(query.toLowerCase())), [query]);

  function announce(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3200);
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={() => setActive("Overview")}>
          <span className="brand-mark"><Command size={19} strokeWidth={2.4} /></span>
          <span>Nodus<span className="brand-light">Hub</span><small>DEVELOPER CLOUD</small></span>
        </a>
        <button className="workspace-switch" onClick={() => announce("Workspace switcher is coming soon.")}>
          <span className="workspace-avatar">N</span><span className="workspace-copy"><b>Personal workspace</b><small>Free plan</small></span><ChevronDown size={15} />
        </button>
        <div className="nav-groups">
          {nav.map((group) => <section className="nav-group" key={group.title}>
            <p className="nav-heading">{group.title}</p>
            {group.items.map((item) => {
              const Icon = item.icon;
              return <button key={item.label} className={`nav-link ${active === item.label ? "active" : ""}`} onClick={() => item.label === "Projects" ? router.push("/projects") : item.label === "Environments" || item.label === "Code" ? router.push("/environments") : setActive(item.label)}>
                <Icon size={17} /><span>{item.label}</span>{item.count && <em>{item.count}</em>}{item.tag && <small>{item.tag}</small>}
              </button>;
            })}
          </section>)}
        </div>
        <div className="sidebar-bottom">
          <div className="usage-card"><div className="usage-top"><span>Workspace usage</span><span>24%</span></div><div className="usage-track"><i /></div><small>2.4 GB of 10 GB storage</small><button onClick={() => announce("Plan management will be available when billing is connected.")}>Manage plan <ArrowRight size={13}/></button></div>
          <button className="nav-link" onClick={() => setActive("Settings")}><Settings2 size={17}/>Settings</button>
          <button className="nav-link" onClick={() => announce("Help center is coming soon.")}><LifeBuoy size={17}/>Help & support</button>
          <div className="profile"><div className="profile-avatar">LD</div><div><b>Developer</b><small>developer@nodushub.dev</small></div><button aria-label="Profile menu" onClick={() => announce("Profile settings are coming soon.")}><ChevronDown size={15}/></button></div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><b>{active}</b></div>
          <div className="top-actions"><label className="global-search"><Search size={15}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search projects..." /><kbd>⌘ K</kbd></label><button className="icon-button" aria-label="Notifications" onClick={() => announce("You're all caught up.")}><Bell size={18}/><i/></button><button className="help-button" onClick={() => announce("NodusHub documentation is coming soon.")}><CircleHelp size={17}/></button></div>
        </header>

        <div className="content">
          <div className="welcome-row"><div><div className="eyebrow"><span className="live-dot"/> YOUR DEVELOPMENT WORKSPACE</div><h1>{active === "Overview" ? "Good afternoon, developer." : active}</h1><p className="subtitle">{active === "Overview" ? "Everything you need to build, ship, and scale — in one place." : `Your ${active.toLowerCase()} workspace. More capabilities are being connected.`}</p></div><button className="primary-button" onClick={() => router.push("/projects")}><Plus size={17}/> New project</button></div>

          <div className="stats-grid">
            <article className="stat-card"><div className="stat-label">Total projects <span className="stat-icon blue"><FolderGit2 size={17}/></span></div><div className="stat-value">04 <span className="stat-change"><ArrowUpRight size={13}/> 2 this month</span></div><div className="stat-foot">Across your workspace</div></article>
            <article className="stat-card"><div className="stat-label">Active deployments <span className="stat-icon green"><Globe2 size={17}/></span></div><div className="stat-value">02 <span className="stat-change"><span className="mini-dot"/> All systems live</span></div><div className="stat-foot">Production environments</div></article>
            <article className="stat-card"><div className="stat-label">Build minutes <span className="stat-icon violet"><Zap size={17}/></span></div><div className="stat-value">128 <span className="stat-muted">/ 500</span></div><div className="stat-foot"><span className="mini-progress"><i/></span> 25.6% of monthly allowance</div></article>
            <article className="stat-card"><div className="stat-label">Team members <span className="stat-icon orange"><Users size={17}/></span></div><div className="stat-value">03 <span className="stat-change">+1 invited</span></div><div className="stat-foot">People building together</div></article>
          </div>

          <div className="section-heading"><div><h2>Your projects</h2><p>Pick up where you left off.</p></div><button className="text-button" onClick={() => setActive("Projects")}>View all projects <ArrowRight size={14}/></button></div>
          <div className="project-grid">
            {filtered.map((project) => <article className="project-card" key={project.name}><div className="project-top"><div className={`project-symbol ${project.color}`}><FileCode2 size={19}/></div><button className="more-button" onClick={() => announce(`More actions for ${project.name} are coming soon.`)}>•••</button></div><h3>{project.name}</h3><p>{project.description}</p><div className="project-meta"><span className="language"><i className={project.color}/> {project.language}</span><span className={`status ${project.status.toLowerCase()}`}><i/>{project.status}</span></div><div className="project-divider"/><div className="project-bottom"><span><GitBranch size={13}/>{project.branch}</span><span>Updated {project.updated}</span></div></article>)}
            {filtered.length === 0 && <div className="empty-state">No projects match “{query}”. Try another search.</div>}
          </div>

          <div className="lower-grid">
            <section className="activity-panel"><div className="section-heading compact"><div><h2>Recent activity</h2><p>Latest updates from your workspace.</p></div><button className="subtle-button" onClick={() => setActive("Activity")}>See activity</button></div><div className="activity-list">{activity.map((item, i) => {const Icon=item.icon;return <div className="activity-item" key={i}><div className={`activity-icon ${item.tone}`}><Icon size={15}/></div><div className="activity-description"><span>{item.title} <b>{item.target}</b></span><small>{item.time}</small></div></div>})}</div></section>
            <section className="launch-panel"><div className="launch-orb"><Sparkles size={22}/></div><span className="launch-label">YOUR NEXT MOVE</span><h2>Build something<br/>remarkable.</h2><p>Start with a clean project, import a repository, or let AI help you shape your next idea.</p><button onClick={() => setActive("AI Studio")}>Explore AI Studio <ArrowRight size={15}/></button><div className="launch-decoration"><Cpu size={76}/></div></section>
          </div>
          <footer><span>© 2026 NodusHub, Inc.</span><span><i className="footer-status"/> All systems operational</span><span>Built for builders <span className="heart">♥</span></span></footer>
        </div>
      </section>
      {notice && <div className="toast"><span className="toast-check">✓</span>{notice}</div>}
    </main>
  );
}
