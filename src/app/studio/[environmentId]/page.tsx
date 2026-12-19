"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, ChevronDown, Code2, Command, FileCode2, FileJson, Folder, GitBranch, PanelLeft, Play, Save, Search, Settings2, Terminal, X } from "lucide-react";

const starterFiles = [
  { name: "src", type: "folder" },
  { name: "app", type: "folder", parent: "src" },
  { name: "page.tsx", type: "file", parent: "src/app", language: "tsx" },
  { name: "layout.tsx", type: "file", parent: "src/app", language: "tsx" },
  { name: "globals.css", type: "file", parent: "src/app", language: "css" },
  { name: "package.json", type: "file", language: "json" },
  { name: "README.md", type: "file", language: "markdown" },
];

const initialCode: Record<string,string> = {
  "src/app/page.tsx": 'export default function Home() {\n  return (\n    <main>\n      <h1>Welcome to NodusHub</h1>\n      <p>Your next big idea starts here.</p>\n    </main>\n  );\n}\n',
  "src/app/layout.tsx": 'import type { Metadata } from "next";\n\nexport const metadata: Metadata = {\n  title: "My app",\n  description: "Built with NodusHub",\n};\n\nexport default function RootLayout({ children }: { children: React.ReactNode }) {\n  return <html lang="en"><body>{children}</body></html>;\n}\n',
  "src/app/globals.css": 'body {\n  margin: 0;\n  font-family: system-ui, sans-serif;\n}\n',
  "package.json": '{\n  "name": "my-app",\n  "scripts": {\n    "dev": "next dev",\n    "build": "next build"\n  }\n}\n',
  "README.md": "# My project\n\nCreated in NodusHub Studio.\n",
};

export default function StudioPage() {
  const params = useParams<{ environmentId: string }>();
  const [activeFile, setActiveFile] = useState("src/app/page.tsx");
  const [files, setFiles] = useState(initialCode);
  const [terminalOpen, setTerminalOpen] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [terminalText, setTerminalText] = useState("NodusHub terminal\n\nThis codespace is queued. Connect a compute runner to execute shell commands and run your application.\n");
  const lineCount = useMemo(() => (files[activeFile] || "").split("\n").length, [files, activeFile]);
  const fileIcon = activeFile.endsWith(".json") ? <FileJson size={15}/> : <FileCode2 size={15}/>;

  function updateCode(value: string) { setFiles(current => ({ ...current, [activeFile]: value })); setSaved(false); }
  function runCommand() { setTerminalText(current => current + "\n$ npm run dev\nCannot execute commands: this codespace has no connected compute runner yet.\n"); }

  return <main className="studio-shell">
    <header className="studio-topbar">
      <a href="/environments" className="studio-back"><ArrowLeft size={15}/> Codespaces</a>
      <div className="studio-breadcrumb"><Code2 size={15}/> <strong>NodusHub Studio</strong><span>/</span><span>{params.environmentId.slice(0,10)}</span></div>
      <div className="studio-top-actions"><span className="studio-queued-dot"/> Queued <button onClick={() => setPreviewOpen(v=>!v)}><Play size={14}/> Preview</button><button onClick={() => { try { localStorage.setItem("nodushub-studio-" + params.environmentId, JSON.stringify(files)); setSaved(true); } catch { setSaved(false); } }}><Save size={14}/> Save draft</button></div>
    </header>
    <div className="studio-workspace">
      <aside className="studio-activity"><button className="active"><FilesIcon/></button><button title="Search"><Search size={19}/></button><button title="Source control"><GitBranch size={19}/></button><button title="Settings"><Settings2 size={19}/></button></aside>
      <aside className="studio-explorer"><div className="studio-pane-heading"><span>EXPLORER</span><ChevronDown size={14}/></div><div className="studio-project-root"><ChevronDown size={13}/> MY PROJECT</div><div className="studio-file-tree">
        <div className="studio-tree-row"><Folder size={15}/> src</div><div className="studio-tree-row nested"><Folder size={15}/> app</div>
        {["src/app/page.tsx","src/app/layout.tsx","src/app/globals.css"].map((path,i)=><button key={path} className={"studio-tree-row nested deeper "+(activeFile===path?"selected":"")} onClick={()=>setActiveFile(path)}>{i===2?<FileCode2 size={14}/>:<FileCode2 size={14}/>} {path.split("/").pop()}</button>)}
        {["package.json","README.md"].map(path=><button key={path} className={"studio-tree-row "+(activeFile===path?"selected":"")} onClick={()=>setActiveFile(path)}>{path.endsWith("json")?<FileJson size={14}/>:<FileCode2 size={14}/>} {path}</button>)}
      </div><div className="studio-explorer-footer">WORKSPACE<br/><small>Environment {params.environmentId.slice(0,8)}</small></div></aside>
      <section className="studio-editor-area">
        <div className="studio-tabs"><div className="studio-tab">{fileIcon}{activeFile}<X size={13}/></div><span className="studio-unsaved">{saved?"Saved in this browser":"●"}</span></div>
        <div className="studio-editor">
          <div className="studio-gutter">{Array.from({length:Math.max(lineCount,1)},(_,i)=><span key={i}>{i+1}</span>)}</div>
          <textarea spellCheck={false} value={files[activeFile] || ""} onChange={e=>updateCode(e.target.value)} aria-label={"Code editor for "+activeFile} />
        </div>
        {terminalOpen&&<div className="studio-terminal"><div className="studio-terminal-heading"><div><button className="selected"><Terminal size={14}/> TERMINAL</button><button>OUTPUT</button><button>PROBLEMS</button></div><button onClick={()=>setTerminalOpen(false)} aria-label="Close terminal"><X size={14}/></button></div><pre>{terminalText}</pre><div className="studio-terminal-input"><span>$</span><input placeholder="Terminal unavailable until a runner is connected" disabled/><button onClick={runCommand} disabled><Command size={14}/></button></div></div>}
        {!terminalOpen&&<button className="studio-show-terminal" onClick={()=>setTerminalOpen(true)}><Terminal size={14}/> Show terminal</button>}
      </section>
      {previewOpen&&<aside className="studio-preview"><div className="studio-pane-heading">PREVIEW <button onClick={()=>setPreviewOpen(false)}><X size={14}/></button></div><div className="studio-preview-empty"><Play size={23}/><strong>Preview unavailable</strong><p>Start a connected development machine to run your project and see its live preview here.</p></div></aside>}
    </div>
    <footer className="studio-status"><span><GitBranch size={12}/> main</span><span>UTF-8</span><span>TypeScript JSX</span><span className="studio-status-right">Compute runner not connected</span></footer>
  </main>;
}

function FilesIcon() { return <PanelLeft size={20}/>; }
