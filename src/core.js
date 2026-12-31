
'use strict';
(function(root){
const COLORS=['#f3e7d3','#e8b028','#e5484d','#57ab5a','#4d9de0','#c77dff'];
const TOOLS=['pen','line','rect','ellipse','eraser'];
function clampNum(v,lo,hi,dflt){const n=Number(v);return isFinite(n)?Math.min(hi,Math.max(lo,n)):dflt;}
function cleanStroke(o){
 if(!o||typeof o!=='object'||Array.isArray(o))throw new Error('Invalid stroke in import.');
 const tool=TOOLS.includes(o.tool)?o.tool:'pen';
 const color=COLORS.find(c=>c===String(o.color||'').toLowerCase())||COLORS[0];
 const width=clampNum(o.width,1,40,3);
 const rawPts=Array.isArray(o.points)?o.points:[];
 if(rawPts.length>20000)throw new Error('A stroke has too many points.');
 const points=[];
 for(const p of rawPts){
  if(!Array.isArray(p)||p.length<2)continue;
  const x=Number(p[0]),y=Number(p[1]);
  if(!isFinite(x)||!isFinite(y))continue;
  points.push([Math.round(clampNum(x,0,960,0)*10)/10,Math.round(clampNum(y,0,540,0)*10)/10]);}
 return{tool,color,width,points};
}
function sanitize(input){
 const src=input&&typeof input==='object'?input:null;
 const arr=Array.isArray(input)?input:(src&&Array.isArray(src.strokes)?src.strokes:null);
 if(!arr)throw new Error('Import must contain a list of strokes.');
 if(arr.length>5000)throw new Error('Too many strokes (max 5000).');
 const strokes=arr.map(cleanStroke).filter(s=>s.points.length>0);
 const total=strokes.reduce((a,s)=>a+s.points.length,0);
 if(total>400000)throw new Error('Board has too many points (max 400000).');
 return{strokes,grid:src?src.grid!==false:true};
}
function parseImport(text){let data;try{data=JSON.parse(text);}catch(_){throw new Error('That file is not valid JSON.');}return sanitize(data);}
function simplify(points,minDist){
 const pts=points||[];if(pts.length<=2)return pts.slice();
 const d=minDist==null?1.5:minDist;const out=[pts[0]];
 for(let i=1;i<pts.length-1;i++){
  const last=out[out.length-1];
  if(Math.hypot(pts[i][0]-last[0],pts[i][1]-last[1])>=d)out.push(pts[i]);}
 out.push(pts[pts.length-1]);return out;
}
function bounds(strokes){
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,points=0;
 for(const s of strokes||[])for(const p of s.points){points+=1;
  minX=Math.min(minX,p[0]);minY=Math.min(minY,p[1]);maxX=Math.max(maxX,p[0]);maxY=Math.max(maxY,p[1]);}
 if(!points)return null;
 return{minX,minY,maxX,maxY,width:maxX-minX,height:maxY-minY,points};
}
function strokeLength(s){
 if(!s||s.points.length<2)return 0;
 if(s.tool==='rect'||s.tool==='ellipse'){
  const a=s.points[0],b=s.points[s.points.length-1];
  return 2*(Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]));}
 let total=0;
 for(let i=1;i<s.points.length;i++)total+=Math.hypot(s.points[i][0]-s.points[i-1][0],s.points[i][1]-s.points[i-1][1]);
 return total;
}
function sampleBoard(){
 return sanitize({grid:true,strokes:[
  {tool:'rect',color:'#e8b028',width:3,points:[[60,60],[420,220]]},
  {tool:'pen',color:'#f3e7d3',width:3,points:[[90,120],[160,90],[230,140],[300,100],[380,140]]},
  {tool:'ellipse',color:'#e5484d',width:3,points:[[480,70],[640,200]]},
  {tool:'line',color:'#57ab5a',width:3,points:[[90,280],[640,280]]}]});
}
const api={COLORS,TOOLS,cleanStroke,sanitize,parseImport,simplify,bounds,strokeLength,sampleBoard};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.WhiteboardCore=api;
})(typeof window!=='undefined'?window:globalThis);
