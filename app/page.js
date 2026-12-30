'use client';
import {useState} from 'react';
import {ShieldCheck,Search,Route,Scale,ExternalLink,Loader2,PackageCheck,AlertTriangle,OctagonX} from 'lucide-react';
const SAMPLES=['prisma','lodash','request','@prisma/client'];
export default function Page(){
 const [input,setInput]=useState('prisma');const [res,setRes]=useState(null);const [err,setErr]=useState('');const [busy,setBusy]=useState(false);
 async function run(v){const q=(v||input).trim();if(!q)return;setBusy(true);setErr('');setRes(null);
  try{const r=await fetch('/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({input:q})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Failed');setRes(d)}
  catch(e){setErr(e.message)}finally{setBusy(false)}}
 const Icon=res?.verdict==='Adopt'?PackageCheck:res?.verdict==='Watch'?AlertTriangle:OctagonX;
 return <main>
  <header><ShieldCheck size={28}/><div><h1>AdoptGate</h1><p>Should we depend on this? One agent, best service per subtask.</p></div></header>
  <section className="hero">
   <h2>Give your agent 2 tools,<br/>not 10 API wrappers.</h2>
   <p>Paste a package. The agent discovers and executes GitHub + OSV checks via Produck search/execute, adds npm, Hacker News and GLEIF evidence direct, and returns a verdict — every step labelled with how it actually ran.</p>
   <form onSubmit={e=>{e.preventDefault();run()}}>
    <Search size={18}/><input value={input} onChange={e=>setInput(e.target.value)} placeholder="npm package or owner/repo" aria-label="Package"/>
    <button disabled={busy}>{busy?<Loader2 className="spin" size={18}/>:<Scale size={18}/>} {busy?'Checking…':'Get verdict'}</button>
   </form>
   <div className="chips">{SAMPLES.map(s=><button key={s} disabled={busy} onClick={()=>{setInput(s);run(s)}}>{s}</button>)}</div>
   {err&&<p className="err">{err}</p>}
  </section>
  {res&&<section className="grid">
   <article className={'verdict '+res.verdict.toLowerCase()}>
    <Icon size={40}/><div className="score">{res.score}<span>/100</span></div><h3>{res.verdict}</h3>
    <p className="mono">{res.input}{res.repo?' · '+res.repo:''}</p><p>{res.description}</p>
    <ul>{res.reasons.map(r=><li key={r}>{r}</li>)}</ul>
    <p className="via">{res.via}</p>
    <div className="links">{res.links.npm&&<a href={res.links.npm} target="_blank" rel="noopener noreferrer">npm <ExternalLink size={13}/></a>}{res.links.github&&<a href={res.links.github} target="_blank" rel="noopener noreferrer">GitHub <ExternalLink size={13}/></a>}{res.links.osv&&<a href={res.links.osv} target="_blank" rel="noopener noreferrer">OSV <ExternalLink size={13}/></a>}</div>
    {res.evidence.hn?.length>0&&<div className="hn"><h4>Hacker News</h4>{res.evidence.hn.map(h=><a key={h.url} href={h.url} target="_blank" rel="noopener noreferrer">{h.title} · {h.points} pts</a>)}</div>}
   </article>
   <article className="trace"><h3><Route size={18}/> Agent routing trace</h3>
    {res.trace.map((t,i)=><div className="step" key={i}><span className={'dot '+t.status}/><div><b>{t.step}</b> <em>{t.service} · {t.via}</em><p>{t.detail}</p></div></div>)}
   </article>
  </section>}
  <footer>Built for Produck Quackathon · Theme: give your agents the best services for any task · Evidence is live, unknowns stay unknown.</footer>
 </main>
}
