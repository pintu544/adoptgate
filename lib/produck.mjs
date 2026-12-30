// Produck execute code: discover the GitHub repo route, then call it.
// Verified live 30 Dec 2026: sandbox exposes produck.search(query,{provider})
// and produck.call({route_id,path_params}).
export function buildRepoExecuteCode(repo){
  if(!/^[\w.-]+\/[\w.-]+$/.test(repo||'')) return null;
  const [owner,name]=repo.split('/');
  return `async () => { const s = await produck.search('repos/get', {provider:'github'}); const r = (s.candidates||[]).find(c => c.method==='GET' && c.path==='/repos/{owner}/{repo}'); if(!r) throw new Error('route not found'); return await produck.call({route_id:r.routeId, path_params:{owner:${JSON.stringify(owner)}, repo:${JSON.stringify(name)}}}); }`;
}
export function parseExecuteRepo(data){
  const res=data?.result;
  if(!res || res.status!==200 || !res.body || typeof res.body!=='object') return null;
  if(typeof res.body.stargazers_count!=='number') return null; // error object, not a repo
  return res.body;
}
export function buildOsvExecuteCode(name,version){
  if(!/^[\w@./-]+$/.test(name||'')) return null;
  if(version!=null && !/^[\w.+-]+$/.test(version)) return null;
  const body=version?{package:{name,ecosystem:'npm'},version}:{package:{name,ecosystem:'npm'}};
  return `async () => { const s = await produck.search('query', {provider:'osv'}); const r = (s.candidates||[]).find(c => c.method==='POST' && c.path==='/v1/query'); if(!r) throw new Error('route not found'); return await produck.call({route_id:r.routeId, body:${JSON.stringify(body)}}); }`;
}
export function parseExecuteBody(data){
  const res=data?.result;
  if(!res || res.status!==200 || !res.body || typeof res.body!=='object') return null;
  if(res.body.code!=null && res.body.message!=null) return null; // OSV error object, not a clean result
  if(res.body.vulns!=null && !Array.isArray(res.body.vulns)) return null;
  return res.body;
}
