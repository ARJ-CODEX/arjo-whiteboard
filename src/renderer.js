
'use strict';
const $=(s,r)=>(r||document).querySelector(s);
const $$=(s,r)=>Array.from((r||document).querySelectorAll(s));
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
let toastTimer=null;
function toast(msg){let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';t.setAttribute('role','status');document.body.appendChild(t);}t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true;},3800);}
function confirmDialog(title,message,label){return new Promise(resolve=>{const back=document.createElement('div');back.className='modal-back';back.innerHTML='<div class="modal" role="dialog" aria-modal="true"><h3></h3><p></p><div class="row"><button class="btn btn-ghost" data-a="cancel">Cancel</button><button class="btn" data-a="ok"></button></div></div>';back.querySelector('h3').textContent=title;back.querySelector('p').textContent=message;back.querySelector('[data-a="ok"]').textContent=label||'Confirm';const done=v=>{back.remove();document.removeEventListener('keydown',onKey);resolve(v);};const onKey=e=>{if(e.key==='Escape')done(false);};document.addEventListener('keydown',onKey);back.addEventListener('click',e=>{if(e.target===back)done(false);const a=e.target.getAttribute&&e.target.getAttribute('data-a');if(a==='ok')done(true);if(a==='cancel')done(false);});document.body.appendChild(back);back.querySelector('[data-a="cancel"]').focus();});}
function promptDialog(title,label,initial){return new Promise(resolve=>{const back=document.createElement('div');back.className='modal-back';back.innerHTML='<div class="modal" role="dialog" aria-modal="true"><h3></h3><label><span></span><input></label><div class="row"><button class="btn btn-ghost" data-a="cancel">Cancel</button><button class="btn" data-a="ok">OK</button></div></div>';back.querySelector('h3').textContent=title;back.querySelector('label span').textContent=label;const input=back.querySelector('input');input.value=initial||'';const done=v=>{back.remove();document.removeEventListener('keydown',onKey);resolve(v);};const onKey=e=>{if(e.key==='Escape')done(null);if(e.key==='Enter')done(input.value);};document.addEventListener('keydown',onKey);back.addEventListener('click',e=>{if(e.target===back)done(null);const a=e.target.getAttribute&&e.target.getAttribute('data-a');if(a==='ok')done(input.value);if(a==='cancel')done(null);});document.body.appendChild(back);input.focus();input.select();});}
function showView(name){$$('.view').forEach(v=>v.classList.toggle('is-active',v.id==='view-'+name));$$('.nav-item').forEach(n=>n.classList.toggle('is-active',n.dataset.view===name));closeDrawer();}
function openDrawer(){$('#drawer').classList.add('is-open');$('#backdrop').hidden=false;$('#menuBtn').setAttribute('aria-expanded','true');}
function closeDrawer(){$('#drawer').classList.remove('is-open');$('#backdrop').hidden=true;$('#menuBtn').setAttribute('aria-expanded','false');}
document.addEventListener('DOMContentLoaded',()=>{
 $('#menuBtn').addEventListener('click',openDrawer);
 $('#drawerClose').addEventListener('click',closeDrawer);
 $('#backdrop').addEventListener('click',closeDrawer);
 $$('.nav-item').forEach(n=>n.addEventListener('click',()=>showView(n.dataset.view)));
 $$('.arj-links a').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();if(window.appApi)window.appApi.openExternal(a.href);}));
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer();});
 if(typeof initApp==='function')initApp();
});
async function saveText(name,text){const r=await window.appApi.saveText({name,text});if(r&&r.ok)toast('Saved to '+r.path);else if(r&&!r.canceled)toast(r.error||'Save failed.');return r;}
async function copyText(text,label){const r=await window.appApi.copy(text);toast(r&&r.ok?(label||'Copied.'):((r&&r.error)||'Copy failed.'));}


const C=window.WhiteboardCore;const KEY='arjo-whiteboard-v1';
const LOGICAL_W=960,LOGICAL_H=540;
let board,tool='pen',color=C.COLORS[0],current=null,redoStack=[],activePointer=null;
function save(){try{localStorage.setItem(KEY,JSON.stringify(board));}
 catch(_){toast('Could not autosave (storage full?). Export JSON or PNG to keep this board.');}}
function load(){try{const raw=localStorage.getItem(KEY);if(raw){board=C.sanitize(JSON.parse(raw));return;}}catch(_){}board=C.sampleBoard();}
function drawStroke(ctx,s,scale){
 if(!s.points.length)return;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 ctx.strokeStyle=s.tool==='eraser'?'#17110c':s.color;
 ctx.lineWidth=s.width*scale*(s.tool==='eraser'?3:1);
 const pts=s.points.map(p=>[p[0]*scale,p[1]*scale]);
 ctx.beginPath();
 if(s.tool==='rect'&&pts.length>=2){const a=pts[0],b=pts[pts.length-1];
  ctx.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);}
 else if(s.tool==='ellipse'&&pts.length>=2){const a=pts[0],b=pts[pts.length-1];
  ctx.ellipse((a[0]+b[0])/2,(a[1]+b[1])/2,Math.abs(b[0]-a[0])/2,Math.abs(b[1]-a[1])/2,0,0,Math.PI*2);ctx.stroke();}
 else{ctx.moveTo(pts[0][0],pts[0][1]);
  if(pts.length===1)ctx.lineTo(pts[0][0]+0.1,pts[0][1]+0.1);
  for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);
  ctx.stroke();}
 ctx.restore();
}
function renderTo(ctx,w,h){
 const scale=w/LOGICAL_W;
 ctx.fillStyle='#17110c';ctx.fillRect(0,0,w,h);
 if(board.grid){ctx.strokeStyle='rgba(232,176,40,0.13)';ctx.lineWidth=1;ctx.beginPath();
  for(let x=0;x<=LOGICAL_W;x+=40){ctx.moveTo(x*scale,0);ctx.lineTo(x*scale,h);}
  for(let y=0;y<=LOGICAL_H;y+=40){ctx.moveTo(0,y*scale);ctx.lineTo(w,y*scale);}
  ctx.stroke();}
 board.strokes.forEach(s=>drawStroke(ctx,s,scale));
 if(current)drawStroke(ctx,current,scale);
}
function redraw(){
 const canvas=$('#board');const rect=canvas.getBoundingClientRect();
 const dpr=Math.min(2,window.devicePixelRatio||1);
 const w=Math.max(200,Math.round(rect.width*dpr));
 const h=Math.round(w*LOGICAL_H/LOGICAL_W);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 renderTo(canvas.getContext('2d'),canvas.width,canvas.height);
 const b=C.bounds(board.strokes);
 $('#stats').textContent=board.strokes.length+' stroke(s)'+(b?' \u00b7 '+b.points+' point(s)':'')+' \u00b7 autosaved locally';
 $('#undoBtn').disabled=!board.strokes.length;
 $('#redoBtn').disabled=!redoStack.length;
}
function posOf(e){const rect=$('#board').getBoundingClientRect();
 const clamp=(v,hi)=>Math.min(hi,Math.max(0,v));
 return[clamp(Math.round((e.clientX-rect.left)/rect.width*LOGICAL_W*10)/10,LOGICAL_W),
        clamp(Math.round((e.clientY-rect.top)/rect.height*LOGICAL_H*10)/10,LOGICAL_H)];}
function initApp(){load();$('#gridChk').checked=board.grid;
 $('#colors').innerHTML=C.COLORS.map((c,i)=>'<button class="swatch sw'+i+(c===color?' is-active':'')+'" data-color="'+c+'" aria-label="Color '+c+'"></button>').join('');
 redraw();
 window.addEventListener('resize',redraw);
 $$('.tool-btn').forEach(b=>b.addEventListener('click',()=>{
  tool=b.dataset.tool;
  $$('.tool-btn').forEach(x=>{x.classList.toggle('is-active',x===b);x.classList.toggle('btn-ghost',x!==b);});}));
 $('#colors').addEventListener('click',e=>{const b=e.target.closest('[data-color]');if(!b)return;
  color=b.dataset.color;
  $$('#colors .swatch').forEach(x=>x.classList.toggle('is-active',x===b));
  if(tool==='eraser')$$('.tool-btn')[0].click();});
 const canvas=$('#board');
 canvas.addEventListener('pointerdown',e=>{
  if(current)return;
  e.preventDefault();canvas.setPointerCapture(e.pointerId);activePointer=e.pointerId;
  current={tool,color,width:+$('#widthSel').value,points:[posOf(e)]};redraw();});
 canvas.addEventListener('pointermove',e=>{
  if(!current||e.pointerId!==activePointer)return;const p=posOf(e);
  if(current.tool==='pen'||current.tool==='eraser'){
   const last=current.points[current.points.length-1];
   if(Math.hypot(p[0]-last[0],p[1]-last[1])>=1)current.points.push(p);}
  else current.points=[current.points[0],p];
  redraw();});
 function finish(e){
  if(!current||(e&&e.pointerId!==activePointer))return;
  let pts=C.simplify(current.points);
  for(let d=3;pts.length>20000&&d<200;d*=2)pts=C.simplify(pts,d);
  current.points=pts;
  const total=board.strokes.reduce((a,x)=>a+x.points.length,0);
  if(board.strokes.length>=5000)toast('Board is full (5000 strokes). Export JSON or PNG, then clear.');
  else if(total+pts.length>400000)toast('Board point limit reached. Export JSON or PNG, then clear.');
  else if(pts.length){board.strokes.push(current);redoStack=[];}
  current=null;activePointer=null;save();redraw();}
 canvas.addEventListener('pointerup',finish);
 canvas.addEventListener('pointercancel',e=>{if(e.pointerId===activePointer){current=null;activePointer=null;redraw();}});
 $('#undoBtn').addEventListener('click',()=>{
  const s=board.strokes.pop();if(s)redoStack.push(s);save();redraw();});
 $('#redoBtn').addEventListener('click',()=>{
  const s=redoStack.pop();if(s)board.strokes.push(s);save();redraw();});
 document.addEventListener('keydown',e=>{
  if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();
   if(e.shiftKey)$('#redoBtn').click();else $('#undoBtn').click();}});
 $('#gridChk').addEventListener('change',()=>{board.grid=$('#gridChk').checked;save();redraw();});
 $('#clearBtn').addEventListener('click',async()=>{
  if(!board.strokes.length)return;
  if(!await confirmDialog('Clear board','Remove all '+board.strokes.length+' stroke(s)? Export first if you want to keep them.','Clear'))return;
  redoStack=board.strokes.slice().reverse();board.strokes=[];save();redraw();
  toast('Board cleared. Redo brings strokes back one by one.');});
 $('#exportPng').addEventListener('click',async()=>{
  const off=document.createElement('canvas');off.width=LOGICAL_W*2;off.height=LOGICAL_H*2;
  renderTo(off.getContext('2d'),off.width,off.height);
  const dataUrl=off.toDataURL('image/png');
  const r=await window.appApi.saveBinary({name:'whiteboard.png',base64:dataUrl.split(',')[1]});
  if(r&&r.ok)toast('Saved to '+r.path);else if(r&&!r.canceled)toast(r.error||'Save failed.');});
 $('#exportJson').addEventListener('click',()=>saveText('whiteboard.json',
  JSON.stringify({app:'ARJO Whiteboard',version:1,grid:board.grid,strokes:board.strokes},null,2)));
 $('#importJson').addEventListener('click',async()=>{
  const r=await window.appApi.openText({filters:[{name:'Whiteboard JSON',extensions:['json']}]});
  if(!r.ok){if(!r.canceled)toast(r.error);return;}
  try{const imported=C.parseImport(r.text);
   if(!await confirmDialog('Import board','Replace the current board with '+imported.strokes.length+' imported stroke(s)?','Replace'))return;
   board=imported;redoStack=[];$('#gridChk').checked=board.grid;save();redraw();toast('Board imported.');}
  catch(err){toast('Import rejected: '+err.message+' Your board is unchanged.');}});
}
