import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync('index.html','utf8');
const rig=vm.runInNewContext(html.slice(html.indexOf('const CIN_ART ='),html.indexOf('  if (!gl) {'))+
  html.slice(html.indexOf('function smoothstep('),html.indexOf('function rotPoint('))+
  ';({CIN_LAYERS,cinPose,cinPoseState,tapCin})');
test('Independent left and right ear and wing meshes have unique boxes and draw calls',()=>{
  const ids=new Set<string>();
  for(const d of rig.CIN_LAYERS){
    assert.ok(!ids.has(d.id));
    ids.add(d.id);
    assert.ok(html.includes("part('"+d.id.slice(9)+"'"));
    if(d.cut && !d.cut.base){
      const [x,y,r,b]=d.box;
      assert.ok(Math.abs((r-x)*1600-d.cut.w)<.01 && Math.abs((b-y)*900-d.cut.h)<.01);
    }
  }
  assert.equal(ids.size,14);
});
test('A left ear tap rotates only that ear, and the lids follow the head exactly',()=>{
  const ref={},tap=rig.cinPoseState;
  rig.tapCin(.45,.18);
  for(let i=0;i<18;i++){
    const frame=(s:object)=>rig.cinPose(s,i/60,1/60,.6,.3,.5,.3,.01,1,false);
    const a=frame(ref),b=frame(tap);
    assert.notDeepEqual(a.point('ear_l',.44,.17),b.point('ear_l',.44,.17));
    for(const id of ['ear_r','wing_l','head','body','plush'])assert.deepEqual(a.point(id,.77,.13),b.point(id,.77,.13));
    for(const [u,v] of [[.633,.44],[.752,.386]])assert.deepEqual(b.point('blink',u,v),b.point('head',u,v));
    assert.deepEqual([...b.point('wing_l',.31,.54)],[.31,.54]);
    assert.deepEqual([...b.point('body',.21,.76)],[.21,.76]);
  }
});
test('Reduced motion resets every joint, even with active touch and music',()=>{
  const pose=rig.cinPose(rig.cinPoseState,10,.03,1,1,1,1,.05,1,true);
  for(const d of rig.CIN_LAYERS){
    const [x,y]=pose.point(d.id.slice(9),.58,.44);
    assert.ok(Math.hypot(x-.58,y-.44)<1e-8);
  }
});
