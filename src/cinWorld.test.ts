import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {loadAppSource} from './loadAppSource.ts';

const src=loadAppSource();
function part(from:string,to:string){
  const start=src.indexOf(from),end=src.indexOf(to,start);
  assert.ok(start>=0&&end>start);
  return src.slice(start,end);
}
const engine=vm.runInNewContext([
  part('const MV_CUTS =','function setupCueEditor('),
  part('const CIN_LOOKS=', '  if (!gl) {'),
  part('function smoothstep(', 'function rotPoint('),
  part('function extractSpectrum24(', 'function createSpectrumTriggerState('),
  '({cinWorld,cinSky,cinAngel,cinDetails,cinGrade,cinRearType,cinPose,cinDrag,cinPart,shardY,extractSpectrum24,mvFrame,MV_CUTS,CIN_LOOKS})'
].join('\n'));
const world=(s:number,sky='auto')=>engine.cinWorld('riddance',s,engine.mvFrame('riddance',s),Array(24).fill(.44),.8,.45,sky);
test('Eight lighting scripts, continuous drop entrance, reversible seek and weather override',()=>{
  assert.deepEqual(Object.keys(engine.CIN_LOOKS).sort(),Object.keys(engine.MV_CUTS).sort());
  assert.equal(new Set(Object.values(engine.CIN_LOOKS).map(String)).size,8);
  assert.equal(world(55).charge,0);assert.ok(world(59.99).charge>.99);
  assert.ok(world(60).charge>.99);assert.equal(world(60.5).flare,1);
  assert.equal(world(65).flare,0);assert.equal(world(60.5).flare,1);
  assert.equal(world(59).weather,'rain');assert.equal(world(59,'snow').weather,'snow');
  assert.equal(engine.cinWorld(null,0,null,[],0,0).flare,0);
});
test('Wing pulls have bounded travel, keep roots fixed and release without changing facial pose',()=>{
  const state:any={},ref={};
  const pose=(s:any,still=false)=>engine.cinPose(s,1,1/30,0,0,0,0,0,1,still,1,1);
  engine.cinDrag(state,engine.cinPart(.16,.5),0,-7);
  assert.equal(state.pullL,1);assert.equal(state.pullR,0);
  const p=pose(state),q=pose(ref);
  assert.deepEqual(p.point('wing_l',.34,.46),q.point('wing_l',.34,.46));
  assert.notDeepEqual(p.point('wing_l',.1,.46),q.point('wing_l',.1,.46));
  assert.deepEqual(p.point('head',.633,.44),q.point('head',.633,.44));
  engine.cinDrag(state,'plush',0,0);assert.equal(state.squeeze,1);
  engine.cinDrag(state,null,0,0);assert.equal(state.squeeze+state.pullL+state.pullR+state.stroke,0);
  assert.equal(pose(state,true).bones.wing_l[0][2],0);
});
function probe(){
  const calls:any[]=[];
  const c=new Proxy({globalAlpha:1,measureText:()=>({width:550})},{get(o:any,k:string){
    return o[k]??((...args:any[])=>{
      calls.push([k,...args]);
      for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n),k);
      return {addColorStop(){}};
    });
  }});
  return {c,calls};
}
test('Headphone FFT responds to low and high bins separately and eye light disappears during blinks',()=>{
  const sample=new Uint8Array(512);sample.fill(255,0,6);
  const spec=engine.extractSpectrum24(sample,null);
  const w={...world(60.42),bins:spec.bins};
  const p=engine.cinPose({},.3,.016,.5,.5,.1,0,0,1,false);
  const {c,calls}=probe();
  engine.cinDetails(c,w,p,1,0,0,true,true);
  assert.ok(!calls.some(x=>x[0]==='ellipse'));
  const bars=calls.filter(x=>x[0]==='fillRect'&&x[3]===2.5);
  assert.equal(bars.length,12);
  assert.ok(bars[0][4]>bars[11][4]);
  engine.cinDetails(c,w,p,0,1,-1,true,false);
  assert.equal(calls.filter(x=>x[0]==='ellipse').length,4);
});
test('Weather, feathers and rear typography keep canvas state balanced and exclude muted or censored text',()=>{
  const {c,calls}=probe();
  const p=engine.cinPose({},.3,.016,.5,.5,.1,0,0,1,false);
  for(const sky of ['rain','snow','clear','fog']){
    const w=world(60.42,sky);
    engine.cinSky(c,w,2,true);engine.cinAngel(c,w,2,p,true);engine.cinGrade(c,1600,900,w);
  }
  const word={start:1,end:2,text:'LIGHT',cue:{kind:'glass'}};
  for(const w of [{...word,cue:null},{...word,censored:true}])engine.cinRearType(c,{words:[w]},1.5,1);
  assert.ok(!calls.some(x=>x[0]==='fillText'));
  for(const kind of ['volt','glass','prism'])engine.cinRearType(c,{words:[{...word,cue:{kind}}]},1.8,1);
  assert.ok(calls.some(x=>x[0]==='fillText'));
  assert.equal(calls.filter(x=>x[0]==='save').length,calls.filter(x=>x[0]==='restore').length);
  const y=Array.from({length:121},(_,i)=>engine.shardY(i/100,.3));
  assert.ok(Math.max(...y)<=.62&&y[62]>y[70]&&y[120]===.62);
});

test('Background type yields to backing vocals, quick syllables and earlier accents',()=>{
  const {c,calls}=probe();
  const words=[{start:0,end:.2,cue:{kind:'glass'},text:'A'},
    {start:.2,end:.8,cue:{kind:'signal'},text:'B'},{start:.8,end:1.4,cue:{kind:'volt'},text:'C'}];
  const line={words,responses:[{start:.3,end:.55}]};
  for(const t of [.1,.4,1.1])engine.cinRearType(c,line,t,1);
  assert.equal(calls.length,0);
  engine.cinRearType(c,line,.61,1);
  assert.ok(calls.some(call=>call[0]==='strokeText' && call[1]==='B'));
});
