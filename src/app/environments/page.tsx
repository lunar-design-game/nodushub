"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Code2, Cpu, HardDrive, Plus, RefreshCw, Server, TerminalSquare } from "lucide-react";

type Project = { id: string; name: string; slug: string; repository?: { defaultBranch?: string } | null };
type Workspace = { id: string; name: string; projects: Project[] };
type Environment = {
  id: string; name: string; branch: string; region: string; cpu: number;
  memoryMb: number; status: string; provider: string; createdAt: string;
  workspace: { id: string; name: string }; project: { id: string; name: string } | null;
};

async function readJson(response: Response) {
  const body = await response.text();
  try { return body ? JSON.parse(body) : {}; }
  catch { throw new Error(`Server returned an unreadable response (${response.status}). Check the Codespaces API logs in the terminal.`); }
}

export default function EnvironmentsPage() {
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [items, setItems] = useState<Environment[]>([]);
  const [projectId, setProjectId] = useState("");
  const [branch, setBranch] = useState("main");
  const [name, setName] = useState("my-codespace");
  const [region, setRegion] = useState("us-east");
  const [machine, setMachine] = useState("standard");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const projects = workspaces.flatMap(w => w.projects);
  const selectedProject = projects.find(p => p.id === projectId);

  async function load() {
    setError("");
    const [projectResponse, environmentResponse] = await Promise.all([fetch("/api/projects"), fetch("/api/environments")]);
    if (projectResponse.status === 401 || environmentResponse.status === 401) { router.replace("/login"); return; }
    const [projectData, environmentData] = await Promise.all([readJson(projectResponse), readJson(environmentResponse)]);
    if (!projectResponse.ok) throw new Error(`Projects API (${projectResponse.status}): ${projectData.error || projectData.detail || "request failed"}`);
    if (!environmentResponse.ok) throw new Error(`Codespaces API (${environmentResponse.status}): ${environmentData.error || "request failed"}${environmentData.detail ? ` — ${environmentData.detail}` : ""}`);
    const available = (projectData.workspaces || []) as Workspace[];
    setWorkspaces(available);
    const allProjects = available.flatMap(w => w.projects || []);
    setProjectId(current => current || allProjects[0]?.id || "");
    setItems(environmentData.environments || []);
  }

  useEffect(() => {
    let active = true;
    load().catch(e => { if (active) setError(e instanceof Error ? e.message : "Could not load codespaces."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setCreating(true); setError(""); setNotice("");
    const sizes = { starter: { cpu: 1, memoryMb: 2048 }, standard: { cpu: 2, memoryMb: 4096 }, performance: { cpu: 4, memoryMb: 8192 } };
    try {
      const response = await fetch("/api/environments", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, branch, name, region, ...sizes[machine as keyof typeof sizes] }),
      });
      const data = await readJson(response);
      if (!response.ok) throw new Error(data.error || "Could not create codespace.");
      setNotice(data.message); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create codespace."); }
    finally { setCreating(false); }
  }

  return (
    <main className="project-page">
      <header className="project-page-header"><a className="back-link" href="/"><ArrowLeft size={16}/> Workspace overview</a><span>Studio / Codespaces</span></header>
      <section className="project-page-main environment-main">
        <div className="project-page-title"><div><div className="auth-eyebrow">NODUSHUB STUDIO</div><h1>Your codespaces</h1><p>Cloud development environments for your repositories.</p></div></div>
        <div className="environment-notice"><Server size={18}/><div><strong>Repository-first development</strong><p>Choose a project and branch. NodusHub will detect the tools and language from the repository configuration. Live machines require a connected compute runner.</p></div></div>
        <div className="environment-layout">
          <form className="project-settings-form environment-form" onSubmit={create}>
            <div className="environment-form-title"><TerminalSquare size={18}/><h2>Create a codespace</h2></div>
            <label>Repository / project<select value={projectId} onChange={e => { setProjectId(e.target.value); const p=projects.find(x=>x.id===e.target.value); setBranch(p?.repository?.defaultBranch || "main"); }} required>
              {projects.length===0&&<option value="">No projects available</option>}
              {workspaces.map(w=><optgroup key={w.id} label={w.name}>{w.projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>)}
            </select></label>
            <label>Branch<input value={branch} onChange={e=>setBranch(e.target.value)} required placeholder="main"/></label>
            <label>Codespace name<input value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={60} required placeholder="my-codespace"/></label>
            <div className="environment-field-label">Machine type</div>
            <div className="template-grid">
              <button type="button" className={machine==="starter"?"template-option selected":"template-option"} onClick={()=>setMachine("starter")}><Cpu size={17}/><strong>Starter</strong><small>1 core · 2 GB RAM</small></button>
              <button type="button" className={machine==="standard"?"template-option selected":"template-option"} onClick={()=>setMachine("standard")}><Cpu size={17}/><strong>Standard</strong><small>2 cores · 4 GB RAM</small></button>
              <button type="button" className={machine==="performance"?"template-option selected":"template-option"} onClick={()=>setMachine("performance")}><HardDrive size={17}/><strong>Performance</strong><small>4 cores · 8 GB RAM</small></button>
            </div>
            <details className="environment-advanced"><summary>Advanced options</summary><label>Compute region<select value={region} onChange={e=>setRegion(e.target.value)}><option value="us-east">US East</option><option value="eu-west">Europe West</option><option value="ap-southeast">Asia Pacific Southeast</option></select></label></details>
            <button className="primary-button" disabled={creating || !projectId}><Plus size={16}/>{creating?"Creating codespace…":"Create codespace"}</button>
            {error&&<p className="auth-error">{error}</p>}{notice&&<p className="environment-success">{notice}</p>}
            {projects.length===0&&<p className="environment-empty">Create a project first, then you can launch a codespace for it.</p>}
          </form>
          <section className="environment-list-panel">
            <div className="environment-list-heading"><div><h2>Your codespaces</h2><p>Development environments across your projects.</p></div><button className="subtle-button" onClick={()=>{setLoading(true);load().catch(e=>setError(e.message)).finally(()=>setLoading(false));}} aria-label="Refresh codespaces"><RefreshCw size={15}/></button></div>
            {loading?<p className="environment-empty">Loading your codespaces…</p>:items.length===0?<div className="environment-empty"><TerminalSquare size={25}/><strong>No codespaces yet</strong><span>Select a repository and create your first codespace.</span></div>:<div className="environment-list">{items.map(item=><article className="environment-card" key={item.id}><div className="environment-card-top"><span className="environment-card-icon"><Code2 size={17}/></span><span className="environment-status">{item.status.toLowerCase()}</span></div><strong>{item.name}</strong><small>{item.project?.name || item.workspace.name} · {item.branch}</small><div className="environment-card-meta"><span>{item.cpu} vCPU</span><span>{item.memoryMb/1024} GB RAM</span><span>{item.region}</span></div><p>{item.provider==="unconfigured"?"Awaiting compute runner connection":"Compute provider: "+item.provider}</p><a className="environment-open-editor" href={"/studio/"+item.id}><Code2 size={14}/> Open coding environment</a></article>)}</div>}
          </section>
        </div>
      </section>
    </main>
  );
}
