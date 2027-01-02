'use strict';
const fs=require('fs'),path=require('path');
const HOME=process.env.HOME||'/home/rayna',REPO=path.join(HOME,'文档/origami-simulator-cli'),ART=path.join(REPO,'artifacts');
const {loadCase}=require(path.join(ART,'m6-59-d','pipeline.js'));
const S=require('./sweep-context-reconstruct.js');
const c=loadCase('Tessellations_FTpoly7.fold');
const eps=Math.min(...c.L.map(([a,b])=>Math.hypot(b[0]-a[0],b[1]-a[1])))/Math.pow(2,c.eps_i);
const af2=fs.readFileSync(path.join(ART,'m6-59-af','af2-nontransitive-merge-events.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
const ay=fs.readFileSync(path.join(ART,'m6-59-ay','ay3-conformance-registry.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
const bp=fs.readFileSync(path.join(ART,'m6-59-bp','bp2-event-fixture-registry.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
const ctxRes=S.replaySweepWithLogging(c.L,eps,{targetSeqs:af2.map(e=>e.seq)});
const ctxBy=new Map(ctxRes.log.source_contexts.map(x=>[x.seq,x]));
const ayBy=new Map(ay.map(x=>[x.seq,x])), bpBy=new Map(bp.map(x=>[x.seq,x]));
function lineInt(p1,d1,p2,d2,scale){const q1=[p1[0]+scale*d1[0],p1[1]+scale*d1[1]], q2=[p2[0]+scale*d2[0],p2[1]+scale*d2[1]]; const dx12=p1[0]-q1[0],dx34=p2[0]-q2[0],dy12=p1[1]-q1[1],dy34=p2[1]-q2[1]; const den=dx12*dy34-dx34*dy12; if(Math.abs(den)<1e-30)return null; return [((p1[0]*q1[1]-p1[1]*q1[0])*dx34-(p2[0]*q2[1]-p2[1]*q2[0])*dx12)/den, ((p1[0]*q1[1]-p1[1]*q1[0])*dy34-(p2[0]*q2[1]-p2[1]*q2[0])*dy12)/den];}
let xReconMatchAY=0,maxDiff=0,leftMatch=0,rightMatch=0,c4=0,c4Match=0,c4tie=0,c4MatchBP=0;
for(const ev of af2){const ctx=ctxBy.get(ev.seq), a=ayBy.get(ev.seq), b=bpBy.get(ev.seq); if(!ctx||!ctx.support_1||!ctx.support_2) continue; const x=lineInt(ctx.support_1.anchor,ctx.support_1.direction,ctx.support_2.anchor,ctx.support_2.direction,ctx.scale); if(!x) continue; const d=Math.hypot(x[0]-a.source_exact_x[0],x[1]-a.source_exact_x[1]); if(d<1e-12)xReconMatchAY++; if(d>maxDiff)maxDiff=d; if(JSON.stringify(ctx.left_line_ids)===JSON.stringify(a.left_line_ids))leftMatch++; if(JSON.stringify(ctx.right_line_ids)===JSON.stringify(a.right_line_ids))rightMatch++;
 const ds=Math.hypot(a.survivor_coord[0]-x[0],a.survivor_coord[1]-x[1]); const dz=Math.hypot(a.z_coord[0]-x[0],a.z_coord[1]-x[1]); const sel=ds<dz?'SURVIVOR':dz<ds?'Z':'TIE'; if(sel==='TIE')c4tie++; if(sel===b.candidate_outputs.C4.selected_identity)c4MatchBP++; }
console.log({ctx:ctxRes.log.source_contexts.length,xReconMatchAY,maxDiff,leftMatch,rightMatch,c4MatchBP,c4tie});
