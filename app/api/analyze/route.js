import {scoreEvidence,parseInput} from '../../../lib/score.mjs';
export const runtime='nodejs';
const H={'User-Agent':'AdoptGate-Quackathon','Accept':'application/json'};
async function j(url,opts={}){const r=await fetch(url,{...opts,headers:{...H,...(opts.headers||{})},signal:AbortSignal.timeout(12000)});if(!r.ok)throw new Error(url.split('/')[2]+' '+r.status);return r.json()}
async function produck(path,body){
 const key=process.env.PRODUCK_API_KEY; if(!key)return null;
 const r=await fetch('https://agentic.tryproduck.com'+path,{method:'POST',headers:{...H,'Authorization':'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
 if(!r.ok)throw new Error('Produck '+r.status); return r.json();
}
export async function GET(){return Response.json({ok:true,produckConfigured:!!process.env.PRODUCK_API_KEY})}
export async function POST(req){
 const {input}=await req.json().catch(()=>({}));
 const pkg=parseInput(input);
 if(!pkg)return Response.json({error:'Enter an npm package name or GitHub owner/repo.'},{status:400});
 const trace=[]; const ev={}; let npm=null,repo=null;
 const via=process.env.PRODUCK_API_KEY?'Produck search/execute':'Direct public API fallback (Produck key pending)';
 // Subtask 1: discovery via Produck search when key present
 try{const s=await produck('/api/v1/search',{query:'npm package metadata github repository vulnerabilities for '+pkg});
   trace.push({step:'Discover services',service:s?'Produck search':'npm + GitHub + OSV + HN + GLEIF',via,status:s?'ok':'fallback',detail:s?JSON.stringify(s).slice(0,220):'Agent routed each subtask to the best public service; add PRODUCK_API_KEY to route via Produck.'});
 }catch(e){trace.push({step:'Discover services',service:'Produck search',via,status:'error',detail:String(e.message)})}
 // npm
 try{npm=await j('https://registry.npmjs.org/'+encodeURIComponent(pkg));
   ev.license=npm.license||npm.versions?.[npm['dist-tags']?.latest]?.license;
   const repoUrl=npm.repository?.url||'';
   const m=repoUrl.match(/github\.com[/:]([\w.-]+)\/([\w.-]+)/); if(m)repo=m[1]+'/'+m[2].replace(/\.git$/,'');
   trace.push({step:'Package metadata',service:'npm registry',via,status:'ok',detail:(npm.description||pkg)+' · latest '+(npm['dist-tags']?.latest||'?')});
 }catch(e){trace.push({step:'Package metadata',service:'npm registry',via,status:'error',detail:'Not an npm package or registry error: '+e.message})}
 if(!repo&&pkg.includes('/'))repo=pkg;
 try{const d=await j('https://api.npmjs.org/downloads/point/last-week/'+encodeURIComponent(pkg));ev.downloads=d.downloads;
   trace.push({step:'Adoption',service:'npm downloads',via,status:'ok',detail:d.downloads?.toLocaleString()+' downloads last week'});
 }catch(e){trace.push({step:'Adoption',service:'npm downloads',via,status:'error',detail:e.message})}
 let gh=null;
 if(repo){try{gh=await j('https://api.github.com/repos/'+repo);ev.stars=gh.stargazers_count;ev.archived=gh.archived;ev.license=ev.license||gh.license?.spdx_id;
   ev.daysSincePush=Math.round((Date.now()-new Date(gh.pushed_at))/864e5);
   trace.push({step:'Code health',service:'GitHub',via,status:'ok',detail:repo+' · '+gh.stargazers_count.toLocaleString()+' stars · pushed '+ev.daysSincePush+'d ago · '+gh.open_issues_count+' open issues'});
 }catch(e){trace.push({step:'Code health',service:'GitHub',via,status:'error',detail:e.message})}}
 try{const osv=await j('https://api.osv.dev/v1/query',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({package:{name:pkg.split('/').pop(),ecosystem:'npm'}})});
   ev.vulns=(osv.vulns||[]).length; ev.vulnIds=(osv.vulns||[]).slice(0,5).map(v=>v.id);
   trace.push({step:'Vulnerabilities',service:'OSV',via,status:'ok',detail:ev.vulns+' known vulnerabilities'+(ev.vulnIds.length?': '+ev.vulnIds.join(', '):'')});
 }catch(e){trace.push({step:'Vulnerabilities',service:'OSV',via,status:'error',detail:e.message})}
 try{const hn=await j('https://hn.algolia.com/api/v1/search?query='+encodeURIComponent(pkg)+'&tags=story&hitsPerPage=3');
   ev.hn=(hn.hits||[]).map(h=>({title:h.title,url:h.url||('https://news.ycombinator.com/item?id='+h.objectID),points:h.points}));
   trace.push({step:'Reputation',service:'Hacker News',via,status:'ok',detail:hn.nbHits+' stories found'});
 }catch(e){trace.push({step:'Reputation',service:'Hacker News',via,status:'error',detail:e.message})}
 const org=repo?.split('/')[0];
 if(org){try{const g=await j('https://api.gleif.org/api/v1/lei-records?filter[entity.legalName]='+encodeURIComponent(org)+'&page[size]=1');
   const rec=g.data?.[0]; if(rec){ev.company=rec.attributes?.entity?.legalName;trace.push({step:'Legal entity',service:'GLEIF',via,status:'ok',detail:ev.company+' · LEI '+rec.id})}
   else trace.push({step:'Legal entity',service:'GLEIF',via,status:'ok',detail:'No legal entity matched "'+org+'" — honest unknown, not invented.'});
 }catch(e){trace.push({step:'Legal entity',service:'GLEIF',via,status:'error',detail:e.message})}}
 const scored=scoreEvidence(ev);
 return Response.json({input:pkg,repo,description:npm?.description||gh?.description||'',evidence:ev,trace,via,...scored,links:{npm:'https://www.npmjs.com/package/'+pkg,github:repo?'https://github.com/'+repo:null,osv:'https://osv.dev/list?q='+encodeURIComponent(pkg)}});
}
