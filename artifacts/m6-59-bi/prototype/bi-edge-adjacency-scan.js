'use strict';
const fs = require('fs');
const path = require('path');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const { loadCase } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const bf3 = fs.readFileSync(path.join(ART, 'm6-59-bf', 'bf3-ordered-boundary-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const spKey=(a,b)=>[a,b].sort((x,y)=>x-y).join('|');
const spMap=new Map(); for(let sp=0; sp<c.SP.length; sp++){const k=spKey(...c.SP[sp]); if(!spMap.has(k))spMap.set(k,[]); spMap.get(k).push(sp);}
const refs=[];
for(const n of bf3){
  const pi=n.P, id=n.id;
  for(let ci=0; ci<c.CP.length; ci++){
    const C=c.CP[ci];
    for(let k=0;k<C.length;k++){
      if(C[k]!==pi) continue;
      const prev=C[(k-1+C.length)%C.length], next=C[(k+1)%C.length];
      const wedgeId=`P${pi}:cell${ci}:pos${k}`;
      const inc=spMap.get(spKey(prev,pi))||[], out=spMap.get(spKey(pi,next))||[];
      refs.push({id,P:pi,cell:ci,pos:k,wedgeId,prev,next,role:'incoming',edge:[prev,pi],sp:inc});
      refs.push({id,P:pi,cell:ci,pos:k,wedgeId,prev,next,role:'outgoing',edge:[pi,next],sp:out});
    }
  }
}
const grp=new Map();
for(const r of refs){
  const sp=r.sp.length===1?r.sp[0]:'UNMAPPED/AMBIG:'+r.sp.join(',');
  const k=r.id+'|'+sp;
  if(!grp.has(k))grp.set(k,{id:r.id,P:r.P,sp,refs:[],wedges:new Set(),cells:new Set(),positions:new Set()});
  const g=grp.get(k); g.refs.push(r); g.wedges.add(r.wedgeId); g.cells.add(r.cell); g.positions.add(r.pos);
}
const groups=[...grp.values()].map(g=>({id:g.id,P:g.P,sp:g.sp,total:g.refs.length,incoming:g.refs.filter(r=>r.role==='incoming').length,outgoing:g.refs.filter(r=>r.role==='outgoing').length,wedgeCount:g.wedges.size,cellCount:g.cells.size,duplicateWithinWedge:g.refs.length>new Set(g.refs.map(r=>r.wedgeId)).size,anomaly:g.refs.length===2&&g.wedges.size===2&&g.cells.size===2&&g.refs.filter(r=>r.role==='incoming').length===1?'EXPECTED_TWO_WEDGE_REFERENCES':(g.refs.length===2?'EXPECTED_TWO_WEDGE_REFERENCES':'OTHER')}));
console.log(JSON.stringify({refs:refs.length,unmapped:refs.filter(r=>r.sp.length!==1).length,groups:groups.length,anomalies:groups.filter(g=>g.anomaly!=='EXPECTED_TWO_WEDGE_REFERENCES'),patterns:groups.reduce((a,g)=>{const k=`${g.total}/${g.wedgeCount}/${g.cellCount}/in${g.incoming}out${g.outgoing}`;a[k]=(a[k]||0)+1;return a;},{}),sample:groups.slice(0,10)},null,1));
fs.writeFileSync('/tmp/bi-groups.json', JSON.stringify({refs,groups},null,1));
