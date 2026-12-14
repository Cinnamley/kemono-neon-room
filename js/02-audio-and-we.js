'use strict';
// Audio analysis engine & Wallpaper Engine audio/media/property listeners

  // =========================================================================
  // 4. AUDIO ENGINE (DRIVES ONLY TECH PROPS: LAPTOP EQ, LEDS & AMBIENT SHIMMER)
  // =========================================================================
  const audioState = {
    weActive: false,
    playing: false,
    sub: 0, bass: 0, mid: 0, vocal: 0, high: 0, energy: 0,
    subEnv: 0, bassEnv: 0, midEnv: 0, vocalEnv: 0, highEnv: 0,
    prevBass: 0, prevMid: 0, prevHigh: 0,
    subAvg: 0, midAvg: 0, highAvg: 0,
    agcPeak: 0.32, agcGain: 1.0,
    longEnergy: 0, dropIntensity: 0,
    stereoL: 0, stereoR: 0, stereoPan: 0,
    kickHit: 0, snareHit: 0, hatHit: 0,
    kickCd: 0, snareCd: 0, hatCd: 0,
    lastKickAge: 0, bpmEst: 120, beatPhase: 0,
    musicDrive: 0,
    bgGlitch: 0, bgGlitchActive: false,
    eq14: new Float32Array(14),
    eqSmooth: new Float32Array(14),
    eqPeak: new Float32Array(14),
    spec24: new Float32Array(24),
    specZones: { sub: 0, bass: 0, vocal: 0, air: 0 },
    specCentroid: 0
  };

  const IS_HTTP = location.protocol === 'http:' || location.protocol === 'https:';
  const audioEl = new Audio();
  audioEl.loop = true;
  if (IS_HTTP) audioEl.crossOrigin = "anonymous";
  audioEl.volume = cfg.volume;
  audioEl.src = AUDIO_SRC;

  let audioCtx = null, analyser = null, freqData = null, sourceNode = null, customObjectUrl = null;
  let stereoSplitter = null, analyserL = null, analyserR = null, freqDataL = null, freqDataR = null;

  function ensureAudioContext() {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.68;
        freqData = new Uint8Array(analyser.frequencyBinCount);
        sourceNode = audioCtx.createMediaElementSource(audioEl);
        sourceNode.connect(analyser);
        analyser.connect(audioCtx.destination);
        // True Dual-Channel Stereo Web Audio taps (ChannelSplitterNode -> analyserL / analyserR)
        try {
          stereoSplitter = audioCtx.createChannelSplitter(2);
          analyserL = audioCtx.createAnalyser();
          analyserR = audioCtx.createAnalyser();
          analyserL.fftSize = 512;
          analyserR.fftSize = 512;
          analyserL.smoothingTimeConstant = 0.66;
          analyserR.smoothingTimeConstant = 0.66;
          freqDataL = new Uint8Array(analyserL.frequencyBinCount);
          freqDataR = new Uint8Array(analyserR.frequencyBinCount);
          sourceNode.connect(stereoSplitter);
          stereoSplitter.connect(analyserL, 0);
          stereoSplitter.connect(analyserR, 1);
        } catch (_) {
          stereoSplitter = null; analyserL = null; analyserR = null; freqDataL = null; freqDataR = null;
        }
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    } catch (err) {
      console.warn('WebAudio analyser unavailable, continuing direct audio playback:', err);
    }
  }

  function receiveSpectrum(arr) {
      if (!arr || arr.length < 64) return;
      audioState.weActive = true;
      let sb = 0, b = 0, m = 0, vc = 0, h = 0;
      let sumL = 0, sumR = 0;
      const hasStereo = arr.length >= 128;
      for (let i = 0; i < 64; i++) {
        const vl = Math.min(1.5, Math.max(0, arr[i] || 0));
        const vr = hasStereo ? Math.min(1.5, Math.max(0, arr[i + 64] || 0)) : vl;
        const v = 0.5 * (vl + vr);
        if (i < 2) sb += v;
        else if (i < 7) b += v;
        else if (i < 20) m += v;
        else if (i < 36) vc += v;
        else if (i < 58) h += v;
        if (i < 44) { sumL += vl; sumR += vr; }
      }
      audioState.sub   = Math.min(1.2, sb / 1.85);
      audioState.bass  = Math.min(1.2, b / 4.4);
      audioState.mid   = Math.min(1.2, m / 10.5);
      audioState.vocal = Math.min(1.2, vc / 11.5);
      audioState.high  = Math.min(1.2, h / 14.0);
      audioState.stereoL = Math.min(1.2, sumL / 22.0);
      audioState.stereoR = Math.min(1.2, sumR / 22.0);
      for (let k = 0; k < 14; k++) {
        const idx = Math.min(63, Math.floor(Math.pow(k / 13, 1.45) * 50) + 1);
        const vl = arr[idx] || 0;
        const vr = hasStereo ? (arr[idx + 64] || 0) : vl;
        audioState.eq14[k] = Math.min(1.15, 0.5 * (vl + vr) * 1.48);
      }
  }
  if (typeof window.wallpaperRegisterAudioListener === 'function') {
    window.wallpaperRegisterAudioListener(receiveSpectrum);
  }

  // Smoothly interpolate Wallpaper Engine / Windows SMTC playback time between sparse browser/YouTube timeline events
  function computeInterpolatedWeMediaTime(state, nowMs) {
    if (!state || !state.active) return 0;
    const basePos = Math.max(0, Number(state.position) || 0);
    const kCur = Number(state.kCur) || 0;
    const offsetSec = Number(state.manualOffsetSec) || 0;
    const elapsed = (state.playing && state.lastSyncMs > 0)
      ? Math.max(0, (nowMs - state.lastSyncMs) / 1000)
      : 0;
    const raw = basePos + elapsed + kCur + offsetSec;
    const maxDur = (Number(state.duration) || 0) > 0
      ? Number(state.duration)
      : ((Number(state.fallbackDuration) || 0) > 0 ? Number(state.fallbackDuration) : 0);
    return Math.max(0, maxDur > 0 ? Math.min(maxDur, raw) : raw);
  }

  // Wallpaper-cin style SMTC timeline processor: ignores stale duplicate integer-second reports
  // and uses floor-second residual phase smoothing instead of snapping the clock backwards
  function applyWeMediaTimelineEvent(state, ev, nowMs) {
    if (!state || !ev) return { changed: false, ignored: true };
    const newPos = Number(ev.position);
    if (!Number.isFinite(newPos) || newPos < 0 || newPos > 36000) return { changed: false, ignored: true };
    const newDur = Math.max(0, Number(ev.duration) || 0);
    const prevInterp = computeInterpolatedWeMediaTime(state, nowMs);

    // Ignore dummy { position: 0, duration: 0 } SMTC heartbeats from browsers that don't expose timeline
    if (newPos === 0 && newDur === 0 && state.playing && prevInterp > 1.0 && !state.hasTimeline) {
      return { changed: false, ignored: true };
    }

    const wasTimeline = state.hasTimeline;
    const wasPlaying = state.playing;
    if (newDur > 0) state.duration = newDur;
    if (newDur > 0 || newPos > 0) state.hasTimeline = true;

    const first = state.lastRawPos < 0;
    const same = !first && Math.abs(newPos - state.lastRawPos) < 0.02;
    if (same) {
      // Stale duplicate SMTC report (e.g. YouTube/Spotify re-sending the same integer second) — ignore!
      return { changed: (!wasTimeline && state.hasTimeline), ignored: true };
    }

    const dtR = first || state.lastTlMs <= 0 ? 0 : Math.max(0, (nowMs - state.lastTlMs) / 1000);
    const adv = first ? 0 : (newPos - state.lastRawPos);
    state.lastRawPos = newPos;
    state.lastTlMs = nowMs;

    // Infer playing state when a browser/YouTube tab was already playing before wallpaper loaded
    if (!first && adv > 0.05 && !state.playing) {
      state.playing = true;
    }

    const baseElapsed = (state.playing && state.lastSyncMs > 0) ? Math.max(0, (nowMs - state.lastSyncMs) / 1000) : 0;
    const baseClock = Math.max(0, (Number(state.position) || 0) + baseElapsed);
    const est = baseClock + (Number(state.kCur) || 0);
    const isSeek = first || adv < -1.6 || adv > dtR + 2.2 || est < newPos - 1.8 || est > newPos + 2.8;

    if (isSeek || !state.playing) {
      if (!first && Math.abs(newPos - (prevInterp - (Number(state.manualOffsetSec) || 0))) > 2.5) {
        state.manualOffsetSec = 0;
      }
      state.position = newPos;
      state.lastSyncMs = nowMs;
      state.kCur = 0;
      state.kRes = [0];
    } else {
      // Residual floor-second phase correction (ported from wallpaper-cin):
      // Windows SMTC reports floor(seconds) with report lag, so lo = newPos - baseClock tracks true phase
      const lo = newPos - baseClock;
      if (!Array.isArray(state.kRes)) state.kRes = [];
      state.kRes.push(lo);
      if (state.kRes.length > 14) state.kRes.shift();
      const n = state.kRes.length;
      const mx = Math.max(...state.kRes);
      const targetK = Math.max(-1.5, Math.min(2.0, mx + 1.15 / (n + 1)));
      const curK = Number(state.kCur) || 0;
      // Smoothly converge kCur toward target without sudden visual jumps
      state.kCur = curK + (targetK - curK) * 0.45;
    }

    return { changed: (!wasTimeline && state.hasTimeline) || (!wasPlaying && state.playing), ignored: false, isSeek };
  }

  // Strip YouTube / browser SMTC noise & edition tails so LRCLIB matches songs reliably
  function cleanMediaQueryForLrclib(rawTitle, rawArtist) {
    const editionTailRe = /\s+[-–—]\s+(?:\d{4}\s+)?(?:remaster(?:ed)?|live(?:\s+at|\s+from|\s+in)?|acoustic|radio\s*edit|single(?:\s+version)?|album\s*version|deluxe|bonus\s*track|explicit|clean|instrumental|karaoke|mono|stereo|extended|sped\s*up|slowed(?:\s*\+?\s*reverb)?|nightcore|remix|edit|version|ver\.|from\s+["'“].*|feat\.?.*|ft\.?.*|prod\.?.*|official.*|lyric.*|mv|m\/v|vietsub|engsub).*$/i;
    let title = String(rawTitle || '')
      .replace(/\s*[-–|]\s*YouTube(?:\s+Music)?\s*$/i, '')
      .replace(/\s*[\[(](?:official\s*(?:music\s*)?video|official\s*audio|official\s*lyric\s*video|lyrics?|mv|m\/v|hd|4k|full\s*audio|audio\s*only|visualizer|topic|vietsub|engsub)[^\])]*[\])]/gi, '')
      .replace(/\s*\|\s*(?:official|lyrics?|mv|music\s*video|vietsub|engsub).*$/i, '')
      .replace(editionTailRe, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    let artist = String(rawArtist || '')
      .replace(/\s*-\s*Topic\s*$/i, '')
      .replace(/\s*VEVO\s*$/i, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (!title) return artist;
    if (!artist) return title;
    // Avoid duplicating artist when YouTube title already contains "Artist - Song"
    if (title.includes(' - ') || title.toLowerCase().includes(artist.toLowerCase())) {
      return title;
    }
    return `${artist} - ${title}`;
  }

  // ---- Cinnamley/wallpaper-cin Lyric API Normalization, Word-Sync Converters & Candidate Scoring ----
  const WC_EDITION_TAIL = /\s+[-–—]\s+(?:\d{4}\s+)?(?:remaster(?:ed)?|live(?:\s+at|\s+from|\s+in)?|acoustic|radio\s*edit|single(?:\s+version)?|album\s*version|deluxe|bonus\s*track|explicit|clean|instrumental|karaoke|mono|stereo|extended|sped\s*up|slowed(?:\s*\+?\s*reverb)?|nightcore|remix|edit|version|ver\.|from\s+["'“].*|feat\.?.*|ft\.?.*|prod\.?.*|official.*|lyric.*|mv|m\/v|vietsub|engsub).*$/i;
  const WC_BRACKET_NOISE = /\s*[\(\[【]\s*(?:(?:official|lyrics?|lyric\s*video|audio|(?:music\s*)?video|visuali[sz]er|m\/?v|hd|hq|4k|uhd|vietsub|engsub|color\s*coded|han\/rom\/eng|cc|full\s*ver\.?|feat\.?|ft\.?|with\s+|prod\.?|remaster(?:ed)?|\d{4}\s*remaster|radio\s*edit|explicit|clean|bonus\s*track|deluxe|from\s+|ost|theme\s+from|sped\s*up|slowed|nightcore)[^\)\]】]*)[\)\]】]/gi;
  const WC_ARTIST_SEP = /\s*(?:,|;|&|\/|\bfeat\.?\b|\bft\.?\b|\bfeaturing\b|\bwith\b|\bx\b|×|、|／)\s*/i;
  const WC_LRC_TS_RE = /\[\d{1,3}:\d{2}(?:[.:,]\d{1,3})?\]/;

  function wcFmtT(sec) {
    const t = Math.max(0, Number(sec) || 0);
    const m = Math.floor(t / 60);
    const s = (t - m * 60).toFixed(2).padStart(5, '0');
    return `${String(m).padStart(2, '0')}:${s}`;
  }
  function wcCleanTitle(s) {
    const s0 = String(s || '').trim();
    const s1 = s0.replace(WC_BRACKET_NOISE, '').replace(WC_EDITION_TAIL, '').replace(/\s+/g, ' ').trim();
    if (s1) return s1;
    return s0.replace(/\s*[\(\[【].*?[\)\]】]/g, '').replace(/\s+[-–—]\s+.*$/, '').replace(/\s+/g, ' ').trim() || s0;
  }
  function wcLooseTitle(s) {
    const s0 = wcCleanTitle(s);
    const s1 = s0.replace(/\s*[\(\[【].*?[\)\]】]/g, '').replace(/\s+(?:feat\.?|ft\.?|featuring)\s+.*$/i, '').replace(/\s+[-–—]\s+.*$/, '').replace(/\s+/g, ' ').trim();
    return s1 || s0;
  }
  function wcAllArtists(a) {
    return String(a || '').replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').split(WC_ARTIST_SEP).map(x => x.trim()).filter(Boolean);
  }
  function wcMainArtist(a) {
    return wcAllArtists(a)[0] || String(a || '').trim();
  }
  function wcFoldChars(s) {
    return String(s || '').replace(/[đĐ]/g, 'd').replace(/[łŁ]/g, 'l').replace(/[øØ]/g, 'o').replace(/ß/g, 'ss').replace(/[æÆ]/g, 'ae').replace(/[œŒ]/g, 'oe');
  }
  function wcNormRaw(s) {
    return wcFoldChars(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }
  function wcNorm(s) { return wcNormRaw(wcCleanTitle(s)); }
  function wcNormLoose(s) { return wcNormRaw(wcLooseTitle(s)); }

  function wcBigramDice(a, b) {
    a = a.replace(/\s+/g, ''); b = b.replace(/\s+/g, '');
    if (!a || !b) return 0;
    if (a === b) return 0.95;
    if (a.length < 2 || b.length < 2) return 0;
    const map = new Map();
    for (let i = 0; i < a.length - 1; i++) {
      const g = a.slice(i, i + 2);
      map.set(g, (map.get(g) || 0) + 1);
    }
    let hit = 0;
    for (let i = 0; i < b.length - 1; i++) {
      const g = b.slice(i, i + 2);
      const c = map.get(g) || 0;
      if (c > 0) { hit++; map.set(g, c - 1); }
    }
    return 0.82 * (2 * hit) / (a.length - 1 + b.length - 1);
  }

  function wcSimNorm(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const ca = a.replace(/\s+/g, ''), cb = b.replace(/\s+/g, '');
    if (ca && ca === cb) return 0.96;
    const minL = Math.min(a.length, b.length), maxL = Math.max(a.length, b.length);
    let best = 0;
    if (minL >= 3 && minL / maxL >= 0.42 && (a.includes(b) || b.includes(a))) {
      best = Math.max(best, 0.76 + 0.2 * (minL / maxL));
    }
    const A = new Set(a.split(' ').filter(Boolean)), B = new Set(b.split(' ').filter(Boolean));
    if (A.size && B.size) {
      let ov = 0;
      for (const x of B) if (A.has(x)) ov++;
      best = Math.max(best, 0.85 * (2 * ov) / (A.size + B.size));
    }
    return Math.max(best, wcBigramDice(a, b));
  }

  function wcSim(a, b) {
    return Math.max(wcSimNorm(wcNorm(a), wcNorm(b)), wcSimNorm(wcNormLoose(a), wcNormLoose(b)) * 0.96);
  }

  function wcArtistSim(candA, targetA) {
    if (!candA || !targetA) return 0;
    let best = wcSimNorm(wcNormRaw(candA), wcNormRaw(targetA));
    const cs = wcAllArtists(candA), ts = wcAllArtists(targetA);
    for (const x of cs) for (const y of ts) {
      const v = wcSimNorm(wcNormRaw(x), wcNormRaw(y));
      if (v > best) best = v;
    }
    return best;
  }

  function wcTitleSim(candT, candA, targetT, targetA) {
    let best = wcSim(candT, targetT);
    const m = String(candT || '').match(/^(.+?)\s+[-–—]\s+(.+)$/);
    if (m) {
      const L = m[1].trim(), R = m[2].trim();
      if ((candA && wcArtistSim(L, candA) >= 0.55) || (targetA && wcArtistSim(L, targetA) >= 0.55)) best = Math.max(best, wcSim(R, targetT));
      if ((candA && wcArtistSim(R, candA) >= 0.55) || (targetA && wcArtistSim(R, targetA) >= 0.55)) best = Math.max(best, wcSim(L, targetT));
    }
    return best;
  }

  function buildWallpaperCinQueryPairs(title, artist) {
    const t0 = String(title || '').trim(), a0 = String(artist || '').trim();
    const pairs = [{ t: t0, a: a0, split: false }];
    const m = t0.match(/^(.+?)\s+[-–—]\s+(.+)$/);
    if (m) {
      const L = m[1].trim(), R = m[2].trim();
      if (L.length >= 2 && R.length >= 2 && !WC_EDITION_TAIL.test(' - ' + R)) {
        pairs.push({ t: R, a: L, split: true });
        pairs.push({ t: L, a: R, split: true });
      }
    }
    return pairs;
  }

  function computeLrcDecoyPenalty(lrc, targetDur = 0) {
    const ts = [];
    for (const m of String(lrc || '').slice(0, 60000).matchAll(/^\s*\[(\d+):(\d+)(?:[.:,](\d+))?\]\s*(\S?)/gm)) {
      if (m[4]) {
        const frac = m[3] ? Number('0.' + m[3]) : 0;
        ts.push(Number(m[1]) * 60 + Number(m[2]) + frac);
      }
      if (ts.length >= 400) break;
    }
    if (ts.length < 4) return 0;
    let p = 0, end = 0;
    for (const t of ts) if (t > end) end = t;
    if (targetDur > 10 && end > targetDur + 5) p += 1.6;
    if (ts.length >= 8) {
      const g = [];
      for (let i = 1; i < ts.length; i++) g.push(ts[i] - ts[i - 1]);
      const mu = g.reduce((a, b) => a + b, 0) / g.length;
      const sd = Math.sqrt(g.reduce((a, b) => a + (b - mu) * (b - mu), 0) / g.length);
      if (mu > 0 && sd / mu < 0.06) p += 2.5;
    }
    return p;
  }

  function evaluateLyricCandidate(cand, targetTitle, targetArtist, targetDur = 0) {
    const pairs = buildWallpaperCinQueryPairs(targetTitle, targetArtist);
    let best = null;
    const cDur = Number(cand && cand.dur) || 0;
    const tDur = Number(targetDur) || 0;
    const durDiff = (tDur > 10 && cDur > 10) ? Math.abs(cDur - tDur) : null;
    const durBonus = durDiff == null ? 0 : (durDiff < 2.5 ? 1.6 : durDiff < 6 ? 1.0 : durDiff < 12 ? 0.3 : durDiff < 25 ? -0.3 : -1.2);
    for (const P of pairs) {
      const ts = wcTitleSim(cand.title || '', cand.artist || '', P.t, P.a);
      const hasA = !!wcNormRaw(P.a);
      const as = hasA ? wcArtistSim(cand.artist || '', P.a) : 0;
      const aPart = hasA ? (as * 2.2) : (ts >= 0.85 ? 1.0 : 0);
      const score = ts * 4.0 + aPart + durBonus - (P.split ? 0.15 : 0);
      if (!best || score > best.score) best = { score, tSim: ts, aSim: as, hasA, durDiff, split: P.split };
    }
    return best || { score: 0, tSim: 0, aSim: 0, hasA: false, durDiff, split: false };
  }

  function isGoodLyricCandidate(ev) {
    if (!ev || ev.tSim < 0.55) return false;
    if (ev.tSim >= 0.6 && ev.aSim >= 0.4 && ev.score >= 2.8) return true;
    if (ev.tSim >= 0.85 && (!ev.hasA || (ev.durDiff != null && ev.durDiff < 8) || ev.split) && ev.score >= 3.1) return true;
    if (ev.tSim >= 0.92 && ev.score >= 3.2) return true;
    return false;
  }

  function rankLyricCandidates(raw, targetTitle, targetArtist, targetDur = 0, strictFilter = true) {
    const scored = (raw || []).map(c => {
      const ev = evaluateLyricCandidate(c, targetTitle, targetArtist, targetDur);
      const pen = computeLrcDecoyPenalty(c.lrc, targetDur);
      return { ...c, score: ev.score, tSim: ev.tSim, aSim: ev.aSim, ev, pen, rank: ev.score - pen, word: /<\d+:\d+/.test(c.lrc || '') };
    });
    const filtered = strictFilter ? scored.filter(c => isGoodLyricCandidate(c.ev)) : scored;
    return filtered.sort((a, b) => (Math.round(b.rank * 2) - Math.round(a.rank * 2)) || ((b.word ? 1 : 0) - (a.word ? 1 : 0)) || (a.src === 'lrclib' ? -1 : 1));
  }

  // LRCLIB YAML "lyricsfile" (supports nested words[] AND inline <mm:ss.xx> / line-synced YAML + empty break markers) -> enhanced LRC
  function parseLrclibYamlLyricsfile(y) {
    if (!y || typeof y !== 'string') return null;
    const unq = v => {
      v = v.replace(/^[ \t]+|[ \t]+$/g, '');
      if (v.length >= 2 && v[0] === "'" && v[v.length - 1] === "'") return v.slice(1, -1).replace(/''/g, "'");
      if (v.length >= 2 && v[0] === '"' && v[v.length - 1] === '"') { try { return JSON.parse(v); } catch (_) { return v.slice(1, -1); } }
      return v;
    };
    const lines = [];
    let inL = false, base = null, wInd = null, cur = null, w = null;
    for (const raw of y.split(/\r?\n/)) {
      if (/^lines\s*:/.test(raw)) { inL = true; continue; }
      if (!inL) continue;
      if (/^[A-Za-z_]/.test(raw)) break;
      let m = raw.match(/^(\s*)-\s+text:\s?(.*)$/);
      if (m) {
        const ind = m[1].length;
        if (base == null) base = ind;
        if (ind === base) {
          cur = { text: unq(m[2]), t: null, e: null, w: [] };
          lines.push(cur); w = null; wInd = null;
        } else if (cur) {
          w = { text: unq(m[2]), t: null };
          cur.w.push(w); wInd = ind;
        }
        continue;
      }
      m = raw.match(/^(\s*)(start_ms|end_ms):\s*(\d+)/);
      if (!m || !cur) continue;
      if (w && wInd != null && m[1].length > wInd) {
        if (m[2] === 'start_ms') w.t = Number(m[3]) / 1000;
      } else if (m[2] === 'start_ms') {
        cur.t = Number(m[3]) / 1000;
      } else {
        cur.e = Number(m[3]) / 1000;
      }
    }
    const ok = lines.filter(l => l.t != null);
    if (!ok.length) return null;
    const nonEmpty = ok.filter(l => String(l.text || '').trim() !== '' || l.w.length > 0);
    if (!nonEmpty.length) return null;
    const hasNestedWords = nonEmpty.filter(l => l.w.some(x => x.t != null)).length >= nonEmpty.length * 0.5;
    const hasInlineWordTags = nonEmpty.some(l => /<\d{1,3}:\d{2}(?:[.:,]\d{1,3})?>/.test(String(l.text || '')));
    if (!hasNestedWords && !hasInlineWordTags && !nonEmpty.some(l => String(l.text || '').trim())) return null;

    const out = [];
    ok.forEach((l, i) => {
      const timedW = l.w.filter(z => z.t != null);
      const rawTxt = String(l.text || '').trim();
      if (!timedW.length && !rawTxt) {
        out.push(`[${wcFmtT(l.t)}]`);
        return;
      }
      const hasSpaceDelim = timedW.some(z => /\s/.test(String(z.text || '')));
      const ws = []; let cur2 = '', ct = null;
      if (hasSpaceDelim) {
        for (const x of timedW) {
          for (const piece of String(x.text).split(/(\s+)/)) {
            if (!piece) continue;
            if (/^\s+$/.test(piece)) { if (cur2) { ws.push(`<${wcFmtT(ct)}>${cur2}`); cur2 = ''; ct = null; } continue; }
            if (ct == null) ct = x.t;
            cur2 += piece;
          }
        }
        if (cur2) ws.push(`<${wcFmtT(ct)}>${cur2}`);
      } else {
        for (const x of timedW) {
          const tok = String(x.text || '').trim();
          if (tok) ws.push(`<${wcFmtT(x.t)}>${tok}`);
        }
      }
      out.push(`[${wcFmtT(l.t)}]` + (ws.length ? ws.join(' ') : rawTxt));
      const nx = ok[i + 1];
      if (l.e != null && l.e > l.t && (!nx || nx.t - l.e >= 4)) out.push(`[${wcFmtT(l.e)}]`);
    });
    return out.join('\n');
  }

  // NetEase YRC ([lineStartMs,durMs](wordStartMs,durMs,0)word) -> enhanced word-synced LRC
  function parseNeteaseYrcToLrc(y) {
    if (!y || !/^\[\d+,\d+\]/m.test(y)) return '';
    return y.split(/\r?\n/).map(L => {
      const m = L.match(/^\[(\d+),(\d+)\](.*)$/);
      if (!m) return '';
      const ws = [...m[3].matchAll(/\((\d+),(\d+),\d+\)([^(]*)/g)];
      const words = []; let cur = '', ct2 = null;
      for (const w of ws) {
        const t = Number(w[1]) / 1000, txt = w[3];
        for (const piece of txt.split(/(\s+)/)) {
          if (!piece) continue;
          if (/^\s+$/.test(piece)) { if (cur) { words.push(`<${wcFmtT(ct2)}>${cur}`); cur = ''; ct2 = null; } continue; }
          if (ct2 == null) ct2 = t;
          cur += piece;
        }
      }
      if (cur) words.push(`<${wcFmtT(ct2)}>${cur}`);
      return words.length ? `[${wcFmtT(Number(m[1]) / 1000)}]${words.join(' ')}` : '';
    }).filter(Boolean).join('\n');
  }

  // Kugou KRC ([lineStartMs,durMs]<offsetMs,durMs,0>word) -> enhanced word-synced LRC
  function parseKugouKrcToLrc(t) {
    if (!t) return '';
    return t.split(/\r?\n/).map(L => {
      const m = L.trim().match(/^\[(\d+),(\d+)\](.*)$/);
      if (!m) return '';
      const st = Number(m[1]);
      const ws = [...m[3].matchAll(/<(\d+),(\d+),\d+>([^<]*)/g)];
      if (!ws.length) return `[${wcFmtT(st / 1000)}]${m[3].trim()}`;
      const words = []; let cur = '', ct = null;
      for (const w of ws) {
        const wt = (st + Number(w[1])) / 1000;
        for (const piece of w[3].split(/(\s+)/)) {
          if (!piece) continue;
          if (/^\s+$/.test(piece)) { if (cur) { words.push(`<${wcFmtT(ct)}>${cur}`); cur = ''; ct = null; } continue; }
          if (ct == null) ct = wt;
          cur += piece;
        }
      }
      if (cur) words.push(`<${wcFmtT(ct)}>${cur}`);
      return words.length ? `[${wcFmtT(st / 1000)}]${words.join(' ')}` : '';
    }).filter(Boolean).join('\n');
  }

  const weMedia = {
    active: false,
    playing: false,
    title: '',
    artist: '',
    album: '',
    thumbnail: '',
    position: 0,
    duration: 0,
    fallbackDuration: 0,
    lastSyncMs: 0,
    lastTlMs: 0,
    kCur: 0,
    kRes: [],
    manualOffsetSec: 0,
    hasTimeline: false,
    lastRawPos: -1,
    lastQuery: ''
  };
  let onWeMediaUpdate = null;

  function receiveTrack(ev) {
      if (!ev || !ev.title) {
        weMedia.active = false;
        weMedia.playing = false;
        weMedia.hasTimeline = false;
        if (typeof onWeMediaUpdate === 'function') onWeMediaUpdate();
        return;
      }
      weMedia.active = true;
      weMedia.title = ev.title || '';
      weMedia.artist = ev.artist || ev.albumArtist || ev.subTitle || '';
      weMedia.album = ev.albumTitle || '';
      const rawKey = `${weMedia.artist}::${weMedia.title}`;
      if (rawKey !== weMedia.lastQuery) {
        weMedia.lastQuery = rawKey;
        weMedia.position = 0;
        weMedia.duration = 0;
        weMedia.fallbackDuration = 0;
        weMedia.manualOffsetSec = 0;
        weMedia.kCur = 0;
        weMedia.kRes = [];
        weMedia.hasTimeline = false;
        weMedia.lastRawPos = -1;
        weMedia.lastTlMs = 0;
        weMedia.lastSyncMs = performance.now();
        const cleanQ = cleanMediaQueryForLrclib(weMedia.title, weMedia.artist);
        const lrcIn = document.getElementById('lrcQueryInput');
        if (lrcIn && cleanQ) lrcIn.value = cleanQ;
        const reqToken = clearLyricsForTrackChange(`Đang tìm lyric cho "${cleanQ || weMedia.title}"...`);
        const matchedBuiltin = typeof matchBuiltinTrackByTitle === 'function'
          ? matchBuiltinTrackByTitle(`${weMedia.artist || ''} ${weMedia.title || ''}`)
          : null;
        if (matchedBuiltin) {
          loadLrcText(matchedBuiltin.lyrics, `Đã khớp lời hát cho ${matchedBuiltin.fullTitle}`, 'sample');
        } else if (cleanQ || weMedia.title) {
          searchLrclib(cleanQ || weMedia.title, true, reqToken, {
            title: weMedia.title,
            artist: weMedia.artist,
            album: weMedia.album,
            duration: weMedia.duration
          });
        }
        if (typeof triggerTrackChangeIntroNow === 'function') {
          triggerTrackChangeIntroNow({
            title: String(weMedia.title || 'Đang phát trên Windows').replace(/\s*[-–|]\s*YouTube(?:\s+Music)?\s*$/i, '').trim(),
            artist: String(weMedia.artist || weMedia.album || 'Wallpaper Engine Media').replace(/\s*-\s*Topic\s*$/i, '').trim(),
            eyebrow: 'Nhạc trên máy',
            coverUrl: weMedia.thumbnail || ''
          });
        }
      }
      if (typeof onWeMediaUpdate === 'function') onWeMediaUpdate();
  }
  if (typeof window.wallpaperRegisterMediaPropertiesListener === 'function') {
    window.wallpaperRegisterMediaPropertiesListener(receiveTrack);
  }
  if (typeof window.wallpaperRegisterMediaPlaybackListener === 'function') {
    window.wallpaperRegisterMediaPlaybackListener((ev) => {
      if (!ev) return;
      const nowMs = performance.now();
      const playConst = window.wallpaperMediaIntegration ? window.wallpaperMediaIntegration.PLAYBACK_PLAYING : 1;
      const stopConst = window.wallpaperMediaIntegration ? window.wallpaperMediaIntegration.PLAYBACK_STOPPED : 0;
      const nextPlaying = ev.state === playConst;
      // Preserve interpolated position seamlessly across pause/resume so clock never snaps backward
      if (weMedia.active) {
        const curInterp = computeInterpolatedWeMediaTime(weMedia, nowMs);
        weMedia.position = Math.max(0, curInterp - weMedia.manualOffsetSec);
        weMedia.kCur = 0;
        weMedia.kRes = [0];
        weMedia.lastSyncMs = nowMs;
      }
      weMedia.playing = nextPlaying;
      if (ev.state === stopConst) {
        weMedia.position = 0;
        weMedia.manualOffsetSec = 0;
        weMedia.kCur = 0;
        weMedia.kRes = [];
        weMedia.lastRawPos = -1;
        weMedia.lastSyncMs = nowMs;
      }
      if (typeof onWeMediaUpdate === 'function') onWeMediaUpdate();
    });
  }
  if (typeof window.wallpaperRegisterMediaTimelineListener === 'function') {
    window.wallpaperRegisterMediaTimelineListener((ev) => {
      const res = applyWeMediaTimelineEvent(weMedia, ev, performance.now());
      if (res && res.changed && typeof onWeMediaUpdate === 'function') {
        onWeMediaUpdate();
      }
    });
  }
  if (typeof window.wallpaperRegisterMediaThumbnailListener === 'function') {
    window.wallpaperRegisterMediaThumbnailListener((ev) => {
      weMedia.thumbnail = (ev && ev.thumbnail) ? ev.thumbnail : '';
      if (typeof onWeMediaUpdate === 'function') onWeMediaUpdate();
      const introImg = document.getElementById('trackIntroCoverImg');
      if (introImg && weMedia.thumbnail && weMedia.active && !audioState.playing) {
        introImg.src = weMedia.thumbnail;
      }
    });
  }

  function getEffectiveAudioTime() {
    if (weMedia.active && !audioState.playing) {
      return computeInterpolatedWeMediaTime(weMedia, performance.now());
    }
    return audioEl.currentTime || 0;
  }

  window.wallpaperPropertyListener = {
    setPaused(value) { wallpaper.pause(value); },
    applyGeneralProperties(props) { wallpaper.cap(props?.fps); },
    applyUserProperties(props) {
      if (props?.eco_mode) wallpaper.setEco(props.eco_mode.value);
      if (!props) return;
      if (props.parallax_strength) { cfg.parallax = props.parallax_strength.value; syncSliders(); }
      if (props.audio_reactivity)  { cfg.audio    = props.audio_reactivity.value;  syncSliders(); }
      if (props.spring_physics)    { cfg.spring   = props.spring_physics.value;    syncSliders(); }
      if (props.hair_flow)         { cfg.hair     = props.hair_flow.value;         syncSliders(); }
      if (props.breath_motion)     { cfg.breath   = props.breath_motion.value;     syncSliders(); }
      if (props.glow_intensity)    { cfg.glow     = props.glow_intensity.value;    syncSliders(); }
      if (props.bg_fg_reactivity)  { cfg.bgFg     = props.bg_fg_reactivity.value;  syncSliders(); }
      if (props.bg_glitch_thresh)  { cfg.glitchThresh = props.bg_glitch_thresh.value; syncSliders(); }
      if (props.shadow_strength)   { cfg.shadow     = props.shadow_strength.value;  syncSliders(); }
      if (props.shadow_softness)   { cfg.shadowSoft = props.shadow_softness.value;  syncSliders(); }
      if (props.enable_shadows)    { cfg.shadows    = !!props.enable_shadows.value; document.getElementById('chkShadows').checked = cfg.shadows; syncHubToggles(); }
      if (props.show_particles)    { cfg.particles = !!props.show_particles.value; document.getElementById('chkParticles').checked = cfg.particles; syncHubToggles(); }
      if (props.auto_camera)       { cfg.autoCam   = !!props.auto_camera.value;    document.getElementById('chkAutoCam').checked = cfg.autoCam; syncHubToggles(); }
      if (props.night_theme)       { if (typeof setNightTheme === 'function') setNightTheme(!!props.night_theme.value); }
      if (props.time_mode)         { if (typeof setTimeMode === 'function') setTimeMode(String(props.time_mode.value || 'auto'), { silent: true }); }
      if (props.weather_mode)      { if (typeof setWeatherMode === 'function') setWeatherMode(String(props.weather_mode.value || 'clear'), { silent: true }); }
      if (props.weather_intensity) { cfg.weatherIntensity = Number(props.weather_intensity.value); syncSliders(); }
      if (props.show_corner_clock) { if (typeof setShowCornerClock === 'function') setShowCornerClock(!!props.show_corner_clock.value); }
      if (props.auto_director)     { if (typeof setAutoDirector === 'function') setAutoDirector(!!props.auto_director.value); }
      if (props.drop_show_intensity) { cfg.dropShowIntensity = Number(props.drop_show_intensity.value); syncSliders(); }
      if (props.bpm_stereo_groove) { if (typeof setBpmStereoGroove === 'function') setBpmStereoGroove(!!props.bpm_stereo_groove.value); }
      if (props.split_sub_lyrics)  { if (typeof setSplitSubLyrics === 'function') setSplitSubLyrics(!!props.split_sub_lyrics.value); }
      if (props.eye_life)          { cfg.eyeLife = !!props.eye_life.value; const el = document.getElementById('chkEyeLife'); if (el) el.checked = cfg.eyeLife; }
      if (props.blink_speed)       { cfg.blinkSpeed = Number(props.blink_speed.value); syncSliders(); }
      if (props.music_punch)   { cfg.musicPunch = props.music_punch.value; syncSliders(); }
      if (props.show_lyrics)   { setShowLyrics(!!props.show_lyrics.value); }
      if (props.lyric_behind)  { setLyricBehind(!!props.lyric_behind.value); }
      if (props.lyric_scale)   { cfg.lyricScale = props.lyric_scale.value; applyLyricStyle(); syncSliders(); }
      if (props.lyric_offset)  { cfg.lyricOffsetMs = props.lyric_offset.value; syncSliders(); }
      if (props.fx_fisheye)   { cfg.fxFisheye = props.fx_fisheye.value; syncSliders(); }
      if (props.fx_chroma)   { cfg.fxChroma  = props.fx_chroma.value;  syncSliders(); }
      if (props.fx_rays)   { cfg.fxRays   = props.fx_rays.value;   syncSliders(); }
      if (props.fx_glitch) { cfg.fxGlitch = props.fx_glitch.value; syncSliders(); }
      if (props.fx_detail) { cfg.fxDetail = props.fx_detail.value; syncSliders(); }
      if (props.fx_grade)  { cfg.fxGrade  = props.fx_grade.value;  syncSliders(); }
      if (props.fx_grain)  { cfg.fxGrain  = props.fx_grain.value;  syncSliders(); }
      if (props.cinema_mode) { if (typeof setCinemaMode === 'function') setCinemaMode(!!props.cinema_mode.value); else cfg.cinemaMode = !!props.cinema_mode.value; }
      if (props.cinema_scope) { if (typeof setCinemaScope === 'function') setCinemaScope(!!props.cinema_scope.value); else cfg.cinemaScope = !!props.cinema_scope.value; }
      if (props.trigger_sensitivity) { cfg.triggerSens = Number(props.trigger_sensitivity.value); syncSliders(); }
      if (props.fx_sketch) { cfg.fxSketch = Math.max(0, Math.min(1, Number(props.fx_sketch.value) || 0)); syncSliders(); }
      if (props.fx_motion_blur) { cfg.fxMotionBlur = Math.max(0, Math.min(2, Number(props.fx_motion_blur.value) || 0)); syncSliders(); }
      if (props.fx_cinematic) { cfg.fxCinematic = Math.max(0, Math.min(2, Number(props.fx_cinematic.value) || 0)); syncSliders(); }
      if (props.fx_mist) { cfg.fxMist = Math.max(0, Math.min(1.5, Number(props.fx_mist.value) || 0)); syncSliders(); }
      if (props.fx_rain_glass) { cfg.fxRainGlass = Math.max(0, Math.min(1.5, Number(props.fx_rain_glass.value) || 0)); syncSliders(); }
      if (props.fx_fur_sheen) { cfg.fxFurSheen = Math.max(0, Math.min(1.5, Number(props.fx_fur_sheen.value) || 0)); syncSliders(); }
      if (props.fx_eye_catch) { cfg.fxEyeCatch = Math.max(0, Math.min(1.5, Number(props.fx_eye_catch.value) || 0)); syncSliders(); }
      if (props.fx_lap_bounce) { cfg.fxLapBounce = Math.max(0, Math.min(1.5, Number(props.fx_lap_bounce.value) || 0)); syncSliders(); }
      if (props.fx_drop_crt) { cfg.fxDropCrt = Math.max(0, Math.min(1.5, Number(props.fx_drop_crt.value) || 0)); syncSliders(); }
      if (props.fx_dof) { cfg.fxDof = Math.max(0, Math.min(2, Number(props.fx_dof.value) || 0)); syncSliders(); }
      if (props.fx_rim_light) { cfg.fxRimLight = Math.max(0, Math.min(2, Number(props.fx_rim_light.value) || 0)); syncSliders(); }
      if (props.fx_aurora) { cfg.fxAurora = Math.max(0, Math.min(1, Number(props.fx_aurora.value) || 0)); syncSliders(); }
      if (props.fx_depth_atmos) { cfg.fxDepthAtmos = Math.max(0, Math.min(2, Number(props.fx_depth_atmos.value) || 0)); syncSliders(); }
      if (props.dof_focus_mode) { if (typeof setDofFocusMode === 'function') setDofFocusMode(String(props.dof_focus_mode.value || 'auto'), { silent: true }); else cfg.dofFocusMode = String(props.dof_focus_mode.value || 'auto'); }
      if (props.cinema_look) { if (typeof setCinemaLook === 'function') setCinemaLook(String(props.cinema_look.value || 'anime'), { silent: true }); else cfg.cinemaLook = String(props.cinema_look.value || 'anime'); }
      if (props.verse_env) { if (typeof setVerseEnv === 'function') setVerseEnv(!!props.verse_env.value, { silent: true }); else cfg.verseEnv = !!props.verse_env.value; }
      if (props.ambient_enabled) { if (typeof setAmbientEnabled === 'function') setAmbientEnabled(!!props.ambient_enabled.value, { silent: true }); else cfg.ambientEnabled = !!props.ambient_enabled.value; }
      if (props.ambient_volume) { cfg.ambientVolume = Math.max(0, Math.min(1, Number(props.ambient_volume.value) || 0)); syncSliders(); }
      if (props.hide_hud) { setHudHidden(!!props.hide_hud.value); }
    }
  };

  // Hosts announce themselves through their callbacks. Leave browser audio local.
  const nativeEngine = typeof window.wallpaperRegisterAudioListener === 'function'
    || typeof window.wallpaperRegisterMediaPropertiesListener === 'function';
  let wallpaperHost = nativeEngine ? 'Wallpaper Engine' : 'Browser';
  let lastLivelySound = -Infinity;
  const livelyBands = new Float32Array(64);
  function parseLively(value) {
    if (typeof value !== 'string') return value;
    try { return JSON.parse(value); } catch { return undefined; }
  }
  if (!nativeEngine) {
    window.livelyAudioListener = data => {
      const bins = parseLively(data);
      if (!bins || bins.length !== 128) return;
      wallpaperHost = 'Lively';
      if (audioState.playing && analyser) {
        audioState.weActive = false;
        return;
      }
      // Lively supplies one spectrum, not two 64-band stereo channels.
      let peak = 0;
      for (let i = 0; i < 64; i++) {
        const v = Math.max(0, Number(bins[i*2]), Number(bins[i*2+1]));
        livelyBands[i] = Number.isFinite(v) ? Math.min(1.5, v) : 0;
        peak = Math.max(peak, livelyBands[i]);
      }
      if (peak > 0.001) lastLivelySound = performance.now();
      if (performance.now() - lastLivelySound < 500) receiveSpectrum(livelyBands);
      else audioState.weActive = false;
    };
    window.livelyCurrentTrack = data => {
      const track = parseLively(data);
      if (track === undefined || (track && typeof track.Title !== 'string')) return;
      wallpaperHost = 'Lively';
      if (audioState.playing) return;
      if (!track?.Title) {
        weMedia.lastQuery = weMedia.thumbnail = '';
        receiveTrack(null);
        return;
      }
      weMedia.thumbnail = track.Thumbnail ? 'data:image/png;base64,' + track.Thumbnail : '';
      weMedia.playing = track.IsPlaying ?? true;
      receiveTrack({title: track.Title, artist: track.Artist || track.AlbumArtist,
        albumTitle: track.AlbumTitle, subTitle: track.Subtitle});
    };
    window.livelyWallpaperPlaybackChanged = data => {
      const state = parseLively(data);
      if (typeof state?.IsPaused !== 'boolean') return;
      wallpaperHost = 'Lively';
      wallpaper.pause(state.IsPaused);
    };
    window.livelyPropertyListener = (key, value) => {
      wallpaperHost = 'Lively';
      if (key === 'eco_mode' || key === 'show_lyrics') {
        value = [true, 1, 'true', '1'].includes(value);
      } else if (['audio_reactivity','glow_intensity','parallax_strength'].includes(key)) {
        value = Number(value);
        if (!Number.isFinite(value)) return;
      } else return;
      window.wallpaperPropertyListener.applyUserProperties({[key]: {value}});
    };
  }

  function updateAudioAnalysis(dt) {
    if (wallpaperHost === 'Lively' && performance.now() - lastLivelySound >= 500)
      audioState.weActive = false;
    if (!audioState.weActive) {
      if (analyser && audioState.playing) {
        analyser.getByteFrequencyData(freqData);
        const len = freqData.length;
        // 512-bin (fftSize=1024) 5-band musical extraction: Sub, Bass, Mid, Vocal, High
        let sb = 0, b = 0, m = 0, vc = 0, h = 0;
        const iSubEnd = Math.min(len - 1, 2);
        const iBassEnd = Math.min(len - 1, 7);
        const iMidEnd = Math.min(len - 1, 34);
        const iVocEnd = Math.min(len - 1, 108);
        const iHiEnd = Math.min(len - 1, 280);
        for (let i = 0; i <= iSubEnd; i++) sb += freqData[i];
        for (let i = iSubEnd + 1; i <= iBassEnd; i++) b += freqData[i];
        for (let i = iBassEnd + 1; i <= iMidEnd; i++) m += freqData[i];
        for (let i = iMidEnd + 1; i <= iVocEnd; i++) vc += freqData[i];
        for (let i = iVocEnd + 1; i <= iHiEnd; i++) h += freqData[i];
        audioState.sub   = Math.pow(sb / ((iSubEnd + 1) * 255), 1.22);
        audioState.bass  = Math.pow(b  / (Math.max(1, iBassEnd - iSubEnd) * 255), 1.18);
        audioState.mid   = Math.pow(m  / (Math.max(1, iMidEnd - iBassEnd) * 255), 1.12);
        audioState.vocal = Math.pow(vc / (Math.max(1, iVocEnd - iMidEnd) * 255), 1.08);
        audioState.high  = Math.pow(h  / (Math.max(1, iHiEnd - iVocEnd) * 255), 1.06);
        if (analyserL && analyserR && freqDataL && freqDataR) {
          analyserL.getByteFrequencyData(freqDataL);
          analyserR.getByteFrequencyData(freqDataR);
          const sLen = Math.min(128, freqDataL.length, freqDataR.length);
          let sumL = 0, sumR = 0;
          for (let i = 0; i < sLen; i++) {
            const w = i < 12 ? 1.15 : (i < 56 ? 1.0 : 0.82);
            sumL += freqDataL[i] * w;
            sumR += freqDataR[i] * w;
          }
          const rawL = Math.pow(sumL / (sLen * 255), 1.10);
          const rawR = Math.pow(sumR / (sLen * 255), 1.10);
          const stereo = computeRealStereoPan(rawL, rawR, audioState.sub * 0.55 + audioState.bass * 0.45, audioState.vocal * 0.50 + audioState.high * 0.50);
          audioState.stereoL = stereo.stereoL;
          audioState.stereoR = stereo.stereoR;
        } else {
          audioState.stereoL = audioState.sub * 0.55 + audioState.bass * 0.45;
          audioState.stereoR = audioState.vocal * 0.50 + audioState.high * 0.50;
        }
        for (let k = 0; k < 14; k++) {
          const b0 = Math.floor(Math.pow(1.42, k));
          const b1 = Math.max(b0 + 1, Math.floor(Math.pow(1.42, k + 1)));
          let sum = 0, cnt = 0;
          for (let j = b0; j < Math.min(len, b1); j++) { sum += freqData[j]; cnt++; }
          audioState.eq14[k] = Math.min(1.1, Math.pow(cnt > 0 ? sum / (cnt * 255) : 0, 1.08) * 1.20);
        }
      } else {
        const decay = Math.exp(-dt * 6);
        audioState.sub   *= decay;
        audioState.bass  *= decay;
        audioState.mid   *= decay;
        audioState.vocal *= decay;
        audioState.high  *= decay;
        audioState.stereoL *= decay;
        audioState.stereoR *= decay;
        for (let k = 0; k < 14; k++) audioState.eq14[k] *= Math.exp(-dt * 7);
      }
    }

    stepAdaptiveAudioEngine(audioState, {
      sub: audioState.sub,
      bass: audioState.bass,
      mid: audioState.mid,
      vocal: audioState.vocal,
      high: audioState.high,
      stereoL: audioState.stereoL,
      stereoR: audioState.stereoR
    }, dt);

    const follow = (cur, target, atk, rel) => cur + (target - cur) * (1 - Math.exp(-dt * (target > cur ? atk : rel)));
    const agcScale = Math.min(1.35, Math.max(0.95, audioState.agcGain * 0.88));
    for (let k = 0; k < 14; k++) {
      audioState.eqSmooth[k] = follow(audioState.eqSmooth[k], Math.min(1.15, audioState.eq14[k] * agcScale), 36, 12);
      audioState.eqPeak[k] = Math.max(audioState.eqSmooth[k], audioState.eqPeak[k] - dt * 0.52);
    }

    const drive = Math.min(1.5, (audioState.subEnv * 0.28 + audioState.bassEnv * 0.34 + audioState.midEnv * 0.22 + audioState.highEnv * 0.16 + audioState.kickHit * 0.28 + audioState.dropIntensity * 0.18) * cfg.audio);
    const over = Math.max(0, drive - cfg.glitchThresh);
    const targetGlitch = over > 0 ? Math.min(1.0, (over / Math.max(0.14, 1.02 - cfg.glitchThresh)) * 1.18) : 0;
    audioState.bgGlitch = follow(audioState.bgGlitch, targetGlitch, 34, 7.2);
    audioState.bgGlitchActive = audioState.bgGlitch > 0.08;

    const liveFreq = (!audioState.weActive && analyser && audioState.playing) ? freqData : null;
    const specOut = extractSpectrum24(liveFreq, audioState.eqSmooth, agcScale);
    for (let i = 0; i < 24; i++) {
      audioState.spec24[i] = follow(audioState.spec24[i] || 0, specOut.bins[i], 30, 11);
    }
    audioState.specZones = specOut.zones;
    audioState.specCentroid = specOut.centroid;
  }


