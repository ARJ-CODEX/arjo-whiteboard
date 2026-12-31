
'use strict';const test=require('node:test');const assert=require('node:assert');const C=require('../src/core.js');
test('sanitize strokes, colors, tools, junk points',()=>{
 const b=C.sanitize({grid:false,strokes:[
  {tool:'pen',color:'#e8b028',width:99,points:[[1,2],[3,4],'junk',[NaN,5]]},
  {tool:'spray',color:'red',points:[[0,0]]},
  {tool:'pen',points:[]}]});
 assert.strictEqual(b.grid,false);assert.strictEqual(b.strokes.length,2);
 assert.strictEqual(b.strokes[0].width,40);assert.strictEqual(b.strokes[0].points.length,2);
 assert.strictEqual(b.strokes[1].tool,'pen');assert.strictEqual(b.strokes[1].color,C.COLORS[0]);
 assert.throws(()=>C.parseImport('{bad'),/not valid JSON/);
 assert.throws(()=>C.sanitize({strokes:new Array(5001).fill({points:[[0,0]]})}),/Too many strokes/);});
test('simplify keeps endpoints and drops dense points',()=>{
 const pts=[[0,0],[0.4,0],[0.8,0],[5,0],[5.4,0],[10,0]];
 const out=C.simplify(pts,1.5);
 assert.deepStrictEqual(out[0],[0,0]);assert.deepStrictEqual(out[out.length-1],[10,0]);
 assert.ok(out.length<pts.length);
 assert.deepStrictEqual(C.simplify([[1,1]]),[[1,1]]);});
test('bounds and stroke length',()=>{
 const b=C.sampleBoard();const bb=C.bounds(b.strokes);
 assert.ok(bb.points>5);assert.ok(bb.width>400);
 assert.strictEqual(C.bounds([]),null);
 assert.ok(Math.abs(C.strokeLength({tool:'line',points:[[0,0],[3,4]]})-5)<1e-9);
 assert.strictEqual(C.strokeLength({tool:'rect',points:[[0,0],[10,5]]}),30);});

test('regression: imported points clamped to board, color case-insensitive',()=>{
 const b=C.sanitize({strokes:[{tool:'pen',color:'#E5484D',points:[[-500,9999],[2000,-5]]}]});
 assert.strictEqual(b.strokes[0].color,'#e5484d');
 assert.deepStrictEqual(b.strokes[0].points,[[0,540],[960,0]]);});
