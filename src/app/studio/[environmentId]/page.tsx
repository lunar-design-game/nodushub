"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, Code2, FileCode2, FileJson, Folder, GitBranch, PanelLeft, Play, Save, Search, Settings2, Terminal, X, RefreshCw } from "lucide-react";

type RepoFile = { path: string; name: string };
type FileResponse = { repository: string; branch: string; path: string; content: string; sha: string };
type TreeResponse = { repository: string; branch: string; files: RepoFile[]; sha: string };
type ApiResponse = { error?: string; connected?: boolean; login?: string | null; oauthConfigured?: boolean; encryptionConfigured?: boolean; repository?: string; branch?: string; files?: RepoFile[]; content?: string; sha?: string; path?: string; commitSha?: string; contentSha?: string };

async function readApiResponse(response: Response): Promise<ApiResponse> {
  const body = await response.text();
  if (!body) return { error: `Server returned an empty response (HTTP ${response.status}).` };
  try {
    return JSON.parse(body) as ApiResponse;
  } catch {
    return { error: `Server returned an invalid response (HTTP ${response.status}). Check the Codespace terminal for the server error.` };
  }
}

function languageFor(path: string) {
  const extension = path.split(".").pop()?.toLowerCase();
  if (extension === "json") return "json";
  if (["ts", "tsx", "js", "jsx"].includes(extension || "")) return "typescript";
  if (extension === "css") return "css";
  if (["md", "mdx"].includes(extension || "")) return "markdown";
  if (["yml", "yaml"].includes(extension || "")) return "yaml";
  return extension || "text";
}

export default function StudioPage() {
  const params = useParams<{ environmentId: string }>();
  const [tree, setTree] = useState<TreeResponse | null>(null);
  const [activeFile, setActiveFile] = useState("");
  const [content, setContent] = useState("");
  const [originalContent, setOriginalContent] = useState("");
  const [fileSha, setFileSha] = useState("");
  const [githubConnected, setGithubConnected] = useState(false);
  const [githubLogin, setGithubLogin] = useState("");
  const [oauthConfigured, setOauthConfigured] = useState(false);
  const [githubStatusLoaded, setGithubStatusLoaded] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [commitNotice, setCommitNotice] = useState("");
  const [loadingTree, setLoadingTree] = useState(true);
  const [loadingFile, setLoadingFile] = useState(false);
  const [error, setError] = useState("");
  const [savedDraft, setSavedDraft] = useState(false);
  const [terminalOpen, setTerminalOpen] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [query, setQuery] = useState("");

  const loadTree = useCallback(async () => {
    setLoadingTree(true);
    setError("");
    try {
      const statusResponse = await fetch("/api/github/status", { cache: "no-store" });
      const status = await readApiResponse(statusResponse);
      setGithubStatusLoaded(true);
      setOauthConfigured(Boolean(status.oauthConfigured && status.encryptionConfigured));
      setGithubConnected(Boolean(status.connected));
      setGithubLogin(status.login || "");
      if (!statusResponse.ok) throw new Error(status.error || "Could not verify your NodusHub sign-in.");
      if (!status.oauthConfigured) throw new Error("GitHub OAuth is not configured on this NodusHub server. Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET to the local .env file, then restart the dev server.");
      if (!status.encryptionConfigured) throw new Error("GitHub token encryption is not configured. Add GITHUB_TOKEN_ENCRYPTION_KEY to the local .env file, then restart the dev server.");
      if (!status.connected) throw new Error("Connect your GitHub account using the Connect GitHub button before loading repository files.");

      const response = await fetch(`/api/environments/${params.environmentId}/files`, { cache: "no-store" });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not load repository files.");
      setTree(data as TreeResponse);
      if (data.files?.length && !activeFile) setActiveFile(data.files[0].path);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load repository files.");
    } finally {
      setLoadingTree(false);
    }
  }, [params.environmentId, activeFile]);

  useEffect(() => { void loadTree(); }, [loadTree]);



  useEffect(() => {
    if (!activeFile) return;
    let live = true;
    setLoadingFile(true);
    setError("");
    fetch(`/api/environments/${params.environmentId}/files?path=${encodeURIComponent(activeFile)}`, { cache: "no-store" })
      .then(async (response) => {
        const data = await readApiResponse(response);
        if (!response.ok) throw new Error(data.error || "Could not open file.");
        if (live) {
          const draftKey = `nodushub-draft:${params.environmentId}:${activeFile}`;
          const draft = localStorage.getItem(draftKey);
          setContent(draft ?? data.content ?? "");
          setOriginalContent(data.content ?? "");
          setFileSha(data.sha ?? "");
          setSavedDraft(Boolean(draft));
        }
      })
      .catch((reason) => { if (live) setError(reason instanceof Error ? reason.message : "Could not open file."); })
      .finally(() => { if (live) setLoadingFile(false); });
    return () => { live = false; };
  }, [activeFile, params.environmentId]);

  const visibleFiles = useMemo(() => (tree?.files || []).filter((file) => file.path.toLowerCase().includes(query.toLowerCase())), [tree, query]);
  const lineCount = useMemo(() => content.split("\n").length, [content]);
  const dirty = content !== originalContent;

  function openFile(path: string) {
    if (path === activeFile) return;
    if (dirty && !window.confirm("You have unsaved edits. Switch files and discard those edits?")) return;
    setActiveFile(path);
  }

  function saveDraft() {
    if (!activeFile) return;
    try {
      localStorage.setItem(`nodushub-draft:${params.environmentId}:${activeFile}`, content);
      setSavedDraft(true);
    } catch {
      setError("Could not save this browser draft. Check your browser storage settings.");
    }
  }

  async function commitToGitHub() {
    if (!activeFile || !dirty || committing) return;
    const message = window.prompt("Commit message", `Update ${activeFile}`);
    if (!message?.trim()) return;
    setCommitting(true); setError(""); setCommitNotice("");
    try {
      const response = await fetch(`/api/environments/${params.environmentId}/commit`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: activeFile, content, message, sha: fileSha }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not commit this file.");
      setOriginalContent(content); setFileSha(data.contentSha || fileSha); setSavedDraft(false);
      localStorage.removeItem(`nodushub-draft:${params.environmentId}:${activeFile}`);
      setCommitNotice(`Committed to ${data.branch} · ${String(data.commitSha || "").slice(0, 7)}`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not commit this file."); }
    finally { setCommitting(false); }
  }

  function discardDraft() {
    if (!activeFile || !window.confirm("Discard the local draft and reload the latest GitHub version?")) return;
    localStorage.removeItem(`nodushub-draft:${params.environmentId}:${activeFile}`);
    setContent(originalContent);
    setSavedDraft(false);
  }

  const fileIcon = activeFile.endsWith(".json") ? <FileJson size={15}/> : <FileCode2 size={15}/>;

  return <main className="studio-shell">
    <header className="studio-topbar">
      <a href="/environments" className="studio-back"><ArrowLeft size={15}/> Codespaces</a>
      <div className="studio-breadcrumb"><Code2 size={15}/> <strong>NodusHub Studio</strong><span>/</span><span>{tree?.repository || params.environmentId.slice(0,10)}</span></div>
      <div className="studio-top-actions"><span className="studio-queued-dot"/> {tree?.branch || "Loading branch"} <button onClick={() => setPreviewOpen(v=>!v)}><Play size={14}/> Preview</button>{githubConnected ? <button onClick={commitToGitHub} disabled={!activeFile || !dirty || committing}><GitBranch size={14}/> {committing ? "Committing…" : "Commit to GitHub"}</button> : githubStatusLoaded && oauthConfigured ? <a className="studio-connect-github" href="/api/github/connect">Connect GitHub</a> : <span className="studio-connect-github" title="Configure GitHub OAuth in the server .env file">GitHub not configured</span>}<button onClick={saveDraft} disabled={!activeFile || !dirty}><Save size={14}/> Save draft</button></div>
    </header>
    <div className="studio-workspace">
      <aside className="studio-activity"><button className="active" title="Explorer"><PanelLeft size={20}/></button><button title="Search"><Search size={19}/></button><button title="Source control"><GitBranch size={19}/></button><button title="Settings"><Settings2 size={19}/></button></aside>
      <aside className="studio-explorer">
        <div className="studio-pane-heading"><span>EXPLORER</span><button onClick={() => void loadTree()} title="Refresh files"><RefreshCw size={14}/></button></div>
        <div className="studio-project-root"><Folder size={13}/> {tree?.repository || "REPOSITORY"}</div>
        <input className="studio-file-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter files…" aria-label="Filter repository files"/>
        <div className="studio-file-tree">
          {loadingTree ? <p className="studio-tree-message">Loading repository…</p> : visibleFiles.length === 0 ? <p className="studio-tree-message">{error || "No files found."}</p> : visibleFiles.map((file) => {
            const depth = file.path.split("/").length - 1;
            return <button key={file.path} title={file.path} className={"studio-tree-row " + (activeFile===file.path?"selected":"")} style={{paddingLeft: 10 + depth * 13}} onClick={() => openFile(file.path)}>{file.path.endsWith(".json")?<FileJson size={14}/>:<FileCode2 size={14}/>} <span>{file.name}</span></button>;
          })}
        </div>
        <div className="studio-explorer-footer">GITHUB REPOSITORY<br/><small>{tree?.branch || "Branch unavailable"}</small></div>
      </aside>
      <section className="studio-editor-area">
        <div className="studio-tabs"><div className="studio-tab">{fileIcon}{activeFile || "No file selected"}{dirty?<span className="studio-unsaved">●</span>:null}</div><span className="studio-unsaved">{savedDraft?"Local draft saved":dirty?"Unsaved changes":""}</span></div>
        {error&&<div className="studio-error">{error}</div>}{commitNotice&&<div className="studio-commit-notice">{commitNotice}</div>}
        <div className="studio-editor">
          <div className="studio-gutter">{Array.from({length:Math.max(lineCount,1)},(_,i)=><span key={i}>{i+1}</span>)}</div>
          {loadingFile?<div className="studio-tree-message">Loading file from GitHub…</div>:<textarea spellCheck={false} value={content} onChange={event=>{setContent(event.target.value);setSavedDraft(false);}} aria-label={"Code editor for "+activeFile} disabled={!activeFile}/>}
        </div>
        {terminalOpen&&<div className="studio-terminal"><div className="studio-terminal-heading"><div><button className="selected"><Terminal size={14}/> TERMINAL</button><button>OUTPUT</button><button>PROBLEMS</button></div><button onClick={()=>setTerminalOpen(false)} aria-label="Close terminal"><X size={14}/></button></div><pre>NodusHub terminal{"\n\n"}Repository files are loaded directly from GitHub.{"\n"}A compute runner is not connected yet, so shell commands cannot execute.{"\n"}GitHub commit support requires an authorized GitHub connection.</pre><div className="studio-terminal-input"><span>$</span><input placeholder="Terminal unavailable until a runner is connected" disabled/><button disabled><Terminal size={14}/></button></div></div>}
        {!terminalOpen&&<button className="studio-show-terminal" onClick={()=>setTerminalOpen(true)}><Terminal size={14}/> Show terminal</button>}
      </section>
      {previewOpen&&<aside className="studio-preview"><div className="studio-pane-heading">PREVIEW <button onClick={()=>setPreviewOpen(false)}><X size={14}/></button></div><div className="studio-preview-empty"><Play size={23}/><strong>Preview unavailable</strong><p>Connect a compute runner to install dependencies and start your app.</p></div></aside>}
    </div>
    <footer className="studio-status"><span><GitBranch size={12}/> {tree?.branch || "—"}</span><span>UTF-8</span><span>{activeFile?languageFor(activeFile):"No language"}</span><span className="studio-status-right">{dirty?"Unsaved changes":commitNotice || (savedDraft?"Local draft saved":"GitHub source loaded · "+(githubConnected?"write enabled":"read only"))}</span></footer>
    {savedDraft&&<div className="studio-draft-actions"><span>This edit is saved only in this browser, not committed to GitHub.</span><button onClick={discardDraft}>Discard draft</button></div>}
  </main>;
}
