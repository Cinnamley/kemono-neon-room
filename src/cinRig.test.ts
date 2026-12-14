import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {loadAppSource} from './loadAppSource.ts';
const html=loadAppSource();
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
test('Wing and ear seams stay locked to parent layers with zero differential tear under active taps, tilt and breath',()=>{
  const s:Record<string,number>={wing_lKick:1,wing_rKick:1,ear_lKick:1,ear_rKick:1,nodKick:1};
  let maxWingLDisp=0;
  for(let i=0;i<24;i++){
    const pose=rig.cinPose(s,i/30+0.4,1/60,.85,.7,.8,.6,.035,1.2,false,1.2);
    // Entire wing_l root boundary stays strictly pinned on both wing_l and wings_hair
    for(const [px,py] of [[544,380],[544,464],[476,540],[376,756],[376,860]]){
      const u=px/1600,v=py/900;
      assert.deepEqual([...pose.point('wing_l',u,v)],[u,v]);
      assert.deepEqual([...pose.point('wings_hair',u,v)],[u,v]);
    }
    // Outer wing_l feathers still flex freely
    const [wlu,wlv]=pose.point('wing_l',180/1600,440/900);
    maxWingLDisp=Math.max(maxWingLDisp,Math.hypot((wlu-180/1600)*1600,(wlv-440/900)*900));
    // wing_r right artboard border x=1600 never pulls inward, and lower hair join stays pinned
    const [wru]=pose.point('wing_r',1,260/900);
    assert.ok(Math.abs(wru-1)<1e-8);
    for(const [px,py] of [[1552,445],[1556,540]]){
      const u=px/1600,v=py/900;
      assert.deepEqual([...pose.point('wing_r',u,v)],[u,v]);
      assert.deepEqual([...pose.point('wings_hair',u,v)],[u,v]);
    }
    // Both ear base lines match the parent head exactly (zero skull detachment)
    for(const [px,py] of [[852,140],[796,206],[745,282]]){
      const u=px/1600,v=py/900;
      const [eu,ev]=pose.point('ear_l',u,v);
      const [hu,hv]=pose.point('head',u,v);
      assert.ok(Math.hypot((eu-hu)*1600,(ev-hv)*900)<1e-6);
    }
    for(const [px,py] of [[1120,94],[1303,145],[1390,190]]){
      const u=px/1600,v=py/900;
      const [eu,ev]=pose.point('ear_r',u,v);
      const [hu,hv]=pose.point('head',u,v);
      assert.ok(Math.hypot((eu-hu)*1600,(ev-hv)*900)<1e-6);
    }
  }
  assert.ok(maxWingLDisp>4,`Expected outer wing_l feathers to flex freely, got ${maxWingLDisp.toFixed(2)}px`);
});
test('Cin bangs horizontal sway is continuous across u=0.61 and u=0.78 without step jumps',()=>{
  const s:Record<string,number>={};
  let pose=rig.cinPose(s,0,1/60,0,0,1,0,.03,1.5,false);
  for(let i=0;i<30;i++) pose=rig.cinPose(s,i/30+0.8,1/60,.4,.3,1,0,.03,1.5,false);
  for(const boundary of [0.61, 0.78]){
    const [a]=pose.point('bangs',boundary-0.002,0.52);
    const [b]=pose.point('bangs',boundary+0.002,0.52);
    const dxPx=Math.abs((b-a-0.004)*1600);
    assert.ok(dxPx<0.6,`Discontinuous bangs jump at u=${boundary}: ${dxPx.toFixed(3)}px`);
  }
});

