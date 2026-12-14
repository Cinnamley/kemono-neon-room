'use strict';
// UI controls, 32-layer inspector, tabs, settings restore & startup boot

  // =========================================================================
  // 10. UI CONTROLS, 32-LAYER INSPECTOR & TABS
  // =========================================================================
  const playBtn = document.getElementById('playBtn');
  const playIcon = document.getElementById('playIcon');
  const timeDisplay = document.getElementById('timeDisplay');
  const trackTitle = document.getElementById('trackTitle');
  const drawer = document.getElementById('drawer');
  const dock = document.getElementById('dock');
  const toastEl = document.getElementById('toast');
  const miniBars = Array.from(document.querySelectorAll('#miniBars span'));

  const layerListEl = document.getElementById('layerList');
  function rebuildLayerListForActiveScene(forceCharKey) {
    if (!layerListEl) return;
    const activeChar = forceCharKey !== undefined ? forceCharKey : (soloState.target || soloState.displayChar);
    const soloScene = activeChar ? SOLO_CHARACTER_SCENES[activeChar] : null;
    const defs = (soloScene && soloScene.enabled && Array.isArray(soloScene.layers)) ? soloScene.layers : LAYER_DEFS;
    layerListEl.innerHTML = '';
    defs.forEach(def => {
      const isVis = layerVisible[def.id] !== false;
      const row = document.createElement('label');
      row.className = 'layer-item';
      row.innerHTML = `<span class="layer-name-wrap"><span class="layer-label">${def.label}</span><span class="tag">· ${def.tag}</span></span>
        <span class="switch"><input type="checkbox" ${isVis ? 'checked' : ''} data-layer="${def.id}" /><span class="switch-track"></span></span>`;
      row.querySelector('input').addEventListener('change', (e) => {
        layerVisible[def.id] = e.target.checked;
        scheduleSettingsSave();
      });
      layerListEl.appendChild(row);
    });
  }
  rebuildLayerListForActiveScene(null);

  // Automatic Local Settings Persistence (debounced localStorage + per-track lyric offsets)
  let savedTrackOffsets = {};
  let settingsSaveTimer = null;
  let suppressSettingsSave = true;

  function normOffsetTrackKey(title) {
    return String(title || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 120);
  }
  function saveUserSettingsNow() {
    if (suppressSettingsSave) return;
    try {
      const payload = serializeUserSettings(cfg, {
        layerVisible,
        activeBuiltinTrackId,
        activeMotionPreset,
        activeFxPreset,
        trackOffsets: savedTrackOffsets
      });
      localStorage.setItem(SETTINGS_STORAGE_KEY, payload);
    } catch (_) {}
  }
  function scheduleSettingsSave() {
    if (suppressSettingsSave) return;
    clearTimeout(settingsSaveTimer);
    settingsSaveTimer = setTimeout(saveUserSettingsNow, 250);
  }
  function applySavedOffsetForTrack(titleStr) {
    const key = normOffsetTrackKey(titleStr);
    const savedOff = key && Object.prototype.hasOwnProperty.call(savedTrackOffsets, key)
      ? savedTrackOffsets[key]
      : 0;
    cfg.lyricOffsetMs = savedOff;
    if (typeof syncSliders === 'function') syncSliders();
  }

  const tabBtns = Array.from(document.querySelectorAll('.tab-btn'));
  const drawerContextEl = document.getElementById('drawerContext');
  let activeDrawerTab = 'rig';

  function activateDrawerTab(target, contextLabel) {
    activeDrawerTab = target;
    tabBtns.forEach(b => b.classList.toggle('active', b.dataset.tab === target));
    document.getElementById('tabRig').classList.toggle('active', target === 'rig');
    document.getElementById('tabLyrics').classList.toggle('active', target === 'lyrics');
    document.getElementById('tabFilters').classList.toggle('active', target === 'filters');
    document.getElementById('tabLayers').classList.toggle('active', target === 'layers');
    if (drawerContextEl) {
      if (contextLabel) {
        drawerContextEl.textContent = contextLabel;
      } else {
        const defaultLabels = {
          rig: 'Shiro · Cài đặt Rig & Studio',
          filters: 'Rei · Đồ họa & Hậu kỳ',
          lyrics: 'Cin · Lyric & Đồng bộ',
          layers: '32 lớp tách rời theo chiều sâu'
        };
        drawerContextEl.textContent = defaultLabels[target] || 'Studio 32 lớp';
      }
    }
    syncActivePanelDataset();
    if (target === 'filters' && typeof updateMetersUI === 'function') updateMetersUI();
  }

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => activateDrawerTab(btn.dataset.tab));
  });

  // Dedicated Wallpaper Engine Character Hubs (Gemini / Claude / GPT)
  const hubGemini = document.getElementById('hubGemini');
  const hubClaude = document.getElementById('hubClaude');
  const nowPlayingCard = document.getElementById('nowPlayingCard');
  const npBrandIcon = document.getElementById('npBrandIcon');
  const npStateBadge = document.getElementById('npStateBadge');
  const npCoverWrap = document.getElementById('npCoverWrap');
  const npCoverImg = document.getElementById('npCoverImg');
  const npTitleEl = document.getElementById('npTitle');
  const npArtistEl = document.getElementById('npArtist');
  const npLyricCurEl = document.getElementById('npLyricCur');
  const npLyricNextEl = document.getElementById('npLyricNext');
  const npSeek = document.getElementById('npSeek');
  const npTimeCur = document.getElementById('npTimeCur');
  const npTimeDur = document.getElementById('npTimeDur');
  const npPlayBtn = document.getElementById('npPlayBtn');
  const npPlayIcon = document.getElementById('npPlayIcon');
  const npBars = Array.from(document.querySelectorAll('#npBars span'));
  let npSeeking = false;

  const hubGeminiIcon = document.getElementById('hubGeminiIcon');
  const hubClaudeIcon = document.getElementById('hubClaudeIcon');
  for (const [icon,src] of [[hubGeminiIcon,'assets/rei/rei_avatar.webp'],[hubClaudeIcon,'assets/shiro/shiro_avatar.webp'],[npBrandIcon,'assets/layer_center_head.webp']]) {
    if (!icon) continue;
    const avatar = new Image();
    avatar.alt='';
    avatar.src=src;
    icon.replaceChildren(avatar);
  }

  function syncActivePanelDataset() {
    const vp = document.getElementById('viewport');
    if (!vp) return;
    if (activeHubId) {
      vp.dataset.activePanel = activeHubId === 'gemini' ? 'hubGemini' : (activeHubId === 'claude' ? 'hubClaude' : 'hubGpt');
    } else if (drawer && drawer.classList.contains('open')) {
      vp.dataset.activePanel = 'drawer:' + activeDrawerTab;
    } else {
      vp.dataset.activePanel = 'none';
    }
    vp.dataset.devDockVisible = dock.classList.contains('hidden-ui') ? 'false' : 'true';
    if (typeof syncAmbientClockVisibility === 'function') syncAmbientClockVisibility();
  }

  const DEFAULT_COVER_FALLBACK = 'assets/layer_center_head.webp';
  const trackIntroCardEl = document.getElementById('trackIntroCard');
  const trackIntroCoverImg = document.getElementById('trackIntroCoverImg');
  const trackIntroEyebrowEl = document.getElementById('trackIntroEyebrow');
  const trackIntroTitleEl = document.getElementById('trackIntroTitle');
  const trackIntroArtistEl = document.getElementById('trackIntroArtist');
  const trackIntroLineEl = document.getElementById('trackIntroLine');

  const embeddedCoverCache = new Map();
  let activeTrackCover = { key: '', url: '', source: 'fallback' };
  let coverLoadSeq = 0;

  function applyTrackCoverToUi(url, source) {
    const finalUrl = url || DEFAULT_COVER_FALLBACK;
    const isCustomArt = source === 'embedded' || source === 'smtc';
    if (npCoverImg && npCoverWrap) {
      if (npCoverImg.getAttribute('src') !== finalUrl) npCoverImg.src = finalUrl;
      npCoverWrap.classList.toggle('custom-art', isCustomArt);
    }
    if (trackIntroCoverImg && trackIntroCoverImg.getAttribute('src') !== finalUrl) {
      trackIntroCoverImg.src = finalUrl;
    }
    const vp = document.getElementById('viewport');
    if (vp) vp.dataset.trackCoverSource = source || 'fallback';
  }

  async function loadEmbeddedCoverForTrack(cacheKey, sourceOrFile) {
    const seq = ++coverLoadSeq;
    const key = String(cacheKey || '');
    if (key && embeddedCoverCache.has(key)) {
      const cached = embeddedCoverCache.get(key);
      if (seq !== coverLoadSeq) return cached;
      activeTrackCover = cached
        ? { key, url: cached.url, source: 'embedded' }
        : { key, url: '', source: 'fallback' };
      if (!(weMedia.active && !audioState.playing)) {
        applyTrackCoverToUi(activeTrackCover.url, activeTrackCover.source);
      }
      return cached;
    }

    try {
      let bytes = null;
      if (typeof sourceOrFile === 'string' && sourceOrFile) {
        // Fast partial fetch of first 1 MB covers ID3v2 headers + embedded album art immediately
        let res = await fetch(sourceOrFile, { headers: { Range: 'bytes=0-1048575' } });
        if (!res.ok && res.status !== 206) {
          res = await fetch(sourceOrFile);
        }
        if (res.ok || res.status === 206) {
          const buf = await res.arrayBuffer();
          bytes = new Uint8Array(buf);
          // If ID3v2 header declares a tag larger than what we fetched, fetch the full tag
          if (bytes.length >= 10 && bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
            const declaredTagEnd = 10 + decodeId3Syncsafe(bytes[6], bytes[7], bytes[8], bytes[9]);
            if (declaredTagEnd > bytes.length && res.status === 206) {
              const fullRes = await fetch(sourceOrFile);
              if (fullRes.ok) bytes = new Uint8Array(await fullRes.arrayBuffer());
            }
          }
        }
      } else if (sourceOrFile && typeof sourceOrFile.arrayBuffer === 'function') {
        const sliceLen = Math.min(sourceOrFile.size || 0, 2 * 1024 * 1024);
        const headBuf = await sourceOrFile.slice(0, sliceLen).arrayBuffer();
        bytes = new Uint8Array(headBuf);
        let parsed = extractEmbeddedAudioCover(bytes);
        if (!parsed && sourceOrFile.size > sliceLen && sourceOrFile.size <= 28 * 1024 * 1024) {
          bytes = new Uint8Array(await sourceOrFile.arrayBuffer());
        }
      }

      const art = bytes ? extractEmbeddedAudioCover(bytes) : null;
      const entry = art
        ? { url: URL.createObjectURL(new Blob([art.bytes], { type: art.mime })), mime: art.mime, format: art.format }
        : null;
      if (key) embeddedCoverCache.set(key, entry);
      if (seq !== coverLoadSeq) return entry;

      activeTrackCover = entry
        ? { key, url: entry.url, source: 'embedded' }
        : { key, url: '', source: 'fallback' };
      if (!(weMedia.active && !audioState.playing)) {
        applyTrackCoverToUi(activeTrackCover.url, activeTrackCover.source);
      }
      return entry;
    } catch (_) {
      if (seq === coverLoadSeq) {
        activeTrackCover = { key, url: '', source: 'fallback' };
        if (!(weMedia.active && !audioState.playing)) {
          applyTrackCoverToUi('', 'fallback');
        }
      }
      return null;
    }
  }

  const updateMV=mvTimeline(document.getElementById('npMV'),audioEl,()=>scheduleSettingsSave());
  const npStructureBarEl = document.getElementById('npStructureBar');
  const npSectionCurEl = document.getElementById('npSectionCur');
  const npSectionNextEl = document.getElementById('npSectionNext');
  let lastNpStructActiveIdx = -99;

  function renderNowPlayingStructureBar(structMap) {
    if (!npStructureBarEl) return;
    npStructureBarEl.innerHTML = '';
    lastNpStructActiveIdx = -99;
    if (!structMap || !Array.isArray(structMap.sections) || !structMap.sections.length || !structMap.duration) {
      if (npSectionCurEl) {
        npSectionCurEl.textContent = structureScanStatus === 'scanning' ? 'Đang quét cấu trúc bài...' : 'Chế độ cảm nhịp trực tiếp';
      }
      if (npSectionNextEl) npSectionNextEl.textContent = '';
      return;
    }
    const totalDur = Math.max(1, Number(structMap.duration) || 1);
    const frag = document.createDocumentFragment();
    for (let i = 0; i < structMap.sections.length; i++) {
      const sec = structMap.sections[i];
      const pct = Math.max(1.2, ((sec.end - sec.start) / totalDur) * 100);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'np-struct-seg';
      btn.dataset.segIdx = String(i);
      btn.dataset.segType = sec.type;
      btn.style.flex = `${pct.toFixed(3)} 0 0`;
      btn.style.background = sec.color || '#a78bfa';
      btn.title = `${sec.label} (${formatTime(sec.start)} – ${formatTime(sec.end)}) · Bấm để tua tới`;
      btn.setAttribute('aria-label', `Tua tới ${sec.label} lúc ${formatTime(sec.start)}`);
      btn.addEventListener('click', () => {
        if (!Number.isFinite(sec.start)) return;
        audioEl.currentTime = Math.max(0, sec.start + 0.05);
        lyricState.dirty = true;
        if (audioEl.paused) {
          ensureAudioContext();
          audioEl.play().then(() => setPlayUI(true)).catch(() => {});
        }
        updateMetersUI();
      });
      frag.appendChild(btn);
    }
    npStructureBarEl.appendChild(frag);
    updateNowPlayingStructureActive(lookupStructureAtTime(structMap, Number(audioEl.currentTime) || 0), true);
  }

  function updateNowPlayingStructureActive(structSnap, force = false) {
    if (!npStructureBarEl && !npSectionCurEl) return;
    if (!structSnap || !structSnap.active || !structSnap.section) {
      if (force || lastNpStructActiveIdx !== -1) {
        lastNpStructActiveIdx = -1;
        if (npSectionCurEl) {
          npSectionCurEl.textContent = structureScanStatus === 'scanning' ? 'Đang quét cấu trúc bài...' : 'Cảm nhịp trực tiếp (24-band)';
        }
        if (npSectionNextEl) npSectionNextEl.textContent = '';
      }
      return;
    }
    if (!force && structSnap.index === lastNpStructActiveIdx) return;
    lastNpStructActiveIdx = structSnap.index;
    if (npStructureBarEl) {
      const segs = npStructureBarEl.querySelectorAll('.np-struct-seg');
      segs.forEach((el, idx) => el.classList.toggle('active', idx === structSnap.index));
    }
    if (npSectionCurEl) {
      const sec = structSnap.section;
      const envName = (VERSE_ENVIRONMENTS[sec.envIdx] && VERSE_ENVIRONMENTS[sec.envIdx].shortLabel) || '';
      npSectionCurEl.textContent = envName ? `${sec.label} · ${envName}` : sec.label;
    }
    if (npSectionNextEl) {
      npSectionNextEl.textContent = structSnap.nextSection
        ? `Kế tiếp: ${structSnap.nextSection.label} (${formatTime(structSnap.nextSection.start)})`
        : 'Đoạn cuối';
    }
  }

  function recomputeActiveSongStructureWithLyrics() {
    if (!activeStructureKey) return;
    const cachedEnv = songPcmEnvCache.get(activeStructureKey);
    if (!cachedEnv) return;
    // Do not overwrite user-loaded external JSON structure maps
    if (activeSongStructure && activeSongStructure.source === 'external_json') return;
    const nextMap = analyzeSongStructureFromEnvelopes(cachedEnv, lyricState.lines || [], { trackSeed: activeStructureSeed });
    songStructureCache.set(activeStructureKey, nextMap);
    activeSongStructure = nextMap;
    structureScanStatus = 'ready';
    renderNowPlayingStructureBar(nextMap);
  }

  async function analyzeTrackStructureOffline(trackKey, sourceOrFile, trackSeed = 0) {
    const seq = ++structureScanSeq;
    const key = String(trackKey || '');
    activeStructureKey = key;
    activeStructureSeed = Number(trackSeed) || 0;

    if (key && songPcmEnvCache.has(key)) {
      const envData = songPcmEnvCache.get(key);
      const map = analyzeSongStructureFromEnvelopes(envData, lyricState.lines || [], { trackSeed: activeStructureSeed });
      songStructureCache.set(key, map);
      activeSongStructure = map;
      structureScanStatus = 'ready';
      renderNowPlayingStructureBar(map);
      return map;
    }

    activeSongStructure = null;
    structureScanStatus = 'scanning';
    renderNowPlayingStructureBar(null);

    try {
      let arrayBuf = null;
      if (typeof sourceOrFile === 'string') {
        const res = await fetch(sourceOrFile);
        if (!res.ok) throw new Error('fetch failed');
        arrayBuf = await res.arrayBuffer();
      } else if (sourceOrFile && typeof sourceOrFile.arrayBuffer === 'function') {
        arrayBuf = await sourceOrFile.arrayBuffer();
      }
      if (!arrayBuf || seq !== structureScanSeq) return null;

      const AudioCtxCtor = window.OfflineAudioContext || window.AudioContext || window.webkitAudioContext;
      if (!AudioCtxCtor) throw new Error('no audio ctx');
      let audioBuf = null;
      if (window.OfflineAudioContext) {
        const tmpOff = new window.OfflineAudioContext(1, 1, 22050);
        audioBuf = await tmpOff.decodeAudioData(arrayBuf.slice(0));
      } else {
        const tmpCtx = new AudioCtxCtor();
        audioBuf = await tmpCtx.decodeAudioData(arrayBuf.slice(0));
        if (typeof tmpCtx.close === 'function') tmpCtx.close().catch(() => {});
      }
      if (!audioBuf || seq !== structureScanSeq) return null;

      // Mix down to mono Float32Array (zero extra allocations if already mono)
      const ch0 = audioBuf.getChannelData(0);
      let mono = ch0;
      if (audioBuf.numberOfChannels > 1) {
        const ch1 = audioBuf.getChannelData(1);
        mono = new Float32Array(ch0.length);
        for (let i = 0; i < ch0.length; i++) {
          mono[i] = (ch0[i] + ch1[i]) * 0.5;
        }
      }

      const envData = extractAudioBandEnvelopesFromPcm(mono, audioBuf.sampleRate, { frameSec: 0.20 });
      if (key) songPcmEnvCache.set(key, envData);
      if (seq !== structureScanSeq) return null;

      const map = analyzeSongStructureFromEnvelopes(envData, lyricState.lines || [], { trackSeed: activeStructureSeed });
      if (key) songStructureCache.set(key, map);
      activeSongStructure = map;
      structureScanStatus = 'ready';
      renderNowPlayingStructureBar(map);
      return map;
    } catch (_) {
      if (seq === structureScanSeq) {
        activeSongStructure = null;
        structureScanStatus = 'error';
        renderNowPlayingStructureBar(null);
      }
      return null;
    }
  }

  window.__loadExternalStructureJson = (rawJson) => {
    const parsed = parseExternalStructureJson(rawJson, Number(audioEl.duration) || 0);
    if (!parsed) return null;
    activeSongStructure = parsed;
    structureScanStatus = 'ready';
    if (activeStructureKey) songStructureCache.set(activeStructureKey, parsed);
    renderNowPlayingStructureBar(parsed);
    return parsed;
  };

  function syncTrackIntroCardVisual(snap) {
    if (!trackIntroCardEl) return;
    if (!snap || !snap.active || snap.cardAlpha <= 0.004) {
      trackIntroCardEl.style.opacity = '0';
      trackIntroCardEl.style.transform = 'translate3d(-18px, 0, 0) scale(0.985)';
      trackIntroCardEl.setAttribute('aria-hidden', 'true');
      return;
    }
    trackIntroCardEl.setAttribute('aria-hidden', 'false');
    trackIntroCardEl.style.opacity = snap.cardAlpha.toFixed(3);
    trackIntroCardEl.style.transform = `translate3d(${snap.slideX.toFixed(1)}px, 0, 0) scale(${(0.985 + 0.015 * snap.cardAlpha).toFixed(4)})`;
    if (trackIntroLineEl) {
      const prof = (lastCineParams && lastCineParams.profile) ? lastCineParams.profile : getCinemaLookProfile(cfg.cinemaLook);
      const rim = prof ? prof.rimRgb : '196, 181, 253';
      trackIntroLineEl.style.transform = `scaleX(${Math.max(0.02, Math.min(1, snap.shimmer)).toFixed(3)})`;
      trackIntroLineEl.style.background = `linear-gradient(90deg, rgba(${rim}, 0.22), rgba(${rim}, 0.92), rgba(255, 255, 255, 0.94))`;
    }
  }

  function triggerTrackChangeIntroNow(meta = {}) {
    triggerTrackIntro(trackIntroState, meta, { reducedMotion: prefersReducedMotion });
    if (trackIntroEyebrowEl) trackIntroEyebrowEl.textContent = trackIntroState.eyebrow;
    if (trackIntroTitleEl) trackIntroTitleEl.textContent = trackIntroState.title;
    if (trackIntroArtistEl) trackIntroArtistEl.textContent = trackIntroState.artist || 'Audio Track';
    const artUrl = meta.coverUrl || activeTrackCover.url || DEFAULT_COVER_FALLBACK;
    if (trackIntroCoverImg) trackIntroCoverImg.src = artUrl;
    // Kick subtle immediate frame update so card responds without delay
    lastTrackIntro = stepTrackIntro(trackIntroState, 0.016, {
      reducedMotion: prefersReducedMotion,
      holdProgress: holdState.active ? holdState.progress : 0
    });
    syncTrackIntroCardVisual(lastTrackIntro);
  }

  function syncNowPlayingTrack(rawTitle) {
    if (weMedia.active && !audioState.playing) {
      const displayTitle = String(weMedia.title || 'Đang phát trên Windows')
        .replace(/\s*[-–|]\s*YouTube(?:\s+Music)?\s*$/i, '')
        .trim();
      const displayArtist = String(weMedia.artist || 'Wallpaper Engine Media')
        .replace(/\s*-\s*Topic\s*$/i, '')
        .trim();
      if (npTitleEl) npTitleEl.textContent = displayTitle || weMedia.title || 'Đang phát trên Windows';
      if (npArtistEl) npArtistEl.textContent = displayArtist || weMedia.artist || 'Wallpaper Engine Media';
      if (weMedia.thumbnail) {
        applyTrackCoverToUi(weMedia.thumbnail, 'smtc');
      } else {
        applyTrackCoverToUi('', 'fallback');
      }
      if (npPlayIcon) {
        npPlayIcon.innerHTML = weMedia.playing
          ? '<path d="M6 5h4v14H6zm8 0h4v14h-4z"/>'
          : '<path d="M8 5v14l11-7z"/>';
      }
      if (npStateBadge) {
        npStateBadge.textContent = weMedia.playing
          ? (weMedia.hasTimeline ? 'Đang phát · PC' : 'Đang phát · Ước lượng')
          : 'Tạm dừng · PC';
      }
      return;
    }
    const meta = parseTrackMetadata(rawTitle || trackTitle.textContent);
    if (npTitleEl) npTitleEl.textContent = meta.title;
    if (npArtistEl) npArtistEl.textContent = meta.artist;
    if (trackIntroTitleEl) trackIntroTitleEl.textContent = meta.title;
    if (trackIntroArtistEl) trackIntroArtistEl.textContent = meta.artist;
    if (activeTrackCover.url) {
      applyTrackCoverToUi(activeTrackCover.url, activeTrackCover.source);
    } else {
      applyTrackCoverToUi('', 'fallback');
    }
    if (npStateBadge) npStateBadge.textContent = audioState.playing ? 'Đang phát' : 'Tạm dừng';
  }
  onWeMediaUpdate = () => syncNowPlayingTrack(trackTitle.textContent);
  syncNowPlayingTrack(trackTitle.textContent);

  function setActiveHub(hubId) {
    activeHubId = hubId || null;
    document.body.classList.toggle('hub-open', Boolean(activeHubId));
    if (hubGemini) hubGemini.classList.toggle('open', activeHubId === 'gemini');
    if (hubClaude) hubClaude.classList.toggle('open', activeHubId === 'claude');
    if (nowPlayingCard) nowPlayingCard.classList.toggle('open', activeHubId === 'gpt');
    if (focusScrim) {
      if (activeHubId === 'gemini') focusScrim.dataset.side = 'left';
      else if (activeHubId === 'claude') focusScrim.dataset.side = 'right';
      else if (activeHubId === 'gpt') focusScrim.dataset.side = 'bottom';
      focusScrim.classList.toggle('open', Boolean(activeHubId));
    }
    if (activeHubId) {
      const fChar = resolveHubFocusChar(activeHubId);
      if (fChar) holdState.lastChar = fChar;
      setDrawerOpen(false);
      syncSliders();
      syncHubToggles();
      if (activeHubId === 'gpt') {
        syncNowPlayingTrack(trackTitle.textContent);
        updateMetersUI();
      }
    }
    syncActivePanelDataset();
  }

  document.getElementById('closeGeminiHub').addEventListener('click', () => setActiveHub(null));
  document.getElementById('closeClaudeHub').addEventListener('click', () => setActiveHub(null));
  document.getElementById('closeNpBtn').addEventListener('click', () => setActiveHub(null));

  document.getElementById('hubOpenFilterStudio').addEventListener('click', () => {
    setActiveHub(null);
    activateDrawerTab('filters', 'Rei · Hậu kỳ & Ánh sáng');
    setDrawerOpen(true);
  });
  document.getElementById('hubResetGraphics').addEventListener('click', () => {
    activeFxPreset = 'aurora';
    Object.assign(cfg, FX_PRESETS.aurora, {
      glow: 1.0,
      particles: true,
      lyricBehind: true,
      autoDirector: true,
      dropShowIntensity: 1.0,
      timeMode: 'auto',
      weatherMode: 'clear',
      weatherIntensity: 1.0,
      showCornerClock: true,
      cinemaMode: true,
      cinemaScope: true,
      cinemaShotMode: 'auto',
      cinemaLook: 'anime',
      dofFocusMode: 'auto',
      verseEnv: true,
      triggerSens: 1.0,
      trigSub: true,
      trigBass: true,
      trigVocal: true,
      trigAir: true
    });
    setTimeMode('auto', { silent: true });
    setWeatherMode('clear', { silent: true });
    setCinemaLook('anime', { silent: true });
    setDofFocusMode('auto', { silent: true });
    setVerseEnv(true, { silent: true });
    resetVerseEnvironmentState(verseEnvState, 0, false);
    syncVerseEnvUI();
    setShowCornerClock(true);
    setFiltersMaster(true);
    setLyricBehind(true);
    setAutoDirector(true);
    setCinemaMode(true);
    setCinemaScope(true);
    setCinemaShotMode('auto', { silent: true });
    syncCinemaUI();
    document.getElementById('chkParticles').checked = true;
    syncSliders();
    syncHubToggles();
    syncPresetButtons();
    saveUserSettingsNow();
    showToast('Đã đặt lại đồ họa & khí quyển mặc định');
  });

  document.getElementById('hubOpenRigStudio').addEventListener('click', () => {
    setActiveHub(null);
    activateDrawerTab('rig', 'Shiro · Studio 32 lớp');
    setDrawerOpen(true);
  });
  document.getElementById('hubResetRig').addEventListener('click', () => {
    document.getElementById('resetRigBtn').click();
    syncHubToggles();
    syncPresetButtons();
  });

  function getActiveHubDuration() {
    if (weMedia.active && !audioState.playing) {
      if (weMedia.duration > 0) return weMedia.duration;
      if (weMedia.fallbackDuration > 0) return weMedia.fallbackDuration;
      const lastChunk = lyricState.chunks[lyricState.chunks.length - 1];
      if (lastChunk && lastChunk.end > 10) return lastChunk.end + 5;
      return 180;
    }
    const bt = BUILTIN_TRACKS.find(t => t.id === activeBuiltinTrackId);
    return (isFinite(audioEl.duration) && audioEl.duration > 0) ? audioEl.duration : (bt ? bt.durationSec : 181);
  }

  npPlayBtn.addEventListener('click', () => {
    if (weMedia.active && !audioState.playing) {
      const nowMs = performance.now();
      const curInterp = computeInterpolatedWeMediaTime(weMedia, nowMs);
      weMedia.position = Math.max(0, curInterp - weMedia.manualOffsetSec);
      weMedia.lastSyncMs = nowMs;
      weMedia.playing = !weMedia.playing;
      syncNowPlayingTrack(trackTitle.textContent);
      updateMetersUI();
      showToast(weMedia.playing ? 'Tiếp tục đồng bộ lyric' : 'Tạm dừng đồng bộ lyric');
      return;
    }
    togglePlay();
  });
  document.getElementById('npBackBtn').addEventListener('click', () => {
    if (weMedia.active && !audioState.playing) {
      weMedia.manualOffsetSec -= 10;
      showToast('Lùi mốc đồng bộ lyric -10s');
    } else {
      audioEl.currentTime = Math.max(0, audioEl.currentTime - 10);
    }
    updateMetersUI();
  });
  document.getElementById('npFwdBtn').addEventListener('click', () => {
    const dur = getActiveHubDuration();
    if (weMedia.active && !audioState.playing) {
      weMedia.manualOffsetSec += 10;
      showToast('Tiến mốc đồng bộ lyric +10s');
    } else {
      audioEl.currentTime = Math.min(dur, audioEl.currentTime + 10);
    }
    updateMetersUI();
  });
  document.getElementById('npJumpVocalBtn').addEventListener('click', () => {
    document.getElementById('lrcJumpVocalBtn').click();
  });
  document.getElementById('npUploadBtn').addEventListener('click', () => audioFileInput.click());
  document.getElementById('npLyricTabBtn').addEventListener('click', () => {
    setActiveHub(null);
    activateDrawerTab('lyrics', 'Cin · Lyric & Đồng bộ');
    setDrawerOpen(true);
  });
  npSeek.addEventListener('pointerdown', () => { npSeeking = true; });
  npSeek.addEventListener('input', () => {
    const dur = getActiveHubDuration();
    const tSec = (parseFloat(npSeek.value) / 1000) * dur;
    npTimeCur.textContent = formatTime(tSec);
  });
  npSeek.addEventListener('change', () => {
    const dur = getActiveHubDuration();
    const targetSec = (parseFloat(npSeek.value) / 1000) * dur;
    if (weMedia.active && !audioState.playing) {
      const baseNow = computeInterpolatedWeMediaTime(weMedia, performance.now()) - weMedia.manualOffsetSec;
      weMedia.manualOffsetSec = targetSec - baseNow;
      showToast(`Đã căn lại mốc lyric PC về ${formatTime(targetSec)}`);
    } else {
      audioEl.currentTime = targetSec;
    }
    npSeeking = false;
    updateMetersUI();
  });

  onCharacterClickHandler = (charKey) => {
    const action = resolveCharacterClickAction(charKey);
    if (!action || action.type !== 'hub') return;
    setActiveHub(activeHubId === action.hubId ? null : action.hubId);
  };

  window.addEventListener('keydown', (e) => {
    if (window.__KNR_NO_WEBGL) return;
    const tag = e.target && e.target.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable);
    if (e.key === 'Escape') {
      if (activeHubId) setActiveHub(null);
      else if (drawer.classList.contains('open')) setDrawerOpen(false);
      else if (soloState.target || soloState.displayChar) exitSoloCharacter();
    } else if (!isTyping && !e.ctrlKey && !e.metaKey && !e.altKey && (soloState.target || soloState.displayChar)) {
      const order = ['left', 'center', 'right'].filter(k => SOLO_CHARACTER_SCENES[k] && SOLO_CHARACTER_SCENES[k].enabled);
      const cur = soloState.target || soloState.displayChar;
      const idx = order.indexOf(cur);
      if (order.length > 1 && idx >= 0 && (e.key === 'ArrowRight' || e.key === ']')) {
        e.preventDefault();
        enterSoloCharacter(order[(idx + 1) % order.length]);
      } else if (order.length > 1 && idx >= 0 && (e.key === 'ArrowLeft' || e.key === '[')) {
        e.preventDefault();
        enterSoloCharacter(order[(idx + order.length - 1) % order.length]);
      }
    }
  });

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function setPlayUI(isPlaying) {
    audioState.playing = isPlaying;
    playBtn.classList.toggle('active', isPlaying);
    const svgHtml = isPlaying
      ? '<rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/>'
      : '<path d="M8 5v14l11-7z"/>';
    playIcon.innerHTML = svgHtml;
    if (npPlayIcon) npPlayIcon.innerHTML = svgHtml;
    if (nowPlayingCard) nowPlayingCard.classList.toggle('playing', isPlaying);
    syncNowPlayingTrack(trackTitle.textContent);
  }

  async function togglePlay() {
    ensureAudioContext();
    if (audioEl.paused) {
      try { await audioEl.play(); setPlayUI(true); }
      catch (_) { showToast('Bấm lại để cho phép phát nhạc'); }
    } else {
      audioEl.pause(); setPlayUI(false);
    }
  }
  playBtn.addEventListener('click', togglePlay);
  audioEl.addEventListener('ended', () => setPlayUI(false));

  const switchTrackBtn = document.getElementById('switchTrackBtn');
  const builtinTrackBtns = Array.from(document.querySelectorAll('[data-builtin-track]'));

  function syncBuiltinTrackButtons() {
    const bt = BUILTIN_TRACKS.find(t => t.id === activeBuiltinTrackId);
    builtinTrackBtns.forEach(btn => {
      btn.classList.toggle('active', !hasCustomAudio && btn.dataset.builtinTrack === activeBuiltinTrackId);
    });
    if (switchTrackBtn && bt) {
      switchTrackBtn.textContent = `Bài ${bt.index}/${BUILTIN_TRACKS.length}`;
      switchTrackBtn.title = `Đang chọn: ${bt.fullTitle} · Bấm để chuyển bài test khác`;
    }
  }

  async function selectBuiltinTrack(trackId, opts = {}) {
    const bt = BUILTIN_TRACKS.find(t => t.id === trackId) || BUILTIN_TRACKS[0];
    if (!bt) return;
    const wasPlaying = !audioEl.paused;
    activeBuiltinTrackId = bt.id;
    hasCustomAudio = false;
    audioEl.pause();
    audioEl.src = bt.src;
    audioEl.currentTime = 0;
    trackTitle.textContent = bt.fullTitle;
    // Reset stale cover only if switching to a track not yet cached, then extract embedded album art immediately
    const cachedArt = embeddedCoverCache.get(bt.src);
    activeTrackCover = cachedArt
      ? { key: bt.src, url: cachedArt.url, source: 'embedded' }
      : { key: bt.src, url: '', source: 'fallback' };
    syncNowPlayingTrack(bt.fullTitle);
    loadEmbeddedCoverForTrack(bt.src, bt.src);
    const lrcIn = document.getElementById('lrcQueryInput');
    if (lrcIn) lrcIn.value = bt.fullTitle;
    applySavedOffsetForTrack(bt.fullTitle);
    loadLrcText(bt.lyrics, bt.statusMsg, 'sample');
    if (npTimeDur) npTimeDur.textContent = '--:--';
    if (npLyricCurEl && npLyricNextEl) {
      const firstChunk = (lyricState.chunks && lyricState.chunks[0]) || null;
      const meta = parseTrackMetadata(bt.fullTitle);
      npLyricCurEl.textContent = firstChunk ? firstChunk.text : meta.title;
      npLyricNextEl.textContent = 'Bấm phát hoặc tua tới đoạn có lời';
    }
    syncBuiltinTrackButtons();
    updateMetersUI();
    saveUserSettingsNow();
    const seedMap = { naive: 0, pupstar: 1, spellcaster: 2, livelearn: 3, riddance: 4, heavensays: 5, magicaldoctor: 6, idiot: 7 };
    const trackSeed = (bt.id in seedMap) ? seedMap[bt.id] : 0;
    analyzeTrackStructureOffline(bt.src, bt.src, trackSeed);
    if (!opts.silent) {
      resetVerseEnvironmentState(verseEnvState, trackSeed, Boolean(cfg.verseEnv));
      lastVerseEnv = stepVerseEnvironmentDirector(verseEnvState, { playing: Boolean(opts.autoPlay || wasPlaying) }, 0.016, { enabled: cfg.verseEnv, reducedMotion: prefersReducedMotion });
      if (typeof syncVerseEnvUI === 'function') syncVerseEnvUI();
      if (typeof updateAmbientClockUI === 'function') { lastClockKey = ''; updateAmbientClockUI(); }
      const meta = parseTrackMetadata(bt.fullTitle);
      triggerTrackChangeIntroNow({
        title: meta.title,
        artist: meta.artist,
        eyebrow: `Bài ${bt.index} / ${BUILTIN_TRACKS.length}`,
        coverUrl: cachedArt ? cachedArt.url : ''
      });
    } else {
      resetVerseEnvironmentState(verseEnvState, 0, false);
      if (typeof syncVerseEnvUI === 'function') syncVerseEnvUI();
    }
    if (opts.autoPlay || wasPlaying) {
      ensureAudioContext();
      try { await audioEl.play(); setPlayUI(true); } catch (_) { setPlayUI(false); }
    } else {
      setPlayUI(false);
    }
  }

  if (switchTrackBtn) {
    switchTrackBtn.addEventListener('click', () => {
      const curIdx = BUILTIN_TRACKS.findIndex(t => t.id === activeBuiltinTrackId);
      const nextTrack = BUILTIN_TRACKS[(curIdx + 1) % BUILTIN_TRACKS.length];
      selectBuiltinTrack(nextTrack.id, { autoPlay: !audioEl.paused });
    });
  }
  builtinTrackBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      selectBuiltinTrack(btn.dataset.builtinTrack, { autoPlay: !audioEl.paused });
    });
  });

  const audioFileInput = document.getElementById('audioFileInput');
  document.getElementById('uploadAudioBtn').addEventListener('click', () => audioFileInput.click());
  audioFileInput.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (customObjectUrl) URL.revokeObjectURL(customObjectUrl);
    customObjectUrl = URL.createObjectURL(file);
    audioEl.src = customObjectUrl;
    hasCustomAudio = true;
    syncBuiltinTrackButtons();
    const cleanTitle = cleanUploadedAudioFilename(file.name) || file.name.replace(/\.[^.]+$/, '');
    const matchedBuiltin = matchBuiltinTrackByTitle(file.name);
    const displayTitle = matchedBuiltin ? matchedBuiltin.fullTitle : cleanTitle;
    const fileKey = `file:${file.name}:${file.size}:${file.lastModified}`;
    trackTitle.textContent = displayTitle;
    activeTrackCover = { key: fileKey, url: '', source: 'fallback' };
    syncNowPlayingTrack(displayTitle);
    const meta = parseTrackMetadata(displayTitle);
    const matchedSeedMap = { naive: 0, pupstar: 1, spellcaster: 2, livelearn: 3, riddance: 4, heavensays: 5, magicaldoctor: 6, idiot: 7 };
    const matchedSeed = matchedBuiltin && (matchedBuiltin.id in matchedSeedMap) ? matchedSeedMap[matchedBuiltin.id] : 0;
    resetVerseEnvironmentState(verseEnvState, matchedSeed, Boolean(cfg.verseEnv));
    if (typeof syncVerseEnvUI === 'function') syncVerseEnvUI();
    triggerTrackChangeIntroNow({
      title: meta.title,
      artist: meta.artist || 'Custom Audio',
      eyebrow: 'Tệp âm thanh',
      coverUrl: ''
    });
    loadEmbeddedCoverForTrack(fileKey, file);
    analyzeTrackStructureOffline(fileKey, file, matchedSeed);
    applySavedOffsetForTrack(displayTitle);
    const lrcIn = document.getElementById('lrcQueryInput');
    if (lrcIn) lrcIn.value = displayTitle;
    if (matchedBuiltin) {
      loadLrcText(matchedBuiltin.lyrics, `Tự đồng bộ lyric từng chữ: ${matchedBuiltin.fullTitle}`, 'sample');
    } else {
      // Immediately clear sample test lyrics so built-in lyrics NEVER overlap the user's song!
      const reqToken = clearLyricsForTrackChange(`Đang tìm lyric cho "${cleanTitle}"...`);
      searchLrclib(cleanTitle, true, reqToken);
    }
    ensureAudioContext();
    try { await audioEl.play(); setPlayUI(true); showToast('Đã nạp nhạc: ' + trackTitle.textContent); }
    catch (_) { setPlayUI(false); }
  });

  const drawerToggleBtn = document.getElementById('drawerToggleBtn');
  const boneToggleBtn = document.getElementById('boneToggleBtn');
  const meshToggleBtn = document.getElementById('meshToggleBtn');
  const chkBones = document.getElementById('chkBones');
  const chkMesh = document.getElementById('chkMesh');

  function setDrawerOpen(open) {
    drawer.classList.toggle('open', open);
    drawerToggleBtn.classList.toggle('active', open);
    document.body.classList.toggle('drawer-open', open);
    if (open && activeHubId) {
      activeHubId = null;
      if (hubGemini) hubGemini.classList.remove('open');
      if (hubClaude) hubClaude.classList.remove('open');
      if (nowPlayingCard) nowPlayingCard.classList.remove('open');
      if (focusScrim) focusScrim.classList.remove('open');
    }
    syncActivePanelDataset();
  }
  drawerToggleBtn.addEventListener('click', () => setDrawerOpen(!drawer.classList.contains('open')));
  document.getElementById('closeDrawerBtn').addEventListener('click', () => setDrawerOpen(false));

  function setShowBones(val) {
    cfg.showBones = val; chkBones.checked = val;
    boneToggleBtn.classList.toggle('active', val);
    fxCanvas.style.cursor = val ? 'crosshair' : 'default';
  }
  boneToggleBtn.addEventListener('click', () => setShowBones(!cfg.showBones));
  chkBones.addEventListener('change', () => setShowBones(chkBones.checked));

  function setShowMesh(val) {
    cfg.showMesh = val; chkMesh.checked = val;
    meshToggleBtn.classList.toggle('active', val);
  }
  meshToggleBtn.addEventListener('click', () => setShowMesh(!cfg.showMesh));
  chkMesh.addEventListener('change', () => setShowMesh(chkMesh.checked));

  document.getElementById('chkAutoCam').addEventListener('change', (e) => { cfg.autoCam = e.target.checked; syncHubToggles(); scheduleSettingsSave(); });
  document.getElementById('chkParticles').addEventListener('change', (e) => { cfg.particles = e.target.checked; syncHubToggles(); scheduleSettingsSave(); });
  document.getElementById('chkShadows').addEventListener('change', (e) => { cfg.shadows = e.target.checked; syncHubToggles(); scheduleSettingsSave(); });
  const chkEyeLife = document.getElementById('chkEyeLife');
  if (chkEyeLife) chkEyeLife.addEventListener('change', (e) => { cfg.eyeLife = e.target.checked; scheduleSettingsSave(); });
  const chkAutoDirector = document.getElementById('chkAutoDirector');
  function setAutoDirector(val) {
    cfg.autoDirector = !!val;
    if (chkAutoDirector) chkAutoDirector.checked = cfg.autoDirector;
    syncHubToggles();
    scheduleSettingsSave();
  }
  if (chkAutoDirector) chkAutoDirector.addEventListener('change', (e) => setAutoDirector(e.target.checked));

  const chkCinemaMode = document.getElementById('chkCinemaMode');
  const chkCinemaScope = document.getElementById('chkCinemaScope');
  const cinemaShotBtns = Array.from(document.querySelectorAll('#cinemaShotRow [data-cinemashot]'));
  const specZoneBtns = Array.from(document.querySelectorAll('#specZoneRow [data-trigzone]'));
  const specTriggerCanvas = document.getElementById('specTriggerCanvas');
  const specTriggerCtx = specTriggerCanvas ? specTriggerCanvas.getContext('2d') : null;
  const cineShotLabelEl = document.getElementById('cineShotLabel');
  const cineTriggerLabelEl = document.getElementById('cineTriggerLabel');
  const cineLockLabelEl = document.getElementById('cineLockLabel');

  function syncCinemaUI() {
    if (chkCinemaMode) chkCinemaMode.checked = !!cfg.cinemaMode;
    if (chkCinemaScope) chkCinemaScope.checked = !!cfg.cinemaScope;
    cinemaShotBtns.forEach(b => b.classList.toggle('active', b.dataset.cinemashot === cfg.cinemaShotMode));
    const zMap = { sub: cfg.trigSub, bass: cfg.trigBass, vocal: cfg.trigVocal, air: cfg.trigAir };
    specZoneBtns.forEach(b => {
      const on = !!zMap[b.dataset.trigzone];
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    syncHubToggles();
    if (drawer && drawer.classList.contains('open') && activeDrawerTab === 'filters' && typeof updateMetersUI === 'function') updateMetersUI();
  }

  function setCinemaMode(val) {
    cfg.cinemaMode = !!val;
    syncCinemaUI();
    scheduleSettingsSave();
  }
  function setCinemaScope(val) {
    cfg.cinemaScope = !!val;
    syncCinemaUI();
    scheduleSettingsSave();
  }
  function setCinemaShotMode(mode, opts = {}) {
    const valid = mode === 'auto' || Boolean(CINEMA_SHOT_PRESETS[mode]);
    cfg.cinemaShotMode = valid ? mode : 'auto';
    if (cfg.cinemaShotMode !== 'auto') {
      cinemaDirectorState.prevShot = cinemaDirectorState.activeShot;
      cinemaDirectorState.activeShot = cfg.cinemaShotMode;
      cinemaDirectorState.shotAge = 0;
      cinemaDirectorState.transAge = 0;
      cinemaDirectorState.transitionStyle = 'rack_focus';
      cinemaDirectorState.lastTriggerBand = 'manual';
    }
    syncCinemaUI();
    scheduleSettingsSave();
    if (!opts.silent) {
      const lbl = cfg.cinemaShotMode === 'auto'
        ? 'Tự động theo phổ âm'
        : (CINEMA_SHOT_PRESETS[cfg.cinemaShotMode] ? CINEMA_SHOT_PRESETS[cfg.cinemaShotMode].label : cfg.cinemaShotMode);
      showToast('Góc máy điện ảnh: ' + lbl);
    }
  }

  if (chkCinemaMode) chkCinemaMode.addEventListener('change', (e) => setCinemaMode(e.target.checked));
  if (chkCinemaScope) chkCinemaScope.addEventListener('change', (e) => setCinemaScope(e.target.checked));
  cinemaShotBtns.forEach(btn => {
    btn.addEventListener('click', () => setCinemaShotMode(btn.dataset.cinemashot));
  });
  specZoneBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const z = btn.dataset.trigzone;
      if (z === 'sub') cfg.trigSub = !cfg.trigSub;
      else if (z === 'bass') cfg.trigBass = !cfg.trigBass;
      else if (z === 'vocal') cfg.trigVocal = !cfg.trigVocal;
      else if (z === 'air') cfg.trigAir = !cfg.trigAir;
      syncCinemaUI();
      scheduleSettingsSave();
    });
  });

  function setHudHidden(hidden) {
    dock.classList.toggle('hidden-ui', hidden);
    document.body.classList.toggle('dev-dock-visible', !hidden);
    if (hidden) setDrawerOpen(false);
    syncHubToggles();
    syncActivePanelDataset();
  }
  document.getElementById('hideUiBtn').addEventListener('click', () => setHudHidden(true));

  window.addEventListener('keydown', (e) => {
    if (window.__KNR_NO_WEBGL) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
    const k = e.key;
    if (k === 'h' || k === 'H') {
      setHudHidden(!dock.classList.contains('hidden-ui'));
    } else if (e.code === 'Space') {
      e.preventDefault();
      togglePlay();
    } else if (k === '1') {
      setActiveHub(activeHubId === 'claude' ? null : 'claude');
    } else if (k === '2') {
      setActiveHub(activeHubId === 'gpt' ? null : 'gpt');
    } else if (k === '3') {
      setActiveHub(activeHubId === 'gemini' ? null : 'gemini');
    } else if (k === 'm' || k === 'M') {
      audioEl.muted = !audioEl.muted;
      showToast(audioEl.muted ? 'Đã tắt tiếng' : 'Đã bật lại âm thanh');
    } else if (k === 'w' || k === 'W') {
      const nextW = cycleEnumOption(['clear', 'rain', 'snow', 'sakura'], cfg.weatherMode);
      setWeatherMode(nextW);
    } else if (k === 't' || k === 'T') {
      const nextT = cycleEnumOption(['auto', 'dawn', 'day', 'dusk', 'night'], cfg.timeMode);
      setTimeMode(nextT);
    } else if (k === 'c' || k === 'C') {
      const nextShot = cycleEnumOption(['auto', ...CINEMA_SHOT_ORDER], cfg.cinemaShotMode);
      setCinemaShotMode(nextShot);
    } else if (k === 'v' || k === 'V') {
      const nextLook = cycleEnumOption(Object.keys(CINEMA_LOOKS), cfg.cinemaLook);
      setCinemaLook(nextLook);
    } else if (k === 'e' || k === 'E') {
      triggerNextVerseEnv();
    } else if (k === 'a' || k === 'A') {
      setAmbientEnabled(!cfg.ambientEnabled);
    } else if (k === 'f' || k === 'F') {
      const nextF = cycleEnumOption(DOF_FOCUS_MODES, cfg.dofFocusMode);
      setDofFocusMode(nextF);
    }
  });

  const sliderMap = [
    ['slShotMode', 'valShotMode', 'shotMode', v => ['Gốc','Theo nhạc','Lượn vòng','Cận cảnh'][Math.round(v)]],
    ['slShiroAct', 'valShiroAct', 'shiroAct', v => Math.round(v*100)+'%'],
    ['slReiAct', 'valReiAct', 'reiAct', v => Math.round(v*100)+'%'],
    ['slParallax', 'valParallax', 'parallax', v => v.toFixed(2)],
    ['slAudio',    'valAudio',    'audio',    v => v.toFixed(2)],
    ['slSpring',   'valSpring',   'spring',   v => v.toFixed(2)],
    ['slHair',     'valHair',     'hair',     v => v.toFixed(2)],
    ['slBreath',   'valBreath',   'breath',   v => v.toFixed(2)],
    ['slBlinkSpeed', 'valBlinkSpeed', 'blinkSpeed', v => v.toFixed(2) + 'x'],
    ['slGlow',       'valGlow',       'glow',       v => v.toFixed(2)],
    ['slBgFg',       'valBgFg',       'bgFg',       v => v.toFixed(2)],
    ['slGlitchThresh', 'valGlitchThresh', 'glitchThresh', v => v.toFixed(2)],
    ['slShadow',     'valShadow',     'shadow',     v => v.toFixed(2)],
    ['slShadowSoft', 'valShadowSoft', 'shadowSoft', v => v.toFixed(2)],
    ['slVol',        'valVol',        'volume',     v => Math.round(v * 100) + '%'],
    ['slMusicPunch', 'valMusicPunch', 'musicPunch', v => v.toFixed(2)],
    ['slLyricOffset','valLyricOffset','lyricOffsetMs', v => (v > 0 ? '+' : '') + Math.round(v) + ' ms'],
    ['slLyricScale', 'valLyricScale', 'lyricScale', v => v.toFixed(2)],
    ['slWeather',    'valWeather',    'weatherIntensity',  v => Math.round(v * 100) + '%'],
    ['slDropShow',   'valDropShow',   'dropShowIntensity', v => Math.round(v * 100) + '%'],
    ['slTriggerSens','valTriggerSens','triggerSens',       v => Math.round(v * 100) + '%'],
    ['slFxFisheye',  'valFxFisheye',  'fxFisheye',  v => v.toFixed(2)],
    ['slFxChroma',   'valFxChroma',   'fxChroma',   v => v.toFixed(2)],
    ['slFxRays',     'valFxRays',     'fxRays',     v => v.toFixed(2)],
    ['slFxGlitch',   'valFxGlitch',   'fxGlitch',   v => v.toFixed(2)],
    ['slFxDetail', 'valFxDetail', 'fxDetail', v => v.toFixed(2)],
    ['slFxGrade',    'valFxGrade',    'fxGrade',    v => v.toFixed(2)],
    ['slFxGrain',    'valFxGrain',    'fxGrain',    v => v.toFixed(2)],
    ['slFxMotionBlur', 'valFxMotionBlur', 'fxMotionBlur', v => v.toFixed(2)],
    ['slFxCinematic',  'valFxCinematic',  'fxCinematic',  v => v.toFixed(2)],
    ['slFxMist',       'valFxMist',       'fxMist',       v => v.toFixed(2)],
    ['slFxRainGlass',  'valFxRainGlass',  'fxRainGlass',  v => v.toFixed(2)],
    ['slFxFurSheen',   'valFxFurSheen',   'fxFurSheen',   v => v.toFixed(2)],
    ['slFxEyeCatch',   'valFxEyeCatch',   'fxEyeCatch',   v => v.toFixed(2)],
    ['slFxLapBounce',  'valFxLapBounce',  'fxLapBounce',  v => v.toFixed(2)],
    ['slFxDropCrt',    'valFxDropCrt',    'fxDropCrt',    v => v.toFixed(2)],
    ['slFxDof',        'valFxDof',        'fxDof',        v => v.toFixed(2)],
    ['slFxRimLight',   'valFxRimLight',   'fxRimLight',   v => v.toFixed(2)],
    ['slFxPrismRoom', 'valFxPrismRoom', 'prismRoom', v => v.toFixed(2)],
    ['slFxWordTrail', 'valFxWordTrail', 'wordTrail', v => v.toFixed(2)],
    ['slFxWordAccent', 'valFxWordAccent', 'wordAccent', v => v.toFixed(2)],
    ['slFxAurora', 'valFxAurora', 'fxAurora', v => v.toFixed(2)],
    ['slFxDepthAtmos', 'valFxDepthAtmos', 'fxDepthAtmos', v => v.toFixed(2)],
    ['slFxSketch',   'valFxSketch',   'fxSketch',   v => Math.round(v * 100) + '%'],
    // Dedicated Wallpaper Engine Character Hub sliders (bidirectionally synced)
    ['hubSlWeather',    'hubValWeather',    'weatherIntensity', v => Math.round(v * 100) + '%'],
    ['hubSlFisheye',    'hubValFisheye',    'fxFisheye', v => v.toFixed(2)],
    ['hubSlGlow',       'hubValGlow',       'glow',      v => v.toFixed(2)],
    ['hubSlChroma',     'hubValChroma',     'fxChroma',  v => v.toFixed(2)],
    ['hubSlDetail', 'hubValDetail', 'fxDetail', v => v.toFixed(2)],
    ['hubSlGrade',      'hubValGrade',      'fxGrade',   v => v.toFixed(2)],
    ['hubSlMotionBlur', 'hubValMotionBlur', 'fxMotionBlur', v => v.toFixed(2)],
    ['hubSlCinematic',  'hubValCinematic',  'fxCinematic',  v => v.toFixed(2)],
    ['hubSlMist',       'hubValMist',       'fxMist',       v => v.toFixed(2)],
    ['hubSlRainGlass',  'hubValRainGlass',  'fxRainGlass',  v => v.toFixed(2)],
    ['hubSlFurSheen',   'hubValFurSheen',   'fxFurSheen',   v => v.toFixed(2)],
    ['hubSlEyeCatch',   'hubValEyeCatch',   'fxEyeCatch',   v => v.toFixed(2)],
    ['hubSlLapBounce',  'hubValLapBounce',  'fxLapBounce',  v => v.toFixed(2)],
    ['hubSlDropCrt',    'hubValDropCrt',    'fxDropCrt',    v => v.toFixed(2)],
    ['hubSlDof',        'hubValDof',        'fxDof',        v => v.toFixed(2)],
    ['hubSlRimLight',   'hubValRimLight',   'fxRimLight',   v => v.toFixed(2)],
    ['hubSlPrismRoom', 'hubValPrismRoom', 'prismRoom', v => v.toFixed(2)],
    ['hubSlWordTrail', 'hubValWordTrail', 'wordTrail', v => v.toFixed(2)],
    ['hubSlWordAccent', 'hubValWordAccent', 'wordAccent', v => v.toFixed(2)],
    ['hubSlAurora', 'hubValAurora', 'fxAurora', v => v.toFixed(2)],
    ['hubSlDepthAtmos', 'hubValDepthAtmos', 'fxDepthAtmos', v => v.toFixed(2)],
    ['hubSlDropShow',   'hubValDropShow',   'dropShowIntensity', v => Math.round(v * 100) + '%'],
    ['hubSlSketch',     'hubValSketch',     'fxSketch',  v => Math.round(v * 100) + '%'],
    ['hubSlShotMode', 'hubValShotMode', 'shotMode', v => ['Gốc','Theo nhạc','Lượn vòng','Cận cảnh'][Math.round(v)]],
    ['hubSlShiroAct', 'hubValShiroAct', 'shiroAct', v => Math.round(v*100)+'%'],
    ['hubSlReiAct', 'hubValReiAct', 'reiAct', v => Math.round(v*100)+'%'],
    ['hubSlParallax',   'hubValParallax',   'parallax',  v => v.toFixed(2)],
    ['hubSlAudio',      'hubValAudio',      'audio',     v => v.toFixed(2)],
    ['hubSlSpring',     'hubValSpring',     'spring',    v => v.toFixed(2)],
    ['hubSlVol',        'hubValVol',        'volume',    v => Math.round(v * 100) + '%'],
    ['hubSlAmbientVol', 'hubValAmbientVol', 'ambientVolume', v => Math.round(v * 100) + '%']
  ];

  if (IS_SOFTWARE_GL) {
    for (const id of ["hubSlDetail", "slFxDetail"]) {
      const input = document.getElementById(id);
      if (input) {
        input.disabled = true;
        input.title = "Độ nét đường viền cần WebGL tăng tốc bằng GPU";
      }
    }
  }

  function syncSliders() {
    for (const [slId, valId, key, fmt] of sliderMap) {
      const sl = document.getElementById(slId);
      const vl = document.getElementById(valId);
      if (sl) sl.value = cfg[key];
      if (vl) vl.textContent = fmt(cfg[key]);
    }
    audioEl.volume = cfg.volume;
  }

  const ambientChanBtns = Array.from(document.querySelectorAll('#hubAmbientChanRow [data-ambchan]'));
  function syncAmbientChannelButtons() {
    const cMap = { rain: cfg.ambientRain, wind: cfg.ambientWind, purr: cfg.ambientPurr, vinyl: cfg.ambientVinyl };
    ambientChanBtns.forEach(b => {
      const on = !!cMap[b.dataset.ambchan];
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function setAmbientEnabled(val, opts = {}) {
    cfg.ambientEnabled = !!val;
    syncHubToggles();
    syncAmbientChannelButtons();
    scheduleSettingsSave();
    if (!opts.silent) {
      showToast(cfg.ambientEnabled ? 'Âm thanh nền thư giãn: Đang bật' : 'Âm thanh nền thư giãn: Đã tắt');
    }
  }

  function syncHubToggles() {
    const map = [
      ['hubNightTheme', cfg.nightTheme],
      ['hubShowClock', cfg.showCornerClock],
      ['hubFiltersMaster', cfg.filtersMaster],
      ['hubAutoDirector', cfg.autoDirector],
      ['hubVerseEnv', cfg.verseEnv],
      ['hubCinemaMode', cfg.cinemaMode],
      ['hubCinemaScope', cfg.cinemaScope],
      ['hubLyricBehind', cfg.lyricBehind],
      ['hubParticles', cfg.particles],
      ['hubAutoCam', cfg.autoCam],
      ['hubShowLyrics', cfg.showLyrics],
      ['hubShadows', cfg.shadows],
      ['hubBpmGroove', cfg.bpmStereoGroove],
      ['hubAmbientEnable', cfg.ambientEnabled],
      ['hubAmbientAutoW', cfg.ambientAutoWeather],
      ['hubShowDevDock', !dock.classList.contains('hidden-ui')]
    ];
    for (const [id, val] of map) {
      const el = document.getElementById(id);
      if (el) el.checked = !!val;
    }
    const chkVerseEnvEl = document.getElementById('chkVerseEnv');
    if (chkVerseEnvEl) chkVerseEnvEl.checked = !!cfg.verseEnv;
    syncAmbientChannelButtons();
    if (typeof syncVerseEnvUI === 'function') syncVerseEnvUI();
  }

  for (const [slId, valId, key, fmt] of sliderMap) {
    const sl = document.getElementById(slId);
    if (!sl) continue;
    sl.addEventListener('input', (e) => {
      cfg[key] = parseFloat(e.target.value);
      syncSliders();
      if (key === 'lyricScale') applyLyricStyle();
      if (key === 'lyricOffsetMs') {
        const activeTitle = (weMedia.active && !audioState.playing && weMedia.title)
          ? weMedia.title
          : trackTitle.textContent;
        const tKey = normOffsetTrackKey(activeTitle);
        if (tKey) savedTrackOffsets[tKey] = Math.round(cfg.lyricOffsetMs);
      }
      scheduleSettingsSave();
    });
  }

  // Bind dedicated hub toggles
  document.getElementById('hubNightTheme').addEventListener('change', (e) => setNightTheme(e.target.checked, true));
  const hubShowClockEl = document.getElementById('hubShowClock');
  if (hubShowClockEl) hubShowClockEl.addEventListener('change', (e) => setShowCornerClock(e.target.checked));
  document.getElementById('hubFiltersMaster').addEventListener('change', (e) => setFiltersMaster(e.target.checked));
  const hubAutoDirector = document.getElementById('hubAutoDirector');
  if (hubAutoDirector) hubAutoDirector.addEventListener('change', (e) => setAutoDirector(e.target.checked));
  const hubVerseEnvEl = document.getElementById('hubVerseEnv');
  if (hubVerseEnvEl) hubVerseEnvEl.addEventListener('change', (e) => setVerseEnv(e.target.checked));
  const chkVerseEnvEl = document.getElementById('chkVerseEnv');
  if (chkVerseEnvEl) chkVerseEnvEl.addEventListener('change', (e) => setVerseEnv(e.target.checked));
  const hubCycleVerseBtn = document.getElementById('hubCycleVerseBtn');
  if (hubCycleVerseBtn) hubCycleVerseBtn.addEventListener('click', () => triggerNextVerseEnv());
  const hubCinemaModeEl = document.getElementById('hubCinemaMode');
  if (hubCinemaModeEl) hubCinemaModeEl.addEventListener('change', (e) => setCinemaMode(e.target.checked));
  const hubCinemaScopeEl = document.getElementById('hubCinemaScope');
  if (hubCinemaScopeEl) hubCinemaScopeEl.addEventListener('change', (e) => setCinemaScope(e.target.checked));
  document.getElementById('hubLyricBehind').addEventListener('change', (e) => setLyricBehind(e.target.checked));
  document.getElementById('hubParticles').addEventListener('change', (e) => {
    cfg.particles = e.target.checked;
    document.getElementById('chkParticles').checked = cfg.particles;
    scheduleSettingsSave();
  });
  document.getElementById('hubAutoCam').addEventListener('change', (e) => {
    cfg.autoCam = e.target.checked;
    document.getElementById('chkAutoCam').checked = cfg.autoCam;
    scheduleSettingsSave();
  });
  document.getElementById('hubShowLyrics').addEventListener('change', (e) => setShowLyrics(e.target.checked));
  document.getElementById('hubShadows').addEventListener('change', (e) => {
    cfg.shadows = e.target.checked;
    document.getElementById('chkShadows').checked = cfg.shadows;
    scheduleSettingsSave();
  });
  const hubBpmGrooveEl = document.getElementById('hubBpmGroove');
  if (hubBpmGrooveEl) hubBpmGrooveEl.addEventListener('change', (e) => setBpmStereoGroove(e.target.checked));
  const hubAmbientEnableEl = document.getElementById('hubAmbientEnable');
  if (hubAmbientEnableEl) hubAmbientEnableEl.addEventListener('change', (e) => setAmbientEnabled(e.target.checked));
  const hubAmbientAutoWEl = document.getElementById('hubAmbientAutoW');
  if (hubAmbientAutoWEl) hubAmbientAutoWEl.addEventListener('change', (e) => {
    cfg.ambientAutoWeather = e.target.checked;
    scheduleSettingsSave();
  });
  ambientChanBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const ch = btn.dataset.ambchan;
      if (ch === 'rain') cfg.ambientRain = !cfg.ambientRain;
      else if (ch === 'wind') cfg.ambientWind = !cfg.ambientWind;
      else if (ch === 'purr') cfg.ambientPurr = !cfg.ambientPurr;
      else if (ch === 'vinyl') cfg.ambientVinyl = !cfg.ambientVinyl;
      syncAmbientChannelButtons();
      scheduleSettingsSave();
    });
  });
  document.getElementById('hubShowDevDock').addEventListener('change', (e) => setHudHidden(!e.target.checked));

  const presetBtns = Array.from(document.querySelectorAll('#presetRow .preset-btn, #hubPresetRow button'));
  let activeMotionPreset = 'balanced';
  let activeFxPreset = 'aurora';

  function syncPresetButtons() {
    presetBtns.forEach(b => b.classList.toggle('active', b.dataset.preset === activeMotionPreset));
    document.querySelectorAll('#fxPresetRow .preset-btn, #hubFxPresetRow button').forEach(b => {
      b.classList.toggle('active', b.dataset.fxpreset === activeFxPreset);
    });
  }

  presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const p = PRESETS[btn.dataset.preset];
      if (!p) return;
      activeMotionPreset = btn.dataset.preset;
      Object.assign(cfg, p);
      syncSliders();
      syncPresetButtons();
      saveUserSettingsNow();
      showToast('Chế độ chuyển động: ' + btn.textContent);
    });
  });

  // Word-by-Word Lyrics & LRCLIB UI Controls
  const lyricToggleBtn = document.getElementById('lyricToggleBtn');
  const chkLyrics = document.getElementById('chkLyrics');
  const chkLyricBehind = document.getElementById('chkLyricBehind');
  const chkSplitSubLyrics = document.getElementById('chkSplitSubLyrics');
  const chkBpmGroove = document.getElementById('chkBpmGroove');
  const lrcQueryInput = document.getElementById('lrcQueryInput');

  function applyLyricStyle() { lyricState.dirty = true; }
  function setBpmStereoGroove(val) {
    cfg.bpmStereoGroove = !!val;
    if (chkBpmGroove) chkBpmGroove.checked = cfg.bpmStereoGroove;
    syncHubToggles();
    scheduleSettingsSave();
  }
  function setSplitSubLyrics(val) {
    cfg.splitSubLyrics = !!val;
    if (chkSplitSubLyrics) chkSplitSubLyrics.checked = cfg.splitSubLyrics;
    applyLyricStyle();
    scheduleSettingsSave();
  }
  if (chkBpmGroove) chkBpmGroove.addEventListener('change', (e) => setBpmStereoGroove(e.target.checked));
  if (chkSplitSubLyrics) chkSplitSubLyrics.addEventListener('change', (e) => setSplitSubLyrics(e.target.checked));
  function setShowLyrics(val) {
    cfg.showLyrics = !!val;
    chkLyrics.checked = cfg.showLyrics;
    lyricToggleBtn.classList.toggle('active', cfg.showLyrics);
    syncHubToggles();
    scheduleSettingsSave();
  }
  const lyricDepthBtn = document.getElementById('lyricDepthBtn');
  function setLyricBehind(val) {
    cfg.lyricBehind = !!val;
    chkLyricBehind.checked = cfg.lyricBehind;
    if (lyricDepthBtn) {
      lyricDepthBtn.classList.toggle('active', cfg.lyricBehind);
      lyricDepthBtn.textContent = cfg.lyricBehind ? 'Phân lớp' : 'Trước mặt';
    }
    syncHubToggles();
    scheduleSettingsSave();
  }
  if (lyricDepthBtn) {
    lyricDepthBtn.addEventListener('click', () => {
      setLyricBehind(!cfg.lyricBehind);
      showToast(cfg.lyricBehind ? 'Lời hát phân lớp' : 'Lời hát ở trước nhân vật');
    });
  }
  lyricToggleBtn.addEventListener('click', () => {
    setShowLyrics(!cfg.showLyrics);
    showToast(cfg.showLyrics ? 'Đã bật lời hát' : 'Đã tắt lời hát');
  });
  chkLyrics.addEventListener('change', () => setShowLyrics(chkLyrics.checked));
  chkLyricBehind.addEventListener('change', () => {
    setLyricBehind(chkLyricBehind.checked);
    showToast(cfg.lyricBehind ? 'Lời hát phân lớp' : 'Lời hát ở trước nhân vật');
  });

  document.getElementById('lrcSearchBtn').addEventListener('click', () => searchLrclib(lrcQueryInput.value, false));
  lrcQueryInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') searchLrclib(lrcQueryInput.value, false);
  });
  document.getElementById('lrcJumpVocalBtn').addEventListener('click', async () => {
    const targetChunk = lyricState.source === 'sample'
      ? (lyricState.chunks.find(c => c.start >= 60) || lyricState.chunks[0])
      : lyricState.chunks[0];
    if (!targetChunk) {
      showToast('Chưa có dòng lyric nào để tua');
      return;
    }
    const targetSec = Math.max(0, targetChunk.start - 0.25);
    if (weMedia.active && !audioState.playing) {
      const baseNow = computeInterpolatedWeMediaTime({ ...weMedia, manualOffsetSec: 0 }, performance.now());
      weMedia.manualOffsetSec = targetSec - baseNow;
      updateMetersUI();
      showToast(`Đã căn mốc lyric tới ${formatTime(targetChunk.start)}`);
      return;
    }
    ensureAudioContext();
    audioEl.currentTime = targetSec;
    try { await audioEl.play(); setPlayUI(true); } catch (_) {}
    showToast(`Đã tua tới lời (${formatTime(targetChunk.start)})`);
  });
  document.getElementById('lrcApplyBtn').addEventListener('click', () => {
    const txt = document.getElementById('lrcTextarea').value;
    const res = loadLrcText(txt, null, 'custom');
    if (res.lineCount > 0) {
      const lbl = res.syncMode === 'word' ? 'Word-Sync' : (res.syncMode === 'mixed' ? 'Mixed Sync' : 'Line-Sync');
      showToast(`Đã áp dụng ${res.lineCount} dòng (${lbl})`);
    } else {
      showToast('Không tìm thấy mốc [mm:ss.xx] trong LRC');
    }
  });
  const lrcFileInput = document.getElementById('lrcFileInput');
  const lrcUploadBtn = document.getElementById('lrcUploadBtn');
  if (lrcUploadBtn && lrcFileInput) {
    lrcUploadBtn.addEventListener('click', () => lrcFileInput.click());
    lrcFileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const txt = String(reader.result || '');
        const res = loadLrcText(txt, null, 'custom');
        const lbl = res.syncMode === 'word' ? 'Word-Sync' : (res.syncMode === 'mixed' ? 'Mixed Sync' : 'Line-Sync');
        const st = document.getElementById('lrcStatus');
        if (st && res.lineCount > 0) st.textContent = `File ${file.name}: ${res.lineCount} dòng (${lbl})`;
        showToast(res.lineCount > 0 ? `Đã nạp ${file.name} (${res.lineCount} dòng · ${lbl})` : 'File LRC không có mốc thời gian hợp lệ');
      };
      reader.readAsText(file, 'utf-8');
      lrcFileInput.value = '';
    });
  }
  document.getElementById('lrcLoadSampleBtn').addEventListener('click', () => {
    const bt = BUILTIN_TRACKS.find(t => t.id === activeBuiltinTrackId) || BUILTIN_TRACKS[0];
    hasCustomAudio = false;
    loadLrcText(bt.lyrics, bt.statusMsg, 'sample');
    syncBuiltinTrackButtons();
    showToast(`Đã khôi phục lời hát của ${bt.title}`);
  });
  document.getElementById('lrcCopyBtn').addEventListener('click', () => {
    const txt = document.getElementById('lrcTextarea').value || lyricState.rawLrc;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => showToast('Đã sao chép nội dung LRC')).catch(() => fallbackCopy(txt));
    } else { fallbackCopy(txt); }
  });

  // Startup track & lyrics are initialized after localStorage settings are restored below

  // Night Theme & Circadian / Window Weather Controls
  const nightToggleBtn = document.getElementById('nightToggleBtn');
  const chkNightTheme = document.getElementById('chkNightTheme');
  const ambientClockEl = document.getElementById('ambientClock');
  const ambientClockTimeEl = document.getElementById('ambientClockTime');
  const ambientClockMetaEl = document.getElementById('ambientClockMeta');
  const chkShowClock = document.getElementById('chkShowClock');
  const timeModeBtns = Array.from(document.querySelectorAll('#hubTimeModeRow button, #studioTimeModeRow button'));
  const weatherModeBtns = Array.from(document.querySelectorAll('#hubWeatherModeRow button, #studioWeatherModeRow button'));
  const cinemaLookBtns = Array.from(document.querySelectorAll('#hubCinemaLookRow button, #studioCinemaLookRow button'));
  const dofFocusBtns = Array.from(document.querySelectorAll('#hubDofFocusRow button, #studioDofFocusRow button'));

  function syncAmbientClockVisibility() {
    if (!ambientClockEl) return;
    const hideForPanel = activeHubId === 'gemini' || (drawer && drawer.classList.contains('open')) || holdState.active;
    ambientClockEl.classList.toggle('hidden-clock', !cfg.showCornerClock || hideForPanel);
  }

  const hubVerseEnvLabelEl = document.getElementById('hubVerseEnvLabel');

  function syncVerseEnvUI() {
    if (hubVerseEnvLabelEl) {
      const env = (lastVerseEnv && lastVerseEnv.env)
        ? lastVerseEnv.env
        : VERSE_ENVIRONMENTS[((verseEnvState.activeIdx || 0) % VERSE_ENVIRONMENTS.length + VERSE_ENVIRONMENTS.length) % VERSE_ENVIRONMENTS.length];
      hubVerseEnvLabelEl.textContent = cfg.verseEnv
        ? `V${verseEnvState.verseNumber || 1} · ${env.label}`
        : 'Đang tắt';
    }
  }

  function setVerseEnv(val, opts = {}) {
    cfg.verseEnv = !!val;
    if (!cfg.verseEnv) {
      verseEnvState.manualOverride = false;
    }
    const chk = document.getElementById('chkVerseEnv');
    if (chk) chk.checked = cfg.verseEnv;
    const hub = document.getElementById('hubVerseEnv');
    if (hub) hub.checked = cfg.verseEnv;
    syncVerseEnvUI();
    lastClockKey = '';
    updateAmbientClockUI();
    scheduleSettingsSave();
    if (!opts.silent) {
      showToast(cfg.verseEnv ? 'Đổi môi trường mỗi Verse: Đang bật' : 'Đổi môi trường mỗi Verse: Đã tắt');
    }
  }

  function triggerNextVerseEnv() {
    cfg.verseEnv = true;
    const env = cycleVerseEnvironment(verseEnvState, 1);
    verseEnvState.overrideWeight = 1.0;
    lastVerseEnv = stepVerseEnvironmentDirector(verseEnvState, { playing: audioState.playing }, 0.016, { enabled: true, reducedMotion: prefersReducedMotion });
    lastVerseEnv.overrideWeight = 1.0;
    verseEnvState.overrideWeight = 1.0;
    syncHubToggles();
    syncVerseEnvUI();
    lastClockKey = '';
    updateAmbientClockUI();
    scheduleSettingsSave();
    if (activeHubId !== 'gemini') {
      showToast(`Verse ${verseEnvState.verseNumber} · ${env.label}`);
    }
  }

  function updateAmbientClockUI() {
    if (!ambientClockTimeEl || !ambientClockMetaEl) return;
    const verseActiveClock = Boolean(cfg.verseEnv && lastVerseEnv && lastVerseEnv.overrideWeight >= 0.45 && lastVerseEnv.env);
    const lbl = formatAmbientClockLabel(new Date(), effectiveAtmosTarget || liveAtmosTarget, effectiveWeatherMode || cfg.weatherMode);
    const sectionTag = (lastVerseEnv && lastVerseEnv.sectionLabel)
      ? lastVerseEnv.sectionLabel
      : `V${(lastVerseEnv && lastVerseEnv.verseNumber) || 1}`;
    const metaText = verseActiveClock
      ? `${sectionTag} · ${lastVerseEnv.env.label}`
      : lbl.metaText;
    const key = `${lbl.timeText}|${metaText}`;
    if (key !== lastClockKey) {
      lastClockKey = key;
      ambientClockTimeEl.textContent = lbl.timeText;
      ambientClockMetaEl.textContent = metaText;
    }
    if (cfg.timeMode === 'auto' && !verseActiveClock) {
      const autoIsNight = liveAtmosTarget.nightFactor >= 0.5;
      if (cfg.nightTheme !== autoIsNight) {
        cfg.nightTheme = autoIsNight;
        chkNightTheme.checked = cfg.nightTheme;
        nightToggleBtn.classList.toggle('active', cfg.nightTheme);
        document.body.classList.toggle('theme-night', cfg.nightTheme);
        syncHubToggles();
      }
    }
  }

  function syncAtmosphereButtons() {
    timeModeBtns.forEach(b => b.classList.toggle('active', b.dataset.timemode === cfg.timeMode));
    weatherModeBtns.forEach(b => b.classList.toggle('active', b.dataset.weathermode === cfg.weatherMode));
    cinemaLookBtns.forEach(b => b.classList.toggle('active', b.dataset.cinemalook === cfg.cinemaLook));
    dofFocusBtns.forEach(b => b.classList.toggle('active', b.dataset.doffocus === cfg.dofFocusMode));
  }

  function setTimeMode(mode, opts = {}) {
    if (!['auto', 'dawn', 'day', 'dusk', 'night'].includes(mode)) return;
    cfg.timeMode = mode;
    if (!opts.silent && cfg.verseEnv) {
      cfg.verseEnv = false;
      verseEnvState.manualOverride = false;
    }
    liveAtmosTarget = computeCircadianAtmosphere(getLocalHourFloat(), cfg.timeMode);
    const isNight = liveAtmosTarget.nightFactor >= 0.5;
    cfg.nightTheme = isNight;
    chkNightTheme.checked = isNight;
    nightToggleBtn.classList.toggle('active', isNight);
    document.body.classList.toggle('theme-night', isNight);
    syncAtmosphereButtons();
    syncHubToggles();
    lastClockKey = '';
    updateAmbientClockUI();
    scheduleSettingsSave();
    if (!opts.silent) {
      const toastNames = { auto: 'Tự động theo giờ máy', dawn: 'Bình minh', day: 'Ban ngày', dusk: 'Hoàng hôn', night: 'Đêm khuya' };
      showToast('Thời gian cửa sổ: ' + (toastNames[mode] || mode));
    }
  }

  function setWeatherMode(mode, opts = {}) {
    if (!['clear', 'rain', 'snow', 'sakura'].includes(mode)) return;
    cfg.weatherMode = mode;
    if (!opts.silent && cfg.verseEnv) {
      cfg.verseEnv = false;
      verseEnvState.manualOverride = false;
    }
    syncAtmosphereButtons();
    syncHubToggles();
    lastClockKey = '';
    updateAmbientClockUI();
    scheduleSettingsSave();
    if (!opts.silent) {
      showToast('Thời tiết cửa sổ: ' + (WEATHER_LABELS[mode] || mode));
    }
  }

  function setCinemaLook(lookId, opts = {}) {
    if (!Object.prototype.hasOwnProperty.call(CINEMA_LOOKS, lookId)) return;
    cfg.cinemaLook = lookId;
    if (!opts.silent && cfg.verseEnv) {
      cfg.verseEnv = false;
      verseEnvState.manualOverride = false;
    }
    syncAtmosphereButtons();
    syncHubToggles();
    scheduleSettingsSave();
    if (!opts.silent) {
      const prof = getCinemaLookProfile(lookId);
      showToast('Màu phim 35mm: ' + prof.label);
    }
  }

  function setShowCornerClock(val) {
    cfg.showCornerClock = !!val;
    if (chkShowClock) chkShowClock.checked = cfg.showCornerClock;
    syncHubToggles();
    syncAmbientClockVisibility();
    scheduleSettingsSave();
  }

  function setDofFocusMode(mode, opts = {}) {
    if (!DOF_FOCUS_MODES.includes(mode)) return;
    cfg.dofFocusMode = mode;
    const vpEl = document.getElementById('viewport');
    if (vpEl) vpEl.dataset.dofMode = mode;
    syncAtmosphereButtons();
    scheduleSettingsSave();
    if (!opts.silent) {
      const lbls = { auto: 'Tự động theo góc máy', bg: 'Nền phòng & cửa sổ', chars: 'Cả 3 nhân vật', hero: 'Cận Cinnamley (f/1.4)', fg: 'Tiền cảnh (Chăn & Laptop)' };
      showToast('Tiêu cự 4 tầng: ' + (lbls[mode] || mode));
    }
  }

  if (ambientClockEl) {
    ambientClockEl.addEventListener('click', () => {
      setActiveHub(activeHubId === 'gemini' ? null : 'gemini');
    });
  }
  if (chkShowClock) chkShowClock.addEventListener('change', (e) => setShowCornerClock(e.target.checked));
  timeModeBtns.forEach(btn => btn.addEventListener('click', () => setTimeMode(btn.dataset.timemode)));
  weatherModeBtns.forEach(btn => btn.addEventListener('click', () => setWeatherMode(btn.dataset.weathermode)));
  cinemaLookBtns.forEach(btn => btn.addEventListener('click', () => setCinemaLook(btn.dataset.cinemalook)));
  dofFocusBtns.forEach(btn => btn.addEventListener('click', () => setDofFocusMode(btn.dataset.doffocus)));

  // Night Theme Toggle (Dock button + Drawer switch + Gemini Hub)
  function setNightTheme(val, fromUser = false) {
    cfg.nightTheme = !!val;
    if (fromUser) {
      cfg.timeMode = cfg.nightTheme ? 'night' : 'day';
      liveAtmosTarget = computeCircadianAtmosphere(getLocalHourFloat(), cfg.timeMode);
      syncAtmosphereButtons();
      lastClockKey = '';
      updateAmbientClockUI();
    }
    chkNightTheme.checked = cfg.nightTheme;
    nightToggleBtn.classList.toggle('active', cfg.nightTheme);
    document.body.classList.toggle('theme-night', cfg.nightTheme);
    syncHubToggles();
    scheduleSettingsSave();
  }
  nightToggleBtn.addEventListener('click', () => {
    setNightTheme(!cfg.nightTheme, true);
    showToast(cfg.nightTheme ? 'Đã chuyển sang ban đêm' : 'Đã chuyển sang ban ngày');
  });
  chkNightTheme.addEventListener('change', () => setNightTheme(chkNightTheme.checked, true));

  // Filter Master Toggle (Dock button + Drawer switch + Gemini Hub)
  const filterToggleBtn = document.getElementById('filterToggleBtn');
  const chkFiltersMaster = document.getElementById('chkFiltersMaster');
  function setFiltersMaster(val) {
    cfg.filtersMaster = val;
    chkFiltersMaster.checked = val;
    filterToggleBtn.classList.toggle('active', val);
    syncHubToggles();
    scheduleSettingsSave();
  }
  filterToggleBtn.addEventListener('click', () => {
    setFiltersMaster(!cfg.filtersMaster);
    showToast(cfg.filtersMaster ? 'Đã bật hậu kỳ' : 'Đã tắt hậu kỳ');
  });
  chkFiltersMaster.addEventListener('change', () => setFiltersMaster(chkFiltersMaster.checked));

  // FX Presets (Drawer + Dedicated Gemini Graphics Hub)
  const fxPresetBtns = Array.from(document.querySelectorAll('#fxPresetRow .preset-btn, #hubFxPresetRow button'));
  fxPresetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const p = FX_PRESETS[btn.dataset.fxpreset];
      if (!p) return;
      activeFxPreset = btn.dataset.fxpreset;
      Object.assign(cfg, p);
      setNightTheme(cfg.nightTheme, true);
      setFiltersMaster(true);
      if (activeFxPreset === 'cinematic') {
        setCinemaMode(true);
        setCinemaScope(true);
      }
      syncSliders();
      syncPresetButtons();
      saveUserSettingsNow();
      showToast('Đồ họa: ' + btn.textContent);
    });
  });

  document.getElementById('resetRigBtn').addEventListener('click', () => {
    rig = cloneRig(DEFAULT_RIG);
    activeMotionPreset = 'balanced';
    Object.assign(cfg, PRESETS.balanced, { shotMode: 1, shiroAct: .85, reiAct: .85, shadow: 1.0, shadowSoft: 1.0, shadows: true, blinkSpeed: 1.0, eyeLife: true, autoCam: true, bpmStereoGroove: true });
    document.getElementById('chkShadows').checked = true;
    document.getElementById('chkAutoCam').checked = true;
    if (chkEyeLife) chkEyeLife.checked = true;
    if (chkBpmGroove) chkBpmGroove.checked = true;
    LAYER_DEFS.forEach(d => { layerVisible[d.id] = true; });
    Object.values(SOLO_CHARACTER_SCENES).forEach(sc => {
      if (sc && Array.isArray(sc.layers)) sc.layers.forEach(d => { layerVisible[d.id] = true; });
    });
    layerListEl.querySelectorAll('input').forEach(inp => { inp.checked = true; });
    syncSliders();
    syncHubToggles();
    syncPresetButtons();
    saveUserSettingsNow();
    showToast('Đã đặt lại khung xương & tất cả lớp mặc định');
  });

  document.getElementById('copyRigBtn').addEventListener('click', () => {
    const exported = JSON.parse(serializeUserSettings(cfg, {
      layerVisible,
      activeBuiltinTrackId,
      activeMotionPreset,
      activeFxPreset,
      trackOffsets: savedTrackOffsets
    }));
    exported.rig = rig;
    exported.layers = LAYER_DEFS.map(d => d.id);
    const payload = JSON.stringify(exported, null, 2);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(payload).then(() => showToast('Đã sao chép toàn bộ cấu hình JSON')).catch(() => fallbackCopy(payload));
    } else { fallbackCopy(payload); }
  });

  const importSettingsBtn = document.getElementById('importSettingsBtn');
  const importSettingsInput = document.getElementById('importSettingsInput');
  if (importSettingsBtn && importSettingsInput) {
    importSettingsBtn.addEventListener('click', () => importSettingsInput.click());
    importSettingsInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const raw = String(reader.result || '');
        const restored = deserializeUserSettings(raw, cfg);
        if (!restored.ok) {
          showToast('File JSON cấu hình không hợp lệ');
          return;
        }
        suppressSettingsSave = true;
        Object.assign(cfg, restored.cfg);
        if (restored.activeMotionPreset) activeMotionPreset = restored.activeMotionPreset;
        if (restored.activeFxPreset) activeFxPreset = restored.activeFxPreset;
        if (restored.trackOffsets) savedTrackOffsets = { ...restored.trackOffsets };
        for (const [lid, vis] of Object.entries(restored.layerVisible)) {
          if (lid in layerVisible) {
            layerVisible[lid] = vis;
            const inp = layerListEl.querySelector(`input[data-layer="${lid}"]`);
            if (inp) inp.checked = vis;
          }
        }
        try {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.rig && parsed.rig.left && parsed.rig.center && parsed.rig.right) {
            rig = cloneRig(parsed.rig);
          }
        } catch (_) {}
        document.getElementById('chkAutoCam').checked = cfg.autoCam;
        document.getElementById('chkParticles').checked = cfg.particles;
        document.getElementById('chkShadows').checked = cfg.shadows;
        if (chkEyeLife) chkEyeLife.checked = cfg.eyeLife;
        setTimeMode(cfg.timeMode, { silent: true });
        setWeatherMode(cfg.weatherMode, { silent: true });
        setCinemaLook(cfg.cinemaLook || 'anime', { silent: true });
        setDofFocusMode(cfg.dofFocusMode || 'auto', { silent: true });
        setVerseEnv(cfg.verseEnv !== false, { silent: true });
        setShowCornerClock(cfg.showCornerClock);
        setFiltersMaster(cfg.filtersMaster);
        setShowLyrics(cfg.showLyrics);
        setLyricBehind(cfg.lyricBehind);
        setSplitSubLyrics(cfg.splitSubLyrics);
        setBpmStereoGroove(cfg.bpmStereoGroove);
        setAutoDirector(cfg.autoDirector);
        syncCinemaUI();
        applyLyricStyle();
        syncSliders();
        syncHubToggles();
        syncPresetButtons();
        syncAtmosphereButtons();
        suppressSettingsSave = false;
        saveUserSettingsNow();
        showToast('Đã nhập cấu hình từ ' + file.name);
      };
      reader.readAsText(file, 'utf-8');
      importSettingsInput.value = '';
    });
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); ta.remove();
    showToast('Đã sao chép toàn bộ cấu hình JSON');
  }

  function updateMetersUI() {
    const bPct = Math.round(Math.min(100, audioState.bassEnv * 100));
    const mPct = Math.round(Math.min(100, audioState.midEnv * 100));
    const hPct = Math.round(Math.min(100, audioState.highEnv * 100));
    document.getElementById('bassMeter').style.width = bPct + '%';
    document.getElementById('midMeter').style.width  = mPct + '%';
    document.getElementById('highMeter').style.width = hPct + '%';
    document.getElementById('bassPct').textContent = bPct + '%';
    document.getElementById('midPct').textContent  = mPct + '%';
    document.getElementById('highPct').textContent = hPct + '%';

    const vals = [audioState.bassEnv, audioState.midEnv, audioState.highEnv, audioState.energy];
    miniBars.forEach((sp, i) => { sp.style.height = Math.max(3, Math.round(vals[i] * 11)) + 'px'; });

    const bgNote = document.getElementById('bgStateNote');
    if (bgNote) {
      bgNote.classList.toggle('active', audioState.bgGlitchActive);
      bgNote.textContent = audioState.bgGlitchActive
        ? `Glitch nền ${Math.round(audioState.bgGlitch * 100)}%`
        : 'Nền ổn định';
    }

    const usingWeMedia = weMedia.active && !audioState.playing;
    const curSec = usingWeMedia ? getEffectiveAudioTime() : (audioEl.currentTime || 0);
    const durSec = getActiveHubDuration();
    const isActuallyPlaying = usingWeMedia ? weMedia.playing : audioState.playing;
    timeDisplay.textContent = audioState.weActive
      ? wallpaperHost + ' Audio'
      : `${formatTime(curSec)} / ${formatTime(durSec)}`;

    // Live 24-band Spectrum & Trigger Console (draws ONLY while Studio -> Hậu kỳ is visible, 0 idle overhead)
    if (drawer.classList.contains('open') && activeDrawerTab === 'filters' && specTriggerCtx && specTriggerCanvas) {
      const cw = specTriggerCanvas.width;
      const ch = specTriggerCanvas.height;
      specTriggerCtx.clearRect(0, 0, cw, ch);

      const zoneDefs = [
        { key: 'subDrop',    start: 0,  end: 4,  on: cfg.trigSub,   rgb: '167, 139, 250', label: 'SUB' },
        { key: 'bassPunch',  start: 5,  end: 10, on: cfg.trigBass,  rgb: '244, 114, 182', label: 'BASS' },
        { key: 'vocalFocus', start: 11, end: 17, on: cfg.trigVocal, rgb: '125, 211, 252', label: 'VOCAL' },
        { key: 'airShimmer', start: 18, end: 23, on: cfg.trigAir,   rgb: '153, 246, 228', label: 'AIR' }
      ];
      const padX = 6, padTop = 10, padBot = 14;
      const plotW = cw - padX * 2;
      const plotH = ch - padTop - padBot;
      const barStep = plotW / 24;
      const barW = Math.max(3, barStep - 2.5);
      const thMap = (lastTriggerRes && lastTriggerRes.thresholds) || { subDrop: 0.5, bassPunch: 0.45, vocalFocus: 0.39, airShimmer: 0.36 };
      const pulseMap = (lastTriggerRes && lastTriggerRes.pulses) || {};

      for (const zd of zoneDefs) {
        const x0 = padX + zd.start * barStep;
        const zw = (zd.end - zd.start + 1) * barStep;
        const pVal = Number(pulseMap[zd.key]) || 0;
        if (pVal > 0.02) {
          specTriggerCtx.fillStyle = `rgba(${zd.rgb}, ${(pVal * 0.20).toFixed(3)})`;
          specTriggerCtx.fillRect(x0, 0, zw - 1, ch);
        }
        // Threshold hairline across this frequency band
        const thY = padTop + plotH * (1 - Math.max(0.05, Math.min(0.95, thMap[zd.key] || 0.45)));
        specTriggerCtx.strokeStyle = `rgba(${zd.rgb}, ${zd.on ? (0.48 + pVal * 0.45).toFixed(2) : '0.18'})`;
        specTriggerCtx.lineWidth = pVal > 0.25 ? 1.5 : 1;
        specTriggerCtx.beginPath();
        specTriggerCtx.moveTo(x0 + 1, thY);
        specTriggerCtx.lineTo(x0 + zw - 2, thY);
        specTriggerCtx.stroke();

        // Subtle zone divider & quiet bottom label
        if (zd.start > 0) {
          specTriggerCtx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
          specTriggerCtx.lineWidth = 1;
          specTriggerCtx.beginPath();
          specTriggerCtx.moveTo(x0 - 0.5, padTop);
          specTriggerCtx.lineTo(x0 - 0.5, ch - padBot);
          specTriggerCtx.stroke();
        }
        specTriggerCtx.fillStyle = `rgba(${zd.rgb}, ${zd.on ? 0.78 : 0.32})`;
        specTriggerCtx.font = '600 8.5px "JetBrains Mono", monospace';
        specTriggerCtx.textAlign = 'center';
        specTriggerCtx.fillText(zd.label, x0 + zw * 0.5, ch - 3);
      }

      for (let i = 0; i < 24; i++) {
        const zd = zoneDefs.find(z => i >= z.start && i <= z.end) || zoneDefs[0];
        const v = Math.max(0.03, Math.min(1.0, audioState.spec24[i] || 0));
        const bh = Math.max(2, v * plotH);
        const bx = padX + i * barStep + 1;
        const by = padTop + plotH - bh;
        const alpha = zd.on ? (0.42 + v * 0.54) : 0.18;
        specTriggerCtx.fillStyle = `rgba(${zd.rgb}, ${alpha.toFixed(3)})`;
        specTriggerCtx.fillRect(bx, by, barW, bh);
      }

      const trigNames = {
        subDrop: 'Sub-Drop',
        bassPunch: 'Bass Stereo',
        vocalFocus: 'Vocal Focus',
        airShimmer: 'Air Mở rộng',
        manual: 'Thủ công',
        settle: 'Ổn định',
        none: 'Chờ tín hiệu',
        off: 'Đã tắt'
      };
      if (cineShotLabelEl && lastCineFx) cineShotLabelEl.textContent = lastCineFx.shotLabel || 'Toàn cảnh';
      if (cineTriggerLabelEl && lastCineFx) cineTriggerLabelEl.textContent = trigNames[lastCineFx.triggerBand] || 'Chờ tín hiệu';
      if (cineLockLabelEl) {
        const cd = lastTriggerRes ? (lastTriggerRes.cutCd || 0) : 0;
        cineLockLabelEl.textContent = cfg.cinemaShotMode !== 'auto'
          ? 'Khóa góc tay'
          : (!cfg.cinemaMode ? 'Đang tắt' : (cd > 0.08 ? `Giữ ${cd.toFixed(1)}s` : 'Sẵn sàng'));
      }
    }

    if (nowPlayingCard && nowPlayingCard.classList.contains('open')) {
      if (npTimeCur && !npSeeking) npTimeCur.textContent = formatTime(curSec);
      if (npTimeDur) npTimeDur.textContent = formatTime(durSec);
      if (npSeek && !npSeeking) npSeek.value = String(Math.round(Math.max(0, Math.min(1, curSec / durSec)) * 1000));
      updateMV(usingWeMedia||hasCustomAudio?null:BUILTIN_TRACKS.find(b=>b.id===activeBuiltinTrackId));
      updateNowPlayingStructureActive(usingWeMedia ? lookupStructureAtTime(null, 0) : lastStructureSnap);
      const npVals = [audioState.bassEnv, audioState.midEnv, audioState.energy, audioState.highEnv, (audioState.bassEnv + audioState.highEnv) * 0.5];
      npBars.forEach((sp, i) => { sp.style.height = Math.max(4, Math.round((isActuallyPlaying ? (0.15 + npVals[i] * 0.85) : 0.16) * 18)) + 'px'; });
      if (npLyricCurEl && npLyricNextEl) {
        const chunks = lyricState.chunks || [];
        const adjT = curSec + (cfg.lyricOffsetMs || 0) / 1000;
        let activeIdx = -1;
        for (let i = 0; i < chunks.length; i++) {
          if (adjT >= chunks[i].start && adjT <= chunks[i].end + 0.25) { activeIdx = i; break; }
        }
        if (activeIdx >= 0) {
          npLyricCurEl.textContent = chunks[activeIdx].text;
          npLyricNextEl.textContent = chunks[activeIdx + 1] ? `Tiếp theo: ${chunks[activeIdx + 1].text}` : 'Đoạn cuối bài hát';
        } else {
          const nextChunk = chunks.find(c => c.start > adjT) || chunks[0];
          const meta = parseTrackMetadata(trackTitle.textContent);
          npLyricCurEl.textContent = nextChunk ? nextChunk.text : (usingWeMedia ? weMedia.title : meta.title);
          npLyricNextEl.textContent = isActuallyPlaying
            ? (nextChunk ? `Sắp vào lời lúc ${formatTime(nextChunk.start)}` : 'Đang phát nhạc nền')
            : 'Bấm phát hoặc tua tới đoạn có lời';
        }
      }
    }
  }

  // Restore saved local settings (if present) before synchronizing UI & launching the loop
  try {
    const rawSaved = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (rawSaved) {
      const restored = deserializeUserSettings(rawSaved, cfg);
      if (restored.ok) {
        Object.assign(cfg, restored.cfg);
        if (restored.activeMotionPreset) activeMotionPreset = restored.activeMotionPreset;
        if (restored.activeFxPreset) activeFxPreset = restored.activeFxPreset;
        if (restored.trackOffsets) savedTrackOffsets = { ...restored.trackOffsets };
        for (const [lid, vis] of Object.entries(restored.layerVisible)) {
          if (lid in layerVisible) {
            layerVisible[lid] = vis;
            const inp = layerListEl.querySelector(`input[data-layer="${lid}"]`);
            if (inp) inp.checked = vis;
          }
        }
        if (restored.activeBuiltinTrackId && BUILTIN_TRACKS.some(t => t.id === restored.activeBuiltinTrackId)) {
          activeBuiltinTrackId = restored.activeBuiltinTrackId;
        }
      }
    }
  } catch (_) {}

  if (!window.__KNR_NO_WEBGL) {
    const chkAutoCamEl = document.getElementById('chkAutoCam');
    const chkParticlesEl = document.getElementById('chkParticles');
    const chkShadowsEl = document.getElementById('chkShadows');
    if (chkAutoCamEl) chkAutoCamEl.checked = cfg.autoCam;
    if (chkParticlesEl) chkParticlesEl.checked = cfg.particles;
    if (chkShadowsEl) chkShadowsEl.checked = cfg.shadows;
    if (chkEyeLife) chkEyeLife.checked = cfg.eyeLife;
    setTimeMode(cfg.timeMode, { silent: true });
    setWeatherMode(cfg.weatherMode, { silent: true });
    setCinemaLook(cfg.cinemaLook || 'anime', { silent: true });
    setDofFocusMode(cfg.dofFocusMode || 'auto', { silent: true });
    setVerseEnv(cfg.verseEnv !== false, { silent: true });
    setShowCornerClock(cfg.showCornerClock);
    setFiltersMaster(cfg.filtersMaster);
    setShowLyrics(cfg.showLyrics);
    setLyricBehind(cfg.lyricBehind);
    setSplitSubLyrics(cfg.splitSubLyrics);
    setBpmStereoGroove(cfg.bpmStereoGroove);
    setAutoDirector(cfg.autoDirector);
    syncCinemaUI();
    applyLyricStyle();
    const cinPreview = new URLSearchParams(location.search).get('scene')==='cin';
    selectBuiltinTrack(cinPreview?previewTrack.id:activeBuiltinTrackId, { autoPlay: false, silent: true });
    if(cinPreview) {
      seekPreview(audioEl,previewTrack);
      setShowLyrics(true);
      enterSoloCharacter('center');
      const play=document.createElement('button');
      play.type='button';
      play.className="preview-play";
      play.textContent='▶   '+previewTrack.title;
      play.style.cssText='position:fixed;bottom:8%;left:50%;transform:translateX(-50%);background:#18132de8;border:1px solid #cec3ff90;color:white;padding:13px 24px;font:600 13px system-ui;letter-spacing:2px;border-radius:10px;cursor:pointer;z-index:130';
      play.onclick=()=>togglePlay();
      audioEl.addEventListener('playing',()=>play.remove(),{once:true});
      document.body.append(play);
      document.querySelectorAll('#soloReturnBtn,[data-solo-switch]:not([data-solo-switch=center])').forEach(el=>el.addEventListener('click',()=>play.remove(),{once:true}));
    }

    suppressSettingsSave = false;

    // Initialize Wallpaper Engine clean desktop state (test dock hidden by default)
    syncSliders();
    syncHubToggles();
    syncPresetButtons();
    syncAtmosphereButtons();
    updateAmbientClockUI();
    syncActivePanelDataset();
    requestAnimationFrame(tick);
  }
