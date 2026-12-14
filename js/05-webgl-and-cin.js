'use strict';
// MV cues, word accents, Cin solo rig & WebGL2 mesh renderer core

  // =========================================================================
  // 5. WEBGL2 PER-LAYER CROPPED GEOMETRIC MESH ENGINE
  // =========================================================================
  // Resolve cues once when a lyric file changes. Keys use song time, not wall time.
  // Song seconds, scene, type treatment. Hand-placed against the bundled masters.
  const MV_CUTS = {
    riddance:[[0,'intro','mist'],[12.75,'verse','drift'],[35.5,'build','echo'],[60,'drop','split'],[84.6,'hook','echo'],[108.25,'verse','mist'],[131.75,'build','drift'],[144.4,'rise','split'],[155.25,'drop','echo'],[180.6,'hook','split'],[203.75,'outro','mist']],
    naive:[[0,'intro','mist'],[13.25,'verse','drift'],[37.25,'build','mist'],[52.09,'rise','echo'],[62.75,'drop','split'],[86.73,'verse','echo'],[115.75,'hook','drift'],[140,'bridge','mist'],[154.25,'build','echo'],[161.78,'hook','split'],[177.93,'outro','mist']],
    pupstar:[[0,'intro','echo'],[8.74,'rise','split'],[15,'drop','split'],[27.32,'hook','echo'],[55,'verse','drift'],[69.5,'build','split'],[83.75,'hook','split'],[111,'drop','echo'],[120.22,'bridge','mist'],[140.75,'build','drift'],[152.5,'rise','echo'],[161.38,'hook','split'],[181.8,'hook','echo'],[209.25,'outro','mist']],
    livelearn:[[0,'intro','drift'],[18.23,'verse','mist'],[38.72,'build','drift'],[57.96,'hook','echo'],[70.5,'bridge','mist'],[97.5,'drop','drift'],[124,'verse','echo'],[141.34,'build','split'],[150.65,'hook','drift'],[171.34,'outro','mist']],
    heavensays:[[0,'intro','mist'],[11.48,'verse','echo'],[30.96,'build','drift'],[47.52,'hook','split'],[59.44,'bridge','echo'],[76.04,'rise','split'],[84.6,'hook','echo'],[107.5,'verse','mist'],[119.5,'build','echo'],[143.75,'rise','drift'],[149.4,'hook','split'],[170.4,'bridge','mist'],[191.36,'build','echo'],[201.88,'drop','split'],[216.5,'verse','drift'],[230.25,'outro','mist']],
    spellcaster:[[0,'intro','echo'],[15.75,'verse','split'],[30.3,'build','drift'],[52,'hook','echo'],[64,'rise','split'],[75.4,'drop','split'],[89.5,'bridge','mist'],[94.75,'verse','echo'],[107.5,'build','split'],[128,'drop','echo'],[139,'outro','mist']],
    magicaldoctor:[[0,'hook','split'],[19.92,'drop','echo'],[57.75,'verse','drift'],[76.27,'rise','split'],[81.25,'hook','echo'],[100.25,'drop','split'],[118,'bridge','mist'],[137.45,'verse','echo'],[151.56,'build','split'],[171.5,'rise','echo'],[177.25,'drop','drift'],[198.68,'hook','split'],[212,'outro','mist']],
    idiot:[[0,'intro','split'],[2.78,'build','echo'],[25.1,'hook','split'],[45.1,'rise','echo'],[47.75,'drop','split'],[69.65,'hook','echo'],[78.5,'rise','split'],[80.5,'drop','echo'],[91.2,'build','split'],[97.9,'drop','drift'],[119.8,'outro','mist']]
  };
  const MV_SCENES={
    intro:['Mở đầu','#95b5ff',.015,.072],
    verse:['Đoạn hát','#86dfd6',.065,.084],
    build:['Tăng nhịp','#f2b480',.055,.123],
    rise:['Lấy đà','#fa967f',.105,.155],
    drop:['Drop','#fe6395',.016,.045],
    hook:['Điệp khúc','#c69aff',.086,.047],
    bridge:['Chuyển đoạn','#90a3e5',.105,.055],
    outro:['Kết','#aaa3cb',.074,.005]
  };
  const MV_TYPES={echo:'Dư ảnh',drift:'Lượn sóng',split:'Cắt lớp',mist:'Bụi sáng'};
  function mvFrame(id,t){
    if(!Object.hasOwn(MV_CUTS,id)||!Number.isFinite(t)||t<0)return null;
    const cuts=MV_CUTS[id],i=cuts.findLastIndex(c=>c[0]<=t);
    const [at,key,type]=cuts[i],end=cuts[i+1]?.[0]??BUILTIN_TRACKS.find(b=>b.id===id).durationSec;
    const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
    // Blend from the exact previous endpoint, even after a backwards seek.
    const p=Math.min(1,(t-at)/Math.max(.01,end-at)),age=t-at;
    const blend=ease(age/(key==='drop'?.52:1.65));
    const [, ,near,far]=MV_SCENES[key],prev=i?MV_SCENES[cuts[i-1][1]][3]:near;
    const zoom=prev+(near+(far-near)*ease(p)-prev)*blend;
    const side=i%2?1:-1,travel=Math.sin(Math.PI*p)**2;
    const arc=travel*Math.sin(p*Math.PI*(key==='drop'?4:2))*side;
    return {i,key,type,color:MV_SCENES[key][1],zoom,x:arc*Math.min(.039,zoom*.32),
      y:travel*(key==='build'?.017:-.009),roll:arc*(key==='drop'?.008:.0035),
      impact:key==='drop' && age<1?Math.sin(Math.PI*age)**2:0};
  }

  // The caller owns the local transform. Artwork stays underneath the karaoke fill.
  // Scrubbable particles. Solve the first contact with the floor in cue time.
  function shardY(t,launch){
    const g=4.8,hit=(launch+Math.sqrt(launch*launch+2*g*.62))/g;
    if(t<=hit)return .5*g*t*t-launch*t;
    const elapsed=t-hit;
    return Math.min(.62,.62-(hit*g-launch)*.42*elapsed+.5*g*elapsed*elapsed);
  }
  function singTrail(c,w,time,width,h,gain,low){
    if(!w.cue||w.censored||gain<=0||time<w.start||time>w.end+.24)return;
    const dur=w.end-w.start, p=Math.max(0,Math.min(1,(time-w.start)/Math.max(.01,dur)));
    const [a,b]=WORD_INKS[w.cue.kind];
    if(dur>=.62 && p<1){
      c.save();c.globalAlpha*=Math.min(1,gain)*Math.sin(Math.PI*p)**.5;
      const tail=c.createLinearGradient(0,0,width,0);
      tail.addColorStop(0,a+'20');tail.addColorStop(.7,a);tail.addColorStop(1,b);
      c.strokeStyle=tail;c.lineWidth=h*.025;
      for(const side of [-1,1]){
        c.beginPath();
        for(let j=0;j<=24;j++){
          const u=p*j/24;
          const y=h*(.54+side*.057*Math.sin(6.28*(u-p)*2)*Math.sin(j/24*Math.PI));
          c.lineTo(u*width,y);
        }
        c.stroke();
      }
      c.fillStyle='#fff';c.beginPath();c.arc(width*p,.54*h,h*.039,0,6.29);c.fill();c.restore();
    }
    if(!['glass','volt','flare'].includes(w.cue.kind)||w.echo)return;
    const t=(time-w.start-dur*.36)/(dur*.64+.24);
    if(t<=0||t>=1)return;
    c.save();c.globalAlpha*=gain*Math.min(1,t*6,(1-t)*4)*.88;
    const n=low?7:13;
    for(let i=0;i<n;i++){
      const u=(i+.5)/n,r=h*(.024+.012*(i%4));
      c.save();c.translate(width*u+h*(u-.5)*t*.57,h*(.2+shardY(t,.11+.12*(i%5))));
      c.rotate(t*(i%2?6:-4)+i);c.fillStyle=i%2?a:b;
      c.beginPath();c.moveTo(-r,0);c.lineTo(0,-r*1.8);c.lineTo(.65*r,.6*r);c.fill();c.restore();
    }
    c.restore();
  }

  // Large type lives between the window and the wings. Keep the foreground line readable.
  function rearAccent(word){
    return !word.censored && word.end-word.start>=.32 &&
      ['volt','signal','prism','glass','flare'].includes(word.cue?.kind);
  }
  function cinRearType(c,line,time,gain){
    if(!line||line.adlibOnly||!gain||line.responses?.some(r=>r.start<=time&&time<r.end))return;
    const w=line.words.find(w=>w.start<=time&&time<w.end);
    // A single background accent per phrase. Rapid syllables keep just the foreground fill.
    if(!w||line.words.find(rearAccent)!==w)return;
    const p=(time-w.start)/(w.end-w.start),f=Math.sin(Math.PI*p);
    const [a,b]=WORD_INKS[w.cue.kind],txt=w.text.toUpperCase();
    const slice=['volt','signal'].includes(w.cue.kind);
    c.save();c.font='900 318px system-ui';c.textBaseline='middle';c.textAlign='left';
    const width=c.measureText(txt).width;
    c.translate(136,368-40*p);c.scale(Math.min(1.65,1100/Math.max(1,width)),1.3);
    c.globalAlpha*=f*gain*.47;
    c.lineWidth=3;c.strokeStyle='#f9f7ff';
    if(w.cue.kind==='glass'||w.cue.kind==='flare'){
      // Split a second print of the glyphs, leaving the sung line intact.
      c.fillStyle=a+'58';
      for(let j=0;j<9;j++){
        const step=width/9,mid=(j+.5)*step;
        const fall=Math.max(0,(p-.36-.045*(j%3))/.55);
        const dx=fall*(j-4)*11,dy=shardY(fall,.13+.08*(j%4))*240;
        c.save();c.translate(mid+dx,dy);c.rotate((j%2?1:-1)*fall*.22);
        c.beginPath();c.moveTo(-step*.5-15,-190);c.lineTo(step*.5-15,-190);
        c.lineTo(step*.5+15,190);c.lineTo(-step*.5+15,190);c.closePath();c.clip();
        c.fillText(txt,-mid,0);c.strokeText(txt,-mid,0);c.restore();
      }
      c.restore();return;
    }
    c.strokeText(txt,0,0);
    if(slice){
      for(let j=0;j<6;j++){
        const y=-129+j*47;
        c.save();c.beginPath();c.rect(-64,y,width+128,17+j%3*6);c.clip();
        c.fillStyle=j%2?a:b;c.fillText(txt,32*(1-p)*Math.sin(j+Math.floor(p*9)),0);c.restore();
      }
    }else{
      c.globalAlpha*=.32;c.fillStyle=a;c.fillText(txt,0,0);
    }
    c.restore();
  }
  function kineticType(c,w,time,width,h,gain,frame,low,glyph=w.text){
    if(frame&&!w.echo)singTrail(c,w,time,width,h,gain,low);
    if(!frame||!w.cue||w.censored||w.echo||!(gain>0 && time>w.start && time<w.end))return;
    const p=(time-w.start)/(w.end-w.start), a=Math.sin(Math.PI*p)*Math.min(1,gain);
    const sign=w.cue.seed%2?1:-1, [ice,rose]=WORD_INKS[w.cue.kind];
    const strong=w.cue.kind!=='trace'||w.end-w.start>.52||frame.key==='hook';
    const f=a*(strong?1:.42), alpha=c.globalAlpha;
    c.save();
    c.lineWidth=Math.max(1,h*.013); c.lineJoin='round';
    if(frame.type==='echo'){
      for(let k=low?2:4;k>0;k--){
        c.globalAlpha=alpha*f*(.48-.09*k);
        c.strokeStyle=k%2?ice:rose;
        c.save();
        const z=1+k*f*.052;
        c.translate(width*.5,-k*h*.115*f);c.scale(z,z);
        c.strokeText(glyph,-width*.5,0);
        c.restore();
      }
    }else if(frame.type==='split'){
      const n=low?4:7;
      for(let j=0;j<n;j++){
        c.save();
        c.beginPath();c.rect(-h,(j/n-.5)*h,width+2*h,h/n);c.clip();
        c.fillStyle=j%2?ice:rose;
        c.globalAlpha=alpha*f*.76;
        c.fillText(glyph,h*f*(j%2?1:-1)*(.12+.16*Math.sin(j*4+p*5)),0);
        c.restore();
      }
    }else if(frame.type==='drift'){
      const n=low?6:12;
      c.strokeStyle=ice;c.globalAlpha=alpha*f*.62;
      for(let j=0;j<n;j++){
        c.save();c.beginPath();c.rect(width*j/n,-h,width/n+.4,h*2);c.clip();
        c.strokeText(glyph,0,h*.21*f*Math.sin((j/n-p)*6.28));c.restore();
      }
    }else{
      c.fillStyle=ice;
      for(let k=0;k<(low?10:23);k++){
        const u=(k*.618+w.cue.seed*.17)%1, v=(p+u)%1;
        c.globalAlpha=alpha*f*Math.sin(Math.PI*v)*.95;
        const x=u*width+sign*h*.22*v,y=-(.12+.78*v)*h,r=h*(.008+.008*(k%3));
        c.fillRect(x-r,y,r*2,r);c.fillRect(x-r*.25,y-r,r*.5,r*3);
      }
    }
    c.restore();
    const stretch=frame.type==='echo'?.136:frame.type==='split'?.092:.052;
    c.translate(width*.5,-h*f*(frame.type==='mist'?.095:.032));
    c.transform(1+.028*f,0,sign*f*(frame.type==='split'?.11:.026),1+stretch*f,0,0);
    c.translate(-width*.5,0);
  }
  function mvLens(c,W,H,frame,gain){
    if(!frame?.impact||gain<=0)return;
    const pulse=frame.impact;
    c.save();c.globalCompositeOperation='screen';
    c.translate(W*.5,H*.5);c.scale(W*.5,H*.5);
    const flare=c.createRadialGradient(0,0,.45,0,0,1.34);
    flare.addColorStop(0,'#704aba00');flare.addColorStop(.65,'#a886ff52');flare.addColorStop(1,'#76eeff');
    c.globalAlpha=.46*pulse*gain;c.fillStyle=flare;c.fillRect(-1,-1,2,2);
    c.restore();
  }

  function mvTimeline(host,player,onChange){
    const toggle=document.createElement('button'), label=document.createElement('span');
    const bar=document.createElement('div'),meter=document.createElement('i');
    host.className='mv-timeline';toggle.type='button';toggle.textContent='MV';
    toggle.setAttribute('aria-label','Dựng cảnh MV');
    bar.className='mv-rail';host.append(toggle,label,bar);
    const sky=document.createElement('select');
    sky.setAttribute('aria-label','Thời tiết của Cin');
    sky.style.cssText='max-width:100px;font:600 12px system-ui;color:#f1ebff;background:#211a38;border:0;border-radius:6px;padding:4px';
    for(const [id,name] of Object.entries({auto:'Theo bài',rain:'Mưa',snow:'Tuyết',fog:'Sương',clear:'Quang'}))
      sky.add(new Option(name,id));
    host.insertBefore(sky,bar);
    sky.onchange=()=>{cfg.cinWeather=sky.value;onChange?.()};
    let track=null,idx=-1,enabled=null;
    const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
    toggle.onclick=()=>{cfg.mvMode=!cfg.mvMode;onChange?.();update(track)};
    function update(bt){
      host.hidden=!bt;
      if(!bt){track=null;return}
      const showSky=!onChange||soloState.displayChar==='center';
      sky.hidden=!showSky;
      if(sky.value!==cfg.cinWeather)sky.value=cfg.cinWeather;
      host.style.gridTemplateColumns=showSky?'auto 1fr auto':'auto 1fr';
      const cuts=MV_CUTS[bt.id];
      if(track!==bt||enabled!==cfg.mvMode){
        enabled=cfg.mvMode;track=bt;idx=-1;
        if(onChange){
          host.classList.toggle('inactive',!enabled);
          bar.hidden=!enabled;
        }
        toggle.setAttribute('aria-pressed',String(enabled));
        bar.replaceChildren();
        cuts.forEach(([start,key,type],i)=>{
          const b=document.createElement('button');
          b.type='button';b.style.flex=String((cuts[i+1]?.[0]??bt.durationSec)-start);
          b.style.setProperty('--tone',MV_SCENES[key][1]);
          b.title=stamp(start)+' · '+MV_SCENES[key][0]+' · '+MV_TYPES[type];
          b.setAttribute('aria-label','Tua tới '+b.title);
          b.onclick=()=>{player.currentTime=start;update(bt)};
          bar.append(b);
        });
        bar.append(meter);
      }
      const t=player.currentTime||0,frame=mvFrame(bt.id,t);
      if(frame.i!==idx){
        if(idx>=0)bar.children[idx].removeAttribute('aria-current');
        idx=frame.i;bar.children[idx].setAttribute('aria-current','true');
        label.textContent=onChange&&!enabled?'Theo âm thanh':MV_SCENES[frame.key][0]+(enabled?' · '+MV_TYPES[frame.type]:'');
      }
      meter.style.left=Math.min(100,100*t/bt.durationSec)+'%';
    }
    return update;
  }
  const WORD_INKS = {
    trace:['#81ebff','#b49aff'], orbit:['#ffdc98','#ed94ff'],
    glass:['#8dfaff','#70a0ff'], signal:['#71ffcb','#ff589e'],
    flare:['#ff97ad','#ffcc72'], mist:['#bab3ff','#89f2ff'],
    prism:['#69faff','#ff82ea'], volt:['#ff7499','#bb84ff']
  };
  // Each repeating hook has its own sequence, including the return chorus.
  const WORD_SCORES = {
    spellcaster:{spellcaster:'orbit prism',necromancer:'volt orbit',6:'signal volt flare',dead:'mist',password:'signal',master:'orbit',faster:'flare'},
    naive:{ever:'mist prism',mature:'orbit glass',age:'mist',take:'trace orbit',naive:'mist glass',happy:'prism',forever:'orbit mist glass mist',believed:'orbit',wrong:'glass',arms:'mist',worry:'mist'},
    pupstar:{artist:'trace signal prism flare',playlists:'signal',pupstar:'prism flare orbit',internet:'signal',attention:'volt',hate:'glass',love:'orbit',music:'prism'},
    livelearn:{naive:'mist',warning:'volt',signs:'signal',mistakes:'glass',survived:'flare',alive:'orbit flare prism volt',afraid:'mist',trust:'glass'},
    riddance:{underdog:'signal',cold:'glass',mind:'mist prism',riddance:'glass volt',bone:'glass flare volt glass',soul:'orbit prism',go:'mist flare volt prism',eyes:'orbit',vivid:'flare',colors:'prism',scar:'volt',pains:'glass',healed:'mist',bruises:'volt'},
    heavensays:{terror:'signal volt glass',spectrum:'prism mist',nothing:'mist signal glass mist',angel:'orbit',priests:'flare',mirror:'glass',heaven:'orbit volt',tv:'signal',wrong:'volt',correct:'prism',fear:'mist',purged:'flare',mercy:'mist',spell:'signal'},
    magicaldoctor:{ウェ:'orbit mist',ウェウェ:'prism mist',mida:'signal prism volt',namid:'glass',先生:'signal',病気:'volt',治る:'orbit',無無:'signal volt glass',セセ:'signal',go:'flare',ギャアアアアア:'glass'},
    idiot:{idiot:'volt signal glass',バカですね:'flare volt',あんた:'orbit',本当に:'glass',tennis:'signal prism flare volt',ha:'prism mist'}
  };
  const cuePattern=/^[ \t]*\[fx(-echo)?:(\d+):(\d{2}(?:\.\d{1,3})?)\s+([a-z]+)\][ \t]*\r?$/gm;
  const cueMillis=(m,sec)=>Math.round((Number(m)*60+Number(sec))*1000);
  const stripCueLines=raw=>raw.replace(cuePattern,'').trim();
  function stampWord(raw,start,kind,echo=false){
    const ms=Math.round(start*1000);
    const clean=raw.replace(cuePattern,(tag,lane,min,sec)=>Boolean(lane)===echo && cueMillis(min,sec)===ms?'':tag).trimEnd();
    if(kind==='auto')return clean;
    const min=String(Math.floor(ms/60000)).padStart(2,'0');
    const sec=((ms%60000)/1000).toFixed(3).padStart(6,'0');
    return clean+'\n[fx'+(echo?'-echo':'')+':'+min+':'+sec+' '+kind+']';
  }
  function scoreWords(lines,trackId,raw=''){
    const score=Object.hasOwn(WORD_SCORES,trackId)?WORD_SCORES[trackId]:{};
    const counts=new Map(), overrides=new Map();
    // Optional standalone LRC directive, e.g. [fx:00:21.960 glass]
    for(const m of raw.matchAll(cuePattern)){
      if(Object.hasOwn(WORD_INKS,m[4])||m[4]==='off')
        overrides.set((m[1]||'')+cueMillis(m[2],m[3]),m[4]);
    }
    const voices=[...new Set(lines.flatMap(vocalWords))].sort((a,b)=>a.start-b.start);
    const leadStamps=new Set(voices.filter(w=>!w.echo).map(w=>Math.round(w.start*1000)));
    for(const w of voices){
      const key=w.text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
      const hit=counts.get(key)||0;
      counts.set(key,hit+1);
      const role=classifySpecialWordEffect(w.text);
      const sequence=Object.hasOwn(score,key)?score[key].split(' '):null;
      const auto={occult:'orbit',ghost:'mist',glitch:'signal',impact:'flare'}[role];
      const fallback=trackId==='heavensays'&&/^[A-Z]$/.test(w.text)?'signal':'trace';
      w.censored=role==='censor';
      const stamp=Math.round(1000*w.start);
      const kind=overrides.get((w.echo?'-echo':'')+stamp)??(w.echo&&!leadStamps.has(stamp)?overrides.get(String(stamp)):null)??(sequence?sequence[hit%sequence.length]:auto||fallback);
      w.cue=role==='censor'||kind==='off'?null:{kind,seed:(stamp*31+hit*17)%997};
    }
    return lines;
  }
  function wordMoment(w,time,gain,quiet=false){
    if(!w?.cue || !(gain>0 && time>=w.start && time<w.end))return null;
    const p=(time-w.start)/(w.end-w.start);
    const env=Math.min(1,p*6,(1-p)*4);
    const strength=Math.min(1,gain)*env*(quiet ? .34 : 1);
    return {...w.cue,p,strength,expand:1-(1-p)**3,ink:WORD_INKS[w.cue.kind]};
  }
  // Draw in the current word's local coordinates, under the original glyphs.
  function drawWordAccent(c,w,time,width,h,gain,low=false,quiet=false){
    const q=wordMoment(w,time,gain,quiet);
    if(!q || !(width>0 && h>0))return;
    const {p,seed,expand:e,kind,ink:[a,b]}=q;
    const tau=2*Math.PI, phase=seed*.37, mid=width*.5, dir=seed%2?1:-1;
    const n=low?10:22;
    c.save();
    const opacity=c.globalAlpha*q.strength;
    c.globalAlpha=opacity;
    c.shadowBlur=0;
    c.lineCap='round';
    c.lineWidth=Math.max(1.4,h*.031);
    c.translate(mid,0);
    const sweep=width*(p-.5);
    const gradient=c.createLinearGradient(-mid,0,mid,0);
    gradient.addColorStop(0,a);gradient.addColorStop(.52,'#ffffff');gradient.addColorStop(1,b);
    c.strokeStyle=gradient;
    c.fillStyle=gradient;
    function star(x,y,r){
      c.beginPath();
      for(let i=0;i<8;i++){
        const d=i%2?r*.24:r, t=tau*i/8;
        c.lineTo(x+d*Math.cos(t),y+d*Math.sin(t));
      }
      c.closePath();c.fill();
    }
    if(kind==='trace'){
      star(sweep,-h*.4,h*.076);
    }else{
      const r=h*.88;
      const glow=c.createRadialGradient(sweep,0,0,sweep,0,r);
      glow.addColorStop(0,a+'aa');glow.addColorStop(.52,b+'44');glow.addColorStop(1,b+'00');
      c.fillStyle=glow;c.fillRect(sweep-r,-r,2*r,2*r);
      c.fillStyle=gradient;
      if(kind==='orbit'){
        for(const sign of [-1,1]){
          c.save();c.rotate(sign*(.12+.09*Math.sin(phase+p*3)));
          const rx=mid+h*.28*e,ry=h*(.38+.17*e),angle=phase+sign*tau*p;
          c.beginPath();c.ellipse(0,0,rx,ry,0,angle-2.9,angle);c.stroke();
          star(rx*Math.cos(angle),ry*Math.sin(angle),h*.118);
          c.restore();
        }
      }else if(kind==='mist'){
        for(let i=1;i<=3;i++){
          c.globalAlpha=opacity*(.38-.079*i);
          c.strokeText(w.text,-mid+dir*i*h*.07*e,-i*h*.20*p);
        }
        for(let i=0;i<n;i++){
          const t=(i*.618+p)%1;
          c.globalAlpha=opacity*Math.sin(t*Math.PI);
          c.beginPath();c.arc(mid*Math.sin(i*17+phase)+h*.08*Math.sin(t*5),-h*t,h*(.01+.026*t),0,tau);c.fill();
        }
      }else if(kind==='signal'){
        for(let i=0;i<n;i++){
          const x=(i/n-.5)*width;
          const len=h*(.04+.24*Math.abs(Math.sin(phase+i*33+p*6)));
          c.fillStyle=i%3? a:b;
          c.fillRect(x,-h*.44,width*.6/n,-len);
          if(i%3===0)c.fillRect(-x,h*.44,width/n,len*.64);
        }
        c.fillStyle='#fff';c.fillRect(sweep,-h*.52,h*.024,h*1.04);
      }else if(kind==='volt'){
        for(const side of [-1,1]){
          c.beginPath();
          for(let i=0;i<=n;i++){
            const u=i/n, v=Math.sin(i*35+phase+p*12)*Math.sin(i*4+p*5);
            c.lineTo((u-.5)*(width+h*.44),h*side*(.44+v*.21*Math.sin(u*Math.PI)));
          }
          c.globalAlpha=opacity*.32;c.lineWidth=h*.079;c.stroke();
          c.globalAlpha=opacity;c.lineWidth=h*.018;c.stroke();
        }
      }else if(kind==='prism'){
        for(let i=0;i<7;i++){
          c.strokeStyle=['#ff7dad','#ffa56d','#ffe983','#92ffc9','#69ecff','#9baaff','#df98ff'][i];
          const y=(i-3)*h*.056;
          c.beginPath();c.moveTo(-mid-h*.38,-h*.49+y);
          c.bezierCurveTo(sweep,h*(.38-e)+y,mid*.48,-h*.94+y,mid+h*.31,h*.36+y*2);
          c.stroke();
        }
        star(sweep,-h*.39,h*.15);
      }else{
        // Glass tumbles out in facets. Flares trail the same rays in perspective.
        for(let i=0;i<n;i++){
          const t=phase+i*2.39996, depth=1/(1.6-.65*Math.cos(t+p*2));
          const d=h*(.23+e*(.40+.69*depth));
          c.save(); c.rotate(t); c.translate(d+mid*.56*Math.abs(Math.cos(t)),0);
          c.fillStyle=i%4===0?'#fff':i%2?a:b;
          if(kind==='glass'){
            c.rotate(t+p*dir*3);
            const l=h*.17*depth;
            c.beginPath();c.moveTo(-l,0);c.lineTo(l*.7,-l*.32);c.lineTo(l*.25,l*.36);c.closePath();c.fill();
            c.fillStyle='#fff';c.fillRect(-l*.5,0,l*.84,h*.009);
          }else c.fillRect(-h*.38*depth,0,h*.38*depth,h*.024);
          c.restore();
        }
      }
    }
    c.restore();
  }
  // Peripheral accents stay outside the portrait and never depend on frames elapsed.
  function drawWordWings(c,W,H,words,time,gain,low=false){
    const word=words?.find(w=>w.start<=time && time<w.end);
    const q=wordMoment(word,time,gain);
    if(!q || q.kind==='trace')return;
    const {p,seed,kind,expand,ink}=q;
    c.save();c.globalCompositeOperation='screen';
    const base=c.globalAlpha*q.strength;
    for(let side=0;side<2;side++){
      c.save();c.translate(side?W:0,H*(.38+.24*Math.sin(seed+side*3)));c.scale(side?-1:1,1);
      const reach=Math.min(W*.19,H*.41);
      const g=c.createRadialGradient(0,0,0,0,0,reach);
      g.addColorStop(0,ink[side]);g.addColorStop(1,ink[side]+'00');
      c.globalAlpha=base*.46;c.fillStyle=g;c.fillRect(0,-reach,reach,2*reach);
      c.strokeStyle=ink[side];c.fillStyle=ink[side];
      const count=low?9:22;
      for(let i=0;i<count;i++){
        const u=(i+1)/(count+1),angle=(u-.5)*2.64, z=.5+.49*Math.sin(seed+i*7);
        const d=reach*(.12+expand*(.22+.55*z));
        c.globalAlpha=base*(.22+.6*z);c.lineWidth=H*(.0009+.002*z);
        if(kind==='orbit'||kind==='mist'){
          c.beginPath();c.arc(d*.7*Math.cos(angle),d*Math.sin(angle)-p*H*.1,H*(.001+.004*z),0,Math.PI*2);c.fill();
        }else if(kind==='signal'){
          c.fillRect(0,(u-.5)*H*.66,d*.78,H*.003);
        }else{
          c.beginPath();c.moveTo(d*.55*Math.cos(angle),d*.55*Math.sin(angle));
          c.lineTo(d*Math.cos(angle),d*Math.sin(angle));c.stroke();
        }
      }
      c.restore();
    }
    c.restore();
  }

  // Shared by the two lyric depth planes and the lightweight canvas player.
  // The playhead comes from the current syllable, never from the frame clock.
  function drawBacking(c,words,time,cx,cy,maxWidth,h,gain,reduced,pan=0){
    if(!words.length || !(maxWidth>0))return;
    c.save();
    c.font='italic 650 '+h+'px "Be Vietnam Pro",system-ui,sans-serif';
    c.textAlign='left';c.textBaseline='middle';c.lineJoin='round';c.lineCap='round';
    c.shadowBlur=0;
    const gap=words.some(w=>CJK_CHAR_RE.test(w.text))?h*.035:h*.255;
    const widths=words.map(w=>c.measureText(w.text).width);
    const width=widths.reduce((sum,v)=>sum+v,0)+(words.length-1)*gap;
    const fit=Math.min(1,maxWidth/(width+1.46*h));
    const start=words[0].start, end=words.at(-1).end;
    const progress=Math.min(1,Math.max(0,(time-start)/Math.max(.001,end-start)));
    const voice=words.findIndex(w=>time>=w.start && time<w.end);
    const current=words[voice];
    const phase=current?(time-current.start)/Math.max(.001,current.end-current.start):0;
    const accent=current?.cue?.kind;
    const [ice,rose]=accent && accent!=='trace'?WORD_INKS[accent]:['#8cffff','#ffade4'];
    const energy=reduced||!accent?0:Math.sin(Math.PI*phase)*gain;
    const alpha=c.globalAlpha;
    const sway=energy*Math.sin(phase*Math.PI*2);
    c.translate(cx+fit*h*(.10*sway+.12*pan),cy-.075*h*fit*energy);
    c.scale(fit,fit);
    const grad=c.createLinearGradient(-width/2,0,width/2,0);
    grad.addColorStop(0,ice);grad.addColorStop(.54,'#fffaff');grad.addColorStop(1,rose);
    let x=-width/2,head=x+width*progress;
    for(let i=0;i<words.length;i++){
      const w=words[i],len=widths[i];
      const live=voice===i, upcoming=time<w.start;
      if(live)head=x+len*phase;
      c.save();
      c.translate(x,live?-energy*h*.057:0);
      if(live && !reduced){
        drawWordAccent(c,w,time,len,h,gain,false,true);
        singTrail(c,w,time,len,h,gain*.65,true);
      }
      c.globalAlpha=alpha*(upcoming ? .64:1);
      if(w.censored){
        c.fillStyle='#c6b5e8';
        for(let j=0;j<len-h*.06;j+=h*.18)c.fillRect(j,-h*.2,h*.12,h*.4);
      }else{
        c.lineWidth=h*.093;c.strokeStyle='#120d30df';
        c.strokeText(w.text,0,0);
        c.fillStyle=upcoming?'#ded8fa':live?'#ddd0ff':'#fff5ff';
        c.fillText(w.text,0,0);
        if(live){
          c.beginPath();c.rect(-h*.12,-h,len*phase+h*.12,2*h);c.clip();
          c.fillStyle=grad;c.fillText(w.text,0,0);
        }
      }
      c.restore();x+=len+gap;
    }
    // Paired curved brackets and reflected stereo ripples.
    for(const side of [-1,1]){
      c.save();c.scale(side,1);c.translate(width/2+h*.24,0);
      const amplitude=energy*(1+side*.3*pan);
      const bracket=()=>{
        c.beginPath();c.moveTo(0,-h*.55);
        c.bezierCurveTo(h*.28,-h*.25,h*.28,h*.25,0,h*.55);
      };
      bracket();c.lineWidth=h*.092;c.strokeStyle='#150d38d9';c.stroke();
      c.lineWidth=h*.046;c.strokeStyle=side<0?ice:rose;c.stroke();
      if(amplitude>.015){
        c.translate(h*(.08+amplitude*.12),0);c.scale(.8,.78);
        c.globalAlpha=alpha*.72*Math.min(1,amplitude);
        bracket();c.stroke();
        c.translate(h*.16,0);c.scale(.8,.68);
        c.globalAlpha*=.58;bracket();c.stroke();
      }
      c.restore();
    }
    if(energy>.001){
      c.strokeStyle=grad;
      for(const dir of [1,-1]){
        c.globalAlpha=alpha*energy*(dir===1 ? .94:.56);
        c.lineWidth=Math.max(1,h*.024);
        c.beginPath();
        for(let i=0;i<=52;i++){
          const u=i/52,px=(u-.5)*width;
          const d=(px-head)/h;
          const wave=Math.exp(-2*d*d)*Math.sin(d*10+phase*6.28)*Math.sin(u*Math.PI);
          c.lineTo(px,h*(.59+dir*.13*wave));
        }
        c.stroke();
      }
      c.globalAlpha=alpha*energy;
      c.translate(head,h*.59);
      c.rotate(Math.PI*.25);c.fillStyle='#fff';
      c.fillRect(-h*.045,-h*.045,h*.09,h*.09);
    }
    c.restore();
  }

  function setupCueEditor(host,apply){
    const target=document.createElement('select'),type=document.createElement('select');
    const button=document.createElement('button');
    button.type='button';button.textContent='Gán hiệu ứng';button.className='btn btn-sm';
    const titles={auto:'Tự động',trace:'Đốm sáng',orbit:'Quỹ đạo',glass:'Kính vỡ',signal:'Tín hiệu',
      flare:'Tia sáng',mist:'Tan sương',prism:'Quang phổ',volt:'Tia điện',off:'Tắt'};
    target.setAttribute('aria-label','Từ và thời điểm');
    type.setAttribute('aria-label','Kiểu hiệu ứng');
    for(const select of [target,type])
      select.style.cssText='font:12px system-ui;border:0;border-radius:6px;padding:6px;max-width:160px;background:#28203e;color:#f5efff';
    for(const [key,label] of Object.entries(titles))type.add(new Option(label,key));
    host.append(target,type,button);
    let list=[];
    function sync(){type.value=list[target.selectedIndex]?.cue?.kind||'off'}
    target.onchange=sync;
    button.onclick=()=>{
      const w=list[target.selectedIndex];
      if(w && apply(w,type.value))sync();
    };
    return lines=>{
      list=[...new Set(lines.flatMap(vocalWords))].filter(w=>!w.censored).sort((a,b)=>a.start-b.start);
      target.replaceChildren();
      for(const w of list)target.add(new Option(wcFmtT(w.start)+'  ·  '+(w.echo?'('+w.text+')':w.text),String(w.start)+(w.echo?'-echo':'')));
      button.disabled=!list.length;
      sync();
    };
  }
  const refreshCueEditor=setupCueEditor(document.getElementById('cueEditor'),(word,kind)=>{
    const field=document.getElementById('lrcTextarea');
    if(field.value.replace(/\r/g,'')!==lyricState.rawLrc.replace(/\r/g,'')){
      showToast('Áp dụng lời trước khi gán hiệu ứng');return false;
    }
    field.value=lyricState.rawLrc=stampWord(field.value,word.start,kind,!!word.echo);
    scoreWords(lyricState.lines,lyricState.scoreId,field.value);
    showToast('Đã gán · '+wcFmtT(word.start)+' · '+word.text);
    return true;
  });
  const previewParams=new URLSearchParams(location.search);
  const fullMotion = previewParams.get("fx") !== "0";
  document.documentElement.classList.toggle("full-motion", fullMotion);
  const previewTrack=BUILTIN_TRACKS.find(bt=>bt.id===previewParams.get('track'))||BUILTIN_TRACKS.find(bt=>bt.id==='riddance');
  function seekPreview(audio,track){
    const at=Number(previewParams.get('t'));
    if(at>0 && at<track.durationSec)audio.currentTime=at;
  }
  const glCanvas = document.getElementById('glCanvas');
  const fxCanvas = document.getElementById('fxCanvas');
  const fxCtx = fxCanvas.getContext('2d');

  let gl = glCanvas.getContext('webgl2', {
    alpha: false, antialias: true, premultipliedAlpha: false, powerPreference: 'high-performance'
  }) || glCanvas.getContext('webgl', { alpha: false, antialias: true });
  const CIN_ART = [
        { id: 'solo_cin_bg',         label: 'Cin Solo — Phòng đêm mưa & Cửa sổ neon',  tag: 'BG',    gx: 20, gy: 14, box: [0.0, 0.0, 1.0, 1.0],         src: 'assets/cin/layer_cin_bg.webp' },
        { id: 'solo_cin_signature',  label: 'Cin Solo — Chữ ký neon Cin & Mèo pixel',   tag: 'NEON',  gx: 14, gy: 12, box: [0.01375, 0.12333, 0.25, 0.45778],  src: 'assets/cin/layer_cin_signature.webp' },
        { id: 'solo_cin_wings_hair', label: 'Cin Solo — Cánh thiên thần & Tóc sau',     tag: 'HAIR',  gx: 44, gy: 32, box: [0.0, 0.04, 1.0, 1.0], src: 'assets/cin/layer_cin_wings_hair.webp' },
        { id: 'solo_cin_halo',       label: 'Cin Solo — Vòng hào quang neon',           tag: 'HALO',  gx: 16, gy: 10, box: [0.45687, 0.0, 0.73687, 0.16667],       src: 'assets/cin/layer_cin_halo.webp' },
        { id: 'solo_cin_body',       label: 'Cin Solo — Áo hoodie cyber & Tai nghe',    tag: 'BODY',  gx: 36, gy: 24, box: [0.0, 0.45556, 0.96875, 1.0],       src: 'assets/cin/layer_cin_body.webp' },
        { id: 'solo_cin_head',       label: 'Cin Solo — Đầu, Tai mèo & Mắt dị sắc',     tag: 'HEAD',  gx: 48, gy: 42, box: [0.43, 0.0, 0.99562, 0.58778],       src: 'assets/cin/layer_cin_head.webp' },
        { id: 'solo_cin_blink',      label: 'Cin Solo — Mí mắt nhắm dịu êm',            tag: 'BLINK', gx: 24, gy: 16, box: [0.57375, 0.31556, 0.81937, 0.52222],      src: 'assets/cin/layer_cin_blink.webp' },
        { id: 'solo_cin_bangs',      label: 'Cin Solo — Tóc mái & Kẹp Cinnamoroll',     tag: 'HAIR',  gx: 28, gy: 22, box: [0.48063, 0.09778, 0.93125, 0.58667],      src: 'assets/cin/layer_cin_bangs.webp' },
        { id: 'solo_cin_plush',      label: 'Cin Solo — Gấu bông Cinnamoroll',          tag: 'PLUSH', gx: 24, gy: 18, box: [0.44438, 0.60556, 0.73438, 0.80222],      src: 'assets/cin/layer_cin_plush.webp' },
        { id: 'solo_cin_x_glitch',   label: 'Cin Solo — Hiệu ứng glitch tím cyber',     tag: 'NEON',  gx: 20, gy: 16, box: [0.0, 0.0, 1.0, 1.0],   src: 'assets/cin/layer_cin_x_glitch.webp' }
      ];
  // Artboard pixels. Cut once before upload: each moving part extends well behind
  // its parent base layer, while the base cutout is softly feathered so neither
  // subpixel filtering nor directional rim-lighting reveals an internal seam.
  const cinCuts = {
    wings_hair: [
      ['wing_l','Cánh trái', [0,346,580,900],
        [[-10,346],[574,346],[574,474],[504,556],[404,766],[404,900],[-10,900]],
        [[-40,346],[544,346],[544,464],[476,540],[376,756],[376,940],[-40,940]]],
      ['wing_r','Cánh phải',[1496,155,1600,620],
        [[1504,155],[1612,155],[1612,620],[1530,620],[1526,485],[1526,320]],
        [[1528,155],[1640,155],[1640,620],[1556,620],[1552,485],[1552,320]]]
    ],
    head: [
      ['ear_l','Tai trái',[688,92,906,308],
        [[688,116],[872,116],[872,152],[814,220],[764,296],[688,274]],
        [[648,120],[852,120],[852,140],[796,206],[745,282],[648,268]]],
      ['ear_r','Tai phải',[1080,0,1410,214],
        [[1080,-12],[1410,-12],[1398,204],[1298,162],[1116,112]],
        [[1080,-40],[1410,-40],[1390,190],[1303,145],[1120,94]]]
    ]
  };
  function splitCinLayer(d) {
    const cuts=cinCuts[d.id.slice(9)];
    if(!cuts) return [d];
    const origin=[Math.round(d.box[0]*1600),Math.round(d.box[1]*900)];
    const parts=cuts.map(([key,name,[x,y,r,b],path])=>({
      id:'solo_cin_'+key,label:'Cin Solo — '+name,tag:key.startsWith('ear')?'EAR':'WING',
      gx:24,gy:18,box:[x/1600,y/900,r/1600,b/900],src:d.src,
      cut:{origin,x,y,w:r-x,h:b-y,paths:[path]}
    }));
    const isHead=d.id.endsWith('head');
    return [...parts,{...d,label:isHead?'Cin Solo — Mặt':'Cin Solo — Tóc sau',
      cut:{origin,base:true,blur:isHead?5:9,paths:cuts.map(([,,,,basePath])=>basePath)}}];
  }
  function cinTexture(d,image){
    const m=d.cut;
    if(!m)return image;
    const out=document.createElement('canvas');
    out.width=m.w||image.naturalWidth;out.height=m.h||image.naturalHeight;
    const g=out.getContext('2d');
    const [ox,oy]=m.origin;
    const x=m.x??ox,y=m.y??oy;
    if(m.base){
      g.drawImage(image,ox-x,oy-y);
      g.save();
      g.globalCompositeOperation='destination-out';
      if(m.blur)g.filter=`blur(${m.blur}px)`;
      g.fillStyle='#000';
      g.beginPath();
      for(const path of m.paths){
        g.moveTo(path[0][0]-x,path[0][1]-y);
        for(const [u,v] of path.slice(1))g.lineTo(u-x,v-y);
        g.closePath();
      }
      g.fill();
      g.restore();
      return out;
    }
    g.beginPath();
    for(const path of m.paths){
      g.moveTo(path[0][0]-x,path[0][1]-y);
      for(const [u,v] of path.slice(1))g.lineTo(u-x,v-y);
      g.closePath();
    }
    g.clip('evenodd');
    g.drawImage(image,ox-x,oy-y);
    return out;
  }
  const CIN_LAYERS=CIN_ART.flatMap(splitCinLayer);
  const cinPoseState={};
  // Cin stage coordinates are the source illustration's 1600 × 900 pixels.
  const CIN_LOOKS={
    riddance:['#7af5ff','#b689ff','rain'],
    naive:['#ffbdce','#b7e1ff','snow'],
    pupstar:['#ff66bf','#43ffdc','clear'],
    livelearn:['#ffc083','#87e6ea','snow'],
    spellcaster:['#f56487','#a77aff','fog'],
    heavensays:['#ffac60','#f44576','rain'],
    magicaldoctor:['#54efce','#ff85a4','snow'],
    idiot:['#6cf4ff','#ff4d8d','rain']
  };
  function cinWorld(id,seconds,frame,bins,low,high,weather='auto',power=1){
    const [cold,warm,sky]=CIN_LOOKS[id]||CIN_LOOKS.riddance;
    const cuts=MV_CUTS[id],key=frame?.key;
    const age=frame?seconds-cuts[frame.i][0]:0;
    const left=frame?(cuts[frame.i+1]?.[0]??Infinity)-seconds:Infinity;
    const building=frame && cuts[frame.i+1]?.[1]==='drop';
    const charge=key==='drop'?1-smoothstep(0,.28,age):building?1-smoothstep(0,4,left):0;
    const flare=key==='drop'?smoothstep(0,.28,age)*(1-smoothstep(.7,4.8,age)):0;
    const bass=Math.max(0,Math.min(1,low||0)),air=Math.max(0,Math.min(1,high||0));
    return {cold,warm,charge,flare,age,bass,air,bins,weather:weather==='auto'?sky:weather,
      power:Math.min(1,Math.max(0,power)),wave:Math.min(1,bass*bass*.8+flare*.62)};
  }
  function cinGlow(c,x,y,r,hue,a){
    if(a<=.001)return;
    c.save();c.globalAlpha*=Math.min(1,a);
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,hue);g.addColorStop(1,hue+'00');c.fillStyle=g;
    c.fillRect(x-r,y-r,r*2,r*2);c.restore();
  }
  function cinStar(c,x,y,r,hue){
    c.save();c.translate(x,y);c.scale(r,r);c.fillStyle=hue;
    c.beginPath();c.moveTo(0,-1);
    c.quadraticCurveTo(.06,-.08,.84,0);c.quadraticCurveTo(.06,.08,0,1);
    c.quadraticCurveTo(-.06,.08,-.84,0);c.quadraticCurveTo(-.06,-.08,0,-1);
    c.fill();c.restore();
  }
  function cinSky(c,w,t,particles){
    c.save();
    c.beginPath();
    for(const [x,r] of [[10,312],[352,573],[602,709],[826,929],[954,1074],[1102,1153]])c.rect(x,0,r-x,726);
    c.clip();
    cinGlow(c,449,72,166+w.bass*65,w.cold,.22+.35*w.bass+.31*w.flare);
    if(w.weather==='rain' && w.power){
      const flash=Math.max(0,1-Math.abs((t%14)-9)*3.5);
      cinGlow(c,666,32,595,'#def4ff',w.power*flash*(.12+w.bass*.2));
    }
    if(particles){
      for(let i=0;i<46;i++){
        const x=52+(i*137.4)%1070,y=(i*71.57)%415;
        c.globalAlpha=.32+.25*Math.sin(t*1.7+i)+w.air*.36;
        cinStar(c,x,y,(2+i%6)*(1+w.air),i%3?'#fffaff':w.warm);
      }
      c.globalAlpha=1;
      if(w.weather==='rain'||w.weather==='snow'){
        const snow=w.weather==='snow';
        for(let i=0;i<110;i++){
          const f=(t*(snow?.037:.35)*(1+(i%7)*.095)+i*.618)%1;
          const x=(i*117.23)%1180+(snow?28*Math.sin(t*.73+i): -15*f),y=f*740;
          c.globalAlpha=(.23+.11*(i%4))*w.power;
          c.fillStyle='#ddf8ff';c.beginPath();c.arc(x,y,(snow?1.2:.65)+(i%3)*.52,0,6.29);c.fill();
          if(!snow){
            c.strokeStyle='#c6dbff';c.lineWidth=.85;
            c.beginPath();c.moveTo(x,y);c.lineTo(x+1,y-13-i%20);c.stroke();
          }
        }
      }
    }
    c.globalAlpha=1;
    for(let j=0;j<4;j++){
      c.save();c.translate(380+j*139+130*Math.sin(t*.105+j*3),132+j*69);c.scale(1,.27);
      cinGlow(c,0,0,245,w.warm,w.weather==='fog'?.32*w.power:.085);
      c.restore();
    }
    c.restore();
  }
  function cinAngel(c,w,t,pose,particles){
    c.save();
    c.translate(969,28+pose.halo);c.rotate(-.285+pose.bones.halo[0][2]);
    c.scale(1,.236);c.lineWidth=2.4;
    for(let j=0;j<3;j++){
      const a=t*.52+j*2.094;
      c.strokeStyle=j===1?w.cold:'#fffaff';c.globalAlpha=.6+.34*w.flare;
      c.beginPath();c.arc(0,0,207+w.flare*12,a,a+1.39);c.stroke();
      c.save();c.translate(Math.cos(a)*207,Math.sin(a)*207);c.scale(1,4.24);
      cinStar(c,0,0,9+8*w.bass,'#ffffff');c.restore();
    }
    c.restore();
    if(!particles||!w.flare)return;
    for(let i=0;i<17;i++){
      const f=(i*.729+w.age*.18)%1,side=i%2?1:-1;
      const x=(side>0?1380:245)+side*130*f+65*Math.sin(i*2+f*6);
      c.save();c.translate(x,630-628*f);c.rotate(side*(1+.65*Math.sin(i+f*7)));
      c.globalAlpha=w.flare*Math.sin(f*Math.PI)*.89;
      const r=9+i%5*4;c.scale(r,r);
      c.fillStyle=i%3?'#f5f0ff':w.cold;c.beginPath();c.moveTo(0,1);
      c.bezierCurveTo(-.55,.43,-.44,-.44,.19,-1);c.bezierCurveTo(.42,-.34,.32,.28,0,1);c.fill();
      c.lineWidth=.04;c.strokeStyle='#998ff1';c.beginPath();c.moveTo(-.09,1.24);c.lineTo(.11,-.55);c.stroke();
      c.restore();
    }
  }
  function cinDetails(c,w,pose,blink,lookX,lookY,eyes,phones){
    if(eyes && blink<.98){
      for(const [cx,cy,r,color] of [[1033,410,24,'#70dcff'],[1200,356,29,'#eb96ff']]){
        const [u,v]=pose.point('head',cx/1600,cy/900);
        c.save();c.translate(u*1600,v*900);c.rotate(-.24+pose.bones.head[0][2]);
        c.globalAlpha=(1-blink)**2;
        cinGlow(c,0,0,r*2.3,color,.12+.42*w.flare+.12*w.air);
        c.beginPath();c.ellipse(0,0,r,r*.48,0,0,6.29);c.clip();
        c.translate(lookX*r*.18,lookY*r*.105);
        const pupil=r*(.17+.047*w.bass-.04*w.flare);
        c.fillStyle='#3221706b';c.beginPath();c.ellipse(0,0,pupil,pupil*1.4,0,0,6.29);c.fill();
        cinGlow(c,0,6,r,color,.32+w.flare*.6);
        cinStar(c,-6,-3,4+3*w.air,'#ffffff');cinStar(c,6,4,2.4,'#ffffff');c.restore();
      }
    }
    if(!phones)return;
    const [u,v]=pose.point('body',1286/1600,593/900);
    c.save();c.translate(1600*u,900*v);c.rotate(.32);
    cinGlow(c,0,0,70,w.cold,.17+w.bass*.42);
    c.shadowColor=w.cold;c.shadowBlur=4;
    for(let j=0;j<12;j++){
      const a=Math.min(1,Math.max(w.bins[j*2]||0,w.bins[j*2+1]||0));
      const h=2+a*(11+14*Math.sin(j/11*Math.PI));
      c.fillStyle=j<4?w.cold:j<8?'#ffffff':w.warm;
      c.fillRect(j*4.4-25,-h*.5,2.5,h);
    }
    c.restore();
  }
  function cinGrade(c,W,H,w){
    c.save();
    const tone=c.createLinearGradient(0,H,W,0);
    tone.addColorStop(0,w.cold);tone.addColorStop(.51,w.cold+'00');tone.addColorStop(1,w.warm);
    c.globalAlpha=.21+.08*w.bass+.17*w.flare;c.fillStyle=tone;c.fillRect(0,0,W,H);
    c.globalAlpha=w.charge*.28;c.fillStyle='#120c2f';c.fillRect(0,0,W,H);c.restore();
  }

  function cinPart(u,v){
    return v<.32 && u>.43 && u<.54 ? 'ear_l'
      : v<.21 && u>.686 && u<.88 ? 'ear_r'
      : v>.59 && v<.81 && u>.44 && u<.74 ? 'plush'
      : u<.33 && v>.39 ? 'wing_l' : u>.94 && v>.17 && v<.69 ? 'wing_r'
      : v<.15 ? 'halo' : 'nod';
  }
  function cinDrag(state,key,dx,dy){
    const limit=x=>Math.max(-1,Math.min(1,x));
    state.pullL=key==='wing_l'?limit(-dy*7):0;
    state.pullR=key==='wing_r'?limit(dy*7):0;
    state.squeeze=key==='plush'?1:0;
    state.stroke=key==='nod'?limit(dx*7):0;
  }
  function tapCin(u,v){
    const key=cinPart(u,v);
    cinPoseState[key+'Kick']=1;
  }
  // Critically damped local joint targets. Rotations are in artwork pixels,
  // independent of viewport aspect ratio. Children inherit the neck transform.
  function cinPose(s,t,dt,beat,voice,high,touch,tilt,wind,reduced,breathing=1,angel=0,gust=0){
    const step=Math.min(.065,Math.max(0,dt));
    function joint(key,target,speed,impulse){
      const k=key+'Kick', pulse=s[k]||0;
      s[k]=reduced?0:pulse*Math.exp(-step*5);
      const prev=s[key]||0, vel=s[key+'V']||0;
      const goal=target+impulse*pulse;
      const delta=prev-goal, j=vel+speed*delta, decay=Math.exp(-speed*step);
      s[key+'V']=reduced?0:(vel-speed*j*step)*decay;
      return s[key]=reduced?0:goal+(delta+j*step)*decay;
    }
    const inhale=t*1.32+.22*Math.sin(.37*t);
    const breath=joint('breath',(Math.sin(inhale-.19*Math.cos(inhale))*2.45-voice*1.4)*breathing,9,0);
    const nod=joint('nod',beat*3+touch*2,15,8);
    const neck=joint('neck',Math.sin(t*.83)*.006+tilt*.46+.023*(s.stroke||0),9,0);
    const sway=joint('sway',wind*(Math.sin(t*1.2)*.009-neck*.55+high*.008+gust*.015*Math.sin(t*1.7)),6,0);
    const hug=joint('plush',.25*beat+.36*touch+.14*voice+.72*(s.squeeze||0),14,1);
    const halo=joint('halo',3*Math.sin(t*1.28)-beat*3-6*angel,10,-9);
    const local={
      ear_l:[806,198,joint('ear_l',-.015*Math.sin(2*t)-.031*high-.016*gust,21,-.105)],
      ear_r:[1240,129,joint('ear_r',.012*Math.sin(1.77*t+.6)+.026*high+.013*gust,18,.095)],
      wing_l:[470,554,joint('wing_l',.013*Math.sin(t*1.1)+.013*voice+.027*gust+.089*angel+.092*(s.pullL||0),8,.045)],
      wing_r:[1576,485,joint('wing_r',-.009*Math.sin(t*1.1-.35)-.009*voice-.019*gust-.053*angel+.076*(s.pullR||0),8,-.025)],
      plush:[945,686,hug*.026],halo:[960,83,neck*.38+joint('orbit',.046*angel+.015*high,7,0)]
    };
    const face=[1100,482,neck];
    const bones={
      head:[face],blink:[face],bangs:[face],ear_l:[local.ear_l,face],ear_r:[local.ear_r,face],
      wing_l:[local.wing_l],wing_r:[local.wing_r],halo:[local.halo],plush:[local.plush],
      wings_hair:[[1100,482,neck*.8]]
    };
    for(const chain of Object.values(bones))for(const pivot of chain){
      pivot[3]=Math.cos(pivot[2]);pivot[4]=Math.sin(pivot[2]);
    }
    function point(id,u,v){
      let x=u*1600,y=v*900;
      const chain=bones[id]||[];
      const hairMask=id==='wings_hair'
        ? smoothstep(558,740,x)*(1-smoothstep(1390,1512,x))*(1-smoothstep(825,892,y))
        : 1;
      if(id==='bangs'){
        // Only free ends swing smoothly. Keep the Cinnamoroll hair clips pinned to the skull.
        const tips=smoothstep(.38,.56,v);
        const sideL=1-smoothstep(.58,.66,u);
        const sideR=smoothstep(.74,.82,u);
        x+=tips*sway*(105+sideL*220+sideR*135);
      }
      if(id==='wings_hair')x+=sway*340*smoothstep(.39,.76,v)*hairMask;
      if(id==='body')y+=breath*smoothstep(.39,.63,u)*(1-smoothstep(.58,.83,v));
      if(id==='plush'){y+=breath*.6-3*hug-(y-693)*.07*hug;x+=(x-945)*.025*hug}
      if(id==='halo')y+=halo;
      for(const [px,py,angle,c,sn] of chain){
        const dx=x-px,dy=y-py;
        let w=1, wx=1;
        if(id==='ear_l' && px!==1100){
          const dEarL=Math.min(852-x,(x-852)*-.7986+(y-140)*-.6018);
          w=smoothstep(12,95,dEarL);
        }
        if(id==='ear_r' && px!==1100){
          const d1=(x-1120)*.2684+(y-94)*-.9633;
          const d2=(x-1303)*.4594+(y-145)*-.8882;
          w=smoothstep(14,92,Math.min(d1,d2));
        }
        if(id==='wing_l'){
          const dRoot=Math.min(544-x,(544-x)*.8667+(464-y)*.4987);
          w=smoothstep(32,235,dRoot)*(1-smoothstep(820,900,y)*.65);
        }
        if(id==='wing_r'){
          w=1-smoothstep(235,430,y);
          wx=1-smoothstep(1572,1600,x);
        }
        if(id==='wings_hair'){
          w=hairMask*(1-smoothstep(460,780,y)*.62);
        }
        x+=w*wx*((c-1)*dx-sn*dy);
        y+=w*(sn*dx+(c-1)*dy);
      }
      if(chain.includes(face))y+=breath+nod;
      if(id==='wings_hair')y+=(breath*.7+nod*.65)*hairMask;
      return [x/1600,y/900];
    }
    return {point,bones,breath,nod,sway,hug,halo};
  }
  if (!gl) {
    // Canvas playback on systems without a WebGL context.
    let track=previewTrack;
    function readTrack(bt){
      const raw=parseLrclibYamlLyricsfile(bt.lyrics)||bt.lyrics;
      return buildLyricChunks(scoreWords(parseEnhancedLrc(raw),bt.id,raw));
    }
    let lines=readTrack(track);
    const stage=document.createElement('main');
    stage.style.cssText='position:fixed;inset:0;background:#0d0b22;display:grid;place-items:center;color:white;font-family:system-ui;z-index:999999;';
    const surface=document.createElement('canvas');
    function sizeSurface(){
      const scale=wallpaper.eco ? .75 : 1;
      surface.width=1536*scale;
      surface.height=864*scale;
      surface.getContext('2d').setTransform(scale,0,0,scale,0,0);
    }
    sizeSurface();
    window.addEventListener('resize',sizeSurface);
    surface.style.cssText='width:min(100vw,177.77vh);height:auto;display:block';
    const controls=document.createElement('section');
    controls.setAttribute('aria-label','Trình phát nhạc');
    controls.className='playback-panel';
    const toolbar=document.createElement('div');
    toolbar.className='playback-row';
    const pick=document.createElement('select');
    pick.setAttribute('aria-label','Chọn bài hát');
    pick.style.cssText='max-width:min(50vw,260px);font:600 13px system-ui;color:#f1ebff;background:#211a38;border:0;border-radius:6px;padding:4px';
    for(const bt of BUILTIN_TRACKS)pick.add(new Option(bt.title,bt.id));
    pick.value=track.id;
    const intensity=document.createElement('input');
    intensity.type='range';intensity.min='0';intensity.max='1';intensity.step='0.05';intensity.value=String(cfg.wordAccent);
    intensity.style.cssText='width:min(18vw,82px);accent-color:#b3abff';
    intensity.setAttribute('aria-label','Hiệu ứng từng từ');
    intensity.title='Hiệu ứng từng từ';
    intensity.oninput=()=>cfg.wordAccent=Number(intensity.value);
    const controlLabel=document.createElement('label');
    controlLabel.append('Hiệu ứng ',intensity);
    controlLabel.style.cssText='display:flex;align-items:center;gap:7px;white-space:nowrap';
    const ecoLabel=document.createElement('label');
    ecoLabel.append(document.getElementById('ecoMode'),' Tiết kiệm GPU');
    toolbar.append(pick,controlLabel,ecoLabel);
    controls.append(toolbar);
    const player=new Audio(track.src);
    seekPreview(player,track);
    pick.onchange=()=>{
      const resume=!player.paused;
      track=BUILTIN_TRACKS.find(bt=>bt.id===pick.value);
      lines=readTrack(track);
      player.src=track.src;
      if(resume)player.play().catch(()=>{});
    };
    player.controls=true;
    player.style.cssText='color-scheme:dark;width:100%;height:34px';
    const edit=document.createElement('details');
    const summary=document.createElement('summary');
    summary.textContent='Chỉnh từng từ';
    summary.style.cssText='cursor:pointer;color:#d5c8ff';
    const tools=document.createElement('div');
    tools.style.cssText='display:flex;justify-content:center;flex-wrap:wrap;gap:6px;margin-top:6px;max-width:100%';
    edit.append(summary,tools);
    const changes=new Map();
    const refreshLite=setupCueEditor(tools,(w,kind)=>{
      const raw=stampWord(changes.get(track.id)||'',w.start,kind,!!w.echo);
      changes.set(track.id,raw);
      scoreWords(lines,track.id,raw);
      player.currentTime=w.start+(w.end-w.start)*.35;
      return true;
    });
    refreshLite(lines);
    pick.addEventListener('change',()=>{
      scoreWords(lines,track.id,changes.get(track.id)||'');
      refreshLite(lines);
    });
    const rail=document.createElement('div');
    const syncMV=mvTimeline(rail,player);
    syncMV(track);
    player.addEventListener('timeupdate',()=>syncMV(track));
    pick.addEventListener('change',()=>syncMV(track));
    controls.append(player,rail,edit);
    const collapse=document.createElement('button');
    collapse.type='button';
    collapse.className='playback-toggle';
    const fold=hidden=>{
      controls.classList.toggle('folded',hidden);
      collapse.textContent=hidden?'Trình phát':'Thu gọn';
      collapse.setAttribute('aria-expanded',String(!hidden));
      collapse.title='Ẩn hoặc hiện trình phát (H)';
    };
    fold(false);
    collapse.onclick=()=>fold(!controls.classList.contains('folded'));
    window.addEventListener('keydown',e=>{
      if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('select,input,textarea'))return;
      if(e.key.toLowerCase()==='h'){collapse.click();collapse.focus()}
      if(e.code==='Space' && !e.target.closest('audio,button,summary')){
        e.preventDefault();
        if(player.paused)player.play().catch(()=>{});else player.pause();
      }
    });
    controls.append(collapse);
    stage.append(surface,controls);
    // The later classic scripts still bind shared controls by id.
    for(const el of document.body.children) {
      if (el.tagName !== 'SCRIPT') { el.inert=true; el.style.display='none'; }
    }
    surface.className='playback-surface';
    document.body.append(stage);
    const c=surface.getContext('2d');
    const layers=CIN_LAYERS.map(d=>{
      const image=new Image(), layer={...d,image:null};
      image.onload=()=>{layer.image=cinTexture(d,image)};
      image.src=d.src;
      return layer;
    });
    const still=!fullMotion && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let camZoom=0,camX=0,camY=0;
    let drag=null,lookX=0,lookY=0,parallax=0;
    function pointer(e){
      const box=surface.getBoundingClientRect();
      return [((e.clientX-box.left)/box.width-camX)/(1+camZoom),
        ((e.clientY-box.top)/box.height-camY)/(1+camZoom)];
    }
    surface.style.touchAction='none';
    surface.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      const [u,v]=pointer(e);
      surface.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,u,v,key:cinPart(u,v)};
      tapCin(u,v);cinDrag(cinPoseState,drag.key,0,0);
    });
    surface.addEventListener('pointermove',e=>{
      const [u,v]=pointer(e);
      lookX=Math.min(1,Math.max(-1,(u-.67)*2));lookY=Math.min(1,Math.max(-1,(v-.42)*2));
      if(drag?.id===e.pointerId)cinDrag(cinPoseState,drag.key,u-drag.u,v-drag.v);
    });
    surface.addEventListener('lostpointercapture',e=>{
      if(e.pointerId===drag?.id){drag=null;cinDrag(cinPoseState,null,0,0)}
    });
    surface.addEventListener('pointerleave',()=>{lookX=lookY=0});

    let context,fft,data;
    player.addEventListener('play',()=>{
      if(still)return;
      try{
        if(!context){
          context=new AudioContext();
          const meter=context.createAnalyser();meter.fftSize=1024;meter.smoothingTimeConstant=.71;
          const source=context.createMediaElementSource(player);
          source.connect(context.destination);source.connect(meter);
          fft=meter;data=new Uint8Array(fft.frequencyBinCount);
        }
        context.resume().catch(()=>{});
      }catch{ /* Keep native media playback when Web Audio is unavailable. */ }
    });
    let prev=-100;
    function paint(ms){
      requestAnimationFrame(paint);
      if(!wallpaper.due(ms,!player.paused,true))return;
      const dt=Math.min(.1,(ms-prev)/1000);prev=ms;
      const now=player.currentTime,time=still?0:ms/1000;
      const line=lines.findLast(l=>l.start<=now && now<l.end);
      if(fft&&!player.paused)fft.getByteFrequencyData(data);
      const systemAudio = player.paused && audioState.weActive && (wallpaperHost !== 'Lively' || performance.now() - lastLivelySound < 500);
      const spectrum=extractSpectrum24(player.paused?null:data,systemAudio?audioState.eq14:null);
      const light=stepWindowLight(windowLight,dt,spectrum.zones.sub,spectrum.zones.vocal,spectrum.zones.air);
      const beat=light.low;
      const mv=cfg.mvMode&&!still?mvFrame(track.id,now):null;
      const world=cinWorld(track.id,now,mv,spectrum.bins,beat,spectrum.zones.air,cfg.cinWeather);
      const blink=Math.max(0,1-Math.abs(time%4.4-2.1)*9);
      const pose=cinPose(cinPoseState,time,dt,beat,light.wind,light.glint,0,0,1,still,1,world.flare,light.wind);
      const damp=1-Math.exp(-dt*10);
      parallax+=((still?0:lookX)-parallax)*(1-Math.exp(-dt*3));
      camZoom+=((mv?.zoom||0)-camZoom)*damp;
      const clampView=x=>Math.max(-camZoom,Math.min(0,x));
      camX=clampView(camX+(clampView(-camZoom*.69+(mv?.x||0))-camX)*damp);
      camY=clampView(camY+(clampView(-camZoom*.39+(mv?.y||0))-camY)*damp);
      c.clearRect(0,0,1536,864);
      c.save();c.translate(camX*1536,camY*864);c.scale(1+camZoom,1+camZoom);
      for(const layer of layers){
        if(!layer.image)continue;
        const [x,y]=layer.box;
        const id=layer.id.slice(9);
        c.save();
        c.scale(.96,.96);
        if(id==='bg'){c.translate(-10+parallax*9,-5);c.scale(1.013,1.013)}
        if(id==='signature')c.globalAlpha=0.88+Math.sin(time*2.1)*0.10;
        if(id==='blink')c.globalAlpha=blink;
        if(id==='x_glitch')c.globalAlpha=.54+.46*beat;
        const chain=pose.bones[id]||[];
        if(['head','blink','bangs','ear_l','ear_r'].includes(id))c.translate(0,pose.breath+pose.nod);
        if(id==='wings_hair')c.translate(0,pose.breath*.7+pose.nod*.65);
        if(id==='halo')c.translate(0,pose.halo);
        for(let i=chain.length-1;i>=0;i--){
          const [px,py,angle]=chain[i];
          c.translate(px,py);
          c.rotate(i===0 && (id.startsWith('ear_')||id.startsWith('wing_'))?angle*.52:angle);
          c.translate(-px,-py);
        }
        if(id==='bangs'){
          c.translate(1100,205);
          c.rotate(-pose.sway*.30);
          c.translate(-1100,-205);
        }
        if(id==='plush'){
          c.translate(945,693+pose.breath*.6-3*pose.hug);
          c.scale(1+.025*pose.hug,1-.07*pose.hug);
          c.translate(-945,-693);
        }
        if(id==='bg'&&mv&&world.wave>.025){
          // Refract only the scenery, with padded source strips at both borders.
          for(let j=0;j<900;j+=15){
            const shift=world.wave*6*Math.sin(.025*j-now*6);
            c.drawImage(layer.image,0,j,1600,15,-7+shift,j,1614,15.4);
          }
        }else c.drawImage(layer.image,Math.round(x*1600),Math.round(y*900));
        c.restore();
        if(!still && (id==='bg'||id==='head')){
          c.save();c.scale(.96,.96);
          if(id==='bg'){
            cinSky(c,world,time,true);
            windowReflection(c,1600,900,'center',time,lookX,light,.78);
            if(mv)cinRearType(c,line,now,cfg.wordAccent);
            cinAngel(c,world,time,pose,true);
          }else cinDetails(c,world,pose,blink,lookX+camX,lookY+camY,true,true);
          c.restore();
        }
      }
      c.restore();
      if(mv)cinGrade(c,1536,864,world);
      mvLens(c,1536,864,mv,cfg.wordAccent);
      if(line){
        const words=line.words;
        if(!still && !line.adlibOnly)drawWordWings(c,1536,864,words,now,cfg.wordAccent,true);
        c.save();
        c.textBaseline='middle';
        const gap=line.isCjk?0:17;
        const measure=size=>{
          c.font='800 '+size+'px system-ui';
          return words.reduce((sum,w)=>sum+c.measureText(w.text).width+gap,-gap);
        };
        const preferred=words.length===1?96:68;
        const size=Math.min(preferred,preferred*570/Math.max(1,measure(preferred)));
        const width=measure(size),y=511;
        const shade=c.createRadialGradient(0,0,0,0,0,1);
        shade.addColorStop(0,'#0a0825ed');shade.addColorStop(.59,'#100e33bb');shade.addColorStop(1,'#15143500');
        c.save();c.translate(63+width*.39,y);c.scale(300+width*.45,170);
        c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
        if(line.adlibOnly){
          drawBacking(c,words,now,343,y,600,words.length===1?94:74,cfg.wordAccent,still);
          c.restore();
          return;
        }
        const response=activeResponse(line,now);
        if(response){
          c.save();
          c.globalAlpha=Math.max(0,Math.min(1,(now-response.start)/.06,(response.end-now)/.12));
          drawBacking(c,response.words,now,346,y+101,510,54,cfg.wordAccent,still);
          c.restore();
        }
        let x=60;
        for(const word of words){
          const len=c.measureText(word.text).width;
          const p=Math.max(0,Math.min(1,(now-word.start)/Math.max(.01,word.end-word.start)));
          if(!still && p>0 && p<1){
            c.save();c.translate(x,y);
            drawWordAccent(c,word,now,len,size,cfg.wordAccent,false,line.adlibOnly);
            c.restore();
          }
          c.save();
          c.translate(x,y);
          kineticType(c,word,now,len,size,cfg.wordAccent,mv,true);
          if(!still && !word.censored && cfg.particles)
            lyricDust(c,word.text,len,size,line,now,mv?.color || '#bdedff',cfg.wordAccent);
          c.translate(-x,-y);
          if(word.censored && now>=word.start+.11){
            c.fillStyle='#e3ceff';
            for(let k=0;k<len-3;k+=10)c.fillRect(x+k,y-size*.27,7,size*.54);
          }else{
            c.lineJoin='round';c.lineWidth=size*.087;c.strokeStyle='#120e2dcc';
            c.strokeText(word.text,x,y);
            c.fillStyle=p===1?'#ece3ff':'#c9bcec';c.fillText(word.text,x,y);
            if(p>0&&p<1){
              c.save();c.beginPath();c.rect(x-2,y-size,len*p+2,size*2);c.clip();
              c.fillStyle=WORD_INKS[word.cue?.kind]?.[0]||'#91ffff';
              c.fillText(word.text,x,y);c.restore();
            }
          }
          c.restore();
          x+=len+gap;
        }
        c.restore();
      }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(paint), {once:true});
    else requestAnimationFrame(paint);

    window.__KNR_NO_WEBGL = true;
    gl = new Proxy({}, { get: (_, p) => (p === "getProgramParameter" || p === "getShaderParameter") ? () => true : () => 0 });
  }

  let glContextLost = false;
  glCanvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    glContextLost = true;
    if (typeof showToast === 'function') showToast('Đang tạm khôi phục đồ họa WebGL...');
  }, false);
  glCanvas.addEventListener('webglcontextrestored', () => {
    // All existing programs, buffers and textures are invalid after restoration.
    // Re-run the full initialization before allowing another frame.
    window.location.reload();
  }, false);

  const IS_SOFTWARE_GL = (() => {
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const r = String((dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) || '');
      return /swiftshader|llvmpipe|software|microsoft basic render driver/i.test(r);
    } catch (_) { return false; }
  })();

  const VS_SRC = `
    attribute vec2 aPos;
    attribute vec2 aUv;
    uniform vec2 uOffset;
    uniform float uScale;
    uniform float uRoll;
    uniform float uAspect;
    varying vec2 vUv;
    varying vec2 vScreenUv;
    varying vec2 vRoomUv;
    void main() {
      vUv = aUv;
      vRoomUv = aPos * vec2(.5,-.5) + .5;
      vec2 p = aPos * uScale + uOffset;
      if (abs(uRoll) > 0.00005) {
        float c = cos(uRoll);
        float s = sin(uRoll);
        vec2 pa = vec2(p.x * uAspect, p.y);
        p = vec2((pa.x * c - pa.y * s) / uAspect, pa.x * s + pa.y * c);
      }
      vScreenUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
      gl_Position = vec4(p, 0.0, 1.0);
    }
  `;
  const FS_SRC = `
    precision highp float;
    uniform sampler2D uTex;
    uniform float uGlowBoost;
    uniform float uShadowAlpha;
    uniform vec2 uShadowBlur;
    uniform float uHover;
    uniform float uDim;
    uniform vec3 uRimTint;
    uniform vec2 uTexel;
    uniform float uGlitch;
    uniform float uTime;
    uniform float uBgPulse;
    uniform float uEdgeOnly;
    uniform float uAlpha;
    uniform float uNoRimEdge;
    uniform float uEyeShimmer;
    uniform float uEyeGlow;
    uniform float uWindowSky;
    uniform float uLyricNeon;
    uniform vec3 uSkyTint;
    uniform float uStarVis;
    uniform vec2 uDofRad;
    uniform float uDofBokeh;
    uniform float uRimLightStr;
    uniform vec3 uRimWinCol;
    uniform vec3 uRimLapCol;
    uniform vec3 uRimHaloCol;
    uniform vec2 uRimHaloDir;
    uniform vec2 uRimStep;
    uniform float uGoboAmt;
    uniform vec3 uGoboTint;
    uniform vec4 uGoboParams;
    uniform vec4 uRainGlass;    // str, speed, mode (1=room, 2=shiro), 0
    uniform vec4 uFurSheen;     // str, angle, bandPos, freq
    uniform vec4 uEyeCatch;     // str, offX, offY, depth
    uniform vec4 uEyeCenters;   // eyeL.u, eyeL.v, eyeR.u, eyeR.v in iris texture UV
    uniform vec4 uLapBounce;    // rgb.x, rgb.y, rgb.z, str
    varying vec2 vUv;
    varying vec2 vScreenUv;
    varying vec2 vRoomUv;

    float hash11(float p) {
      p = fract(p * 0.1031);
      p *= p + 33.33;
      p *= p + p;
      return fract(p);
    }
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    vec3 rainDropLayer(vec2 uv, float t, vec2 grid) {
      vec2 st = uv * grid;
      float colId = floor(st.x);
      float colSeed = hash11(colId * 17.31 + 3.1);
      st.y -= t * (0.28 + colSeed * 0.34);
      vec2 cellId = floor(st);
      vec2 gv = fract(st) - 0.5;
      float n = hash21(cellId + vec2(colSeed * 19.0, 5.7));
      float present = step(0.46, n);
      float w = sin(t * (1.2 + n * 1.4) + n * 6.2831 + uv.y * 14.0) * 0.18;
      float dropY = -0.34 + 0.68 * fract(n * 11.7 + t * 0.08);
      vec2 d = gv - vec2((n - 0.5) * 0.42 + w * 0.35, dropY);
      d.y *= 0.72;
      float r = length(d);
      float dropMask = smoothstep(0.24, 0.05, r) * present;
      // Thin trailing condensation tail above falling bead
      vec2 dt = gv - vec2((n - 0.5) * 0.42 + w * 0.28, dropY - 0.18);
      float trailMask = smoothstep(0.11, 0.02, abs(dt.x)) * smoothstep(0.0, 0.32, gv.y - dropY) * (1.0 - smoothstep(0.0, 0.44, gv.y - dropY)) * present * 0.45;
      float rimSpec = smoothstep(0.22, 0.11, r) * smoothstep(0.04, 0.17, r) * smoothstep(-0.08, 0.14, d.y - d.x * 0.45) * present;
      vec2 normalOff = d * (dropMask * 1.35 + trailMask * 0.55);
      return vec3(normalOff, rimSpec);
    }

    // The sky uses the painted room's UVs. Lights on the deformed meshes
    // use projected positions so a moving source crosses each seam once.
    uniform vec4 uAurora;       // mix, phase, bass envelope, treble envelope
    uniform vec4 uWingLights;   // cyan and amber sources in screen coordinates
    uniform float uRoomLayer;   // 0: overlays, 1: room, 2: actors, 3: emissive, 4: props, 5: vines

    float wingLight(vec2 delta) {
      vec2 d = delta * vec2(1.77778, 1.0);
      float r2 = dot(d, d);
      return 0.65 / (1.0 + 360.0*r2) + 0.35 / (1.0 + 38.0*r2);
    }

    vec3 polarSky(vec2 p, float t, float bass, float treble, float clouds) {
      float phase = p.x*17.0 + 1.1*sin(p.x*9.0 + t*.54) - t*.54;
      float base = .157 + .062*sin(phase) + .021*sin(phase*1.72+t*.8);
      float h = base - p.y;
      float threads = .72 + .16*sin(phase*10.5 + h*4.0) + .12*sin(p.x*340.0 + phase*4.2);
      float curtain = smoothstep(-.024,.012,h)*exp(-max(0.0,h)*14.0)*threads;
      float fringe = exp(-abs(h)*65.0);
      float arc = exp(-abs(.12 - p.y + .052*cos(p.x*14.0-t*.68))*27.0);
      vec3 night = mix(vec3(.012,.033,.16), vec3(.24,.12,.49), smoothstep(.0,.36,p.y));
      vec3 veil = mix(vec3(.02,1.0,.84),vec3(.12,.41,1.0),.5+.5*cos(phase+t*.45));
      vec3 sky = night + veil * (curtain + fringe*.55) * (1.05 + bass*.6);
      sky += vec3(.72,.17,.86) * arc * (.54 + treble*.35);
      sky += vec3(.16,.14,.31)*clouds*clouds;
      vec2 star = p*vec2(76.0,43.0);
      float seed = hash21(floor(star));
      float point = max(0.0,1.0-length(fract(star)-.5)*7.5);
      sky += step(.81,seed)*point*point*(.7+.3*sin(t*2.1+seed*86.0));
      // A streak passes behind the window bars. Fade before phase wraps.
      float age = mod(t+3.6,5.8);
      vec2 head = vec2(1.05-.34*age, .017+.14*age);
      vec2 trail = p-head;
      float core = abs(trail.y+.412*trail.x);
      float tail = smoothstep(-.003,.003,trail.x)*(1.0-smoothstep(.0,.148,trail.x));
      float flare = exp(-length(trail*vec2(1.78,1.0))*160.0);
      sky += vec3(.65,.93,1.0)*(tail*exp(-core*530.0)+flare*1.35);
      return sky;
    }

    vec3 auroraLight(vec3 pigment, vec2 uv, float luma) {
      vec2 p = vScreenUv;
      float t = uAurora.y;
      float beat = uAurora.z;
      float air = uAurora.w;
      float x = vRoomUv.x + .48*vRoomUv.y;
      float key = smoothstep(.40,1.06,x);
      float band = .5+.5*cos(13.0*x + .70*sin(t*.63 + x*5.0) - t*.24);
      float silver = smoothstep(.35,.95,luma);
      vec3 cool = vec3(.075,.85,1.0);
      vec3 rose = vec3(1.0,.22,.56);
      vec3 gold = vec3(1.0,.56,.16);
      vec3 wash = mix(vec3(1.085,.69,.75), vec3(.45,.91,1.07), key);
      float shaft = key * band*band*band * (1.0 - .70*p.y);
      vec3 tint = mix(vec3(.19,.13,.38),wash,.28+silver*.57);
      vec3 lit = pigment*tint + vec3(.022,.008,.065);
      lit += cool * shaft * (.19 + .12*beat) * (.1+silver);
      lit += rose * (.066+.075*air) * (1.0-key) * silver;
      if (uRoomLayer < 1.5) {
        lit *= vec3(.49,.56,.75);
        // Retain mullions, sill and cloud texture from the original window.
        if (uv.x > .636 && uv.y < .695) {
          float glass = smoothstep(.638,.653,uv.x) * (1.0-smoothstep(.635,.685,uv.y));
          glass *= smoothstep(.41,.67,luma);
          lit = mix(lit, polarSky(uv,t,beat,air,smoothstep(.65,1.0,luma)),glass);
        }
      } else if (uRoomLayer < 2.5) {
        // Soft reflected light under the halo and around the two side portraits.
        float crown = wingLight(vRoomUv - vec2(.428,.10));
        lit += gold*crown*(.57+.18*air)*(.20+silver);
        lit += vec3(.17,.115,.09)*silver*(1.0-smoothstep(.04,.35,abs(p.x-.47)));
        // A softer fill over the faces preserves blush and skin as the camera pans.
        vec2 focus = vRoomUv.x < .36 ? vec2(.245,.49) :
                    (vRoomUv.x > .625 ? vec2(.727,.51) : vec2(.51,.36));
        float skin = 1.0-smoothstep(.025,.16,length((vRoomUv-focus)*vec2(1.6,1.0)));
        lit = mix(lit, pigment*vec3(1.025,.91,.96),(.18+.50*skin)*silver);
      } else if (uRoomLayer < 3.5) {
        vec3 crystal = mix(pigment, uRimTint*silver, .32);
        lit = mix(crystal * (1.20+.16*air), uRimTint*.28, .18*(1.0-silver));
        lit += silver * vec3(.025,.028,.06);
      } else if (uRoomLayer < 4.5) {
        lit *= vec3(.58,.64,.78);
        lit += mix(rose,cool,p.x)*silver*(.19+.12*beat);
      } else {
        lit = mix(lit,vec3(.49,.95,1.0),silver*(.5+.45*air));
      }
      float blue = wingLight(p-uWingLights.xy);
      float warm = wingLight(p-uWingLights.zw);
      lit += (cool*blue + gold*warm)*(.24+.72*silver)*(.85+.35*beat);
      // Keep exposure steady through the high-energy strobe and rim passes.
      lit *= 1.0 - (.08*beat + .06*air);
      return mix(pigment,lit,uAurora.x);
    }

    void main() {
      if (uShadowAlpha > 0.001) {
        // 9-tap Gaussian soft shadow silhouette from the deformed mesh alpha
        vec2 b = uShadowBlur;
        float a = texture2D(uTex, vUv).a * 0.24;
        a += texture2D(uTex, clamp(vUv + vec2( b.x,  0.0), 0.0, 1.0)).a * 0.12;
        a += texture2D(uTex, clamp(vUv + vec2(-b.x,  0.0), 0.0, 1.0)).a * 0.12;
        a += texture2D(uTex, clamp(vUv + vec2( 0.0,  b.y), 0.0, 1.0)).a * 0.12;
        a += texture2D(uTex, clamp(vUv + vec2( 0.0, -b.y), 0.0, 1.0)).a * 0.12;
        a += texture2D(uTex, clamp(vUv + vec2( b.x,  b.y) * 0.85, 0.0, 1.0)).a * 0.07;
        a += texture2D(uTex, clamp(vUv + vec2(-b.x,  b.y) * 0.85, 0.0, 1.0)).a * 0.07;
        a += texture2D(uTex, clamp(vUv + vec2( b.x, -b.y) * 0.85, 0.0, 1.0)).a * 0.07;
        a += texture2D(uTex, clamp(vUv + vec2(-b.x, -b.y) * 0.85, 0.0, 1.0)).a * 0.07;
        float outA = a * uShadowAlpha;
        if (outA < 0.003) discard;
        // Deep anime indigo-violet shadow tone matching the purple neon bedroom
        gl_FragColor = vec4(0.095, 0.055, 0.215, outA);
        return;
      }
      vec2 uv = vUv;
      float g = uGlitch;
      float tear = 0.0;
      float blockCorrupt = 0.0;
      if (g > 0.01) {
        float tick = floor(uTime * 16.0);
        float bandA = floor(uv.y * 22.0);
        float bandB = floor(uv.y * 68.0);
        float activeA = step(1.0 - g * 0.62, hash11(bandA + tick * 13.7));
        float activeB = step(1.0 - g * 0.45, hash11(bandB + tick * 29.3));
        float shiftA = (hash11(bandA * 3.1 + tick) - 0.5) * 0.075 * g * activeA;
        float shiftB = (hash11(bandB * 7.3 + tick) - 0.5) * 0.032 * g * activeB;
        tear = activeA + activeB * 0.6;
        uv.x = clamp(uv.x + shiftA + shiftB, 0.0, 1.0);

        vec2 blk = floor(uv * vec2(36.0, 20.0));
        blockCorrupt = step(1.0 - g * 0.12, hash21(blk + tick * 7.1));
        if (blockCorrupt > 0.5) {
          uv.y = clamp(uv.y + (hash11(blk.x + tick) - 0.5) * 0.04 * g, 0.0, 1.0);
        }
      }

      if (uLyricNeon > 0.001) {
        // 3-ring isotropic screen-space additive neon bloom around towering Slot 0 BG lyrics
        vec2 t1 = uTexel * 5.0;
        vec2 t2 = uTexel * 14.0;
        vec2 t3 = uTexel * 28.0;
        float aCenter = texture2D(uTex, uv).a;

        float innerA = aCenter * 0.28;
        innerA += texture2D(uTex, clamp(uv + vec2( t1.x,  0.0), 0.0, 1.0)).a * 0.11;
        innerA += texture2D(uTex, clamp(uv + vec2(-t1.x,  0.0), 0.0, 1.0)).a * 0.11;
        innerA += texture2D(uTex, clamp(uv + vec2( 0.0,  t1.y), 0.0, 1.0)).a * 0.11;
        innerA += texture2D(uTex, clamp(uv + vec2( 0.0, -t1.y), 0.0, 1.0)).a * 0.11;
        innerA += texture2D(uTex, clamp(uv + vec2( t1.x,  t1.y) * 0.72, 0.0, 1.0)).a * 0.07;
        innerA += texture2D(uTex, clamp(uv + vec2(-t1.x,  t1.y) * 0.72, 0.0, 1.0)).a * 0.07;
        innerA += texture2D(uTex, clamp(uv + vec2( t1.x, -t1.y) * 0.72, 0.0, 1.0)).a * 0.07;
        innerA += texture2D(uTex, clamp(uv + vec2(-t1.x, -t1.y) * 0.72, 0.0, 1.0)).a * 0.07;

        float midA = 0.0;
        midA += texture2D(uTex, clamp(uv + vec2( t2.x * 0.92,  t2.y * 0.38), 0.0, 1.0)).a;
        midA += texture2D(uTex, clamp(uv + vec2(-t2.x * 0.92, -t2.y * 0.38), 0.0, 1.0)).a;
        midA += texture2D(uTex, clamp(uv + vec2( t2.x * 0.38,  t2.y * 0.92), 0.0, 1.0)).a;
        midA += texture2D(uTex, clamp(uv + vec2(-t2.x * 0.38, -t2.y * 0.92), 0.0, 1.0)).a;
        midA += texture2D(uTex, clamp(uv + vec2(-t2.x * 0.92,  t2.y * 0.38), 0.0, 1.0)).a;
        midA += texture2D(uTex, clamp(uv + vec2( t2.x * 0.92, -t2.y * 0.38), 0.0, 1.0)).a;
        midA += texture2D(uTex, clamp(uv + vec2(-t2.x * 0.38,  t2.y * 0.92), 0.0, 1.0)).a;
        midA += texture2D(uTex, clamp(uv + vec2( t2.x * 0.38, -t2.y * 0.92), 0.0, 1.0)).a;
        midA *= 0.125;

        float wideA = 0.0;
        wideA += texture2D(uTex, clamp(uv + vec2( t3.x,  0.0), 0.0, 1.0)).a;
        wideA += texture2D(uTex, clamp(uv + vec2(-t3.x,  0.0), 0.0, 1.0)).a;
        wideA += texture2D(uTex, clamp(uv + vec2( 0.0,  t3.y), 0.0, 1.0)).a;
        wideA += texture2D(uTex, clamp(uv + vec2( 0.0, -t3.y), 0.0, 1.0)).a;
        wideA += texture2D(uTex, clamp(uv + vec2( t3.x,  t3.y) * 0.72, 0.0, 1.0)).a;
        wideA += texture2D(uTex, clamp(uv + vec2(-t3.x,  t3.y) * 0.72, 0.0, 1.0)).a;
        wideA += texture2D(uTex, clamp(uv + vec2( t3.x, -t3.y) * 0.72, 0.0, 1.0)).a;
        wideA += texture2D(uTex, clamp(uv + vec2(-t3.x, -t3.y) * 0.72, 0.0, 1.0)).a;
        wideA *= 0.125;

        float bloomEnergy = innerA * 0.62 + midA * 0.48 + wideA * 0.34;
        if (bloomEnergy < 0.004) discard;
        float shimmer = 0.93 + 0.07 * sin(uTime * 5.8 + uv.x * 6.0 - uv.y * 3.0);
        vec3 hotTube = mix(uRimTint, vec3(1.0, 0.98, 1.0), 0.56);
        vec3 outerNeon = clamp(uRimTint * vec3(1.04, 0.82, 1.15), 0.0, 1.0);
        vec3 neonRgb = (hotTube * (innerA * 0.62) + uRimTint * (midA * 0.48) + outerNeon * (wideA * 0.34)) / max(0.001, bloomEnergy);
        float outNeonA = clamp(bloomEnergy * uLyricNeon * 0.72 * shimmer, 0.0, 1.0);
        gl_FragColor = vec4(clamp(neonRgb * (0.95 + 0.18 * uLyricNeon), 0.0, 1.25), outNeonA);
        return;
      }

      float rainSpec = 0.0;
      if (uRainGlass.x > 0.005) {
        float winMask = 0.0;
        if (uRainGlass.z < 1.5) {
          // Main Room upper-right window pane
          winMask = smoothstep(0.57, 0.65, vUv.x) * (1.0 - smoothstep(0.54, 0.68, vUv.y));
        } else {
          // Solo Shiro left rain window pane
          winMask = (1.0 - smoothstep(0.42, 0.54, vUv.x)) * (1.0 - smoothstep(0.72, 0.88, vUv.y));
        }
        if (winMask > 0.005) {
          float rt = uTime * uRainGlass.y;
          vec3 rA = rainDropLayer(vUv, rt, vec2(22.0, 12.0));
          vec3 rB = rainDropLayer(vUv + vec2(0.17, 0.31), rt * 0.68 + 4.2, vec2(38.0, 20.0));
          vec2 refractShift = (rA.xy * 0.015 + rB.xy * 0.0085) * uRainGlass.x * winMask;
          uv = clamp(uv + refractShift, 0.001, 0.999);
          rainSpec = clamp((rA.z * 0.72 + rB.z * 0.45) * uRainGlass.x * winMask, 0.0, 0.75);
        }
      }

      vec4 c = texture2D(uTex, uv);
      if (uEdgeOnly <= 0.005 && (uDofRad.x + uDofRad.y) > 0.00025) {
        // True Per-Layer Optical Bokeh (Apodized Golden-Angle Vogel Disk, premultiplied alpha + specular highlight bloom)
        float aCenter = c.a;
        vec3 accRgb = c.rgb * aCenter * 1.15;
        float accA = aCenter * 1.15;
        float wSum = 1.15;
        ${IS_SOFTWARE_GL ? `
        vec4 s0 = texture2D(uTex, clamp(uv + vec2( 0.62,  0.26) * uDofRad, 0.0, 1.0));
        vec4 s1 = texture2D(uTex, clamp(uv + vec2(-0.26,  0.62) * uDofRad, 0.0, 1.0));
        vec4 s2 = texture2D(uTex, clamp(uv + vec2(-0.62, -0.26) * uDofRad, 0.0, 1.0));
        vec4 s3 = texture2D(uTex, clamp(uv + vec2( 0.26, -0.62) * uDofRad, 0.0, 1.0));
        float w0 = 0.88 * (1.0 + smoothstep(0.66, 0.96, dot(s0.rgb, vec3(0.299, 0.587, 0.114))) * uDofBokeh);
        float w1 = 0.88 * (1.0 + smoothstep(0.66, 0.96, dot(s1.rgb, vec3(0.299, 0.587, 0.114))) * uDofBokeh);
        float w2 = 0.88 * (1.0 + smoothstep(0.66, 0.96, dot(s2.rgb, vec3(0.299, 0.587, 0.114))) * uDofBokeh);
        float w3 = 0.88 * (1.0 + smoothstep(0.66, 0.96, dot(s3.rgb, vec3(0.299, 0.587, 0.114))) * uDofBokeh);
        accRgb += s0.rgb * (s0.a * w0) + s1.rgb * (s1.a * w1) + s2.rgb * (s2.a * w2) + s3.rgb * (s3.a * w3);
        accA += s0.a * w0 + s1.a * w1 + s2.a * w2 + s3.a * w3;
        wSum += w0 + w1 + w2 + w3;` : `
        float rotSeed = hash21(floor(gl_FragCoord.xy)) * 2.6389378;
        vec2 dir = vec2(cos(rotSeed), sin(rotSeed));
        mat2 goldRot = mat2(-0.73736888, 0.67549029, -0.67549029, -0.73736888);
        for (int i = 0; i < 12; i++) {
          float rr = sqrt((float(i) + 0.5) * 0.08333333);
          vec2 tapUv = clamp(uv + dir * (rr * uDofRad), 0.0, 1.0);
          dir = goldRot * dir;
          vec4 sc = texture2D(uTex, tapUv);
          float sLuma = dot(sc.rgb, vec3(0.299, 0.587, 0.114));
          float apod = mix(1.08, 0.80, rr);
          float hW = apod * (1.0 + smoothstep(0.64, 0.96, sLuma) * uDofBokeh);
          accRgb += sc.rgb * (sc.a * hW);
          accA += sc.a * hW;
          wSum += hW;
        }`}
        float bAlpha = clamp(accA / max(0.001, wSum), 0.0, 1.0);
        c = vec4(accRgb / max(0.0004, accA), bAlpha);
      }
      float outAlpha = c.a * uAlpha;
      if (outAlpha < 0.004 && uEdgeOnly <= 0.005) discard;
      vec3 rgb = c.rgb;

      if (g > 0.01) {
        float chroma = (0.004 + 0.016 * g) * (0.45 + tear);
        float rCh = texture2D(uTex, vec2(clamp(uv.x + chroma, 0.0, 1.0), uv.y)).r;
        float bCh = texture2D(uTex, vec2(clamp(uv.x - chroma, 0.0, 1.0), uv.y)).b;
        rgb = vec3(mix(rgb.r, rCh, 0.85), rgb.g * (1.0 - 0.14 * g), mix(rgb.b, bCh, 0.90));

        float scan = 0.5 + 0.5 * sin(vUv.y * 540.0 + uTime * 28.0);
        rgb *= 1.0 - (0.22 * g * scan);
        rgb += vec3(0.24, 0.08, 0.36) * tear * g * 0.44;
        if (blockCorrupt > 0.5) {
          rgb = mix(rgb, vec3(0.92, 0.84, 1.0) - rgb * 0.65, 0.55 * g);
        }
      }

      if (uEdgeOnly > 0.005) {
        vec2 r1 = uTexel * 2.5;
        vec2 r2 = uTexel * 7.2;
        float aC = c.a;
        float minA = min(
          min(texture2D(uTex, clamp(uv + vec2( r1.x, 0.0), 0.0, 1.0)).a,
              texture2D(uTex, clamp(uv - vec2( r1.x, 0.0), 0.0, 1.0)).a),
          min(texture2D(uTex, clamp(uv + vec2(0.0,  r1.y), 0.0, 1.0)).a,
              texture2D(uTex, clamp(uv - vec2(0.0,  r1.y), 0.0, 1.0)).a)
        );
        float crispEdge = clamp((aC - minA) * 2.0, 0.0, 1.0) * smoothstep(0.08, 0.36, aC);
        float outerAvg = 0.0;
        outerAvg += texture2D(uTex, clamp(uv + vec2( r2.x,  0.0), 0.0, 1.0)).a;
        outerAvg += texture2D(uTex, clamp(uv + vec2(-r2.x,  0.0), 0.0, 1.0)).a;
        outerAvg += texture2D(uTex, clamp(uv + vec2( 0.0,  r2.y), 0.0, 1.0)).a;
        outerAvg += texture2D(uTex, clamp(uv + vec2( 0.0, -r2.y), 0.0, 1.0)).a;
        outerAvg += texture2D(uTex, clamp(uv + vec2( r2.x,  r2.y) * 0.72, 0.0, 1.0)).a;
        outerAvg += texture2D(uTex, clamp(uv + vec2(-r2.x,  r2.y) * 0.72, 0.0, 1.0)).a;
        outerAvg += texture2D(uTex, clamp(uv + vec2( r2.x, -r2.y) * 0.72, 0.0, 1.0)).a;
        outerAvg += texture2D(uTex, clamp(uv + vec2(-r2.x, -r2.y) * 0.72, 0.0, 1.0)).a;
        outerAvg *= 0.125;
        float neonHalo = clamp(outerAvg * (1.0 - aC * 0.65) * 1.15, 0.0, 1.0) * 0.56 + crispEdge * 0.35;
        float edgeMask = max(crispEdge, neonHalo);
        if (edgeMask < 0.012) discard;
        vec3 coreLineCol = mix(uRimTint, vec3(1.0, 0.98, 1.0), 0.58);
        vec3 edgeCol = mix(uRimTint * 1.15, coreLineCol, clamp(crispEdge * 1.1, 0.0, 1.0));
        gl_FragColor = vec4(clamp(edgeCol, 0.0, 1.2), clamp(edgeMask * uEdgeOnly, 0.0, 1.0));
        return;
      }

      float luma = dot(rgb, vec3(0.299, 0.587, 0.114));
      float hi = smoothstep(0.70, 0.98, luma);
      rgb += vec3(0.14, 0.09, 0.22) * hi * uGlowBoost;
      if (uEyeShimmer > 0.001) {
        float twinkle = 0.65 + 0.35 * sin(uTime * 2.3 + vUv.x * 11.0 + vUv.y * 5.0);
        float catchlight = smoothstep(0.76, 0.97, luma) * (0.20 + 0.16 * twinkle);
        float lowerCrystal = smoothstep(0.42, 0.84, luma) * smoothstep(0.32, 0.85, vUv.y) * 0.11 * twinkle;
        rgb += (vec3(0.95, 0.97, 1.0) * catchlight + uRimTint * lowerCrystal) * uEyeShimmer;
      }
      if (uEyeGlow > 0.001) {
        // Luminous anime eyes glowing brightly through darkened background-lyric silhouettes
        float irisBody = smoothstep(0.14, 0.84, luma);
        float irisSpark = smoothstep(0.62, 0.96, luma);
        float pulseT = 0.88 + 0.12 * sin(uTime * 3.4 + vUv.x * 8.0);
        vec3 vividEye = mix(rgb, max(rgb * 1.40, uRimTint * 1.18), 0.48);
        rgb = mix(rgb, vividEye, clamp(uEyeGlow * 0.72, 0.0, 0.92));
        rgb += (uRimTint * irisBody * 0.44 + vec3(0.96, 0.98, 1.0) * irisSpark * 0.58) * uEyeGlow * pulseT;
      }
      if (uBgPulse > 0.001) {
        float winMask = smoothstep(0.58, 0.72, vUv.x) * (1.0 - smoothstep(0.66, 0.82, vUv.y));
        rgb += vec3(0.12, 0.08, 0.22) * uBgPulse * (0.35 + 0.85 * winMask);
      }
      if (uWindowSky > 0.001) {
        float winArea = smoothstep(0.60, 0.70, vUv.x) * (1.0 - smoothstep(0.50, 0.67, vUv.y));
        float skyBright = smoothstep(0.42, 0.88, luma);
        // Circadian sky tone infusion inside the upper-right window pane (anti-blowout clamped)
        vec3 tintedSky = clamp(rgb * mix(vec3(1.0), uSkyTint, 0.68), 0.0, 1.05);
        rgb = mix(rgb, tintedSky, winArea * (0.28 + 0.36 * skyBright) * clamp(uWindowSky, 0.0, 1.2));
        // Slow drifting cloud radiance waves across the upper-right window
        float cloudDrift = 0.5 + 0.5 * sin(vUv.x * 16.0 - vUv.y * 10.0 - uTime * 0.36);
        float cloudWave2 = 0.5 + 0.5 * sin(vUv.x * 29.0 + vUv.y * 14.0 - uTime * 0.22 + 1.3);
        float cloudGlow = (cloudDrift * 0.65 + cloudWave2 * 0.35) * skyBright * winArea;
        rgb += uSkyTint * 0.14 * cloudGlow * uWindowSky;
        // Crisp distant twinkling star specks inside deep dusk/night sky patches
        if (uStarVis > 0.01) {
          vec2 starCell = floor(vUv * vec2(150.0, 90.0));
          float starSeed = hash21(starCell);
          float starMask = step(0.986, starSeed) * winArea * smoothstep(0.28, 0.78, luma);
          float starTwinkle = pow(0.5 + 0.5 * sin(uTime * (2.4 + starSeed * 3.5) + starSeed * 42.0), 3.0);
          rgb += vec3(0.86, 0.92, 1.00) * starMask * starTwinkle * uWindowSky * uStarVis * 0.58;
        }
      }
      if (uGoboAmt > 0.005) {
        // Screen-space continuous Window Cloud-Shadow Gobo & Rain-Glass Caustics projected across 32 layers
        float diag = vScreenUv.x * 0.74 + vScreenUv.y * 0.67;
        float across = vScreenUv.x * 0.67 - vScreenUv.y * 0.74;
        float tScroll = uGoboParams.x;
        float cloudA = 0.5 + 0.5 * sin(diag * 4.2 - tScroll * 0.42 + sin(across * 3.1 + tScroll * 0.18) * 0.65);
        float cloudB = 0.5 + 0.5 * sin(diag * 7.8 + across * 2.4 - tScroll * 0.68 + 1.7);
        float cloudMask = mix(cloudA, cloudB, 0.36);
        float shaft = pow(0.5 + 0.5 * sin(across * 11.5 + diag * 1.4 - tScroll * 0.22), 2.2);
        float winProx = smoothstep(0.05, 0.92, vScreenUv.x * 0.68 + (1.0 - vScreenUv.y) * 0.52);
        float lightBand = clamp((cloudMask * 0.68 + shaft * 0.48) * (0.48 + 0.52 * winProx), 0.0, 1.0);
        float caustic = 0.0;
        if (uGoboParams.y > 0.01) {
          float c1 = sin(vScreenUv.x * 38.0 + sin(vScreenUv.y * 22.0 - uTime * 2.1) * 1.8);
          float c2 = sin(vScreenUv.y * 46.0 - uTime * 2.8 + sin(vScreenUv.x * 26.0 + uTime * 0.9) * 1.4);
          caustic = pow(max(0.0, (c1 * c2) * 0.5 + 0.5), 4.0) * uGoboParams.y * winProx;
        }
        float cloudDip = (1.0 - lightBand) * uGoboParams.z * uGoboAmt;
        rgb *= (1.0 - clamp(cloudDip, 0.0, 0.24));
        float goboShoulder = 1.0 - smoothstep(0.76, 0.99, luma) * 0.52;
        rgb = min(rgb + uGoboTint * ((lightBand * 0.15 + caustic * 0.20) * uGoboAmt * goboShoulder), vec3(1.16));
      }
      if (uAurora.x > .001 && uRoomLayer > .5) {
        rgb = auroraLight(rgb, uv, luma);
      }
      if (uRimLightStr > 0.005) {
        // Multi-source directional 2.5D alpha-edge rim lighting (Window Sky + Laptop Audio Glow + Halo)
        float rL = texture2D(uTex, clamp(uv - vec2(uRimStep.x, 0.0), 0.0, 1.0)).a;
        float rR = texture2D(uTex, clamp(uv + vec2(uRimStep.x, 0.0), 0.0, 1.0)).a;
        float rU = texture2D(uTex, clamp(uv - vec2(0.0, uRimStep.y), 0.0, 1.0)).a;
        float rD = texture2D(uTex, clamp(uv + vec2(0.0, uRimStep.y), 0.0, 1.0)).a;
        vec2 edgeGrad = vec2(rL - rR, rU - rD);
        float gradLen = length(edgeGrad);
        float minAlpha = min(min(rL, rR), min(rU, rD));
        float rimBand = smoothstep(0.05, 0.56, clamp(c.a - minAlpha, 0.0, 1.0)) * smoothstep(0.14, 0.54, c.a);
        float edgeConf = smoothstep(0.035, 0.36, gradLen);
        vec2 nOut = gradLen > 0.015 ? (edgeGrad / gradLen) : vec2(0.0);
        float wWin  = pow(clamp((dot(nOut, vec2(0.78, -0.62)) + 0.18) / 1.18, 0.0, 1.0), 1.45);
        float wLap  = pow(clamp((dot(nOut, vec2(0.16,  0.98)) + 0.16) / 1.16, 0.0, 1.0), 1.40);
        float wHalo = pow(clamp((dot(nOut, uRimHaloDir)       + 0.20) / 1.20, 0.0, 1.0), 1.50);
        vec3 rimAdd = (uRimWinCol * wWin + uRimLapCol * wLap + uRimHaloCol * wHalo) * (rimBand * edgeConf * uRimLightStr);
        if (uAurora.x > .001 && uRoomLayer > .5) {
          vec3 edgeTint = mix(vec3(1.0,.24,.42),vec3(.08,.93,1.0),smoothstep(.2,.8,vScreenUv.x));
          rimAdd = mix(rimAdd, rimAdd*edgeTint + edgeTint * rimBand * edgeConf * (.20+.20*uAurora.z) * uRimLightStr, uAurora.x);
        }
        float rimShoulder = 1.0 - smoothstep(0.74, 0.98, luma) * 0.48;
        rgb = min(rgb + rimAdd * rimShoulder, vec3(1.16));
      }
      if (rainSpec > 0.004) {
        vec3 dropCol = mix(uSkyTint, vec3(0.92, 0.96, 1.0), 0.58);
        rgb = min(rgb + dropCol * rainSpec * 0.46, vec3(1.15));
      }
      if (uFurSheen.x > 0.004) {
        // Directional Kemono Hair/Fur Silk Sheen (strictly protects dark ink lineart & avoids white blowout)
        float ca = cos(uFurSheen.y);
        float sa = sin(uFurSheen.y);
        vec2 centeredUv = vUv - vec2(0.5);
        float along = centeredUv.x * sa + centeredUv.y * ca + 0.5;
        float across = centeredUv.x * ca - centeredUv.y * sa;
        float strand = 0.76 + 0.24 * sin(across * 42.0 * uFurSheen.w + sin(along * 12.0) * 1.4);
        float mainBand = exp(-pow((along - uFurSheen.z) / 0.115, 2.0));
        float subBand = exp(-pow((along - (uFurSheen.z + 0.165)) / 0.075, 2.0)) * 0.42;
        float shadowDip = exp(-pow((along - (uFurSheen.z + 0.088)) / 0.068, 2.0)) * 0.14;
        float inkProtect = smoothstep(0.18, 0.52, luma) * (1.0 - smoothstep(0.80, 0.97, luma));
        vec3 sheenTint = mix(mix(uRimTint, uSkyTint, 0.45), vec3(1.0, 0.98, 1.0), 0.42);
        rgb *= (1.0 - shadowDip * uFurSheen.x * inkProtect);
        rgb = min(rgb + sheenTint * ((mainBand + subBand) * strand * uFurSheen.x * inkProtect), vec3(1.14));
      }
      if (uEyeCatch.x > 0.004) {
        // Micro-Parallax Cornea Catchlight calibrated to BOTH exact eye centers in the iris texture
        vec2 e1 = uEyeCenters.xy;
        vec2 e2 = uEyeCenters.zw;
        vec2 d1 = vUv - e1;
        vec2 d2 = vUv - e2;
        vec2 rel = dot(d1, d1) < dot(d2, d2) ? d1 : d2;
        vec2 pRel = rel - vec2(uEyeCatch.y, uEyeCatch.z);
        float irisBodyMask = smoothstep(0.14, 0.62, luma) * (1.0 - smoothstep(0.90, 0.99, luma));
        // Upper-left windowpane reflection + subtle secondary corner glint
        vec2 panePt = (pRel - vec2(-0.042, -0.046)) * vec2(1.0, 1.15);
        float paneGlow = exp(-dot(panePt, panePt) * 280.0);
        vec2 paneSub = (pRel - vec2(0.036, -0.022)) * vec2(1.15, 1.25);
        float paneDot = exp(-dot(paneSub, paneSub) * 460.0) * 0.62;
        // Soft lower iris crescent caustic moving subtly opposite gaze
        vec2 lowPt = (rel + vec2(uEyeCatch.y * 0.45, uEyeCatch.z * 0.45) - vec2(0.012, 0.055)) * vec2(0.85, 1.65);
        float lowerCrescent = exp(-dot(lowPt, lowPt) * 190.0) * smoothstep(0.16, 0.56, luma) * 0.42;
        vec3 glintCol = mix(vec3(0.96, 0.99, 1.0), uSkyTint, 0.24);
        rgb = min(rgb + (glintCol * (paneGlow * 0.68 + paneDot * 0.48) + uRimTint * lowerCrescent) * uEyeCatch.x * (0.42 + 0.58 * irisBodyMask), vec3(1.18));
      }
      if (uLapBounce.w > 0.004) {
        // Track-Palette EQ-Reactive Laptop Screen Bounce from bottom-right desk
        vec2 dLap = (vRoomUv - vec2(0.935, 0.865)) * vec2(1.22, 1.0);
        float lapDist = length(dLap);
        float lapFall = exp(-lapDist * lapDist * 4.4) * smoothstep(0.24, 0.96, vRoomUv.y + 0.14);
        float bounceHeadroom = smoothstep(0.10, 0.42, luma) * (1.0 - smoothstep(0.74, 0.97, luma) * 0.62);
        rgb = min(rgb + uLapBounce.rgb * (lapFall * uLapBounce.w * bounceHeadroom), vec3(1.14));
      }
      // Clean character artwork: hover/hold neon cutout glow intentionally omitted to preserve crisp edges
      rgb *= (1.0 - uDim * 0.24 * (1.0 - clamp(uEyeGlow * 1.25, 0.0, 1.0)));
      gl_FragColor = vec4(rgb, outAlpha);
    }
  `;

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error('Shader compile error:', gl.getShaderInfoLog(sh));
    }
    return sh;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, VS_SRC));
  gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, FS_SRC));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error('Main program link error:', gl.getProgramInfoLog(prog));
  }
  gl.useProgram(prog);
  gl.uniform1i(gl.getUniformLocation(prog, 'uTex'), 0);

  const locAurora = gl.getUniformLocation(prog, 'uAurora');
  const locWingLights = gl.getUniformLocation(prog, 'uWingLights');
  const locRoomLayer = gl.getUniformLocation(prog, 'uRoomLayer');
  const locPos   = gl.getAttribLocation(prog, 'aPos');
  const locUv    = gl.getAttribLocation(prog, 'aUv');
  const locOff    = gl.getUniformLocation(prog, 'uOffset');
  const locScale  = gl.getUniformLocation(prog, 'uScale');
  const locRoll   = gl.getUniformLocation(prog, 'uRoll');
  const locAspect = gl.getUniformLocation(prog, 'uAspect');
  gl.uniform1f(locAspect, ASPECT);
  gl.uniform1f(locRoll, 0.0);
  const locGlow  = gl.getUniformLocation(prog, 'uGlowBoost');
  const locShA   = gl.getUniformLocation(prog, 'uShadowAlpha');
  const locShB   = gl.getUniformLocation(prog, 'uShadowBlur');
  const locHover = gl.getUniformLocation(prog, 'uHover');
  const locDim   = gl.getUniformLocation(prog, 'uDim');
  const locRim   = gl.getUniformLocation(prog, 'uRimTint');
  const locTexel = gl.getUniformLocation(prog, 'uTexel');
  const locGlitch  = gl.getUniformLocation(prog, 'uGlitch');
  const locTime    = gl.getUniformLocation(prog, 'uTime');
  const locBgPulse = gl.getUniformLocation(prog, 'uBgPulse');
  const locEdgeOnly = gl.getUniformLocation(prog, 'uEdgeOnly');
  const locAlpha    = gl.getUniformLocation(prog, 'uAlpha');
  const locNoRimEdge = gl.getUniformLocation(prog, 'uNoRimEdge');
  const locEyeShimmer = gl.getUniformLocation(prog, 'uEyeShimmer');
  const locEyeGlow    = gl.getUniformLocation(prog, 'uEyeGlow');
  const locWindowSky  = gl.getUniformLocation(prog, 'uWindowSky');
  const locLyricNeon  = gl.getUniformLocation(prog, 'uLyricNeon');
  const locSkyTint    = gl.getUniformLocation(prog, 'uSkyTint');
  const locStarVis    = gl.getUniformLocation(prog, 'uStarVis');
  const locDofRad     = gl.getUniformLocation(prog, 'uDofRad');
  const locDofBokeh   = gl.getUniformLocation(prog, 'uDofBokeh');
  const locRimLightStr = gl.getUniformLocation(prog, 'uRimLightStr');
  const locRimWinCol   = gl.getUniformLocation(prog, 'uRimWinCol');
  const locRimLapCol   = gl.getUniformLocation(prog, 'uRimLapCol');
  const locRimHaloCol  = gl.getUniformLocation(prog, 'uRimHaloCol');
  const locRimHaloDir  = gl.getUniformLocation(prog, 'uRimHaloDir');
  const locRimStep     = gl.getUniformLocation(prog, 'uRimStep');
  const locGoboAmt     = gl.getUniformLocation(prog, 'uGoboAmt');
  const locGoboTint    = gl.getUniformLocation(prog, 'uGoboTint');
  const locGoboParams  = gl.getUniformLocation(prog, 'uGoboParams');
  const locRainGlass   = gl.getUniformLocation(prog, 'uRainGlass');
  const locFurSheen    = gl.getUniformLocation(prog, 'uFurSheen');
  const locEyeCatch    = gl.getUniformLocation(prog, 'uEyeCatch');
  const locEyeCenters  = gl.getUniformLocation(prog, 'uEyeCenters');
  const locLapBounce   = gl.getUniformLocation(prog, 'uLapBounce');
  gl.uniform1f(locAlpha, 1.0);
  gl.uniform1f(locNoRimEdge, 0.0);
  gl.uniform1f(locEyeShimmer, 0.0);
  gl.uniform1f(locEyeGlow, 0.0);
  gl.uniform1f(locWindowSky, 0.0);
  gl.uniform1f(locLyricNeon, 0.0);
  gl.uniform3f(locSkyTint, 0.52, 0.68, 1.04);
  gl.uniform1f(locStarVis, 0.85);
  gl.uniform2f(locDofRad, 0.0, 0.0);
  gl.uniform1f(locDofBokeh, 0.0);
  gl.uniform1f(locRimLightStr, 0.0);
  gl.uniform3f(locRimWinCol, 0.0, 0.0, 0.0);
  gl.uniform3f(locRimLapCol, 0.0, 0.0, 0.0);
  gl.uniform3f(locRimHaloCol, 0.0, 0.0, 0.0);
  gl.uniform2f(locRimHaloDir, 0.0, -1.0);
  gl.uniform2f(locRimStep, 0.002, 0.002);
  gl.uniform4f(locRainGlass, 0.0, 0.0, 0.0, 0.0);
  gl.uniform4f(locFurSheen, 0.0, 0.0, 0.0, 0.0);
  gl.uniform4f(locEyeCatch, 0.0, 0.0, 0.0, 0.0);
  gl.uniform4f(locEyeCenters, 0.25, 0.50, 0.75, 0.50);
  gl.uniform4f(locLapBounce, 0.0, 0.0, 0.0, 0.0);
  gl.uniform1f(locGoboAmt, 0.0);
  gl.uniform3f(locGoboTint, 0.7, 0.8, 1.0);
  gl.uniform4f(locGoboParams, 0.0, 0.0, 0.12, 1.0);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  const meshes = {};
  const localTextures = IS_HTTP ? {} : /* LOCAL_TEXTURES */ {};
  let loadedCount = 0;

  function createLayerMesh(def) {
    const { id, gx, gy, box, src } = def;
    const [u0, v0, u1, v1] = box;
    const nVerts = (gx + 1) * (gy + 1);
    const localUvs = new Float32Array(nVerts * 2);
    const worldUvs = new Float32Array(nVerts * 2);
    const posArr   = new Float32Array(nVerts * 2);

    let vi = 0;
    for (let iy = 0; iy <= gy; iy++) {
      const ty = iy / gy;
      const wv = v0 + (v1 - v0) * ty;
      for (let ix = 0; ix <= gx; ix++) {
        const tx = ix / gx;
        const wu = u0 + (u1 - u0) * tx;
        localUvs[vi * 2]     = tx;
        localUvs[vi * 2 + 1] = ty;
        worldUvs[vi * 2]     = wu;
        worldUvs[vi * 2 + 1] = wv;
        posArr[vi * 2]       = wu * 2 - 1;
        posArr[vi * 2 + 1]   = 1 - wv * 2;
        vi++;
      }
    }

    const indices = new Uint16Array(gx * gy * 6);
    let ii = 0;
    for (let iy = 0; iy < gy; iy++) {
      for (let ix = 0; ix < gx; ix++) {
        const a = iy * (gx + 1) + ix;
        const b = a + 1;
        const c = a + (gx + 1);
        const d = c + 1;
        indices[ii++] = a; indices[ii++] = b; indices[ii++] = c;
        indices[ii++] = b; indices[ii++] = d; indices[ii++] = c;
      }
    }

    const uvBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, localUvs, gl.STATIC_DRAW);

    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, posArr, gl.DYNAMIC_DRAW);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    const mesh = {
      id, def, gx, gy, nVerts, worldUvs, posArr, indices,
      uvBuf, posBuf, idxBuf, tex: null,
      lastOffX: 0, lastOffY: 0, lastScale: 1
    };

    const img = new Image();
    if (IS_HTTP) img.crossOrigin = 'anonymous';
    img.onerror = () => { console.error('Failed to load layer texture:', src); };
    img.onload = () => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      let source = def.cut ? cinTexture(def, img) : img;
      if (def.id && def.id.endsWith('_blink') && typeof sanitizeBlinkTexture === 'function') {
        source = sanitizeBlinkTexture(def, source);
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      mesh.tex = tex;
      mesh.texW = source.width;
      mesh.texH = source.height;
      loadedCount++;
    };
    img.src = localTextures[src] || src;

    meshes[id] = mesh;
  }

  if (!window.__KNR_NO_WEBGL) LAYER_DEFS.forEach(createLayerMesh);

