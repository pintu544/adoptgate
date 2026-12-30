export function verdict(score){return score>=70?'Adopt':score>=45?'Watch':'Avoid'}
export function scoreEvidence(e){
 let s=50;const reasons=[];
 if(e.vulns===0){s+=15;reasons.push('No known OSV vulnerabilities')}else if(e.vulns>0){s-=Math.min(30,e.vulns*6);reasons.push(e.vulns+' OSV vulnerabilities')}
 if(e.downloads>1000000){s+=12;reasons.push('High npm adoption')}else if(e.downloads>100000){s+=7;reasons.push('Solid npm adoption')}else if(e.downloads!=null&&e.downloads<1000){s-=8;reasons.push('Low adoption')}
 if(e.stars>10000){s+=10;reasons.push('Large GitHub community')}else if(e.stars>1000){s+=5;reasons.push('Active GitHub community')}
 if(e.daysSincePush!=null){if(e.daysSincePush<90){s+=10;reasons.push('Recently maintained')}else if(e.daysSincePush>730){s-=18;reasons.push('Not maintained in 2+ years')}else if(e.daysSincePush>365){s-=8;reasons.push('Maintenance slowing')}}
 if(e.license&&/MIT|Apache|BSD|ISC/i.test(e.license)){s+=5;reasons.push('Permissive license: '+e.license)}
 if(e.archived){s-=35;reasons.push('Repository archived')}
 if(e.company){s+=4;reasons.push('Legal entity found: '+e.company)}
 s=Math.max(0,Math.min(100,Math.round(s)));
 return {score:s,verdict:verdict(s),reasons};
}
export function parseInput(raw){
 const v=String(raw||'').trim().replace(/^https?:\/\/(www\.)?github\.com\//i,'').replace(/\.git$/,'');
 if(!v||v.length>120||/\s/.test(v))return null;
 if(/^@?[\w.-]+(\/[\w.-]+)?$/.test(v))return v;
 return null;
}
