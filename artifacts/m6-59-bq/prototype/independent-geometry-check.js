'use strict';
const fs=require('fs'),path=require('path');
const HOME=process.env.HOME||'/home/rayna',REPO=path.join(HOME,'文档/origami-simulator-cli'),ART=path.join(REPO,'artifacts');
const {loadCase}=require(path.join(ART,'m6-59-d','pipeline.js'));
const c=loadCase('Tessellations_FTpoly7.fold');
const eps=Math.min(...c.L.map(([a,b])=>Math.hypot(b[0]-a[0],b[1]-a[1])))/Math.pow(2,c.eps_i);
const ay=fs.readFileSync(path.join(ART,'m6-59-ay','ay3-conformance-registry.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
const az=fs.readFileSync(path.join(ART,'m6-59-az','az3-finite-segment-registry.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
const bp=fs.readFileSync(path.join(ART,'m6-59-bp','bp2-event-fixture-registry.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
const azBy=new Map(az.map(r=>[r.seq,r])), bpBy=new Map(bp.map(r=>[r.seq,r]));
function distLine(p, seg){const [a,b]=seg;const dx=b[0]-a[0],dy=b[1]-a[1];const len=Math.hypot(dx,dy);return Math.abs(dx*(p[1]-a[1])-dy*(p[0]-a[0]))/len;}
function segMetrics(p,seg){const [a,b]=seg;const dx=b[0]-a[0],dy=b[1]-a[1];const L2=dx*dx+dy*dy;const t=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L2;const tc=Math.max(0,Math.min(1,t));const foot=[a[0]+t*dx,a[1]+t*dy];const cl=[a[0]+tc*dx,a[1]+tc*dy];return {inside:t>=0&&t<=1,perp:Math.hypot(p[0]-foot[0],p[1]-foot[1]),sd:Math.hypot(p[0]-cl[0],p[1]-cl[1]),t};}
function sideOk(p,ids){return ids.some(li=>{const m=segMetrics(p,c.L[li]);return m.inside&&m.perp<eps;});}
function classPair(s,z){const so=s, zo=z; return so&&zo?'BOTH_CONFORMANT':so?'SURVIVOR_ONLY_CONFORMANT':zo?'Z_ONLY_CONFORMANT':'NEITHER_CONFORMANT';}
let supportMatch=0, finiteMatch=0, exactClsMatch=0, exactRefMatch=0, finiteDiff=[];
for(const r of ay){const b=bpBy.get(r.seq); const sO=sideOk(r.survivor_coord,r.left_line_ids)&&sideOk(r.survivor_coord,r.right_line_ids); const zO=sideOk(r.z_coord,r.left_line_ids)&&sideOk(r.z_coord,r.right_line_ids); const cls=classPair(sO,zO); const azr=azBy.get(r.seq);
 if(cls===b.event_features.finite_segment_per_side && cls===azr.primary_per_side_class) finiteMatch++; else finiteDiff.push({seq:r.seq,calc:cls,bp:b.event_features.finite_segment_per_side,az:azr.primary_per_side_class});
 const supBoth=r.on_source_lines_within_eps_survivor&&r.on_source_lines_within_eps_z; if((supBoth?'BOTH_CONFORMANT':'OTHER')===b.event_features.support_line_primary && supBoth===true) supportMatch++;
 // raw exact intersection first line pair
 const A=c.L[r.left_line_ids[0]],B=c.L[r.right_line_ids[0]]; const [p1,p2]=A,[p3,p4]=B; const dx12=p1[0]-p2[0],dx34=p3[0]-p4[0],dy12=p1[1]-p2[1],dy34=p3[1]-p4[1]; const den=dx12*dy34-dx34*dy12; let x=null; if(Math.abs(den)>=eps*eps){x=[((p1[0]*p2[1]-p1[1]*p2[0])*dx34-(p3[0]*p4[1]-p3[1]*p4[0])*dx12)/den, ((p1[0]*p2[1]-p1[1]*p2[0])*dy34-(p3[0]*p4[1]-p3[1]*p4[0])*dy12)/den];}
 if(!x) continue;
 const ds=Math.hypot(r.survivor_coord[0]-x[0],r.survivor_coord[1]-x[1]), dz=Math.hypot(r.z_coord[0]-x[0],r.z_coord[1]-x[1]);
 const cl2=ds<eps&&dz<eps?'BOTH':ds<eps?'SURVIVOR_ONLY':dz<eps?'Z_ONLY':'NEITHER';
 if(cl2===r.secondary_exact_x_class) exactClsMatch++;
 if(Math.hypot(x[0]-r.source_exact_x[0],x[1]-r.source_exact_x[1])<1e-12) exactRefMatch++;
}
console.log(JSON.stringify({n:ay.length,supportMatch,finiteMatch,exactClsMatch,exactRefMatch,finiteDiff:finiteDiff.slice(0,10)},null,1));
