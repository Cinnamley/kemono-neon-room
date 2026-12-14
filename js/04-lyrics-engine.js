'use strict';
// Enhanced LRC/YAML parser, multi-provider lyric sync & kinetic canvas

  // Ported from wallpaper-cin: CJK-aware tokenization, vocal word weights, and span timing
  const CJK_CHAR_RE = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3]/;
  const CREDIT_LINE_RE = /^(作词|作曲|编曲|制作|监制|混音|母带|和声|吉他|贝斯|鼓|录音|弦乐|出品|发行|producer|produced by|composer|composed by|lyricist|lyrics by|lyrics|written by|arrange|arranged by|mix|mixed by|master)[^:：]{0,14}[:：]/i;
  const _wordSegmenter = (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function')
    ? new Intl.Segmenter(undefined, { granularity: 'word' })
    : null;

  function tokenizeLyricText(text) {
    const s = String(text || '').trim();
    if (!s) return [];
    if (!CJK_CHAR_RE.test(s)) return s.split(/\s+/).filter(Boolean);
    const out = [];
    if (_wordSegmenter) {
      for (const sg of _wordSegmenter.segment(s)) {
        const t = sg.segment.trim();
        if (!t) continue;
        if (!sg.isWordLike && out.length && /^[\p{P}\p{S}]+$/u.test(t)) {
          out[out.length - 1] += t;
          continue;
        }
        out.push(t);
      }
    } else {
      for (const ch of s.replace(/\s+/g, '')) out.push(ch);
    }
    // Merge adjacent single-character CJK fragments into natural 2-char reading units
    const merged = [];
    for (const t of out) {
      if (merged.length && merged[merged.length - 1].length < 2 && CJK_CHAR_RE.test(t) && t.length < 2) {
        merged[merged.length - 1] += t;
      } else {
        merged.push(t);
      }
    }
    return merged;
  }

  function estimateWordWeight(word) {
    const raw = String(word || '').trim();
    if (!raw) return 1.5;
    const clean = raw.replace(/[^\p{L}\p{N}]/gu, '');
    let base = 0;
    for (const ch of clean) base += CJK_CHAR_RE.test(ch) ? 2.1 : 0.92;
    base = Math.max(1.8, base + 1.15);
    if (/[.!?。！？…]$/.test(raw)) base += 1.6;
    else if (/[,;:—–、，；：]$/.test(raw)) base += 0.9;
    return base;
  }

  // Exact wallpaper-cin vocal span estimator: allocates 84% of line duration across weighted words
  // with natural breathing room before the next line (maxEnd = lineDur * 0.94)
  function computeWordSpans(words, t0, t1, explicitWt = null) {
    const list = Array.isArray(words) ? words : [];
    const n = list.length;
    if (!n) return [];
    const start = Number.isFinite(t0) ? t0 : 0;
    const hasEnd = Number.isFinite(t1) && t1 > start;
    const lineDur = hasEnd ? Math.max(0.22, t1 - start) : Math.max(0.45, Math.min(5.2, n * 0.45 + 0.8));
    const maxEnd = start + Math.min(lineDur * 0.94, Math.max(lineDur * 0.72, lineDur - 0.06));

    if (Array.isArray(explicitWt) && explicitWt.length === n) {
      return list.map((w, i) => {
        const s = Number.isFinite(explicitWt[i]) ? explicitWt[i] : start;
        const nt = (i + 1 < n && Number.isFinite(explicitWt[i + 1])) ? explicitWt[i + 1] : null;
        const est = Math.min(1.15, Math.max(0.18, estimateWordWeight(w) * 0.095));
        const e = nt != null && nt > s + 0.05
          ? Math.min(nt, s + Math.max(est * 1.45, 0.45))
          : Math.min(Math.max(s + 0.16, maxEnd), s + est);
        return { text: w, start: s, end: Math.max(s + 0.08, e), explicit: true };
      });
    }

    const ws = list.map(estimateWordWeight);
    const tot = ws.reduce((a, b) => a + b, 0) || n;
    const minVocal = Math.min(0.42, lineDur * 0.82);
    const span = Math.min(lineDur * 0.84, Math.max(minVocal, n * 0.44 + 0.35));
    let acc = 0;
    return ws.map((w, i) => {
      const s = start + (span * acc) / tot;
      acc += w;
      const rawEnd = start + (span * acc) / tot;
      const minWord = Math.min(0.09, span / Math.max(1, n * 2));
      const minLast = Math.min(0.16, Math.max(0.06, maxEnd - s));
      const e = i === n - 1
        ? Math.min(maxEnd, Math.max(rawEnd, s + minLast))
        : Math.max(s + minWord, rawEnd);
      return { text: list[i], start: s, end: Math.max(s + 0.04, e), explicit: false };
    });
  }

  // Decide whether an adjacent LRC entry merges into the previous line (bilingual/duplicate guard from wallpaper-cin)
  function shouldMergeAdjacentLrcLine(prev, cur) {
    if (!prev || !cur || !prev.plain || !cur.plain || prev.isBreak || cur.isBreak) return false;
    const gap = cur.start - prev.start;
    if (!Number.isFinite(gap) || gap < 0) return false;
    if (cur.subKind) return gap < 0.42;
    const a = String(prev.plain).trim().toLowerCase();
    const b = String(cur.plain).trim().toLowerCase();
    if (a === b) return gap < 0.08;
    return gap < 0.14;
  }

  // Split lyric lines (both word-synced and line-only) into punchy 1-3 word chunks for PV kinetic typography
  function chunkLineWords(words, syncMode = 'word', isCjk = false) {
    if (!words || !words.length) return [];
    const chunks = [];
    let buf = [];
    const joiner = isCjk ? '' : ' ';
    const flush = () => {
      if (!buf.length) return;
      chunks.push({
        start: buf[0].start,
        end: buf[buf.length - 1].end,
        words: buf.slice(),
        text: buf.map(w => w.text).join(joiner),
        isCjk: !!isCjk,
        syncMode
      });
      buf = [];
    };

    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      buf.push(w);
      const endsPunct = /[,;:.!?…、，。！？]$/.test(w.text);
      const remaining = words.length - 1 - i;
      const curChars = isCjk ? buf.reduce((acc, x) => acc + x.text.length, 0) : 0;
      // Strict max 3 words (or <= 7 CJK chars); split cleanly at punctuation or avoid orphan 1-word tail when 4 remain
      if (
        buf.length >= 3
        || (isCjk && curChars >= 6 && buf.length >= 2)
        || (endsPunct && !w.echo && buf.length >= 1)
        || (buf.length === 2 && remaining === 2)
      ) {
        flush();
      }
    }
    flush();
    return chunks;
  }

  // Build playback chunks from parsed LRC lines:
  // Both word-synced and standard line-only LRC lines split into punchy 1-3 word kinetic chunks with zero overlap
  function buildLyricChunks(lines) {
    const chunks = [];
    (lines || []).forEach((ln,lineIdx) => {
      if (!ln || !ln.words || !ln.words.length) return;
      const isCjk = CJK_CHAR_RE.test(ln.plain || '');
      const cs = chunkLineWords(ln.words, ln.syncMode || 'word', isCjk);
      const hasAdlibOnly = Boolean(ln.adlibOnly);
      const lineAdlib = typeof ln.adlib === 'string' ? ln.adlib.trim() : '';
      const lineTrans = typeof ln.trans === 'string' ? ln.trans.trim() : '';
      const lineRoma  = typeof ln.roma  === 'string' ? ln.roma.trim()  : '';
      for(const g of ln.responses||[]){
        const owner=cs.findLast(c=>c.start<=g.start)||cs[0];
        owner.start=Math.min(owner.start,g.start);
        owner.end=Math.max(owner.end,g.end);
        for(const c of cs){
          if(c===owner || (c.start>g.start && c.start<g.end)){
            (c.responses??=[]).push(g);
            c.end=Math.max(c.end,g.end);
          }
        }
      }
      cs.forEach((c, ci) => {
        c.voiceIndex=lineIdx;
        if (hasAdlibOnly) c.adlibOnly = true;
        if (lineAdlib) c.adlib = lineAdlib;
        if (lineTrans) c.trans = lineTrans;
        if (lineRoma) c.roma = lineRoma;
        c.lineChunkIndex = ci;
        c.lineChunkCount = cs.length;
        chunks.push(c);
      });
    });
    chunks.sort((a, b) => a.start - b.start);
    for (let i = 0; i < chunks.length; i++) {
      const c = chunks[i];
      const nc = chunks[i + 1];
      if (nc && nc.start > c.start) {
        const maxAllowedEnd = Math.max(c.start + 0.16, nc.start - 0.03);
        c.end = Math.min(c.end + 0.12, maxAllowedEnd);
      } else {
        c.end = c.end + 0.24;
      }
      c.idx = i;
    }
    return chunks;
  }

  // Sample idle demo ONLY runs when still on the built-in sample track with no PC media or custom audio
  function shouldRunSampleIdleDemo(ctx) {
    if (!ctx) return false;
    return ctx.lyricSource === 'sample'
      && !ctx.weMediaActive
      && !ctx.hasCustomAudio
      && !ctx.isLocalPlaying
      && (Number(ctx.localTime) || 0) < 0.05;
  }

  // Group before tokenization, since the CJK segmenter can attach a bracket
  // to the preceding word. Keep tag times on both sides of a vocal handoff.
  function vocalParts(body,offset){
    const text=body.replace(/（/g,'(').replace(/）/g,')');
    if(!/\([^()]+\)/.test(text))return null;
    const parts=[],groups=[];
    let stamp=null,index=0;
    for(const m of text.matchAll(/\([^()]+\)|[^()]+|[()]/g)){
      const echo=m[0].startsWith('(')&&m[0].endsWith(')');
      const raw=echo?m[0].slice(1,-1):m[0];
      const label=raw.replace(/<\d{1,3}:\d{2}(?:[.:,]\d{1,3})?>/g,'').trim();
      const group=echo&&label?groups.push(label):0;
      for(const item of raw.matchAll(/<(\d{1,3}):(\d{2})(?:[.:,](\d{1,3}))?>|[^<]+|</g)){
        if(item[1]!=null){
          stamp=Math.max(0,parseTimestampTag(item[1],item[2],item[3])-offset);
          index=0;
        }else for(const word of tokenizeLyricText(item[0])){
          parts.push({word,group,at:stamp==null?null:stamp+.08*index++});
        }
      }
    }
    if(!groups.length)return null;
    return {parts,groups};
  }

  function timeVocals(cur,stop){
    const {parts,groups}=cur.vocals;
    const words=parts.map(part=>part.word);
    const spans=computeWordSpans(words,cur.start,stop);
    // Interpolate only missing times. Never re-time explicit lead tags.
    if(parts.some(part=>part.at!=null)){
      const first=parts.findIndex(part=>part.at!=null);
      const prefix=computeWordSpans(words.slice(0,first),cur.start,parts[first].at);
      const timed=computeWordSpans(words.slice(first),parts[first].at,stop,parts.slice(first).map(p=>p.at));
      spans.splice(0,spans.length,...prefix,...timed);
    }
    const main=[],back=groups.map((text,i)=>({text,words:[],index:i}));
    spans.forEach((word,i)=>{
      const group=parts[i].group;
      if(group){word.echo=true;back[group-1].words.push(word)}
      else main.push(word);
    });
    if(!main.length){
      cur.adlibOnly=true;
      cur.plain=groups.join(' ');
      cur.words=spans;
    }else{
      cur.words=main;
      cur.plain=cur.plain.replace(/[（(][^()（）]*[)）]/g,' ').replace(/\s+/g,' ').trim();
      cur.responses=back.filter(g=>g.words.length);
      cur.adlib=groups.join(' · ');
    }
    delete cur.vocals;
    return spans;
  }

  function vocalWords(line){
    if(!line.responses?.length)return line.words;
    return line.words.concat(line.responses.flatMap(g=>g.words)).sort((a,b)=>a.start-b.start);
  }
  function activeResponse(chunk,time){
    return chunk?.responses?.find(g=>g.start<=time && time<g.end)||null;
  }

  function parseEnhancedLrc(lrcText) {
    const rawLines = (lrcText || '').split(/\r?\n/);
    const entries = [];
    const leadTagRe = /^\[(\d{1,3}):(\d{2})(?:[.:,](\d{1,3}))?\]\s*/;
    const offsetRe = /^\[offset:\s*([+-]?\d+)\s*\]$/i;
    const wordTagRe = /<(\d{1,3}):(\d{2})(?:[.:,](\d{1,3}))?>\s*([^<]+)/g;
    let fileOffsetMs = 0;

    for (const raw of rawLines) {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      const om = trimmed.match(offsetRe);
      if (om) {
        fileOffsetMs = Math.max(-10000, Math.min(10000, parseInt(om[1], 10) || 0));
        continue;
      }

      // Extract ALL leading [mm:ss.xx] timestamps on this line (supports multi-timestamp chorus LRC!)
      const times = [];
      let rest = trimmed;
      let tm;
      while ((tm = rest.match(leadTagRe)) !== null) {
        times.push(parseTimestampTag(tm[1], tm[2], tm[3]));
        rest = rest.slice(tm[0].length);
      }
      if (!times.length) continue;

      const body = rest.trim();
      if (!body) {
        for (const tVal of times) {
          entries.push({ start: Math.max(0, tVal - fileOffsetMs / 1000), isBreak: true });
        }
        continue;
      }

      for (const tVal of times) {
        // LRC spec (matching wallpaper-cin): positive [offset:ms] shifts lyrics earlier (t - offset/1000)
        const lineStart = Math.max(0, tVal - fileOffsetMs / 1000);
        const explicitWords = [];
        const explicitTimes = [];
        let wm;
        wordTagRe.lastIndex = 0;
        while ((wm = wordTagRe.exec(body)) !== null) {
          const wStart = Math.max(0, parseTimestampTag(wm[1], wm[2], wm[3]) - fileOffsetMs / 1000);
          const chunk = wm[4].trim();
          if (!chunk) continue;
          const subTokens = tokenizeLyricText(chunk);
          subTokens.forEach((tok, idx) => {
            explicitWords.push(tok);
            explicitTimes.push(wStart + idx * 0.08);
          });
        }

        let plain = body.replace(/<\d{1,3}:\d{2}(?:[.:,]\d{1,3})?>\s*/g, '').trim();
        let subKind = null;
        if (plain.startsWith('@@ROMA@@')) { subKind = 'roma'; plain = plain.slice(8).trim(); }
        else if (plain.startsWith('@@TRANS@@')) { subKind = 'trans'; plain = plain.slice(9).trim(); }
        if (!plain) continue;
        if (CREDIT_LINE_RE.test(plain)) continue;

        entries.push({
          start: lineStart,
          vocals: subKind?null:vocalParts(body,fileOffsetMs/1000),
          end: lineStart + 3.5,
          plain,
          explicitWords,
          explicitTimes,
          hasWordSync: explicitWords.length > 0,
          syncMode: explicitWords.length > 0 ? 'word' : 'line',
          subKind,
          isBreak: false
        });
      }
    }

    entries.sort((a, b) => a.start - b.start || (a.subKind ? 1 : 0) - (b.subKind ? 1 : 0) || (a.isBreak ? -1 : 1));

    // Merge bilingual / duplicate adjacent timestamps cleanly (matching wallpaper-cin prepLines)
    const merged = [];
    for (const cur of entries) {
      if (cur.isBreak) {
        merged.push(cur);
        continue;
      }
      const prev = merged.length > 0 ? merged[merged.length - 1] : null;
      // A separate backing line sharing the lead timestamp is not a translation.
      if(prev && !prev.isBreak && !cur.subKind && Math.abs(cur.start-prev.start)<.001){
        const backing=l=>l.vocals?.parts.every(p=>p.group);
        if(Boolean(backing(cur))!==Boolean(backing(prev))){
          const [lead,echo]=backing(cur)?[prev,cur]:[cur,prev];
          (lead.harmony??=[]).push(echo);
          merged[merged.length-1]=lead;
          continue;
        }
      }
      if (shouldMergeAdjacentLrcLine(prev, cur)) {
        const tA = prev.plain.trim().toLowerCase();
        const tB = cur.plain.trim();
        if (cur.hasWordSync && !prev.hasWordSync && tB.toLowerCase() === tA) {
          merged[merged.length - 1] = cur;
        } else if (tB && tB.toLowerCase() !== tA) {
          if (cur.subKind === 'roma') prev.roma = prev.roma || tB;
          else prev.trans = prev.trans ? (prev.trans + ' · ' + tB) : tB;
        }
        continue;
      }
      if (cur.subKind) continue;

      merged.push(cur);
    }

    // Resolve clean end times using both next lyric line AND empty silence break markers, then compute word spans
    const parsed = [];
    for (let i = 0; i < merged.length; i++) {
      const cur = merged[i];
      if (cur.isBreak) continue;

      let nextTime = null;
      for (let k = i + 1; k < merged.length; k++) {
        if (merged[k].start > cur.start + 0.04) {
          nextTime = merged[k].start;
          break;
        }
      }

      const tokens = cur.hasWordSync ? cur.explicitWords : tokenizeLyricText(cur.plain);
      if (!tokens.length) continue;

      // Cap long instrumental gaps (>9s) to natural vocal length (matching wallpaper-cin)
      let effectiveNext = nextTime;
      if (effectiveNext !== null && (effectiveNext - cur.start) > 9.0) {
        effectiveNext = cur.start + Math.min(6.0, tokens.length * 0.45 + 2.5);
      }

      const stop=effectiveNext??(cur.start+Math.max(2.2,Math.min(5.2,tokens.length*.45+.8)));
      if(cur.vocals)timeVocals(cur,stop);
      else cur.words=computeWordSpans(tokens,cur.start,stop,cur.hasWordSync?cur.explicitTimes:null);
      for(const echo of cur.harmony||[]){
        const words=timeVocals(echo,stop);
        (cur.responses??=[]).push({text:echo.plain,words,parallel:true,index:cur.responses.length});
        cur.adlib=cur.responses.map(r=>r.text).join(' · ');
      }
      delete cur.harmony;
      const allWords=cur.responses?vocalWords(cur):cur.words;
      for(const g of cur.responses||[]){
        const last=g.words.at(-1);
        // A new lead word only ends an inline response, never a parallel vocal.
        const following=g.parallel?null:allWords.find(w=>w.start>last.start);
        g.start=g.words[0].start;
        g.end=Math.min(stop,following?.start??stop,last.end+.12);
      }
      const lastWordEnd=Math.max(cur.words.at(-1).end,...(cur.responses||[]).map(g=>g.end));
      cur.end = effectiveNext !== null
        ? Math.min(lastWordEnd + 0.18, Math.max(cur.start + 0.22, effectiveNext - 0.03))
        : (lastWordEnd + 0.25);

      delete cur.explicitWords;
      delete cur.explicitTimes;
      parsed.push(cur);
    }
    return parsed;
  }

  // Classify short chunks that belong on the full-height stretched background plane (Slot 0)
  function isShortBackgroundChunk(chunk) {
    if (!chunk || !chunk.words || !chunk.words.length) return false;
    const rawText = (chunk.text || chunk.words.map(w => w.text).join(' ')).trim();
    const visibleLen = rawText.replace(/[\s,.;:!?…"'()[\]—–、，。！？-]+/g, '').length;
    const totalLen = rawText.replace(/\s+/g, ' ').length;
    const wordCount = chunk.words.length;
    if (CJK_CHAR_RE.test(rawText)) {
      return visibleLen <= 4;
    }
    if (wordCount === 1 && visibleLen <= 11) return true;
    if (wordCount <= 2 && totalLen <= 10) return true;
    if (totalLen <= 8) return true;
    return false;
  }

  // Curated kinetic PV zones for randomized non-short chunks (safe from bottom dock & viewport edges)
  const RANDOM_LYRIC_ZONES = [
    { id: 'upper-left',  x: 0.26, y: 0.21, maxW: 0.44, align: 'left',   rotMin: -0.055, rotMax:  0.025, slots: [1, 2, 3], allowStack: true },
    { id: 'upper-right', x: 0.74, y: 0.21, maxW: 0.44, align: 'right',  rotMin: -0.025, rotMax:  0.055, slots: [2, 3],    allowStack: true },
    { id: 'top-center',  x: 0.50, y: 0.16, maxW: 0.74, align: 'center', rotMin: -0.022, rotMax:  0.022, slots: [1, 2, 3], allowStack: false },
    { id: 'mid-left',    x: 0.26, y: 0.52, maxW: 0.42, align: 'center', rotMin: -0.065, rotMax:  0.035, slots: [1, 2, 3], allowStack: true },
    { id: 'mid-right',   x: 0.74, y: 0.50, maxW: 0.42, align: 'center', rotMin: -0.035, rotMax:  0.065, slots: [2, 3],    allowStack: true },
    { id: 'lower-hero',  x: 0.50, y: 0.73, maxW: 0.76, align: 'center', rotMin: -0.018, rotMax:  0.018, slots: [3],       allowStack: false },
    { id: 'wide-band',   x: 0.50, y: 0.37, maxW: 0.80, align: 'center', rotMin: -0.030, rotMax:  0.030, slots: [1, 2, 3], allowStack: false }
  ];

  function assignChunkLayouts(chunks, rng = Math.random) {
    let prevZoneId = null;
    let prevSlot = -1;
    for (let i = 0; i < chunks.length; i++) {
      const c = chunks[i];
      const shortBg = isShortBackgroundChunk(c);
      if (shortBg) {
        c.layout = {
          isShortBg: true,
          slot: 0,
          zoneId: 'bg-full-stretch'
        };
        continue;
      }

      // Non-short chunks: pick a random depth slot (1, 2, or 3) & non-repeating visual zone
      const slotChoices = [1, 2, 3].filter(s => s !== prevSlot);
      const slot = slotChoices[Math.floor(rng() * slotChoices.length)];
      let zonePool = RANDOM_LYRIC_ZONES.filter(z => z.slots.includes(slot) && z.id !== prevZoneId);
      if (!zonePool.length) zonePool = RANDOM_LYRIC_ZONES.filter(z => z.slots.includes(slot));
      const zone = zonePool[Math.floor(rng() * zonePool.length)];
      prevZoneId = zone.id;
      prevSlot = slot;

      const jitterX = (rng() - 0.5) * 0.06;
      const jitterY = (rng() - 0.5) * 0.06;
      const rot = zone.rotMin + rng() * (zone.rotMax - zone.rotMin);
      const sizeMult = 0.88 + rng() * 0.28;
      const stretchY = 0.96 + rng() * 0.34;
      const stacked = zone.allowStack && c.words.length >= 2 && rng() < 0.45;
      const hollowInactive = rng() < 0.28;

      c.layout = {
        isShortBg: false,
        slot,
        zoneId: zone.id,
        x: Math.max(0.16, Math.min(0.84, zone.x + jitterX)),
        y: Math.max(0.14, Math.min(0.76, zone.y + jitterY)),
        maxW: zone.maxW,
        align: zone.align,
        rot,
        sizeMult,
        stretchY,
        stacked,
        hollowInactive
      };
    }
  }

  // Dedicated Solo Portrait lyric negative-space choreography:
  // All three solo portraits sit on the right-center (x ~ 0.36..0.99), so lyrics anchor cleanly
  // in each character's unobstructed left scenic window & safe lower-left foreground bands
  // without colliding with character faces, Cin/Rei decorative signatures, or the bottom dock.
  const SOLO_LYRIC_LAYOUTS = {
    left: {
      // Shiro Solo: hanging lantern upper-left (0.03..0.24, 0..0.46), portrait right-center (0.36..0.93)
      bg: { cx: 0.23, cy: 0.50, maxW: 0.36, heightFrac: 0.54 },
      behindZone: { id: 'solo-shiro-window', x: 0.23, y: 0.55, maxW: 0.34, align: 'left', rot: -0.024 },
      frontZones: [
        { id: 'solo-shiro-mid',   x: 0.23, y: 0.53, maxW: 0.36, align: 'left', rot: -0.022 },
        { id: 'solo-shiro-lower', x: 0.25, y: 0.74, maxW: 0.40, align: 'left', rot: -0.012 },
        { id: 'solo-shiro-upper', x: 0.27, y: 0.27, maxW: 0.34, align: 'left', rot:  0.018 }
      ],
      whisper: { x: 0.24, y: 0.62, maxW: 0.34, align: 'left' },
      sub:     { x: 0.25, y: 0.82, maxW: 0.40, align: 'left' }
    },
    center: {
      // Cin Solo: decorative Cin signature upper-left (0.014..0.25, 0.12..0.46), portrait right-center (0.43..0.99)
      bg: { cx: 0.34, cy: 0.28, maxW: 0.26, heightFrac: 0.38 },
      behindZone: { id: 'solo-cin-moon', x: 0.34, y: 0.24, maxW: 0.26, align: 'center', rot: -0.016 },
      frontZones: [
        { id: 'solo-cin-lower', x: 0.24, y: 0.73, maxW: 0.40, align: 'left',   rot: -0.016 },
        { id: 'solo-cin-mid',   x: 0.23, y: 0.57, maxW: 0.36, align: 'left',   rot: -0.024 },
        { id: 'solo-cin-sky',   x: 0.34, y: 0.23, maxW: 0.28, align: 'center', rot:  0.014 }
      ],
      whisper: { x: 0.24, y: 0.66, maxW: 0.36, align: 'left' },
      sub:     { x: 0.24, y: 0.81, maxW: 0.38, align: 'left' }
    },
    right: {
      // Rei Solo: decorative Rei... signature mid-lower-left (0.03..0.24, 0.51..0.70), portrait right-center (0.35..0.98)
      bg: { cx: 0.24, cy: 0.27, maxW: 0.38, heightFrac: 0.42 },
      behindZone: { id: 'solo-rei-sky', x: 0.24, y: 0.23, maxW: 0.36, align: 'left', rot: -0.020 },
      frontZones: [
        { id: 'solo-rei-sky-hi',  x: 0.24, y: 0.21, maxW: 0.38, align: 'left', rot: -0.020 },
        { id: 'solo-rei-sky-mid', x: 0.25, y: 0.35, maxW: 0.36, align: 'left', rot:  0.016 },
        { id: 'solo-rei-lower',   x: 0.27, y: 0.78, maxW: 0.42, align: 'left', rot: -0.012 }
      ],
      whisper: { x: 0.24, y: 0.29, maxW: 0.36, align: 'left' },
      sub:     { x: 0.27, y: 0.83, maxW: 0.40, align: 'left' }
    }
  };

  function resolveSoloLyricPlacement(soloChar, layout, slot, isShortBgMode, isWhisper, chunkIdx = 0) {
    const profile = soloChar && SOLO_LYRIC_LAYOUTS[soloChar];
    if (!profile) return null;
    if (isShortBgMode) {
      return {
        mode: 'bg',
        cx: profile.bg.cx,
        cy: profile.bg.cy,
        maxW: profile.bg.maxW,
        heightFrac: profile.bg.heightFrac
      };
    }
    if (isWhisper) {
      return {
        mode: 'whisper',
        x: profile.whisper.x,
        y: profile.whisper.y,
        maxW: profile.whisper.maxW,
        align: profile.whisper.align,
        rot: 0,
        sizeScale: 0.84
      };
    }
    if (slot === 1) {
      return {
        mode: 'behind',
        zoneId: profile.behindZone.id,
        x: profile.behindZone.x,
        y: profile.behindZone.y,
        maxW: profile.behindZone.maxW,
        align: profile.behindZone.align,
        rot: profile.behindZone.rot,
        sizeScale: 0.80
      };
    }
    const idx = Math.abs(Math.floor(Number(chunkIdx) || 0)) % profile.frontZones.length;
    const z = profile.frontZones[idx];
    return {
      mode: 'front',
      zoneId: z.id,
      x: z.x,
      y: z.y,
      maxW: z.maxW,
      align: z.align,
      rot: z.rot,
      sizeScale: 0.82
    };
  }

  // Classify special lyric words for bespoke kinetic typography & censor effects
  function classifySpecialWordEffect(rawWord) {
    const clean = String(rawWord || '')
      .toLowerCase()
      .replace(/^[^a-z0-9\u00c0-\u024f\u1e00-\u1eff]+|[^a-z0-9\u00c0-\u024f\u1e00-\u1eff-]+$/gi, '');
    if (!clean) return 'normal';
    if (/^(fuck\w*|bastard\w*|dick\w*|suck\w*|shit\w*|bitch\w*|cunt\w*|cock\w*|pussy|whore\w*|slut\w*|asshole\w*|motherfuck\w*|damn|địt|đm|dm|vcl|vl|lồn|cặc)$/i.test(clean)) {
      return 'censor';
    }
    if (/^(spellcaster|necromancer|divine|highness|master|dead|magic|curse\w*|soul|angel|demon|witch\w*)$/i.test(clean)) {
      return 'occult';
    }
    if (/^(6|666|password|invisible|attacker|lab|crack|glitch|error|system|code|hack\w*)$/i.test(clean) || /^[a-z]{1,12}-$/i.test(clean) || /^[a-z]-[a-z]-/i.test(clean)) {
      return 'glitch';
    }
    if (/^(bullet|plastered|wall|fight|head|brain|faster|crawl|run|fun|kill\w*|smash\w*|crash\w*|bang|boom|blood|ruined|wrong)$/i.test(clean)) {
      return 'impact';
    }
    if (/^(nobody|nothing|voice|speak|spineless|toothless|style-less|ghost|shadow|whisper\w*|fade|naive|forever|never)$/i.test(clean)) {
      return 'ghost';
    }
    return 'normal';
  }

  // Timing curve for profane/censor words: brief sharp reveal -> progressive mosaic blur -> stays censored until line finishes (no early fade-out)
  function computeCensorMosaicState(ageSec) {
    const age = Math.max(0, ageSec || 0);
    const revealEnd = 0.11;
    const lockEnd = 0.28;
    const rawMix = age <= revealEnd ? 0 : Math.min(1, (age - revealEnd) / (lockEnd - revealEnd));
    const pixelMix = rawMix * rawMix * (3 - 2 * rawMix);
    return {
      isCensoring: pixelMix > 0.02,
      pixelMix,
      keepOpaque: true
    };
  }

  function clearLyricsForTrackChange(statusMsg) {
    lyricState.requestToken++;
    lyricState.rawLrc = '';
    lyricState.lines = [];
    refreshCueEditor([]);
    lyricState.chunks = [];
    lyricState.source = 'empty';
    lyricState.syncMode = 'line';
    lyricState.activeChunkIdx = -1;
    lyricState.dirty = true;
    if (typeof lyricCamState !== 'undefined') lyricCamState.lastWordKey = '';
    if (typeof lyricCtx !== 'undefined' && lyricCtx) {
      lyricCtx.clearRect(0, 0, lyricCanvas.width, lyricCanvas.height);
    }
    if (typeof subLyricCtx !== 'undefined' && subLyricCtx) {
      subLyricCtx.clearRect(0, 0, subLyricCanvas.width, subLyricCanvas.height);
    }
    lyricHasContent = false;
    if (typeof subLyricHasContent !== 'undefined') subLyricHasContent = false;
    if (typeof subLyricDepthSlot !== 'undefined') subLyricDepthSlot = -1;
    const ta = document.getElementById('lrcTextarea');
    if (ta) ta.value = '';
    const st = document.getElementById('lrcStatus');
    if (st && statusMsg) st.textContent = statusMsg;
    return lyricState.requestToken;
  }

  function loadLrcText(lrcText, statusMsg, source = 'custom') {
    lyricState.requestToken++;
    let normalizedRaw = String(lrcText || '');
    if (/^lines\s*:/m.test(normalizedRaw) && /^\s*start_ms\s*:/m.test(normalizedRaw)) {
      const converted = parseLrclibYamlLyricsfile(normalizedRaw);
      if (converted) normalizedRaw = converted;
    }
    lyricState.rawLrc = normalizedRaw;
    const plainScore=stripCueLines(normalizedRaw);
    const builtin=BUILTIN_TRACKS.find(bt=>bt.lyrics===lrcText || bt.lyrics===plainScore ||
      (bt.lyrics.startsWith('version:') && parseLrclibYamlLyricsfile(bt.lyrics)?.trim()===plainScore));
    lyricState.scoreId=builtin?.id;
    lyricState.lines=scoreWords(parseEnhancedLrc(normalizedRaw),builtin?.id,normalizedRaw);
    lyricState.chunks = buildLyricChunks(lyricState.lines);
    lyricState.source = lyricState.chunks.length > 0 ? source : 'empty';
    const wordLines = lyricState.lines.filter(l => l.syncMode === 'word').length;
    const lineOnlyCount = lyricState.lines.length - wordLines;
    lyricState.syncMode = wordLines > 0 && lineOnlyCount > 0 ? 'mixed' : (wordLines > 0 ? 'word' : 'line');

    assignChunkLayouts(lyricState.chunks);
    lyricState.activeChunkIdx = -1;
    lyricState.dirty = true;
    if (typeof lyricCamState !== 'undefined') lyricCamState.lastWordKey = '';
    const ta = document.getElementById('lrcTextarea');
    if (ta) ta.value = lyricState.rawLrc;
    refreshCueEditor(lyricState.lines);
    const st = document.getElementById('lrcStatus');
    if (st) {
      if (statusMsg) {
        st.textContent = statusMsg;
      } else if (lyricState.lines.length > 0) {
        const modeLabel = lyricState.syncMode === 'word' ? 'Word-Sync' : (lyricState.syncMode === 'mixed' ? 'Mixed Sync' : 'Line-Sync');
        st.textContent = `Đã nạp ${lyricState.lines.length} dòng lyric (${modeLabel})`;
      } else {
        st.textContent = 'Không tìm thấy dòng [mm:ss.xx] hợp lệ trong nội dung LRC.';
      }
    }
    if (typeof recomputeActiveSongStructureWithLyrics === 'function') {
      recomputeActiveSongStructureWithLyrics();
    }
    return {
      lineCount: lyricState.lines.length,
      chunkCount: lyricState.chunks.length,
      syncMode: lyricState.syncMode
    };
  }

  // ---- Cinnamley/wallpaper-cin Multi-Provider Lyric Engine (LRCLIB + NetEase + Kugou) ----
  const WC_KRCK = [64, 71, 97, 119, 94, 50, 116, 71, 81, 54, 49, 45, 206, 210, 110, 105];
  const WC_PROXY_HOSTS = new Set(['music.163.com', 'lyrics.kugou.com', 'mobilecdnbj.kugou.com']);
  let wcActiveAbort = null;
  let wcKgHttpUntil = 0;

  const wcQs = (o) => Object.entries(o).filter(([, v]) => v !== '' && v != null).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
  const wcWaitMs = (ms, sig) => new Promise((res, rej) => {
    if (sig && sig.aborted) return rej('abort');
    const t = setTimeout(() => { if (sig) sig.removeEventListener('abort', onA); res(); }, ms);
    const onA = () => { clearTimeout(t); rej('abort'); };
    if (sig) sig.addEventListener('abort', onA, { once: true });
  });
  const wcHashKey = (str) => {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  };
  const wcNormTrackKey = (a, t) => wcNormRaw(wcMainArtist(a)) + '|' + wcNorm(t);
  const wcLyricCache = {
    k: (key) => 'knr:lc:' + wcHashKey(key),
    get(key) {
      try {
        const v = JSON.parse(localStorage.getItem(this.k(key)) || 'null');
        return (v && v.v === 1 && v.lrc) ? v : null;
      } catch (_) { return null; }
    },
    put(key, c) {
      const payload = JSON.stringify({ v: 1, src: c.src || 'lrclib', title: c.title || '', artist: c.artist || '', dur: Number(c.dur) || 0, lrc: c.lrc, at: Date.now() });
      try { localStorage.setItem(this.k(key), payload); } catch (_) {
        try { this.trim(20); localStorage.setItem(this.k(key), payload); } catch (_) {}
      }
      try { this.trim(80); } catch (_) {}
    },
    trim(max) {
      const ks = [];
      for (let i = 0; i < localStorage.length; i++) {
        const n = localStorage.key(i);
        if (n && n.startsWith('knr:lc:')) ks.push(n);
      }
      if (ks.length <= max) return;
      ks.map(n => { let at = 0; try { at = JSON.parse(localStorage.getItem(n)).at || 0; } catch (_) {} return [n, at]; })
        .sort((a, b) => a[1] - b[1])
        .slice(0, ks.length - max)
        .forEach(([n]) => localStorage.removeItem(n));
    }
  };

  // Wallpaper Engine CEF / file:// can query NetEase & Kugou directly; normal web browsers stay on CORS-clean LRCLIB
  function hasDirectMultiProviderNet() {
    return typeof window.wallpaperRegisterMediaPropertiesListener === 'function' || location.protocol === 'file:';
  }

  async function wcGetJSON(url, ms = 7000, opt = {}) {
    const retries = opt.retries ?? 1;
    const extSig = opt.signal;
    let lastErr = 'err';
    for (let attempt = 0; attempt <= retries; attempt++) {
      if (extSig && extSig.aborted) throw 'abort';
      const ctrl = new AbortController();
      const onExt = () => ctrl.abort();
      if (extSig) extSig.addEventListener('abort', onExt, { once: true });
      const timer = setTimeout(() => ctrl.abort(), ms);
      try {
        const r = await fetch(url, { signal: ctrl.signal, cache: 'no-store', headers: { 'Accept': 'application/json' } });
        if (!r.ok) {
          const st = r.status;
          if ((st === 408 || st === 429 || st >= 500) && attempt < retries) {
            lastErr = st;
            await wcWaitMs(350 + attempt * 350 + Math.random() * 200, extSig);
            continue;
          }
          throw st;
        }
        const txt = (await r.text()).replace(/^\uFEFF/, '').trim();
        if (!txt) throw 'empty';
        return JSON.parse(txt);
      } catch (e) {
        if (extSig && extSig.aborted) throw 'abort';
        const isAbort = e && e.name === 'AbortError';
        lastErr = isAbort ? 'timeout' : (typeof e === 'number' ? e : (e && e.message ? e.message : String(e)));
        const retryable = isAbort || e instanceof TypeError || lastErr === 'empty';
        if (retryable && attempt < retries) {
          await wcWaitMs(350 + attempt * 350 + Math.random() * 200, extSig);
          continue;
        }
        throw lastErr;
      } finally {
        clearTimeout(timer);
        if (extSig) extSig.removeEventListener('abort', onExt);
      }
    }
    throw lastErr;
  }

  async function wcProvLrclib(meta, ctx = {}) {
    const sig = ctx.signal, broad = !!ctx.broad, out = [], seen = new Set();
    const L = 'https://lrclib.net/api/', T = 7500;
    const add = (x) => {
      if (!x || (!x.syncedLyrics && !x.lyricsfile && !x.plainLyrics)) return;
      const k = x.id || ((x.trackName || '') + '|' + (x.artistName || '') + '|' + (x.duration || 0));
      if (seen.has(k)) return; seen.add(k);
      let lrc = x.syncedLyrics || '';
      if (x.lyricsfile) {
        try { const w = parseLrclibYamlLyricsfile(String(x.lyricsfile)); if (w) lrc = w; } catch (_) {}
      }
      if (lrc && WC_LRC_TS_RE.test(lrc)) {
        out.push({ src: 'lrclib', id: x.id, title: x.trackName || '', artist: x.artistName || '', album: x.albumName || '', dur: Number(x.duration) || 0, lrc, plain: x.plainLyrics || '' });
      } else if (x.plainLyrics && ctx.allowPlain) {
        out.push({ src: 'lrclib', id: x.id, title: x.trackName || '', artist: x.artistName || '', album: x.albumName || '', dur: Number(x.duration) || 0, lrc: '', plain: x.plainLyrics });
      }
    };
    const urls = new Set();
    const addUrl = (ep, p) => { const q = wcQs(p); if (q) urls.add(L + ep + '?' + q); };
    const ct = wcCleanTitle(meta.title), lt = wcLooseTitle(meta.title), ma = wcMainArtist(meta.artist);
    const dur = meta.duration > 10 ? Math.round(meta.duration) : '';
    if (!broad) {
      if (meta.title && meta.artist) {
        if (meta.album && dur) addUrl('get', { track_name: meta.title, artist_name: meta.artist, album_name: meta.album, duration: dur });
        addUrl('get', { track_name: ct, artist_name: ma, duration: dur });
        addUrl('search', { track_name: meta.title, artist_name: meta.artist });
        addUrl('search', { track_name: ct, artist_name: ma });
        if (lt && lt !== ct) addUrl('search', { track_name: lt, artist_name: ma });
        addUrl('search', { q: lt + ' ' + ma });
      } else if (ct) {
        addUrl('search', { track_name: lt || ct });
        addUrl('search', { q: lt || ct });
      }
      for (const P of buildWallpaperCinQueryPairs(meta.title, meta.artist)) {
        if (P.split) {
          addUrl('search', { track_name: wcCleanTitle(P.t), artist_name: wcMainArtist(P.a) });
          addUrl('search', { q: wcCleanTitle(P.t) + ' ' + wcMainArtist(P.a) });
        }
      }
    } else {
      const nt = wcNormRaw(lt), na = wcNormRaw(ma);
      if (lt) addUrl('search', { q: lt });
      if (lt) addUrl('search', { track_name: lt });
      if (nt && nt !== lt.toLowerCase()) addUrl('search', { q: na ? (nt + ' ' + na) : nt });
      for (const P of buildWallpaperCinQueryPairs(meta.title, meta.artist)) {
        if (P.split) {
          addUrl('get', { track_name: wcCleanTitle(P.t), artist_name: wcMainArtist(P.a), duration: dur });
          addUrl('search', { q: wcLooseTitle(P.t) });
        }
      }
    }
    const jobs = [...urls].map(u => wcGetJSON(u, T, { signal: sig, retries: 1 }).then(d => {
      if (Array.isArray(d)) d.forEach(add); else add(d);
    }));
    const res = await Promise.allSettled(jobs);
    if (!out.length && res.length && res.every(r => r.status === 'rejected')) throw res[0].reason;
    return out;
  }

  async function wcNeSearch(q, sig) {
    const eps = ['https://music.163.com/api/search/get?', 'https://music.163.com/api/cloudsearch/pc?'];
    let lastErr = 'empty';
    for (const base of eps) {
      try {
        const r = await wcGetJSON(base + wcQs({ s: q, type: 1, limit: 8 }), 6000, { signal: sig, retries: 1 });
        if (r && r.code && r.code !== 200) { lastErr = 'code' + r.code; continue; }
        const songs = ((r && r.result && r.result.songs) || []).map(x => ({
          id: x.id, title: x.name || '',
          artist: ((x.artists || x.ar) || []).map(a => a.name).filter(Boolean).join(', '),
          dur: ((x.duration || x.dt) || 0) / 1000
        })).filter(x => x.id);
        if (songs.length) return songs;
      } catch (e) { if (e === 'abort') throw e; lastErr = e; }
    }
    if (lastErr !== 'empty') throw lastErr;
    return [];
  }

  async function wcNeLyric(id, sig) {
    try {
      const l = await wcGetJSON('https://music.163.com/api/song/lyric/v1?' + wcQs({ id, lv: 1, kv: 1, tv: -1, yv: 1, rv: 1 }), 6000, { signal: sig, retries: 1 });
      if (l && ((l.yrc && l.yrc.lyric) || (l.lrc && l.lrc.lyric))) return l;
    } catch (e) { if (e === 'abort') throw e; }
    return await wcGetJSON('https://music.163.com/api/song/lyric?' + wcQs({ os: 'pc', id, lv: -1, kv: -1, tv: -1 }), 6000, { signal: sig, retries: 0 });
  }

  async function wcProvNetease(meta, ctx = {}) {
    const sig = ctx.signal, broad = !!ctx.broad;
    const ct = wcCleanTitle(meta.title), lt = wcLooseTitle(meta.title), ma = wcMainArtist(meta.artist);
    const queries = [];
    if (!broad) {
      if (ma) queries.push(ct + ' ' + ma);
      else if (ct) queries.push(ct);
      for (const P of buildWallpaperCinQueryPairs(meta.title, meta.artist)) {
        if (P.split) queries.push(wcCleanTitle(P.t) + ' ' + wcMainArtist(P.a));
      }
    } else {
      if (lt) queries.push(lt);
      const nt = wcNormRaw(lt);
      if (nt && nt !== lt.toLowerCase()) queries.push(nt);
    }
    let songs = [], lastErr = null;
    for (const q of [...new Set(queries.filter(Boolean))]) {
      try { const found = await wcNeSearch(q, sig); if (found.length) { songs = found; break; } }
      catch (e) { if (e === 'abort') throw e; lastErr = e; }
    }
    if (!songs.length && !broad && ma && ct) {
      try { songs = await wcNeSearch(ct, sig); } catch (e) { if (e === 'abort') throw e; lastErr = lastErr || e; }
    }
    if (!songs.length) { if (lastErr) throw lastErr; return []; }
    const top = songs.sort((a, b) => evaluateLyricCandidate(b, meta.title, meta.artist, meta.duration).score - evaluateLyricCandidate(a, meta.title, meta.artist, meta.duration).score).slice(0, 4);
    const out = [];
    await Promise.allSettled(top.map(async x => {
      const l = await wcNeLyric(x.id, sig);
      const y = l && l.yrc && l.yrc.lyric;
      if (y) {
        const lrc = parseNeteaseYrcToLrc(y);
        if (lrc) { out.push({ ...x, src: 'netease', lrc }); return; }
      }
      const lr = l && l.lrc && l.lrc.lyric;
      if (lr && WC_LRC_TS_RE.test(lr)) out.push({ ...x, src: 'netease', lrc: lr });
    }));
    return out;
  }

  function wcB64Utf8(b64) {
    const bin = atob(b64), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(u).replace(/^\uFEFF/, '');
  }
  async function wcKrcText(b64) {
    const bin = atob(b64);
    if (bin.slice(0, 4) !== 'krc1') return wcB64Utf8(b64);
    const n = bin.length - 4; if (n <= 0) return '';
    const u = new Uint8Array(n);
    for (let i = 0; i < n; i++) u[i] = bin.charCodeAt(i + 4) ^ WC_KRCK[i % 16];
    const out = await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
    return new TextDecoder('utf-8').decode(out).replace(/^\uFEFF/, '');
  }
  async function wcKgGet(path, sig) {
    const allowHttp = location.protocol !== 'https:';
    const useHttp = allowHttp && Date.now() < wcKgHttpUntil;
    if (!useHttp) {
      try { return await wcGetJSON('https://lyrics.kugou.com/' + path, 4500, { signal: sig, retries: 0 }); }
      catch (e) { if (e === 'abort' || !allowHttp) throw e; wcKgHttpUntil = Date.now() + 300000; }
    }
    return await wcGetJSON('http://lyrics.kugou.com/' + path, 4000, { signal: sig, retries: 0 });
  }
  async function wcKgDecode(d) {
    if (!d || !d.content) return '';
    const txt = (d.fmt === 'lrc' || d.contenttype === 1 || d.contenttype === 2) ? wcB64Utf8(d.content) : await wcKrcText(d.content);
    return /^\[\d+,\d+\]/m.test(txt) ? parseKugouKrcToLrc(txt) : txt;
  }
  async function wcKgSongSearch(keyword, sig) {
    try {
      const r = await wcGetJSON('http://mobilecdnbj.kugou.com/api/v3/search/song?' + wcQs({ format: 'json', keyword, page: 1, pagesize: 5 }), 5000, { signal: sig, retries: 1 });
      return ((r && r.data && r.data.info) || []).map(x => ({
        hash: x.hash || x['hash_320'] || '', title: x.songname || x.filename || '', artist: x.singername || '', dur: Number(x.duration) || 0
      })).filter(x => x.hash);
    } catch (e) { if (e === 'abort') throw e; return []; }
  }
  async function wcKgDownload(x, sig) {
    const tryDl = async (cand) => {
      let lrc = '', saw403 = false;
      for (const fmt of ['krc', 'lrc']) {
        try {
          const d = await wcKgGet('download?' + wcQs({ ver: 1, client: 'pc', id: cand.id, accesskey: cand.key, fmt, charset: 'utf8' }), sig);
          lrc = await wcKgDecode(d);
        } catch (e) { if (e === 'abort') throw e; if (e === 403) saw403 = true; }
        if (lrc && WC_LRC_TS_RE.test(lrc)) return { lrc, saw403 };
      }
      return { lrc: '', saw403 };
    };
    let r = await tryDl(x);
    if (!r.lrc && r.saw403) {
      try {
        const dMs = x.dur > 10 ? Math.round(x.dur * 1000) : '';
        const kws = [x.title, (x.artist ? x.artist + ' - ' : '') + x.title].filter(Boolean);
        let fresh = null;
        for (const kw of kws) {
          const s = await wcKgGet('search?' + wcQs({ ver: 1, man: 'yes', client: 'pc', keyword: kw, duration: dMs, hash: '' }), sig);
          const list = (s && s.candidates) || [];
          fresh = list.find(c => String(c.id) === String(x.id) && c.accesskey) || list[0];
          if (fresh) break;
        }
        if (fresh) r = await tryDl({ ...x, id: fresh.id, key: fresh.accesskey });
      } catch (e) { if (e === 'abort') throw e; }
    }
    return r.lrc || '';
  }

  async function wcProvKugou(meta, ctx = {}) {
    const sig = ctx.signal, broad = !!ctx.broad;
    const ct = wcCleanTitle(meta.title), lt = wcLooseTitle(meta.title), ma = wcMainArtist(meta.artist);
    const durMs = meta.duration > 10 ? Math.round(meta.duration * 1000) : '';
    const attempts = [];
    if (!broad) {
      const kw = ma ? (ma + ' - ' + ct) : ct;
      if (kw && durMs) attempts.push({ keyword: kw, duration: durMs });
      if (kw) attempts.push({ keyword: kw, duration: '' });
      if (ma && ct) attempts.push({ keyword: ct, duration: '' });
    } else {
      if (lt) attempts.push({ keyword: lt, duration: '' });
      for (const P of buildWallpaperCinQueryPairs(meta.title, meta.artist)) {
        if (P.split) attempts.push({ keyword: wcMainArtist(P.a) + ' - ' + wcCleanTitle(P.t), duration: '' });
      }
    }
    let cs = [], lastErr = null;
    for (const a of attempts) {
      try {
        const r = await wcKgGet('search?' + wcQs({ ver: 1, man: 'yes', client: 'pc', keyword: a.keyword, duration: a.duration, hash: '' }), sig);
        const list = ((r && r.candidates) || []).map(x => ({ id: x.id, key: x.accesskey, title: x.song || '', artist: x.singer || '', dur: (Number(x.duration) || 0) / 1000 })).filter(x => x.id && x.key);
        if (list.length) { cs = list; break; }
      } catch (e) { if (e === 'abort') throw e; lastErr = e; }
    }
    if (!cs.length) {
      const kws = [...new Set(attempts.map(a => a.keyword).filter(Boolean))].slice(0, 2);
      for (const kw of kws) {
        const songs = await wcKgSongSearch(kw, sig);
        if (!songs.length) continue;
        const picked = songs.sort((a, b) => evaluateLyricCandidate(b, meta.title, meta.artist, meta.duration).score - evaluateLyricCandidate(a, meta.title, meta.artist, meta.duration).score).slice(0, 2);
        for (const s of picked) {
          try {
            const dMs = s.dur > 10 ? Math.round(s.dur * 1000) : durMs;
            const r = await wcKgGet('search?' + wcQs({ ver: 1, man: 'yes', client: 'pc', keyword: s.title || kw, duration: dMs, hash: s.hash }), sig);
            const list = ((r && r.candidates) || []).map(x => ({ id: x.id, key: x.accesskey, title: x.song || s.title, artist: x.singer || s.artist, dur: (Number(x.duration) || 0) / 1000 })).filter(x => x.id && x.key);
            if (list.length) cs.push(...list);
          } catch (e) { if (e === 'abort') throw e; lastErr = e; }
        }
        if (cs.length) break;
      }
    }
    if (!cs.length) { if (lastErr) throw lastErr; return []; }
    const top = cs.sort((a, b) => evaluateLyricCandidate(b, meta.title, meta.artist, meta.duration).score - evaluateLyricCandidate(a, meta.title, meta.artist, meta.duration).score).slice(0, 4);
    const out = [];
    await Promise.allSettled(top.map(async x => {
      let lrc = '';
      try { lrc = await wcKgDownload(x, sig); } catch (e) { if (e === 'abort') throw e; }
      if (lrc && WC_LRC_TS_RE.test(lrc)) out.push({ id: x.id, title: x.title, artist: x.artist, dur: x.dur, src: 'kugou', lrc });
    }));
    return out;
  }

  const WC_PROVIDERS = { lrclib: wcProvLrclib, netease: wcProvNetease, kugou: wcProvKugou };

  function renderLyricCandidateButtons(listEl, items, cacheKey, normKey) {
    if (!listEl) return;
    listEl.innerHTML = '';
    const seen = new Set();
    const unique = [];
    for (const item of items) {
      const sig = `${item.src}|${item.title}|${item.artist}|${Math.round(item.dur || 0)}|${(item.lrc || '').length}`;
      if (seen.has(sig)) continue;
      seen.add(sig);
      unique.push(item);
      if (unique.length >= 8) break;
    }
    unique.forEach(item => {
      const btn = document.createElement('button');
      btn.className = 'lrc-result-item';
      const durStr = item.dur ? formatTime(item.dur) : '--:--';
      const hasSync = !!(item.lrc && WC_LRC_TS_RE.test(item.lrc));
      const isWord = hasSync && /<\d+:\d+/.test(item.lrc);
      const srcTag = String(item.src || 'lrclib').toUpperCase();
      const syncTag = isWord ? 'WORD-SYNC' : (hasSync ? 'LINE-SYNC' : 'PLAIN');
      btn.innerHTML = `
        <div class="lrc-result-title">
          <span class="lrc-result-name">${item.title || 'Untitled'}</span>
          <span class="lrc-meta">${srcTag} · ${syncTag} · ${durStr}</span>
        </div>
        <div class="lrc-result-sub">${item.artist || 'Unknown'}${item.album ? ' · ' + item.album : ''}</div>`;
      btn.addEventListener('click', () => {
        if (hasSync) {
          if (item.dur > 0 && weMedia.active && weMedia.duration <= 0) weMedia.fallbackDuration = Number(item.dur) || 0;
          loadLrcText(item.lrc, `${srcTag} (${syncTag}): ${item.artist || 'Unknown'} — ${item.title || 'Untitled'}`, 'lrclib');
          if (cacheKey) { wcLyricCache.put(cacheKey, item); if (normKey && normKey !== cacheKey) wcLyricCache.put(normKey, item); }
          showToast(`Đã nạp lyric (${srcTag}): ${item.title || 'Track'}`);
        } else if (item.plain) {
          const dur = (weMedia.active && weMedia.duration > 0 ? weMedia.duration : audioEl.duration) || item.dur || 180;
          const pLines = item.plain.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
          const step = dur / Math.max(1, pLines.length + 1);
          const fakeLrc = pLines.map((ln, idx) => `[${wcFmtT((idx + 1) * step)}] ${ln}`).join('\n');
          loadLrcText(fakeLrc, `${srcTag} (Auto Line-Sync): ${item.title || 'Track'}`, 'lrclib');
          showToast(`Đã nạp lyric: ${item.title || 'Track'}`);
        }
      });
      listEl.appendChild(btn);
    });
  }

  async function searchLrclib(query, autoPickFirst = false, expectedToken = null, trackMeta = null) {
    const q = (query || '').trim();
    const st = document.getElementById('lrcStatus');
    const listEl = document.getElementById('lrcResults');
    const reqToken = expectedToken !== null ? expectedToken : (++lyricState.requestToken);
    if (!q && !(trackMeta && trackMeta.title)) {
      if (st) st.textContent = 'Nhập tên bài hát hoặc ca sĩ để tìm lyric.';
      return;
    }

    if (wcActiveAbort) { try { wcActiveAbort.abort(); } catch (_) {} }
    const ctrl = new AbortController();
    wcActiveAbort = ctrl;

    // Build structured { title, artist, album, duration } metadata just like wallpaper-cin
    let meta;
    if (trackMeta && trackMeta.title) {
      meta = {
        title: String(trackMeta.title || '').trim(),
        artist: String(trackMeta.artist || '').trim(),
        album: String(trackMeta.album || '').trim(),
        duration: Number(trackMeta.duration) || (weMedia.active ? weMedia.duration : 0) || (audioEl && Number.isFinite(audioEl.duration) ? audioEl.duration : 0) || 0
      };
    } else {
      const m = q.match(/^(.+?)\s+[-–—]\s+(.+)$/);
      meta = m
        ? { title: m[2].trim(), artist: m[1].trim(), album: '', duration: (weMedia.active ? weMedia.duration : 0) || 0 }
        : { title: q, artist: '', album: '', duration: (weMedia.active ? weMedia.duration : 0) || 0 };
    }

    const cacheKey = `${meta.artist}|${meta.title}`;
    const normKey = wcNormTrackKey(meta.artist, meta.title);

    // Instant cache hit on automatic track switch (like wallpaper-cin LC)
    if (autoPickFirst && meta.title) {
      const hit = wcLyricCache.get(cacheKey) || wcLyricCache.get(normKey);
      if (hit && hit.lrc && WC_LRC_TS_RE.test(hit.lrc)) {
        const parsed = parseEnhancedLrc(hit.lrc);
        if (parsed.length >= 2) {
          if (hit.dur > 0 && weMedia.active && weMedia.duration <= 0) weMedia.fallbackDuration = Number(hit.dur) || 0;
          const srcTag = String(hit.src || 'lrclib').toUpperCase();
          const syncTag = /<\d+:\d+/.test(hit.lrc) ? 'WORD-SYNC' : 'LINE-SYNC';
          loadLrcText(hit.lrc, `${srcTag} (${syncTag} · Saved): ${hit.artist || meta.artist} — ${hit.title || meta.title}`, 'lrclib');
          renderLyricCandidateButtons(listEl, [{ ...hit, title: hit.title || meta.title, artist: hit.artist || meta.artist }], cacheKey, normKey);
          return;
        }
      }
    }

    const providers = hasDirectMultiProviderNet() ? ['lrclib', 'netease', 'kugou'] : ['lrclib'];
    if (st) st.textContent = `Đang tìm "${q || meta.title}" (${providers.map(p => p.toUpperCase()).join(' + ')})...`;
    if (listEl) listEl.innerHTML = '';

    // Brief duration wait on Wallpaper Engine SMTC track change (up to 650ms, wakes immediately once duration > 10)
    if (autoPickFirst && weMedia.active && !(meta.duration > 10)) {
      const until = performance.now() + 650;
      while (!(weMedia.duration > 10) && performance.now() < until) {
        try { await wcWaitMs(100, ctrl.signal); } catch (_) { return; }
        if (reqToken !== lyricState.requestToken) return;
      }
      if (weMedia.duration > 10) meta.duration = weMedia.duration;
    }
    if (reqToken !== lyricState.requestToken) return;

    const allRaw = [];
    let chosen = null;

    const commitBest = (cands, final) => {
      const synced = cands.filter(c => c.lrc && WC_LRC_TS_RE.test(c.lrc));
      if (!synced.length) return false;
      let picked = null;
      for (const c of synced) {
        const lines = parseEnhancedLrc(c.lrc);
        if (lines.length >= 3) { picked = { c, lines }; break; }
        if (!picked && lines.length >= 1) picked = { c, lines };
      }
      if (!picked) return false;
      const better = !chosen
        || (picked.c.word && !chosen.c.word && picked.c.rank >= chosen.c.rank - 0.6)
        || (picked.c.rank > chosen.c.rank + 0.75);
      if (!better) return false;
      chosen = picked;
      if (autoPickFirst) {
        const c = picked.c;
        if (c.dur > 0 && weMedia.active && weMedia.duration <= 0) weMedia.fallbackDuration = Number(c.dur) || 0;
        const srcTag = String(c.src || 'lrclib').toUpperCase();
        const syncTag = c.word ? 'WORD-SYNC' : 'LINE-SYNC';
        loadLrcText(c.lrc, `${srcTag} (${syncTag}): ${c.artist || meta.artist} — ${c.title || meta.title}`, 'lrclib');
        if (final) {
          wcLyricCache.put(cacheKey, c);
          if (normKey !== cacheKey) wcLyricCache.put(normKey, c);
          showToast(`Đã nạp lyric ${srcTag}: ${c.title || meta.title}`);
        }
      }
      return true;
    };

    const runPass = async (broad) => {
      let errCount = 0, doneCount = 0, graceTimer = null;
      const passCtrl = new AbortController();
      const onExt = () => passCtrl.abort();
      ctrl.signal.addEventListener('abort', onExt, { once: true });
      try {
        await new Promise((resolve) => {
          const finish = () => { if (graceTimer) { clearTimeout(graceTimer); graceTimer = null; } resolve(); };
          for (const name of providers) {
            const pCtrl = new AbortController();
            const onPassAbort = () => pCtrl.abort();
            passCtrl.signal.addEventListener('abort', onPassAbort, { once: true });
            const capTimer = setTimeout(() => pCtrl.abort(), broad ? 8000 : 9500);
            Promise.resolve().then(() => WC_PROVIDERS[name](meta, { signal: pCtrl.signal, broad, allowPlain: !autoPickFirst }))
              .then((arr) => {
                if (reqToken !== lyricState.requestToken) return;
                if (Array.isArray(arr) && arr.length) {
                  allRaw.push(...arr.slice(0, 60));
                  const ranked = rankLyricCandidates(allRaw, meta.title, meta.artist, meta.duration, autoPickFirst);
                  if (ranked.length && commitBest(ranked, false) && autoPickFirst) {
                    const fastStop = chosen && chosen.c.word && chosen.c.rank >= 4.8;
                    if (!graceTimer && doneCount + 1 < providers.length) {
                      graceTimer = setTimeout(() => { passCtrl.abort(); finish(); }, fastStop ? 900 : 2600);
                    }
                  }
                }
              })
              .catch((err) => {
                if (reqToken !== lyricState.requestToken) return;
                if (err !== 'abort') errCount++;
              })
              .finally(() => {
                clearTimeout(capTimer);
                passCtrl.signal.removeEventListener('abort', onPassAbort);
                doneCount++;
                if (doneCount >= providers.length) finish();
              });
          }
        });
      } finally {
        ctrl.signal.removeEventListener('abort', onExt);
      }
      return { errCount, allErrored: errCount >= providers.length };
    };

    try {
      // Pass 1: primary structured queries across active providers
      const p1 = await runPass(false);
      if (reqToken !== lyricState.requestToken) return;

      // Pass 2: broad accent-folded / title-only / split fallback (or retry on transient network error)
      if (!chosen && (autoPickFirst || !allRaw.length)) {
        if (p1.allErrored) {
          try { await wcWaitMs(1000, ctrl.signal); } catch (_) { return; }
        }
        if (reqToken !== lyricState.requestToken) return;
        const p2 = await runPass(!p1.allErrored);
        if (reqToken !== lyricState.requestToken) return;
        if (!chosen && p1.allErrored && !p2.allErrored) {
          await runPass(true);
          if (reqToken !== lyricState.requestToken) return;
        }
      }

      const finalStrict = rankLyricCandidates(allRaw, meta.title, meta.artist, meta.duration, true);
      const finalLoose = rankLyricCandidates(allRaw, meta.title, meta.artist, meta.duration, false);
      const displayList = finalStrict.length ? finalStrict : finalLoose;

      if (chosen) {
        commitBest(finalStrict.length ? finalStrict : finalLoose, true);
      } else if (autoPickFirst && finalStrict.length) {
        commitBest(finalStrict, true);
      }

      renderLyricCandidateButtons(listEl, displayList, cacheKey, normKey);

      if (!displayList.length) {
        if (st) st.textContent = `Chưa tìm thấy lyric cho "${q || meta.title}". Bạn có thể dán hoặc nạp file .LRC bên dưới.`;
      } else if (!autoPickFirst && st) {
        st.textContent = `Tìm thấy ${displayList.length} kết quả (${providers.map(p => p.toUpperCase()).join('/')}). Bấm chọn để nạp:`;
      } else if (autoPickFirst && !chosen && st) {
        st.textContent = `Không có bản khớp tự động cho "${q || meta.title}" — chọn thủ công bên dưới hoặc nạp file .LRC:`;
      }
    } catch (err) {
      if (reqToken !== lyricState.requestToken) return;
      if (st) st.textContent = 'Không kết nối được nguồn lyric (offline/chặn mạng). Dùng trình dán hoặc nạp file .LRC bên dưới.';
      console.warn('Lyric API fetch error:', err);
    }
  }

  // Offscreen high-DPI Canvas for Full-Frame Zero-Shadow Editorial PV Typography (WebGL Z-Depth!)
  const lyricCanvas = document.createElement('canvas');
  lyricCanvas.width = 1600;
  lyricCanvas.height = 900;
  const lyricCtx = lyricCanvas.getContext('2d');
  // Reusable offscreen scratch buffers for genuine blocky mosaic censor pixelation & horizontal glitch slicing
  const wordFxCanvas = document.createElement('canvas');
  wordFxCanvas.width = 900;
  wordFxCanvas.height = 300;
  const wordFxCtx = wordFxCanvas.getContext('2d');
  const wordPixCanvas = document.createElement('canvas');
  wordPixCanvas.width = 240;
  wordPixCanvas.height = 96;
  const wordPixCtx = wordPixCanvas.getContext('2d');

  function drawSparkleStar(ctx, cx, cy, r, alpha, color) {
    if (alpha <= 0.01 || r <= 0.5) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx + r * 0.14, cy - r * 0.14, cx + r, cy);
    ctx.quadraticCurveTo(cx + r * 0.14, cy + r * 0.14, cx, cy + r);
    ctx.quadraticCurveTo(cx - r * 0.14, cy + r * 0.14, cx - r, cy);
    ctx.quadraticCurveTo(cx - r * 0.14, cy - r * 0.14, cx, cy - r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawWordMosaicCensor(dstCtx, txt, fontStr, ww, fontSize, isNight, pixelMix, nowSec, wordIdx, strokeColor, fillBuilder) {
    const padX = Math.ceil(fontSize * 0.24);
    const padY = Math.ceil(fontSize * 0.28);
    const boxW = Math.min(wordFxCanvas.width, Math.max(32, Math.ceil(ww + padX * 2)));
    const boxH = Math.min(wordFxCanvas.height, Math.max(32, Math.ceil(fontSize * 1.48 + padY)));

    wordFxCtx.clearRect(0, 0, boxW, boxH);
    wordFxCtx.save();
    wordFxCtx.font = fontStr;
    wordFxCtx.textBaseline = 'middle';
    wordFxCtx.textAlign = 'left';
    wordFxCtx.shadowColor = 'transparent';
    wordFxCtx.shadowBlur = 0;

    if (strokeColor) {
      wordFxCtx.lineJoin = 'round';
      wordFxCtx.lineWidth = Math.max(5, fontSize * 0.068);
      wordFxCtx.strokeStyle = strokeColor;
      wordFxCtx.strokeText(txt, padX, boxH * 0.5);
    }
    wordFxCtx.fillStyle = fillBuilder(wordFxCtx, boxH * 0.5);
    wordFxCtx.fillText(txt, padX, boxH * 0.5);
    wordFxCtx.restore();

    // Progressive mosaic block size: ramps from subtle pixel grain into chunky blurred TV censor tiles
    const blockPx = Math.max(5, Math.round(fontSize * (0.058 + pixelMix * 0.118)));
    const mw = Math.min(wordPixCanvas.width, Math.max(5, Math.round(boxW / blockPx)));
    const mh = Math.min(wordPixCanvas.height, Math.max(4, Math.round(boxH / blockPx)));

    // Subtle animated sub-pixel mosaic shimmer so the censor mask feels live & broadcast-authentic
    const tickStep = Math.floor(nowSec * 12 + wordIdx * 3);
    const jitX = ((tickStep % 3) - 1) * 0.35 * pixelMix;
    const jitY = (((tickStep >> 1) % 3) - 1) * 0.25 * pixelMix;

    wordPixCtx.clearRect(0, 0, mw, mh);
    wordPixCtx.imageSmoothingEnabled = true;
    wordPixCtx.imageSmoothingQuality = 'medium';
    wordPixCtx.drawImage(wordFxCanvas, 0, 0, boxW, boxH, jitX, jitY, mw, mh);

    // During ramp-up, briefly crossfade sharp word under the pixel mosaic; once locked (>=0.72), 100% censored mosaic!
    if (pixelMix < 0.72) {
      dstCtx.save();
      dstCtx.globalAlpha *= (1.0 - pixelMix / 0.72) * 0.55;
      dstCtx.drawImage(wordFxCanvas, 0, 0, boxW, boxH, -padX, -boxH * 0.5, boxW, boxH);
      dstCtx.restore();
    }

    // Draw pixelated mosaic back crisp-blocky (stays opaque until the line finishes!)
    dstCtx.save();
    dstCtx.imageSmoothingEnabled = false;
    dstCtx.drawImage(wordPixCanvas, 0, 0, mw, mh, -padX, -boxH * 0.5, boxW, boxH);

    // Frosted translucent censor tile haze + subtle magenta/cyan broadcast seam over the pixelated word
    if (pixelMix > 0.25) {
      const mAlpha = (pixelMix - 0.25) / 0.75;
      const cellW = boxW / mw;
      const cellH = boxH / mh;
      const innerY = -fontSize * 0.44;
      const innerH = fontSize * 0.88;
      // Frosted dark-lilac censor wash keeping letters blurred & unreadable while visually stylish
      dstCtx.fillStyle = isNight
        ? `rgba(18, 22, 48, ${(0.28 * mAlpha).toFixed(3)})`
        : `rgba(38, 16, 54, ${(0.26 * mAlpha).toFixed(3)})`;
      dstCtx.fillRect(-4, innerY, ww + 8, innerH);

      // Subtle crisp mosaic grid highlights + shimmering censor tiles
      for (let gx = 0; gx < mw; gx++) {
        for (let gy = 0; gy < mh; gy++) {
          const rx = -padX + gx * cellW;
          const ry = -boxH * 0.5 + gy * cellH;
          if (rx + cellW < 0 || rx > ww || ry + cellH < innerY || ry > innerY + innerH) continue;
          const h = Math.abs(Math.sin((gx * 12.9898 + gy * 78.233 + tickStep * 1.7) * 43758.5453)) % 1;
          if (h > 0.78) {
            dstCtx.fillStyle = h > 0.90
              ? `rgba(244, 114, 182, ${(0.22 * mAlpha).toFixed(3)})`
              : `rgba(224, 242, 254, ${(0.18 * mAlpha).toFixed(3)})`;
            dstCtx.fillRect(rx, ry, cellW, cellH);
          }
        }
      }

      // Minimal editorial censor corner brackets framing the mosaic block
      const bLen = Math.max(8, fontSize * 0.12);
      dstCtx.strokeStyle = `rgba(244, 114, 182, ${(0.58 * mAlpha).toFixed(3)})`;
      dstCtx.lineWidth = Math.max(2, fontSize * 0.022);
      dstCtx.beginPath();
      dstCtx.moveTo(-6, innerY + bLen); dstCtx.lineTo(-6, innerY); dstCtx.lineTo(-6 + bLen, innerY);
      dstCtx.moveTo(ww + 6 - bLen, innerY + innerH); dstCtx.lineTo(ww + 6, innerY + innerH); dstCtx.lineTo(ww + 6, innerY + innerH - bLen);
      dstCtx.stroke();
    }
    dstCtx.restore();
  }

  function drawWordGlitchSlices(dstCtx, txt, fontStr, ww, fontSize, isNight, age, nowSec, wordIdx, strokeColor, fillBuilder) {
    const padX = Math.ceil(fontSize * 0.26);
    const padY = Math.ceil(fontSize * 0.24);
    const boxW = Math.min(wordFxCanvas.width, Math.max(32, Math.ceil(ww + padX * 2)));
    const boxH = Math.min(wordFxCanvas.height, Math.max(32, Math.ceil(fontSize * 1.44 + padY)));

    wordFxCtx.clearRect(0, 0, boxW, boxH);
    wordFxCtx.save();
    wordFxCtx.font = fontStr;
    wordFxCtx.textBaseline = 'middle';
    wordFxCtx.textAlign = 'left';
    if (strokeColor) {
      wordFxCtx.lineJoin = 'round';
      wordFxCtx.lineWidth = Math.max(5, fontSize * 0.068);
      wordFxCtx.strokeStyle = strokeColor;
      wordFxCtx.strokeText(txt, padX, boxH * 0.5);
    }
    wordFxCtx.fillStyle = fillBuilder(wordFxCtx, boxH * 0.5);
    wordFxCtx.fillText(txt, padX, boxH * 0.5);
    wordFxCtx.restore();

    const burst = Math.exp(-age * 7.5) + (((Math.floor(nowSec * 9 + wordIdx * 5) % 7) === 0) ? 0.55 : 0.10);
    const slices = 5;
    const sliceH = boxH / slices;

    // Subtle RGB chroma offset echo
    dstCtx.save();
    const rgbOff = (2.5 + burst * 7.5);
    dstCtx.globalAlpha *= 0.32;
    dstCtx.fillStyle = '#38bdf8';
    dstCtx.fillText(txt, -rgbOff, 0);
    dstCtx.fillStyle = '#f43f5e';
    dstCtx.fillText(txt, rgbOff, 0);
    dstCtx.restore();

    for (let s = 0; s < slices; s++) {
      const hash = Math.sin((s + 1) * 19.7 + Math.floor(nowSec * 18) * 3.1 + wordIdx * 7.3);
      const shiftX = (Math.abs(hash) > 0.35 ? hash * 14.0 * burst : 0);
      const sy = s * sliceH;
      dstCtx.drawImage(wordFxCanvas, 0, sy, boxW, sliceH, -padX + shiftX, -boxH * 0.5 + sy, boxW, sliceH);
    }
  }

  let lyricHasContent = false;
  let activeLyricDepthSlot = 0; // 0: all 3 overlap, 1: Rei+Cin overlap, 2: Cin only overlaps, 3: front (no char overlap)
  let activeBgLyricFx = 'normal';

  // Short chunks strictly use the background plane (slot 0) when lyricBehind is enabled;
  // all remaining chunks use their randomized depth slot (1, 2, or 3).
  function getChunkDepthSlot(chunk) {
    if (!cfg.lyricBehind) return 3;
    if (chunk && chunk.layout) {
      return chunk.layout.isShortBg ? 0 : chunk.layout.slot;
    }
    return isShortBackgroundChunk(chunk) ? 0 : 3;
  }

  function computeVisibleCanvasSpan(W, H, planeScale) {
    const fishK = (cfg.filtersMaster ? cfg.fxFisheye : 0) * 0.55;
    const maxR2 = 0.25 * (ASPECT * ASPECT + 1.0);
    const fishZoom = fishK > 0.0001 ? (1.0 / (1.0 + fishK * maxR2)) : 1.0;
    const midVertR2 = (0.28 * ASPECT) * (0.28 * ASPECT) + 0.25;
    const midHorizR2 = 0.25 * ASPECT * ASPECT;
    const fishVertSpan = fishK > 0.0001 ? Math.min(1.0, fishZoom * (1.0 + fishK * midVertR2)) : 1.0;
    const fishHorizSpan = fishK > 0.0001 ? Math.min(1.0, fishZoom * (1.0 + fishK * midHorizR2)) : 1.0;
    const safeScale = Math.max(1.0, planeScale || 1.0);
    return {
      visibleW: (W * fishHorizSpan) / safeScale,
      visibleH: (H * fishVertSpan) / safeScale
    };
  }

  function renderLyricTextureCanvas(tSec, nowSec, bgScale = 1.115, preResolved = null) {
    const W = lyricCanvas.width;
    const H = lyricCanvas.height;
    lyricCtx.clearRect(0, 0, W, H);
    lyricHasContent = false;
    activeBgLyricFx = 'normal';

    const vpEl = document.getElementById('viewport');
    const frame = preResolved !== null ? preResolved : resolveActiveLyricFrame(tSec, nowSec);
    const mvType=cfg.mvMode&&cfg.filtersMaster&&!prefersReducedMotion&&!hasCustomAudio&&
      !(weMedia.active&&!audioState.playing)&&frame&&!frame.isIdleDemo&&lyricState.scoreId===activeBuiltinTrackId
      ?mvFrame(activeBuiltinTrackId,tSec):null;

    if (!frame) {
      if (vpEl) {
        vpEl.dataset.lyricSlot = 'none';
        vpEl.dataset.lyricMode = (!cfg.showLyrics || lyricState.chunks.length === 0) ? 'off' : 'idle';
        vpEl.dataset.lyricLayerRole = 'none';
        vpEl.dataset.lyricText = '';
        vpEl.dataset.lyricSource = lyricState.source;
        vpEl.dataset.lyricSyncMode = lyricState.syncMode;
      }
      return false;
    }

    const { chunk, adjT, isIdleDemo, layout, slot, isShortBgMode, isWhisper, whisperSide, exitP, chunkAlpha: rawChunkAlpha } = frame;
    activeLyricDepthSlot = slot;
    const words = chunk.words;
    const holdLyricFade = holdState.active
      ? (slot > 0 ? Math.max(0, 1 - holdState.progress * 1.15) : Math.max(0.16, 1 - holdState.progress * 0.80))
      : (activeHubId ? Math.max(0.28, 1 - holdState.progress * 0.68) : 1.0);
    const chunkAlpha = rawChunkAlpha * holdLyricFade;
    if (chunkAlpha < 0.01) return false;

    const isNight = cfg.nightTheme;
    const activePhase = (typeof liveAtmosTarget !== 'undefined' && liveAtmosTarget && liveAtmosTarget.phase)
      ? liveAtmosTarget.phase
      : (isNight ? 'night' : 'day');
    const bassBeat = audioState.kickHit * 0.65 + audioState.bassEnv * 0.25;
    const vocalLift = Math.min(1.0, (audioState.vocalEnv || 0) * cfg.audio);
    const bpmBeatPulse = (typeof bpmState !== 'undefined' && bpmState) ? Math.min(1.0, bpmState.beatPulse || 0) : 0;

    // Helper for clean manual letter-spacing on breathy whispers & editorial impact tracking
    const measureSpacedWidth = (ctx, textStr, extraTrackPx) => {
      if (!extraTrackPx || Math.abs(extraTrackPx) < 0.2 || textStr.length <= 1) {
        return ctx.measureText(textStr).width;
      }
      return ctx.measureText(textStr).width + extraTrackPx * (textStr.length - 1);
    };
    const drawSpacedText = (ctx, textStr, x0, y0, extraTrackPx, mode = 'fill') => {
      if (!extraTrackPx || Math.abs(extraTrackPx) < 0.2 || textStr.length <= 1) {
        if (mode === 'stroke') ctx.strokeText(textStr, x0, y0);
        else ctx.fillText(textStr, x0, y0);
        return;
      }
      let cx = x0;
      for (let ci = 0; ci < textStr.length; ci++) {
        const ch = textStr[ci];
        if (mode === 'stroke') ctx.strokeText(ch, cx, y0);
        else ctx.fillText(ch, cx, y0);
        cx += ctx.measureText(ch).width + extraTrackPx;
      }
    };

    if (vpEl) {
      vpEl.dataset.lyricSlot = String(activeLyricDepthSlot);
      vpEl.dataset.lyricMode = isWhisper ? ('whisper-' + (whisperSide || 'left')) : (isShortBgMode ? 'bg-short-stretch' : ('random-' + (layout.zoneId || 'front')));
      vpEl.dataset.lyricLayerRole = isWhisper ? 'whisper' : (isShortBgMode ? 'bg-impact' : 'lead');
      vpEl.dataset.lyricText = chunk.text || '';
      vpEl.dataset.lyricSource = lyricState.source;
      vpEl.dataset.lyricSyncMode = chunk.syncMode || lyricState.syncMode;
    }

    lyricCtx.save();
    // STRICTLY ZERO SHADOWS
    lyricCtx.shadowColor = 'transparent';
    lyricCtx.shadowBlur = 0;
    lyricCtx.shadowOffsetX = 0;
    lyricCtx.shadowOffsetY = 0;
    lyricCtx.textBaseline = 'middle';
    lyricCtx.textAlign = 'left';

    const chunkDur = Math.max(0.25, chunk.end - chunk.start);
    const chunkProg = Math.max(0, Math.min(1, (adjT - chunk.start) / chunkDur));
    const chunkAge = Math.max(0, adjT - chunk.start);

    if (isShortBgMode) {
      // =====================================================================
      // BACKGROUND PLANE (SLOT 0) — SHORT TEXT ONLY:
      // Full-frame stretched editorial impact typography harmonized with room light
      // =====================================================================
      const baseFontSize = 200;
      lyricCtx.font = `900 ${baseFontSize}px "Be Vietnam Pro", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;

      const refM = lyricCtx.measureText('HMWX06');
      const capAsc = refM.actualBoundingBoxAscent || baseFontSize * 0.36;
      const capDesc = refM.actualBoundingBoxDescent || baseFontSize * 0.36;
      const inkH = Math.max(baseFontSize * 0.50, capAsc + capDesc);
      const inkCenterOffsetY = (capAsc - capDesc) * 0.5;

      // Cinematic entry slam & subtle tracking breath
      const entryP = Math.min(1, chunkAge / 0.24);
      const entryEase = 1 - Math.pow(1 - entryP, 4);
      const slamStretchY = 1.0 + (1 - entryEase) * 0.16;
      const exitExpandX = 1.0 + (1 - exitP) * 0.08;
      const trackBreath = 1.0 + (1 - entryEase) * 0.06;

      const spaceW = chunk.isCjk ? (baseFontSize * 0.025) : (baseFontSize * 0.16 * trackBreath);
      const widths = words.map(w => lyricCtx.measureText(w.text.toUpperCase()).width);
      const totalW = Math.max(1, widths.reduce((a, b) => a + b, 0) + spaceW * Math.max(0, words.length - 1));

      const { visibleW, visibleH } = computeVisibleCanvasSpan(W, H, bgScale);
      const fullFrameH = H / Math.max(1.0, bgScale);
      const activeSoloChar = (typeof soloState !== 'undefined' && soloState && soloState.displayChar) ? soloState.displayChar : null;
      const soloBgPlace = resolveSoloLyricPlacement(activeSoloChar, layout, 0, true, false, chunk.idx || 0);

      const scaleMod = Math.max(0.75, Math.min(1.15, cfg.lyricScale));
      const targetInkH = fullFrameH * (soloBgPlace ? soloBgPlace.heightFrac : 0.995) * scaleMod;
      const scaleY = targetInkH / inkH;

      const widthFillRatio = soloBgPlace ? soloBgPlace.maxW : (totalW < visibleW * 0.52 ? 0.88 : 0.96);
      const targetW = visibleW * widthFillRatio;
      let scaleX = targetW / totalW;
      const maxScaleX = scaleY * (soloBgPlace ? 0.58 : 0.42);
      if (scaleX > maxScaleX) scaleX = maxScaleX;

      const beatPulseY = 1.0 + bassBeat * 0.024 + bpmBeatPulse * 0.012;
      const exitLift = -(1 - exitP) * 18;
      const sweepCenter = -totalW * 0.65 + (chunkProg * 1.45 + Math.sin(nowSec * 0.9) * 0.12) * totalW * 1.3;

      const bgAnchorX = soloBgPlace ? (W * 0.5 + (soloBgPlace.cx - 0.5) * visibleW) : (W * 0.5);
      const bgAnchorY = soloBgPlace ? (H * 0.5 + (soloBgPlace.cy - 0.5) * visibleH) : (H * 0.5);
      lyricCtx.translate(bgAnchorX, bgAnchorY + exitLift);
      lyricCtx.scale(scaleX * exitExpandX, scaleY * slamStretchY * beatPulseY);

      let curX = -totalW * 0.5;
      const bgFontStr = `900 ${baseFontSize}px "Be Vietnam Pro", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
      const activeSpecials = new Set();
      for (let i = 0; i < words.length; i++) {
        const w = words[i];
        const txt = w.text.toUpperCase();
        const ww = widths[i];

        if (adjT < w.start - 0.02) {
          curX += ww + spaceW;
          continue;
        }

        const age = Math.max(0, adjT - w.start);
        const kin = computeWordKineticState(adjT, w.start, w.end, exitP, {
          isWhisper: false,
          isBgImpact: true,
          wordIdx: i,
          wordCount: words.length,
          reducedMotion: prefersReducedMotion
        });
        const inP = Math.min(1, age / 0.14);
        const easeOut = 1 - Math.pow(1 - inP, 3);
        const isCurrent = adjT < w.end;
        const fxType = classifySpecialWordEffect(w.text);
        if (fxType !== 'normal') activeSpecials.add(fxType);
        const censorState = fxType === 'censor' ? computeCensorMosaicState(age) : null;
        const pal = resolveLyricPalette(activePhase, isNight, fxType);

        const slideY = ((1 - easeOut) * 34) / Math.max(1, scaleY);
        const impactVib = fxType === 'impact' && age < 0.24 ? Math.sin(age * 88) * (1 - age / 0.24) * 5.5 : 0;
        const wordAlpha = censorState
          ? chunkAlpha * Math.min(1, inP * 1.6) * 0.98
          : chunkAlpha * kin.exitAlpha * Math.min(1, inP * 1.45) * (isCurrent ? 0.96 : (0.76 + kin.glowDecay * 0.16));

        lyricCtx.save();
        lyricCtx.globalAlpha = wordAlpha;
        lyricCtx.translate(curX + impactVib, slideY + inkCenterOffsetY);
        if (inP < 1.0 && !prefersReducedMotion) {
          const skewSnap = (1 - easeOut) * ((i % 2 === 0 ? -1 : 1) * 0.14);
          lyricCtx.transform(1, 0, skewSnap, 1, 0, 0);
        }

        if(!isIdleDemo && cfg.filtersMaster && !prefersReducedMotion)
          drawWordAccent(lyricCtx,w,adjT,ww,inkH,cfg.wordAccent,IS_SOFTWARE_GL);
        kineticType(lyricCtx,w,adjT,ww,inkH,cfg.wordAccent,mvType,IS_SOFTWARE_GL,txt);
        if (!isIdleDemo && !censorState && cfg.filtersMaster && cfg.particles && !prefersReducedMotion)
          lyricDust(lyricCtx,txt,ww,inkH,chunk,adjT,mvType?.color || pal.mid,cfg.wordAccent);
        const makeBgFill = (ctx, midY = 0) => {
          const g = ctx.createLinearGradient(0, midY - inkH * 0.55, 0, midY + inkH * 0.55);
          if (isCurrent || fxType !== 'normal') {
            g.addColorStop(0, pal.top);
            g.addColorStop(0.32, '#ffffff');
            g.addColorStop(0.68, pal.mid);
            g.addColorStop(1, pal.bot);
          } else {
            g.addColorStop(0, pal.restTop);
            g.addColorStop(0.5, 'rgba(255, 255, 255, 0.94)');
            g.addColorStop(1, pal.restBot);
          }
          return g;
        };

        if (censorState && censorState.isCensoring) {
          drawWordMosaicCensor(lyricCtx, txt, bgFontStr, ww, baseFontSize, isNight, censorState.pixelMix, nowSec, i, null, makeBgFill);
        } else if (fxType === 'glitch') {
          drawWordGlitchSlices(lyricCtx, txt, bgFontStr, ww, baseFontSize, isNight, age, nowSec, i, null, makeBgFill);
        } else {
          // Restrained editorial hairline outline echo converging on slam arrival
          if (kin.echoAlpha > 0.01 && !prefersReducedMotion) {
            lyricCtx.save();
            lyricCtx.globalAlpha = wordAlpha * kin.echoAlpha * 0.72;
            lyricCtx.lineWidth = 2.6;
            lyricCtx.strokeStyle = pal.echoStroke;
            lyricCtx.strokeText(txt, kin.echoPx * 0.6, -kin.echoPx / Math.max(1, scaleY));
            lyricCtx.restore();
          }
          if (fxType === 'ghost') {
            lyricCtx.save();
            lyricCtx.globalAlpha = wordAlpha * 0.30;
            lyricCtx.fillStyle = pal.mid;
            lyricCtx.fillText(txt, Math.sin(nowSec * 2.5 + i) * 6, -4 / Math.max(1, scaleY));
            lyricCtx.restore();
          }
          lyricCtx.fillStyle = makeBgFill(lyricCtx, 0);
          lyricCtx.fillText(txt, 0, 0);

          if (age < 0.09) {
            lyricCtx.save();
            lyricCtx.globalAlpha = wordAlpha * (1 - age / 0.09) * 0.48;
            lyricCtx.fillStyle = '#ffffff';
            lyricCtx.fillText(txt, 0, 0);
            lyricCtx.restore();
          }
        }

        // Subtle luminous film-projection sheen sweep over the tall vertical letters
        if (!(censorState && censorState.pixelMix > 0.5)) {
          const sheenW = Math.max(ww * 0.45, totalW * 0.24);
          const localSweep = sweepCenter - curX;
          if (localSweep > -sheenW && localSweep < ww + sheenW) {
            const gSheen = lyricCtx.createLinearGradient(localSweep - sheenW, -inkH * 0.45, localSweep + sheenW, inkH * 0.45);
            gSheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
            gSheen.addColorStop(0.5, pal.sheen);
            gSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
            lyricCtx.fillStyle = gSheen;
            lyricCtx.fillText(txt, 0, 0);
          }
        }

        if (isCurrent && !censorState && fxType !== 'glitch')
          paintWordTrail(lyricCtx,w,adjT,ww,inkH,vocalLift,true);

        // Occult arcane star glint on towering background magic words
        if (fxType === 'occult') {
          lyricCtx.save();
          const invY = scaleX / Math.max(0.1, scaleY);
          const tw1 = 0.45 + 0.55 * Math.sin(nowSec * 5.2 + i * 2.1);
          const tw2 = 0.45 + 0.55 * Math.cos(nowSec * 4.4 + i * 1.3);
          lyricCtx.translate(ww * 0.14, -inkH * 0.34);
          lyricCtx.scale(1, invY);
          drawSparkleStar(lyricCtx, 0, 0, 24 * tw1, 0.80 * tw1, '#ffffff');
          lyricCtx.restore();

          lyricCtx.save();
          const invY2 = scaleX / Math.max(0.1, scaleY);
          lyricCtx.translate(ww * 0.86, inkH * 0.28);
          lyricCtx.scale(1, invY2);
          drawSparkleStar(lyricCtx, 0, 0, 18 * tw2, 0.72 * tw2, pal.top);
          lyricCtx.restore();
        }

        lyricCtx.restore();
        curX += ww + spaceW;
      }
      activeBgLyricFx = activeSpecials.has('occult') ? 'occult'
        : (activeSpecials.has('censor') ? 'censor'
        : (activeSpecials.has('glitch') ? 'glitch'
        : (activeSpecials.has('impact') ? 'impact'
        : (activeSpecials.has('ghost') ? 'ghost' : 'normal'))));
      if (vpEl) {
        vpEl.dataset.lyricSpecialEffects = Array.from(activeSpecials).join(',') || 'normal';
      }
    } else {
      // =====================================================================
      // REMAINING CHUNKS (SLOTS 1 / 2 / 3) — KINETIC EDITORIAL TYPOGRAPHY:
      // Liquid karaoke sweep, ghost preview for upcoming words, outline echo & breathy whispers
      // =====================================================================
      const activeSoloChar = (typeof soloState !== 'undefined' && soloState && soloState.displayChar) ? soloState.displayChar : null;
      const soloPlace = resolveSoloLyricPlacement(activeSoloChar, layout, activeLyricDepthSlot, false, isWhisper, chunk.idx || 0);
      const planeScale = activeLyricDepthSlot === 1 ? 1.11 : (activeLyricDepthSlot === 2 ? 1.13 : 1.02);
      const { visibleW, visibleH } = computeVisibleCanvasSpan(W, H, planeScale);
      const safeMinX = W * 0.5 - visibleW * 0.46;
      const safeMaxX = W * 0.5 + visibleW * 0.46;
      const safeMinY = H * 0.5 - visibleH * 0.44;
      const safeMaxY = H * 0.5 + visibleH * 0.38;

      const soloSizeMult = soloPlace ? (soloPlace.sizeScale || 0.82) : 1.0;
      const baseSize = isWhisper
        ? (82 * cfg.lyricScale * soloSizeMult)
        : ((activeLyricDepthSlot === 3 ? 110 : 132) * (layout.sizeMult || 1.0) * cfg.lyricScale * soloSizeMult);
      const fontSize = isWhisper ? Math.max(36, Math.min(108, baseSize)) : Math.max(44, Math.min(184, baseSize));
      const wordFontStr = isWhisper
        ? `italic 500 ${fontSize}px "Be Vietnam Pro", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`
        : `900 ${fontSize}px "Be Vietnam Pro", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
      lyricCtx.font = wordFontStr;

      const effWhisperSide = soloPlace ? 'left' : whisperSide;
      const whisperDrift = isWhisper
        ? computeWhisperTypographyDrift(chunkProg, nowSec, audioState.stereoPan || 0, effWhisperSide, prefersReducedMotion)
        : { letterSpaceFactor: 0, driftX: 0, driftY: 0, tilt: 0 };
      const whisperTrackPx = isWhisper && !chunk.isCjk ? (fontSize * whisperDrift.letterSpaceFactor) : 0;

      const spaceW = chunk.isCjk ? (fontSize * 0.035) : (fontSize * (isWhisper ? 0.28 : 0.22));
      const chunkLen = (chunk.text || '').length;
      const effMaxW = soloPlace ? soloPlace.maxW : (isWhisper ? 0.56 : (layout.maxW || 0.72));
      const isNarrowZone = effMaxW <= 0.50;
      const useStacked = isWhisper
        ? (words.length >= 3 && chunkLen >= (soloPlace ? 14 : 18))
        : (words.length >= 2 && (layout.stacked || (isNarrowZone && chunkLen >= (soloPlace ? 10 : 13))));
      let lineGroups;
      if (useStacked) {
        const splitAt = Math.ceil(words.length / 2);
        lineGroups = [words.slice(0, splitAt), words.slice(splitAt)];
      } else {
        lineGroups = [words];
      }

      const fmtWord = (raw) => isWhisper ? raw : raw.toUpperCase();
      const lineData = lineGroups.map(grp => {
        const ws = grp.map(w => measureSpacedWidth(lyricCtx, fmtWord(w.text), whisperTrackPx));
        const tw = Math.max(1, ws.reduce((a, b) => a + b, 0) + spaceW * Math.max(0, grp.length - 1));
        return { grp, ws, tw };
      });

      const maxLineW = Math.max(...lineData.map(l => l.tw));
      const allowedW = visibleW * effMaxW;
      const scaleX = maxLineW > allowedW ? (allowedW / maxLineW) : 1.0;
      const scaleY = isWhisper ? 1.0 : (soloPlace ? Math.min(1.14, layout.stretchY || 1.0) : (layout.stretchY || 1.0));
      const lineH = fontSize * (isWhisper ? 1.48 : 1.08);
      const totalBlockH = lineData.length * lineH * scaleY;
      const totalBlockW = maxLineW * scaleX;

      const effAlign = soloPlace ? soloPlace.align : (isWhisper ? (whisperSide === 'right' ? 'right' : 'left') : layout.align);
      const baseLayoutX = soloPlace ? soloPlace.x : (isWhisper ? (whisperSide === 'right' ? 0.69 : 0.31) : (layout.x ?? 0.5));
      const baseLayoutY = soloPlace ? soloPlace.y : (isWhisper ? ((chunk.voiceIndex ?? chunk.idx ?? 0) % 4 < 2 ? 0.26 : 0.71) : (layout.y ?? 0.5));

      let anchorX = W * 0.5 + (baseLayoutX - 0.5) * visibleW + (isWhisper ? whisperDrift.driftX : 0);
      let anchorY = H * 0.5 + (baseLayoutY - 0.5) * visibleH + (isWhisper ? whisperDrift.driftY : 0);

      const halfW = totalBlockW * 0.5 + 18;
      const halfH = totalBlockH * 0.5 + 22;
      anchorX = Math.max(safeMinX + halfW, Math.min(safeMaxX - halfW, anchorX));
      anchorY = Math.max(safeMinY + halfH, Math.min(safeMaxY - halfH, anchorY));

      if (!soloPlace && !isIdleDemo) {
        anchorY = faceSafeY(anchorX,anchorY,halfW,halfH,W,H,safeMinY,safeMaxY,activeLyricDepthSlot);
      }
      const exitLift = -(1 - exitP) * (isWhisper ? 10 : 16);
      const exitScale = 1.0 + (1 - exitP) * (isWhisper ? 0.015 : 0.032);
      const beatScale = 1.0 + (bassBeat * (isWhisper ? 0.005 : 0.020) + bpmBeatPulse * (isWhisper ? 0.003 : 0.010));
      const driftY = (0.5 - chunkProg) * (isWhisper ? 12 : 8);

      lyricCtx.translate(anchorX, anchorY + exitLift + driftY);
      const effRot = soloPlace ? soloPlace.rot : layout.rot;
      if (effRot && !isWhisper) lyricCtx.rotate(effRot);
      else if (isWhisper) lyricCtx.rotate(whisperDrift.tilt);
      lyricCtx.scale(scaleX * beatScale * exitScale, scaleY * beatScale * exitScale);

      const startY = -((lineData.length - 1) * lineH) * 0.5;
      const activeSpecials = new Set();
      let globalWordIdx = 0;

      for (let li = 0; li < lineData.length; li++) {
        const { grp, ws, tw } = lineData[li];
        const lineY = startY + li * lineH;
        if(isWhisper){
          lyricCtx.save();
          lyricCtx.globalAlpha=chunkAlpha;
          drawBacking(lyricCtx,grp,adjT,0,lineY,allowedW/scaleX,fontSize,
            cfg.filtersMaster?cfg.wordAccent:0,prefersReducedMotion,audioState.stereoPan||0);
          lyricCtx.restore();
          continue;
        }
        let curX;
        if (effAlign === 'left') {
          curX = -maxLineW * 0.5;
        } else if (effAlign === 'right') {
          curX = maxLineW * 0.5 - tw;
        } else {
          curX = -tw * 0.5;
        }

        for (let i = 0; i < grp.length; i++) {
          const w = grp[i];
          const wIdx = globalWordIdx++;
          const txt = fmtWord(w.text);
          const ww = ws[i];

          const kin = computeWordKineticState(adjT, w.start, w.end, exitP, {
            isWhisper,
            isBgImpact: false,
            wordIdx: wIdx,
            wordCount: words.length,
            reducedMotion: prefersReducedMotion
          });

          // Upcoming words in a multi-word lead phrase show as refined, whisper-soft 20% ink preview
          if (kin.phase === 'upcoming') {
            if (!isWhisper && words.length >= 2 && kin.previewAlpha > 0.01) {
              const previewPal = resolveLyricPalette(activePhase, isNight, 'normal');
              lyricCtx.save();
              lyricCtx.globalAlpha = chunkAlpha * kin.previewAlpha * kin.exitAlpha;
              lyricCtx.translate(curX, lineY + 4);
              lyricCtx.lineJoin = 'round';
              lyricCtx.lineWidth = Math.max(3, fontSize * 0.045);
              lyricCtx.strokeStyle = previewPal.stroke;
              lyricCtx.strokeText(txt, 0, 0);
              lyricCtx.fillStyle = previewPal.restTop;
              lyricCtx.fillText(txt, 0, 0);
              lyricCtx.restore();
            }
            curX += ww + spaceW;
            continue;
          }

          const age = Math.max(0, adjT - w.start);
          const inP = Math.min(1, age / (isWhisper ? 0.24 : 0.14));
          const easeOut = 1 - Math.pow(1 - inP, 3);
          const isCurrent = kin.phase === 'active';
          const fxType = isWhisper ? 'normal' : classifySpecialWordEffect(w.text);
          if (fxType !== 'normal') activeSpecials.add(fxType);
          const censorState = fxType === 'censor' ? computeCensorMosaicState(age) : null;
          const pal = resolveLyricPalette(activePhase, isNight, fxType);

          const dirX = effAlign === 'left' ? (isWhisper ? -8 : -18) : (effAlign === 'right' ? (isWhisper ? 8 : 18) : ((wIdx % 2 === 0 ? -1 : 1) * 10));
          const slideX = (1 - easeOut) * dirX;
          const aliveFloatY = Math.sin(nowSec * (isWhisper ? 1.8 : 2.9) + wIdx * 1.15) * (isWhisper ? 2.8 : 1.8);
          const vocalBuoy = isCurrent && !isWhisper ? -(vocalLift * 3.6 + bassBeat * 3.4) : 0;
          const slideY = kin.risePx + vocalBuoy + aliveFloatY + kin.exitDriftY;
          const impactJitterX = fxType === 'impact' && age < 0.24 ? Math.sin(age * 92) * (1 - age / 0.24) * 6.5 : 0;
          const impactJitterY = fxType === 'impact' && age < 0.24 ? Math.cos(age * 74) * (1 - age / 0.24) * 3.8 : 0;

          const wordAlpha = censorState
            ? chunkAlpha * Math.min(1, inP * 1.65) * 0.98
            : (isWhisper
              ? chunkAlpha * kin.exitAlpha * Math.min(1, inP * 1.2) * (isCurrent ? 0.86 : (0.64 + kin.glowDecay * 0.16))
              : chunkAlpha * kin.exitAlpha * Math.min(1, inP * 1.45) * (isCurrent ? 1.0 : (0.86 + kin.glowDecay * 0.12)));

          lyricCtx.save();
          lyricCtx.globalAlpha = wordAlpha;
          lyricCtx.translate(curX + ww * 0.5 + slideX + impactJitterX, lineY + slideY + impactJitterY);

          const popScale = isWhisper
            ? (0.96 + 0.04 * easeOut) * (isCurrent ? 1.016 : 1.0)
            : (0.89 + 0.11 * easeOut) * kin.overshoot * (isCurrent ? (1.028 + vocalLift * 0.016) : (1.0 + kin.glowDecay * 0.018)) * (fxType === 'impact' && age < 0.16 ? 1.06 : 1.0);
          lyricCtx.scale(popScale, popScale);
          if (inP < 1.0 && !isWhisper && !prefersReducedMotion) {
            const skewX = (1 - easeOut) * (dirX >= 0 ? 0.18 : -0.18);
            lyricCtx.transform(1, 0, skewX, 1, 0, 0);
          }
          lyricCtx.translate(-ww * 0.5, 0);

          if(!isIdleDemo && cfg.filtersMaster && !prefersReducedMotion)
            drawWordAccent(lyricCtx,w,adjT,ww,fontSize,cfg.wordAccent,IS_SOFTWARE_GL,isWhisper);
          kineticType(lyricCtx,w,adjT,ww,fontSize,cfg.wordAccent,mvType,IS_SOFTWARE_GL,txt);
          if (!isIdleDemo && !censorState && cfg.filtersMaster && cfg.particles && !prefersReducedMotion)
            lyricDust(lyricCtx,txt,ww,fontSize,chunk,adjT,mvType?.color || pal.mid,cfg.wordAccent);
          const strokeColor = isWhisper ? pal.whisperStroke : pal.stroke;
          const makeWordFill = (ctx, midY = 0) => {
            if (isWhisper) {
              const gWh = ctx.createLinearGradient(0, midY - fontSize * 0.5, 0, midY + fontSize * 0.5);
              gWh.addColorStop(0, 'rgba(248, 250, 252, 0.94)');
              gWh.addColorStop(0.58, pal.whisperMid);
              gWh.addColorStop(1, pal.whisperBot);
              return gWh;
            }
            if (fxType !== 'normal') {
              const gFx = ctx.createLinearGradient(0, midY - fontSize * 0.5, 0, midY + fontSize * 0.5);
              gFx.addColorStop(0, pal.top);
              gFx.addColorStop(0.5, pal.mid);
              gFx.addColorStop(1, pal.bot);
              return gFx;
            }
            if (isCurrent) {
              // True liquid left-to-right karaoke fill sweep across the active word
              const sweepX = Math.max(1, ww) * kin.fillP;
              const feather = Math.max(12, ww * 0.14);
              const gSweep = ctx.createLinearGradient(0, 0, Math.max(2, ww), 0);
              const p0 = Math.max(0, Math.min(1, (sweepX - feather) / Math.max(1, ww)));
              const pMid = Math.max(0, Math.min(1, sweepX / Math.max(1, ww)));
              const p1 = Math.max(0, Math.min(1, (sweepX + feather) / Math.max(1, ww)));
              gSweep.addColorStop(0, pal.top);
              if (p0 > 0.01 && p0 < 0.99) gSweep.addColorStop(p0, '#ffffff');
              if (pMid > p0 && pMid < 0.99) gSweep.addColorStop(pMid, pal.mid);
              if (p1 > pMid && p1 < 0.99) gSweep.addColorStop(p1, pal.restTop);
              gSweep.addColorStop(1, pal.restBot);
              return gSweep;
            }
            const gRest = ctx.createLinearGradient(0, midY - fontSize * 0.5, 0, midY + fontSize * 0.5);
            gRest.addColorStop(0, pal.restTop);
            gRest.addColorStop(1, pal.restBot);
            return gRest;
          };

          if (censorState && censorState.isCensoring) {
            drawWordMosaicCensor(lyricCtx, txt, wordFontStr, ww, fontSize, isNight, censorState.pixelMix, nowSec, wIdx, strokeColor, makeWordFill);
          } else if (fxType === 'glitch') {
            drawWordGlitchSlices(lyricCtx, txt, wordFontStr, ww, fontSize, isNight, age, nowSec, wIdx, strokeColor, makeWordFill);
          } else {
            // Restrained editorial hairline outline-echo that converges cleanly into the solid word
            if (!isWhisper && kin.echoAlpha > 0.01 && !prefersReducedMotion) {
              lyricCtx.save();
              lyricCtx.globalAlpha = wordAlpha * kin.echoAlpha;
              lyricCtx.lineJoin = 'round';
              lyricCtx.lineWidth = Math.max(1.5, fontSize * 0.018);
              lyricCtx.strokeStyle = pal.echoStroke;
              lyricCtx.strokeText(txt, kin.echoPx * (dirX >= 0 ? 1 : -1), -kin.echoPx * 0.35);
              lyricCtx.restore();
            }

            // Ghost spectral double-exposure drift
            if (fxType === 'ghost') {
              lyricCtx.save();
              const drift = Math.sin(nowSec * 2.6 + wIdx) * 7.0;
              lyricCtx.globalAlpha = wordAlpha * 0.32;
              lyricCtx.fillStyle = pal.mid;
              lyricCtx.fillText(txt, drift - 5, -5 - Math.abs(drift) * 0.32);
              lyricCtx.restore();
            }

            // Crisp zero-shadow dark contrast stroke behind text
            lyricCtx.lineJoin = 'round';
            lyricCtx.lineWidth = isWhisper ? Math.max(2.2, fontSize * 0.034) : Math.max(4.8, fontSize * 0.066);
            lyricCtx.strokeStyle = strokeColor;
            drawSpacedText(lyricCtx, txt, 0, 0, whisperTrackPx, 'stroke');

            lyricCtx.fillStyle = makeWordFill(lyricCtx, 0);
            drawSpacedText(lyricCtx, txt, 0, 0, whisperTrackPx, 'fill');

            // Brief crisp white entry flash peak right as word pops in
            if (!isWhisper && age < 0.08) {
              lyricCtx.save();
              lyricCtx.globalAlpha = wordAlpha * (1 - age / 0.08) * 0.44;
              lyricCtx.fillStyle = '#ffffff';
              lyricCtx.fillText(txt, 0, 0);
              lyricCtx.restore();
            }

            // Impact diagonal kinetic speed-slash accent right on word slam
            if (fxType === 'impact' && age < 0.22) {
              const slashP = age / 0.22;
              lyricCtx.save();
              lyricCtx.globalAlpha = wordAlpha * (1 - slashP) * 0.65;
              lyricCtx.strokeStyle = '#ffffff';
              lyricCtx.lineWidth = Math.max(2.2, fontSize * 0.028);
              lyricCtx.beginPath();
              lyricCtx.moveTo(-12 + slashP * 22, fontSize * 0.34);
              lyricCtx.lineTo(ww + 14, -fontSize * 0.36);
              lyricCtx.stroke();
              lyricCtx.restore();
            }

            // Occult 4-point twinkling diamond star sparkles around magic/divine words
            if (fxType === 'occult') {
              const s1 = 0.5 + 0.5 * Math.sin(nowSec * 5.6 + wIdx * 1.7);
              const s2 = 0.5 + 0.5 * Math.cos(nowSec * 4.5 + wIdx * 2.3);
              drawSparkleStar(lyricCtx, 6, -fontSize * 0.36, fontSize * 0.13 * (0.6 + 0.4 * s1), 0.88 * s1, '#ffffff');
              drawSparkleStar(lyricCtx, ww - 4, fontSize * 0.30, fontSize * 0.10 * (0.6 + 0.4 * s2), 0.80 * s2, pal.mid);
            }
          }

          if (isCurrent && !isWhisper && !censorState && fxType !== 'glitch')
            paintWordTrail(lyricCtx,w,adjT,ww,fontSize,vocalLift,false);
          lyricCtx.restore();
          curX += ww + spaceW;
        }
      }
      if (vpEl) {
        vpEl.dataset.lyricSpecialEffects = Array.from(activeSpecials).join(',') || 'normal';
      }
    }

    lyricCtx.restore();
    lyricHasContent = true;
    return true;
  }

  let bgLyricDim = 0;
  const lyricCamState = {
    lastWordKey: '',
    targetX: 0,
    targetY: 0,
    targetZoom: 0,
    targetRoll: 0
  };

  function resolveActiveLyricFrame(tSec, nowSec) {
    if (!cfg.showLyrics || lyricState.chunks.length === 0) return null;

    let chunk = null;
    let adjT = tSec + (cfg.lyricOffsetMs / 1000);
    let isIdleDemo = false;
    let demoStep = 0;

    const allowSampleDemo = shouldRunSampleIdleDemo({
      lyricSource: lyricState.source,
      weMediaActive: weMedia.active,
      hasCustomAudio,
      isLocalPlaying: audioState.playing,
      localTime: audioEl.currentTime
    });

    if (allowSampleDemo) {
      const shortDemos = lyricState.chunks.filter(c => c.layout && c.layout.isShortBg);
      const longDemos  = lyricState.chunks.filter(c => c.layout && !c.layout.isShortBg);
      const demoPool = [];
      const spellIdx  = shortDemos.find(c => /spellcaster/i.test(c.text)) || shortDemos[0];
      const censorIdx = longDemos.find(c => /fuck|bastard|dick/i.test(c.text)) || longDemos[0];
      const numIdx    = shortDemos.find(c => /6\s*6\s*6/i.test(c.text)) || shortDemos[1];
      const passIdx   = longDemos.find(c => /password/i.test(c.text)) || longDemos[1];
      if (censorIdx) demoPool.push(censorIdx);
      if (spellIdx) demoPool.push(spellIdx);
      if (passIdx && passIdx !== censorIdx) demoPool.push(passIdx);
      if (numIdx && numIdx !== spellIdx) demoPool.push(numIdx);
      if (!demoPool.length) demoPool.push(lyricState.chunks[0]);

      const cycleDur = 3.2;
      demoStep = Math.floor(nowSec / cycleDur);
      const stepIdx = demoStep % demoPool.length;
      chunk = demoPool[stepIdx];
      const dDur = Math.max(1.1, chunk.end - chunk.start);
      const localPhase = (nowSec % cycleDur) / cycleDur;
      adjT = chunk.start + Math.min(dDur * 0.94, localPhase * dDur * 1.45);
      isIdleDemo = true;
    } else {
      // Strict monotonic chunk lookup with wallpaper-cin backwards-wobble guard:
      // never overlaps adjacent chunks and ignores tiny SMTC clock jitter near boundaries
      let cand = -1;
      for (let i = 0; i < lyricState.chunks.length; i++) {
        const c = lyricState.chunks[i];
        if (c.start <= adjT + 0.03) {
          cand = i;
        } else {
          break;
        }
      }
      const prevIdx = lyricState.activeChunkIdx;
      if (
        prevIdx >= 0
        && prevIdx < lyricState.chunks.length
        && cand < prevIdx
        && adjT > lyricState.chunks[prevIdx].start - 0.65
        && adjT <= lyricState.chunks[prevIdx].end + 0.06
      ) {
        cand = prevIdx;
      }
      if (cand === -1) {
        lyricState.activeChunkIdx = -1;
        return null;
      }
      const chosen = lyricState.chunks[cand];
      if (adjT > chosen.end + 0.02) {
        lyricState.activeChunkIdx = -1;
        return null;
      }
      lyricState.activeChunkIdx = cand;
      chunk = chosen;
    }

    const layout = chunk.layout || { isShortBg: isShortBackgroundChunk(chunk), slot: 3 };
    const baseSlot = getChunkDepthSlot(chunk);
    const response=activeResponse(chunk,adjT);
    const routed=chunk.adlib?{...chunk,adlib:response?.text||''}:chunk;
    const sep = resolveLyricDepthSeparation(routed, baseSlot, cfg.splitSubLyrics, cfg.lyricBehind);
    if(response && sep.secondary?.role==='adlib')sep.secondary.response=response;
    const slot = sep.mainSlot;
    const exitP = isIdleDemo ? 1.0 : Math.max(0, Math.min(1, (chunk.end - adjT) / 0.14));
    const chunkAlpha = isIdleDemo ? 0.96 : Math.min(1, exitP * 1.25);
    if (chunkAlpha < 0.01) return null;

    let activeWordIdx = -1;
    for (let i = 0; i < chunk.words.length; i++) {
      if (adjT >= chunk.words[i].start - 0.02) activeWordIdx = i;
    }
    const wordKey = activeWordIdx >= 0
      ? `${chunk.start.toFixed(3)}:${activeWordIdx}:${isIdleDemo ? ('d' + demoStep) : 'p'}`
      : '';

    return {
      chunk,
      adjT,
      isIdleDemo,
      layout,
      slot,
      isShortBgMode: (!sep.isWhisper && slot === 0 && !!layout.isShortBg),
      isWhisper: sep.isWhisper,
      whisperSide: sep.whisperSide,
      cameraDamp: sep.cameraDamp,
      secondary: sep.secondary,
      exitP,
      chunkAlpha,
      activeWordIdx,
      wordKey
    };
  }

