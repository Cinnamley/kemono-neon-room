import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {loadAppSource} from './loadAppSource.ts';

const html=loadAppSource();
function section(a:string,b:string){
  const i=html.indexOf(a),j=html.indexOf(b,i);
  assert.ok(i>=0 && j>i);
  return html.slice(i,j);
}
const api=vm.runInNewContext([
  section('function wcFmtT(', 'function parseNeteaseYrcToLrc('),
  section('const SAMPLE_GRRR_LRC =','const lyricState = {'),
  section('function parseTimestampTag(', 'function clearLyricsForTrackChange('),
  section('const MV_CUTS =','function setupCueEditor('),
  '({MV_CUTS,MV_TYPES,mvFrame,kineticType,stampWord,scoreWords,activeResponse,vocalWords,drawBacking,wordMoment,drawWordAccent,drawWordWings,WORD_INKS,BUILTIN_TRACKS,parseEnhancedLrc,parseLrclibYamlLyricsfile,buildLyricChunks})'
].join('\n'));
function score(bt:any){
  const raw=api.parseLrclibYamlLyricsfile(bt.lyrics)||bt.lyrics;
  const lines=api.parseEnhancedLrc(raw);
  const before=lines.flatMap((l:any)=>l.words.map((w:any)=>[w.start,w.end,w.text]));
  api.scoreWords(lines,bt.id,raw);
  const words=api.buildLyricChunks(lines).flatMap((c:any)=>c.words);
  assert.deepEqual(words.map((w:any)=>[w.start,w.end,w.text]),before);
  return words;
}
test('Every song has authored accents, preserves text and timing, and keeps censored words out of effects',()=>{
  for(const track of api.BUILTIN_TRACKS){
    const words=score(track);
    assert.ok(words.length>100 && words.filter((w:any)=>w.cue && w.cue.kind!=='trace').length>=6,track.id);
    for(const w of words){
      if(w.censored)assert.equal(w.cue,null);
      else assert.ok(api.WORD_INKS[w.cue.kind]);
    }
  }
});
test('Separate triggers for consecutive syllables and return hooks survive backward seeks',()=>{
  const song=(id:string)=>score(api.BUILTIN_TRACKS.find((bt:any)=>bt.id===id));
  const spell=song('spellcaster');
  const sequence=[32,32.5,33].map(t=>spell.find((w:any)=>w.start===t).cue.kind);
  assert.deepEqual(sequence,['signal','volt','flare']);
  const bones=song('riddance').filter((w:any)=>/^bone$/i.test(w.text));
  assert.equal(bones.map((w:any)=>w.cue.kind).join(','),'glass,flare,volt,glass');
  const w=bones[0],t=w.start+.2,first=api.wordMoment(w,t,1);
  for(const now of [w.start-.01,w.end,66,166]) assert.equal(api.wordMoment(w,now,1),null);
  assert.deepEqual(api.wordMoment(w,t,1),first);
  assert.equal(api.wordMoment(w,t,0),null);
});
test('Custom LRC overrides are per timestamp, unknown effects are ignored',()=>{
  const raw='[fx:00:01.000 prism]\n[fx:00:02.00 off]\n[fx:00:03.00 invalid]\n[00:01.00]<00:01.00>go <00:02.00>go <00:03.00>go';
  const words=api.scoreWords(api.parseEnhancedLrc(raw),'custom',raw)[0].words;
  assert.equal(words[0].cue.kind,'prism');assert.equal(words[1].cue,null);assert.equal(words[2].cue.kind,'trace');
});
test('All word and scene passes balance canvas state and use finite geometry at both quality tiers',()=>{
  for(const kind of Object.keys(api.WORD_INKS))for(const low of [true,false]){
    const word={start:1,end:2,text:'歌',cue:{kind,seed:142}};
    let balance=0,calls=0;
    const ctx=new Proxy({globalAlpha:1,save(){balance++},restore(){balance--}},{
      get(obj:any,k:string){return obj[k]??((...args:any[])=>{
        calls++;
        for(const arg of args)if(typeof arg==='number')assert.ok(Number.isFinite(arg));
        return {addColorStop(){}};
      })}
    });
    api.drawWordAccent(ctx,word,1.35,62,76,.95,low);
    api.drawWordWings(ctx,1600,900,[word],1.35,.95,low);
    assert.equal(balance,0);assert.ok(calls>0);
  }
});
test('Editor can change one occurrence, remove it and round across minutes',()=>{
 const raw='[01:00.00]Lyrics';
 let updated=api.stampWord(raw,59.9999,'glass');
 assert.ok(updated.includes('[fx:01:00.000 glass]'));
 updated=api.stampWord(updated,60,'orbit');
 assert.equal(updated,raw+'\n[fx:01:00.000 orbit]');
 assert.equal(api.stampWord(updated,60,'auto'),raw);
});

test('Inline responses retain explicit tags and never replay on every lead chunk',()=>{
  const raw='[00:01.00]<00:01.00>Stay <00:01.40>here <00:02.00>(oh <00:02.32>yeah) <00:03.00>right <00:03.55>now <00:04.20>(hey)\n[00:05.00]';
  const lines=api.parseEnhancedLrc(raw), lead=lines[0];
  assert.equal(lead.plain,'Stay here right now');
  assert.equal(lead.syncMode,'word');
  assert.equal(lead.words.map((w:any)=>w.start).join(','),'1,1.4,3,3.55');
  assert.equal(lead.responses[0].words[1].start,2.32);
  const chunks=api.buildLyricChunks(lines);
  const at=(t:number)=>api.activeResponse(chunks.findLast((c:any)=>c.start<=t && t<c.end),t)?.text;
  assert.equal(at(1.33),undefined);
  assert.equal(at(2.36),'oh yeah');
  assert.equal(at(3.07),undefined);
  assert.equal(at(4.28),'hey');
  assert.equal(at(2.36),'oh yeah');
  assert.equal(at(5),undefined);
});
test('Parallel lead and echo can have different effects at the same millisecond',()=>{
  const raw='[00:05.00]<00:05.00>Run\n[00:05.00]<00:05.00>(run)\n[00:05.00]Bản dịch\n[00:07.00]';
  const lines=api.parseEnhancedLrc(raw);
  const a=api.stampWord(raw,5,'glass');
  api.scoreWords(lines,'custom',a);
  const line=lines[0], back=line.responses[0].words[0];
  assert.equal(line.trans,'Bản dịch');
  assert.notEqual(back.cue.kind,'glass');
  const b=api.stampWord(a,5,'orbit',true);
  api.scoreWords(lines,'custom',b);
  assert.equal(line.words[0].cue.kind,'glass');
  assert.equal(back.cue.kind,'orbit');
  assert.equal(api.stampWord(b,5,'auto',true),a);
});
test('Full-width Japanese response and English whisper hooks use separate backing cues',()=>{
  const load=(id:string)=>{
    const bt=api.BUILTIN_TRACKS.find((t:any)=>t.id===id);
    const lines=api.parseEnhancedLrc(api.parseLrclibYamlLyricsfile(bt.lyrics)||bt.lyrics);
    api.scoreWords(lines,id);
    return api.buildLyricChunks(lines);
  };
  const jp=load('magicaldoctor').find((c:any)=>c.start===10.6);
  assert.equal(jp.text,'NA MIDA');assert.equal(jp.responses[0].text,'セセ');
  assert.ok(jp.responses[0].start>jp.words[1].start);
  const hook=load('pupstar').find((c:any)=>c.start===10.62);
  assert.equal(hook.words.map((w:any)=>w.cue.kind).join(','),'signal,prism,flare');
  assert.ok(hook.adlibOnly && hook.words.every((w:any)=>w.echo&&!/[()]/.test(w.text)));
  const calls:string[]=[];
  const c=new Proxy({globalAlpha:1,measureText:(str:string)=>({width:30*str.length})},{
    get(o:any,k:string){return o[k]??((...args:any[])=>{
      calls.push(k);
      for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a));
      return {addColorStop(){}};
    })}
  });
  api.drawBacking(c,hook.words,11.24,340,510,540,64,.92,true);
  assert.equal(calls.filter(x=>x==='bezierCurveTo').length,2);
  api.drawBacking(c,hook.words,11.24,340,510,540,64,.92,false);
  assert.ok(calls.filter(x=>x==='bezierCurveTo').length>4);
  assert.equal(calls.filter(x=>x==='save').length,calls.filter(x=>x==='restore').length);
});

test('A held backing vocal survives lead changes and an inline echo waits for its own word',()=>{
  const lines=api.parseEnhancedLrc('[00:01.00]<00:01.00>Go <00:01.25>on <00:01.50>go <00:01.75>on\n[00:01.00]<00:01.00>(forever)\n[00:03.00]');
  const chunks=api.buildLyricChunks(lines);
  assert.equal(api.activeResponse(chunks.findLast((c:any)=>c.start<=1.8),1.8)?.text,'forever');
  const song=api.BUILTIN_TRACKS.find((b:any)=>b.id==='heavensays');
  const phrase=api.buildLyricChunks(api.parseEnhancedLrc(song.lyrics)).findLast((c:any)=>c.start<=154.5);
  assert.equal(api.activeResponse(phrase,153.92),null);
  assert.equal(api.activeResponse(phrase,154.5)?.text,'spectrum');
  assert.equal(api.activeResponse(phrase,155.43),null);
});

test('Each MV cut belongs to its own recording, is continuous and seekable in either direction',()=>{
  assert.equal(api.mvFrame('custom',1),null);
  for(const {id,durationSec} of api.BUILTIN_TRACKS){
    const cuts=api.MV_CUTS[id];
    assert.equal(cuts[0][0],0);
    for(let i=cuts.length-1;i>=0;i--){
      const [t,key,type]=cuts[i];
      assert.ok(t<durationSec && api.MV_TYPES[type]);
      const here=api.mvFrame(id,t);
      assert.equal(here.i,i); assert.equal(here.type,type);
      if(i){
        const prev=api.mvFrame(id,t-.001);
        assert.equal(prev.i,i-1);
        for(const a of ['x','y','zoom','roll'])assert.ok(Math.abs(prev[a]-here[a])<.0001);
      }
      if(key==='drop'){
        assert.ok(api.mvFrame(id,t+.5).impact>.99);
        assert.ok(api.mvFrame(id,t+1).zoom<.05);
      }
      assert.deepEqual(api.mvFrame(id,t),here);
    }
  }
});

test('Kinetic glyph passes follow the displayed case, skip muted words and stay finite',()=>{
  const w={start:1,end:2,text:'Go',cue:{seed:1,kind:'prism'}};
  for(const type of Object.keys(api.MV_TYPES))for(const low of [false,true]){
    const calls:string[]=[];
    const c=new Proxy({globalAlpha:1},{get(o:any,k:string){return o[k]??((...args:any[])=>{
      calls.push(k);
      if(k.endsWith('Text'))assert.equal(args[0],'GO');
      if(k==='createLinearGradient')return {addColorStop(){}};
      for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a));
    })}});
    const draw=(word:any,gain=1)=>api.kineticType(c,word,1.5,150,70,gain,{type},low,'GO');
    draw({...w,echo:true});draw({...w,censored:true});draw({...w,cue:null});draw(w,0);
    assert.equal(calls.length,0);
    draw(w);
    assert.ok(calls.includes('transform'));
    assert.equal(calls.filter(k=>k==='save').length,calls.filter(k=>k==='restore').length);
  }
});

test('Built-in music resolves from the wallpaper directory without a dev server',()=>{
  for(const track of api.BUILTIN_TRACKS){
    assert.match(track.src,/^assets\/.+\.mp3$/);
    assert.ok(fs.statSync(track.src).size>100000,track.id);
  }
});
