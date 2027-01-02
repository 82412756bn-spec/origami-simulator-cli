'use strict';
const fs = require('fs');
const path = require('path');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const bf3 = fs.readFileSync(path.join(ART, 'm6-59-bf', 'bf3-ordered-boundary-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const bg3 = fs.readFileSync(path.join(ART, 'm6-59-bg', 'bg3-sf-multiplicity-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const spKey=(a,b)=>[a,b].sort((x,y)=>x-y).join('|');
const spMap=new Map(); for(let sp=0; sp<c.SP.length; sp++){const k=spKey(...c.SP[sp]); if(!spMap.has(k))spMap.set(k,[]); spMap.get(k).push(sp);}
const wedgesByP=new Map();
for(const n of bf3){
  const pi=n.P; const list=[];
  for(let ci=0; ci<c.CP.length; ci++){const C=c.CP[ci]; for(let k=0;k<C.length;k++){if(C[k]!==pi)continue; const prev=C[(k-1+C.length)%C.length], next=C[(k+1)%C.length]; const ep=spMap.get(spKey(pi,prev))||[], en=spMap.get(spKey(pi,next))||[]; list.push({id:n.id,P:pi,cell:ci,pos:k,prev,next,incident_sp:[...new Set([...ep,...en])]});}}
  wedgesByP.set(n.id,list);
}
const perP=[];
for(const n of bf3){
  const pi=n.P; const sps=[]; const sfOcc=[];
  for(let sp=0; sp<c.SP.length; sp++){const pair=c.SP[sp]; if(pair[0]!==pi&&pair[1]!==pi)continue; sps.push(sp); const Fs=c.sfMap.get(M.encode_order_pair(pair))||[]; let idx=0; for(const li of c.SE[sp]||[]){for(const f of c.EF[li]||[]){if(Fs[idx]!==f) throw new Error('sf index mismatch'); sfOcc.push({sp,line_id:li,face:f,sf_index:idx}); idx++;}} }
  const wedges=wedgesByP.get(n.id);
  let directPairs=0; const occMatchCounts=[]; const wedgeCounts=new Map();
  for(const o of sfOcc){const ms=wedges.filter(w=>w.incident_sp.includes(o.sp)); directPairs+=ms.length; occMatchCounts.push(ms.length); for(const w of ms){const k=w.cell+':'+w.pos; wedgeCounts.set(k,(wedgeCounts.get(k)||0)+1);}}
  perP.push({id:n.id,P:pi,incidentSP:sps.length,sfRawOccurrences:sfOcc.length,sfUniquePairs:new Set(sfOcc.map(o=>o.sp+':'+o.face)).size,wedges:wedges.length,uniqueCells:new Set(wedges.map(w=>w.cell)).size,directPairs,occMatchDist:occMatchCounts.reduce((a,v)=>(a[v]=(a[v]||0)+1,a),{}),wedgesWithMulti: [...wedgeCounts.values()].filter(v=>v>1).length,maxWedgeMatches:Math.max(...wedgeCounts.values()),minWedgeMatches:Math.min(...wedgeCounts.values()),unmatchedOccurrences:occMatchCounts.filter(v=>v===0).length});
}
const global=require('/tmp/bh-scan.json');
const wedgeMatchCounts=global.wedges.map(w=>global.wedgeMatch[w.id+':'+w.cell+':'+w.pos]||0);
const globalWedgeDist=wedgeMatchCounts.reduce((a,v)=>(a[v]=(a[v]||0)+1,a),{});
console.log(JSON.stringify({perP,globalWedgeDist},null,1));
