'use strict';
const fs=require('fs'),path=require('path');
const HOME=process.env.HOME||'/home/rayna',REPO=path.join(HOME,'文档/origami-simulator-cli'),ART=path.join(REPO,'artifacts');
const {loadCase,M}=require(path.join(ART,'m6-59-d','pipeline.js'));
const c=loadCase('Tessellations_FTpoly7.fold');
const profiles=fs.readFileSync(path.join(ART,'m6-59-bj','bj1-identity-evidence-profiles.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
const bf3=fs.readFileSync(path.join(ART,'m6-59-bf','bf3-ordered-boundary-registry.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
const byId=new Map(profiles.map(p=>[p.identity_id,p]));
function detail(ia,ib){
  const A=byId.get(ia),B=byId.get(ib); const PA=A.structural_incidence.p_mapping,PB=B.structural_incidence.p_mapping;
  const spA=new Set(A.structural_incidence.sp_ids),spB=new Set(B.structural_incidence.sp_ids); const sharedSP=[...spA].filter(x=>spB.has(x));
  const seA=A.structural_incidence.se_line_multiset.map(x=>x.sp+':'+x.line_id).sort(),seB=B.structural_incidence.se_line_multiset.map(x=>x.sp+':'+x.line_id).sort();
  const lineA=new Set(A.structural_incidence.se_line_multiset.map(x=>x.line_id)),lineB=new Set(B.structural_incidence.se_line_multiset.map(x=>x.line_id));
  const sharedLines=[...lineA].filter(x=>lineB.has(x));
  const sfA=A.structural_incidence.sf_raw_occurrences.map(x=>x.sp+':'+x.face),sfB=B.structural_incidence.sf_raw_occurrences.map(x=>x.sp+':'+x.face);
  const sfSetA=new Set(sfA),sfSetB=new Set(sfB); const sharedSF=[...sfSetA].filter(x=>sfSetB.has(x));
  const faceA=new Set(A.structural_incidence.sf_raw_occurrences.map(x=>x.face)),faceB=new Set(B.structural_incidence.sf_raw_occurrences.map(x=>x.face));
  const sharedFaces=[...faceA].filter(x=>faceB.has(x));
  const cpA=new Map(A.structural_incidence.cp_cell_occurrences.map(o=>[o.cell,o])),cpB=new Map(B.structural_incidence.cp_cell_occurrences.map(o=>[o.cell,o]));
  const sharedCells=[...cpA.keys()].filter(x=>cpB.has(x));
  const cycA=bf3.find(x=>x.id===ia).local_order.cycle_vertices_neighbor_ids, cycB=bf3.find(x=>x.id===ib).local_order.cycle_vertices_neighbor_ids;
  const nbrA=new Set(cycA),nbrB=new Set(cycB); const sharedNbr=[...nbrA].filter(x=>nbrB.has(x));
  return {pair:[ia,ib],PA,PB,sharedSP,sharedLines,sharedSFCount:sharedSF.length,sharedSF,sharedFaces:sharedFaces.length,sharedCPCells:sharedCells,sharedNeighborVerts:sharedNbr,cycA,cycB,cycleLen:[cycA.length,cycB.length],sharedEdges:sharedSP.length,sharedWedgePairsByCell:sharedCells.length,sharedSEPairs:seA.filter(x=>seB.includes(x)).length};
}
console.log(JSON.stringify({comp4:detail(50,682),comp1:detail(62,7628)},null,1));
