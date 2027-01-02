'use strict';
const fs = require('fs');
const path = require('path');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const bc3 = fs.readFileSync(path.join(ART, 'm6-59-bc', 'bc3-identity-node-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const bc4 = JSON.parse(fs.readFileSync(path.join(ART, 'm6-59-bc', 'bc4-component-registry.json'), 'utf8'));
const bb3 = fs.readFileSync(path.join(ART, 'm6-59-bb', 'bb3-provenance-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const bd3 = fs.readFileSync(path.join(ART, 'm6-59-bd', 'bd3-component-provenance-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const compOf = new Map();
for (const n of bc3) compOf.set(n.id, n.component_index);
const roleEvents = new Map();
for (const r of bb3) {
  for (const [role, obj] of [['S', r.survivor], ['Z', r.z]]) {
    if (!roleEvents.has(obj.id)) roleEvents.set(obj.id, []);
    roleEvents.get(obj.id).push({ seq: r.seq, role });
  }
}
const roleSummary = [...roleEvents.entries()].map(([id, evs]) => {
  evs.sort((a, b) => a.seq - b.seq);
  let switches = 0;
  for (let i = 1; i < evs.length; i++) if (evs[i].role !== evs[i - 1].role) switches++;
  return { id, component: compOf.get(id), event_count: evs.length, s: evs.filter(e => e.role === 'S').length, z: evs.filter(e => e.role === 'Z').length, both: evs.some(e=>e.role==='S') && evs.some(e=>e.role==='Z'), switches, first_role: evs[0].role, last_role: evs[evs.length - 1].role, sequence: evs.map(e => e.role + '@' + e.seq).join(',') };
}).filter(x => x.both).sort((a,b)=>a.id-b.id);
function incidence(pi) {
  const sps=[], ses=new Set(), sf=new Set(), faces=new Set(), cells=new Set();
  for (let sp=0; sp<c.SP.length; sp++) {
    const pair=c.SP[sp];
    if (pair[0]!==pi && pair[1]!==pi) continue;
    sps.push(sp);
    for (const l of c.SE[sp]||[]) ses.add(l);
    for (const f of (c.sfMap.get(M.encode_order_pair(pair))||[])) {
      faces.add(f); sf.add(sp+':'+f);
      for (const cell of c.FC[f]||[]) cells.add(cell);
    }
  }
  return {sp:sps, se:[...ses].sort((a,b)=>a-b), sf:[...sf].sort(), faces:[...faces].sort((a,b)=>a-b), cells:cells.size};
}
const pids=bc3.filter(n=>n.final_P!==null);
const pDetails=pids.map(n=>({id:n.id,component:n.component_index,P:n.final_P,inc:incidence(n.final_P)}));
const pairDir={};
for(const r of bb3){const k=[r.survivor.id,r.z.id].sort((a,b)=>a-b).join('|'); const a=Number(k.split('|')[0]),b=Number(k.split('|')[1]); if(!pairDir[k])pairDir[k]={a,b,a_s_b_z:0,b_s_a_z:0,events:[]}; if(r.survivor.id===a)pairDir[k].a_s_b_z++; else pairDir[k].b_s_a_z++; pairDir[k].events.push(r.seq);}
console.log(JSON.stringify({
  bothRoleSummary: roleSummary,
  pairDirections: Object.entries(pairDir).map(([k,v])=>({pair:k,...v,component:compOf.get(v.a),mixed_direction:v.a_s_b_z>0&&v.b_s_a_z>0})),
  pDetails: pDetails.map(x=>({...x,inc:{...x.inc,sp:x.inc.sp.length,se:x.inc.se,sp_ids:x.inc.sp,sf_count:x.inc.sf.length,faces:x.inc.faces,cells:x.inc.cells}}))
},null,1));
fs.writeFileSync('/tmp/be-scan.json', JSON.stringify({roleSummary,pairDir,pDetails},null,1));
