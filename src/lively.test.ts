import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

function boot(engine = false) {
  const host: any = {
    location: {protocol:'file:'}, Audio: class {}, cfg:{volume:1}, AUDIO_SRC:'',
    performance, document:{getElementById:()=>null}, syncSliders(){},
    wallpaper:{pause:(v:boolean)=>host.paused=v},
    clearLyricsForTrackChange(){}, searchLrclib(){}
  };
  host.window = host;
  if (engine) host.wallpaperRegisterAudioListener = (fn:Function)=>host.spectrum=fn;
  vm.runInNewContext(fs.readFileSync('js/02-audio-and-we.js','utf8')+
    '\nwindow.state=audioState; window.media=weMedia; window.hostName=()=>wallpaperHost;',host);
  return host;
}
test('Browser uses local audio until a host sends a callback',()=>{
  const w=boot();
  assert.equal(w.hostName(),'Browser');
  assert.equal(w.state.weActive,false);
});
test('Wallpaper Engine retains stereo and native callbacks',()=>{
  const w=boot(true);
  w.spectrum(Array(128).fill(0).fill(.2,0,64));
  assert.equal(w.hostName(),'Wallpaper Engine');
  assert.ok(w.state.stereoL>w.state.stereoR);
  assert.equal(w.livelyAudioListener,undefined);
});
test('Lively handles mono audio, properties, playback and Windows track changes',()=>{
  const w=boot();
  w.livelyAudioListener(Array(128).fill(.3));
  assert.equal(w.hostName(),'Lively');
  assert.ok(w.state.bass>0);
  assert.equal(w.state.stereoL,w.state.stereoR);
  w.livelyPropertyListener('audio_reactivity',1.5);
  assert.equal(w.cfg.audio,1.5);
  w.livelyWallpaperPlaybackChanged('{"IsPaused":true}');
  assert.equal(w.paused,true);
  w.livelyCurrentTrack('{"Title":"Test","Artist":"Cin"}');
  assert.equal(w.media.artist,'Cin');
  w.livelyCurrentTrack('null');
  assert.equal(w.media.active,false);
});
