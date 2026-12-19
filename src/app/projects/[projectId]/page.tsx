"use client";

import { FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Code2, GitBranch, Globe2, Save, Trash2 } from "lucide-react";

type Project = { id: string; name: string; description: string | null; visibility: "PRIVATE" | "INTERNAL" | "PUBLIC"; createdAt: string; updatedAt: string; repository: { defaultBranch: string; provider: string; cloneUrl: string | null } | null; deployments: { id: string; status: string; environment: string; url: string | null; createdAt: string }[]; workspace: { id: string; name: string } };

export default function ProjectPage() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<Project["visibility"]>("PRIVATE");
  const [cloneUrl, setCloneUrl] = useState("");
  const [defaultBranch, setDefaultBranch] = useState("main");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/projects/" + params.projectId).then(async (response) => {
      const data = await response.json();
      if (response.status === 401) { router.replace("/login"); return; }
      if (!response.ok) throw new Error(data.error || "Could not load project.");
      if (!active) return;
      setProject(data.project); setName(data.project.name);
      setDescription(data.project.description || ""); setVisibility(data.project.visibility);
      setCloneUrl(data.project.repository?.cloneUrl || "");
      setDefaultBranch(data.project.repository?.defaultBranch || "main");
    }).catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load project."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [params.projectId, router]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/projects/" + params.projectId, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, description: description || null, visibility }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save project.");
      setProject((current) => current ? { ...current, ...data.project } : current);
      setMessage("Project settings saved.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save project."); }
    finally { setSaving(false); }
  }

  async function connectRepository(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setConnecting(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/projects/" + params.projectId + "/repository", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cloneUrl, defaultBranch }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not connect repository.");
      setProject((current) => current ? { ...current, repository: data.repository } : current);
      setMessage("GitHub repository connected.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not connect repository."); }
    finally { setConnecting(false); }
  }

  async function removeProject() {
    if (!window.confirm("Delete this project and its deployment records? This cannot be undone.")) return;
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/projects/" + params.projectId, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete project.");
      router.replace("/"); router.refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not delete project."); setSaving(false); }
  }

  if (loading) return <main className="project-page"><p>Loading project…</p></main>;
  if (!project) return <main className="project-page"><a href="/">← Back to workspace</a><h1>Project unavailable</h1><p>{error || "This project could not be found."}</p></main>;

  return <main className="project-page">
    <header className="project-page-header"><a href="/" className="back-link"><ArrowLeft size={16}/> Workspace</a><span>{project.workspace.name}</span></header>
    <section className="project-page-main">
      <div className="project-page-title"><div><div className="auth-eyebrow">PROJECT SETTINGS</div><h1>{project.name}</h1><p>{project.description || "No project description yet."}</p></div><div className="project-title-actions"><a className="primary-button" href={"/environments?projectId=" + project.id}><Code2 size={16}/> Open in Codespaces</a><span className="project-visibility">{project.visibility.toLowerCase()}</span></div></div>
      <div className="project-detail-grid"><article><GitBranch size={18}/><span>Repository</span><strong>{project.repository?.provider || "internal"}</strong><small>Default branch: {project.repository?.defaultBranch || "main"}</small></article><article><Globe2 size={18}/><span>Deployments</span><strong>{project.deployments.length}</strong><small>Deployment records in this project</small></article></div>
      <form className="project-settings-form" onSubmit={connectRepository}>
        <h2>Connect GitHub repository</h2>
        <p>Connect a public repository so NodusHub can identify its source and prepare it for a development environment.</p>
        <label>GitHub repository URL<input value={cloneUrl} onChange={(event) => setCloneUrl(event.target.value)} type="url" placeholder="https://github.com/owner/repository" required /></label>
        <label>Default branch<input value={defaultBranch} onChange={(event) => setDefaultBranch(event.target.value)} maxLength={120} required placeholder="main" /></label>
        <button className="primary-button" type="submit" disabled={connecting}>{connecting ? "Connecting…" : "Connect repository"}</button>
        <small>Public GitHub repositories only in this first version. Private repository authorization is coming later.</small>
      </form>
      <form className="project-settings-form" onSubmit={save}><h2>Project configuration</h2><label>Project name<input value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={80} required /></label><label>Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} rows={4} /></label><label>Visibility<select value={visibility} onChange={(event) => setVisibility(event.target.value as Project["visibility"])}><option value="PRIVATE">Private — only workspace members</option><option value="INTERNAL">Internal — workspace access</option><option value="PUBLIC">Public</option></select></label>{error && <p className="auth-error">{error}</p>}{message && <p className="project-success">{message}</p>}<button className="primary-button" type="submit" disabled={saving}><Save size={15}/>{saving ? "Saving…" : "Save changes"}</button></form>
      <section className="project-deployments"><h2>Recent deployments</h2>{project.deployments.length ? project.deployments.map((deployment) => <div className="deployment-row" key={deployment.id}><span>{deployment.environment}</span><strong>{deployment.status}</strong><small>{new Date(deployment.createdAt).toLocaleString()}</small>{deployment.url && <a href={deployment.url} target="_blank" rel="noreferrer">Open deployment</a>}</div>) : <p>No deployments yet. Deployment pipelines will be connected in the next stage.</p>}</section>
      <section className="project-danger"><div><h2>Delete project</h2><p>Permanently remove this project and its associated repository and deployment records.</p></div><button type="button" onClick={removeProject} disabled={saving}><Trash2 size={15}/> Delete project</button></section>
    </section>
  </main>;
}
