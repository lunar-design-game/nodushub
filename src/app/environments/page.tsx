"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Code2, Cpu, HardDrive, Plus, RefreshCw, Server, TerminalSquare } from "lucide-react";

type Workspace = { id: string; name: string };
type Environment = {
  id: string; name: string; template: string; region: string; cpu: number;
  memoryMb: number; status: string; provider: string; createdAt: string;
  workspace: { id: string; name: string };
};

const templates = [
  { id: "nextjs", name: "Next.js", detail: "Full-stack React applications" },
  { id: "node", name: "Node.js", detail: "Backend services and APIs" },
  { id: "python", name: "Python", detail: "Python apps, scripts and APIs" },
  { id: "static", name: "Static web", detail: "HTML, CSS and JavaScript" },
];

export default function EnvironmentsPage() {
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [items, setItems] = useState<Environment[]>([]);
  const [workspaceId, setWorkspaceId] = useState("");
  const [name, setName] = useState("my-codespace");
  const [template, setTemplate] = useState("nextjs");
  const [region, setRegion] = useState("us-east");
  const [cpu, setCpu] = useState(2);
  const [memoryMb, setMemoryMb] = useState(4096);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setError("");
    const [projectResponse, environmentResponse] = await Promise.all([
      fetch("/api/projects"), fetch("/api/environments"),
    ]);
    if (projectResponse.status === 401 || environmentResponse.status === 401) {
      router.replace("/login");
      return;
    }
    const projectData = await projectResponse.json();
    const environmentData = await environmentResponse.json();
    if (!projectResponse.ok || !environmentResponse.ok) {
      throw new Error(projectData.error || environmentData.error || "Could not load environments.");
    }
    const available = (projectData.workspaces || []).map((w: Workspace) => ({ id: w.id, name: w.name }));
    setWorkspaces(available);
    setWorkspaceId((current) => current || available[0]?.id || "");
    setItems(environmentData.environments || []);
  }

  useEffect(() => {
    let active = true;
    Promise.resolve().then(async () => {
      try { await load(); }
      catch (e) { if (active) setError(e instanceof Error ? e.message : "Could not load environments."); }
      finally { if (active) setLoading(false); }
    });
    return () => { active = false; };
  }, [router]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/environments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, name, template, region, cpu, memoryMb }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create environment.");
      setNotice(data.message);
      await load();
      setName("my-codespace");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create environment.");
    } finally { setCreating(false); }
  }

  return (
    <main className="project-page">
      <header className="project-page-header">
        <a className="back-link" href="/"><ArrowLeft size={16}/> Workspace overview</a>
        <span>Studio / Environments</span>
      </header>
      <section className="project-page-main environment-main">
        <div className="project-page-title">
          <div><div className="auth-eyebrow">NODUSHUB STUDIO</div><h1>Your cloud workspaces</h1><p>Create isolated development environments for your projects.</p></div>
        </div>
        <div className="environment-notice">
          <Server size={18}/>
          <div><strong>Environment control plane is ready</strong><p>You can save workspace configurations now. Live containers, terminals and browser previews require a connected compute runner; no code is executed by this page yet.</p></div>
        </div>
        <div className="environment-layout">
          <form className="project-settings-form environment-form" onSubmit={create}>
            <div className="environment-form-title"><TerminalSquare size={18}/><h2>Create a codespace</h2></div>
            <label>Workspace<select value={workspaceId} onChange={e=>setWorkspaceId(e.target.value)} required>{workspaces.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
            <label>Environment name<input value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={60} required placeholder="my-codespace"/></label>
            <div className="environment-field-label">Choose a starter template</div>
            <div className="template-grid">{templates.map(item=><button type="button" key={item.id} className={template===item.id?"template-option selected":"template-option"} onClick={()=>setTemplate(item.id)}><Code2 size={17}/><strong>{item.name}</strong><small>{item.detail}</small></button>)}</div>
            <label>Compute region<select value={region} onChange={e=>setRegion(e.target.value)}><option value="us-east">US East</option><option value="eu-west">Europe West</option><option value="ap-southeast">Asia Pacific Southeast</option></select></label>
            <div className="environment-resource-row">
              <label><span><Cpu size={14}/> CPU cores</span><select value={cpu} onChange={e=>setCpu(Number(e.target.value))}><option value={1}>1 core</option><option value={2}>2 cores</option><option value={4}>4 cores</option></select></label>
              <label><span><HardDrive size={14}/> Memory</span><select value={memoryMb} onChange={e=>setMemoryMb(Number(e.target.value))}><option value={2048}>2 GB</option><option value={4096}>4 GB</option><option value={8192}>8 GB</option></select></label>
            </div>
            <button className="primary-button" disabled={creating || !workspaceId}><Plus size={16}/>{creating?"Saving configuration…":"Create environment"}</button>
            {error&&<p className="auth-error">{error}</p>}
            {notice&&<p className="environment-success">{notice}</p>}
          </form>
          <section className="environment-list-panel">
            <div className="environment-list-heading"><div><h2>Your environments</h2><p>Saved development machine configurations.</p></div><button className="subtle-button" onClick={()=>{setLoading(true);load().catch(e=>setError(e.message)).finally(()=>setLoading(false));}} aria-label="Refresh environments"><RefreshCw size={15}/></button></div>
            {loading?<p className="environment-empty">Loading your environments…</p>:items.length===0?<div className="environment-empty"><TerminalSquare size={25}/><strong>No codespaces yet</strong><span>Create your first development environment to get started.</span></div>:<div className="environment-list">{items.map(item=><article className="environment-card" key={item.id}><div className="environment-card-top"><span className="environment-card-icon"><Code2 size={17}/></span><span className="environment-status">{item.status.toLowerCase()}</span></div><strong>{item.name}</strong><small>{item.workspace.name} · {item.template}</small><div className="environment-card-meta"><span>{item.cpu} vCPU</span><span>{item.memoryMb/1024} GB RAM</span><span>{item.region}</span></div><p>Awaiting compute runner connection</p></article>)}</div>}
          </section>
        </div>
      </section>
    </main>
  );
}
