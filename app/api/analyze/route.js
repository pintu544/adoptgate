import {scoreEvidence,parseInput} from '../../../lib/score.mjs';
import {buildRepoExecuteCode,parseExecuteRepo,buildOsvExecuteCode,parseExecuteBody} from '../../../lib/produck.mjs';
export const runtime='nodejs';
const H={'User-Agent':'AdoptGate-Quackathon','Accept':'application/json'};
// Protect the server-side Produck quota: 10-min result cache + per-IP limit.
const cache=new Map(),hits=new Map();
async function j(url,opts={}){const r=await fetch(url,{...opts,headers:{...H,...(opts.headers||{})},signal:AbortSignal.timeout(12000)});if(!r.ok)throw new Error(url.split('/')[2]+' '+r.status);return r.json()}
async function produck(path,body){
 const key=process.env.PRODUCK_API_KEY; if(!key)return null;
 const r=await fetch('https://agentic.tryproduck.com'+path,{method:'POST',headers:{...H,'Authorization':'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
 if(!r.ok)throw new Error('Produck '+r.status); return r.json();
}
const repoOf=url=>{const m=String(url||'').match(/github\.com[/:]([\w.-]+)\/([\w.-]+)/);return m?m[1]+'/'+m[2].replace(/\.git$/,''):null};
export async function GET(){return Response.json({ok:true,produckConfigured:!!process.env.PRODUCK_API_KEY})}
export async function POST(req){
 const {input}=await req.json().catch(()=>({}));
 const pkg=parseInput(input);
 if(!pkg)return Response.json({error:'Enter an npm package name or GitHub owner/repo.'},{status:400});
 const ip=req.headers.get('x-forwarded-for')?.split(',')[0]||'local';
 const now=Date.now(),recent=(hits.get(ip)||[]).filter(t=>now-t<600000);
 if(recent.length>=60)return Response.json({error:'Rate limit: try again in a few minutes.'},{status:429});
 recent.push(now);hits.set(ip,recent);
 const cached=cache.get(pkg.toLowerCase());
 if(cached&&now-cached.at<600000)return Response.json(cached.data);
 const trace=[]; const ev={}; let npm=null,repo=null,gh=null;
 const scoped=pkg.startsWith('@'),repoInput=!scoped&&pkg.includes('/');
 // npm identity: scoped names stay whole; owner/repo only counts as npm if its
 // registry repository points back at the same repo (facebook/react -> react).
 let npmName=scoped||!repoInput?pkg:pkg.split('/')[1];
 const hasKey=!!process.env.PRODUCK_API_KEY;
 const via=hasKey?'GitHub + OSV via Produck search/execute · npm/HN/GLEIF direct':'Direct public API fallback (Produck key pending)';
 const direct='Direct public API';
 try{const s=await produck('/api/v1/search',{query:'repos/get',provider:'github'});
   const cand=s?.candidates?.find(c=>c.method==='GET'&&c.path==='/repos/{owner}/{repo}');
   if(s&&cand)trace.push({step:'Discover services',service:'Produck search',via:'Produck search',status:'ok',detail:'Discovered '+cand.routeId+' via Produck search; execute calls it below.'});
   else trace.push({step:'Discover services',service:'Produck search',via:hasKey?'Produck search':direct,status:'fallback',detail:s?'Produck search returned no GitHub repo route — direct APIs used.':'No Produck key — direct public APIs used, honestly labelled.'});
 }catch(e){trace.push({step:'Discover services',service:'Produck search',via:'Produck search',status:'error',detail:String(e.message)+' — direct fallback below.'})}
 try{npm=await j('https://registry.npmjs.org/'+encodeURIComponent(npmName));
   const npmRepo=repoOf(npm.repository?.url);
   if(repoInput&&npmRepo?.toLowerCase()!==pkg.toLowerCase()){
     trace.push({step:'Package metadata',service:'npm registry',via:direct,status:'fallback',detail:'npm "'+npmName+'" points to '+(npmRepo||'no repo')+', not '+pkg+' — not counted as this repo\'s package.'});
     npm=null;npmName=null;
   }else{
     repo=npmRepo;ev.version=npm['dist-tags']?.latest;
     const lic=npm.license||npm.versions?.[ev.version]?.license;
     ev.license=typeof lic==='string'?lic:lic?.type;
     trace.push({step:'Package metadata',service:'npm registry',via:direct,status:'ok',detail:(npm.description||npmName)+' · latest '+(ev.version||'?')});
   }
 }catch(e){
   if(!repoInput&&/ 404$/.test(e.message))return Response.json({error:'Package "'+pkg+'" not found on npm. Check the name — a typo should never get a verdict.'},{status:404});
   trace.push({step:'Package metadata',service:'npm registry',via:direct,status:'error',detail:e.message});
   if(repoInput){npmName=null}
 }
 if(!repo&&repoInput)repo=pkg;
 if(npmName)try{const d=await j('https://api.npmjs.org/downloads/point/last-week/'+encodeURIComponent(npmName));ev.downloads=d.downloads;
   trace.push({step:'Adoption',service:'npm downloads',via:direct,status:'ok',detail:d.downloads?.toLocaleString()+' downloads last week'});
 }catch(e){trace.push({step:'Adoption',service:'npm downloads',via:direct,status:'error',detail:e.message})}
 if(repo){
   let ghVia=direct,produckNote='';
   const code=hasKey?buildRepoExecuteCode(repo):null;
   if(code){try{const ex=await produck('/api/v1/execute',{code});gh=parseExecuteRepo(ex);
     if(gh)ghVia='Produck execute';else produckNote='Produck execute returned '+(ex?.result?.status||'no result')+', direct GitHub fallback used. ';
   }catch(e){produckNote='Produck execute error: '+e.message+', direct GitHub fallback used. '}}
   try{if(!gh)gh=await j('https://api.github.com/repos/'+repo);
     if(typeof gh.stargazers_count!=='number')throw new Error('unexpected GitHub response');
     ev.stars=gh.stargazers_count;ev.archived=gh.archived;ev.license=ev.license||gh.license?.spdx_id;
     ev.daysSincePush=Math.round((Date.now()-new Date(gh.pushed_at))/864e5);
     trace.push({step:'Code health',service:'GitHub',via:ghVia,status:'ok',detail:produckNote+repo+' · '+gh.stargazers_count.toLocaleString()+' stars · pushed '+ev.daysSincePush+'d ago · '+gh.open_issues_count+' open issues'+(gh.archived?' · ARCHIVED':'')});
   }catch(e){gh=null;trace.push({step:'Code health',service:'GitHub',via:ghVia,status:'error',detail:produckNote+e.message})}
 }
 if(!npm&&!gh)return Response.json({error:'"'+pkg+'" not found on npm or GitHub. Check the name — a typo should never get a verdict.'},{status:404});
 if(npmName){let osv=null,osvVia=direct,osvNote='';
  const ocode=hasKey?buildOsvExecuteCode(npmName,ev.version):null;
  if(ocode){try{const ex=await produck('/api/v1/execute',{code:ocode});osv=parseExecuteBody(ex);
    if(osv)osvVia='Produck execute';else osvNote='Produck execute returned '+(ex?.result?.status||'no result')+', direct OSV fallback used. ';
  }catch(e){osvNote='Produck execute error: '+e.message+', direct OSV fallback used. '}}
  try{if(!osv){const raw=await j('https://api.osv.dev/v1/query',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({package:{name:npmName,ecosystem:'npm'},...(ev.version?{version:ev.version}:{})})});
      osv=parseExecuteBody({result:{status:200,body:raw}});if(!osv)throw new Error('unexpected OSV response');}
    ev.vulns=(osv.vulns||[]).length;ev.vulnIds=(osv.vulns||[]).slice(0,5).map(v=>v.id);
    trace.push({step:'Vulnerabilities',service:'OSV',via:osvVia,status:'ok',detail:osvNote+ev.vulns+' known vulnerabilities in '+npmName+(ev.version?'@'+ev.version:'')+(ev.vulnIds.length?': '+ev.vulnIds.join(', '):'')});
  }catch(e){trace.push({step:'Vulnerabilities',service:'OSV',via:osvVia,status:'error',detail:osvNote+e.message})}}
 try{const hn=await j('https://hn.algolia.com/api/v1/search?query='+encodeURIComponent(npmName||pkg)+'&tags=story&hitsPerPage=3');
   ev.hn=(hn.hits||[]).map(h=>({title:h.title,url:h.url||('https://news.ycombinator.com/item?id='+h.objectID),points:h.points}));
   trace.push({step:'Reputation',service:'Hacker News',via:direct,status:'ok',detail:hn.nbHits+' stories found'});
 }catch(e){trace.push({step:'Reputation',service:'Hacker News',via:direct,status:'error',detail:e.message})}
 const org=repo?.split('/')[0];
 if(org){try{const g=await j('https://api.gleif.org/api/v1/lei-records?filter[entity.legalName]='+encodeURIComponent(org)+'&page[size]=1');
   const rec=g.data?.[0];
   if(rec){const ln=rec.attributes?.entity?.legalName;ev.companyMatch=typeof ln==='string'?ln:(ln?.name||org);
     trace.push({step:'Legal entity',service:'GLEIF',via:direct,status:'fallback',detail:'Name match only: '+ev.companyMatch+' · LEI '+rec.id+' — affiliation with '+org+' unverified, not scored.'})}
   else trace.push({step:'Legal entity',service:'GLEIF',via:direct,status:'ok',detail:'No legal entity matched "'+org+'" — honest unknown, not invented.'});
 }catch(e){trace.push({step:'Legal entity',service:'GLEIF',via:direct,status:'error',detail:e.message})}}
 const data={input:pkg,npmName,repo,description:npm?.description||gh?.description||'',evidence:ev,trace,via,...scoreEvidence(ev),
   links:{npm:npmName?'https://www.npmjs.com/package/'+npmName:null,github:repo?'https://github.com/'+repo:null,osv:npmName?'https://osv.dev/list?q='+encodeURIComponent(npmName):null}};
 cache.set(pkg.toLowerCase(),{at:now,data});
 return Response.json(data);
}
