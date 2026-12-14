'use strict';
// Solo character scenes, aurora/weather layers & FBO post-processing

  // =========================================================================
  // 1B. DEDICATED SOLO CHARACTER SCENES (Double-click character to enter)
  //     Extensible registry: Shiro, Cin and Rei
  // =========================================================================
  const SOLO_CHARACTER_SCENES = {
    center: {
      id: 'cin',
      name: 'Cin',
      subtitle: 'Nhân vật riêng',
      avatar: 'assets/cin/cin_avatar.webp',
      enabled: true,
      layers: CIN_LAYERS
    },
    left: {
      id: 'shiro',
      name: 'Shiro',
      subtitle: 'Nhân vật riêng',
      avatar: 'assets/shiro/shiro_avatar.webp',
      enabled: true,
      layers: [
        { id: 'solo_shiro_bg',         label: 'Shiro Solo — Phòng pastel & Cửa sổ mưa', tag: 'BG',    gx: 20, gy: 14, box: [0.00000, 0.00000, 1.00000, 1.00000], src: 'assets/shiro/layer_shiro_bg.webp' },
        { id: 'solo_shiro_window_cat', label: 'Shiro Solo — Mèo pixel & Sao phát sáng', tag: 'NEON',  gx: 18, gy: 14, box: [0.19, 0.09, 1.0, 0.91444],           src: 'assets/shiro/layer_shiro_window_cat.webp' },
        { id: 'solo_shiro_fg_leaves',  label: 'Shiro Solo — Dây leo cửa sổ mưa',        tag: 'PROP',  gx: 20, gy: 18, box: [0.0, 0.0, 0.43875, 0.60667],         src: 'assets/shiro/layer_shiro_fg_leaves.webp' },
        { id: 'solo_shiro_lantern',    label: 'Shiro Solo — Đèn lồng ngôi sao',         tag: 'PROP',  gx: 14, gy: 18, box: [0.02687, 0.0, 0.23875, 0.46667],     src: 'assets/shiro/layer_shiro_lantern.webp' },
        { id: 'solo_shiro_body',       label: 'Shiro Solo — Áo hoodie hồng & Chân',     tag: 'BODY',  gx: 32, gy: 22, box: [0.06375, 0.36778, 0.93563, 1.0],             src: 'assets/shiro/layer_shiro_body.webp' },
        { id: 'solo_shiro_ear_left',   label: 'Shiro Solo — Tai thỏ rủ trái',           tag: 'EAR',   gx: 18, gy: 22, box: [0.35625, 0.13778, 0.53187, 0.55111], src: 'assets/shiro/layer_shiro_ear_left.webp' },
        { id: 'solo_shiro_ear_right',  label: 'Shiro Solo — Tai thỏ rủ phải',           tag: 'EAR',   gx: 18, gy: 22, box: [0.7575, 0.00444, 0.92688, 0.42889], src: 'assets/shiro/layer_shiro_ear_right.webp' },
        { id: 'solo_shiro_head',       label: 'Shiro Solo — Đầu, Mắt & Băng gạc',       tag: 'HEAD',  gx: 44, gy: 38, box: [0.36188, 0.0, 0.89062, 0.74333],     src: 'assets/shiro/layer_shiro_head.webp' },
        { id: 'solo_shiro_blink',      label: 'Shiro Solo — Mí mắt ngủ êm',             tag: 'BLINK', gx: 24, gy: 16, box: [0.51875, 0.26667, 0.76687, 0.51556], src: 'assets/shiro/layer_shiro_blink.webp' },
        { id: 'solo_shiro_bangs',      label: 'Shiro Solo — Tóc mái & Kẹp tóc hồng',    tag: 'HAIR',  gx: 28, gy: 22, box: [0.42438, 0.14444, 0.815, 0.55667],   src: 'assets/shiro/layer_shiro_bangs.webp' },
        { id: 'solo_shiro_plush',      label: 'Shiro Solo — Gấu thỏ & Tay ôm',          tag: 'PLUSH', gx: 26, gy: 20, box: [0.405, 0.50444, 0.78063, 1.0],       src: 'assets/shiro/layer_shiro_plush.webp' }
      ]
    },
    right: {
      id: 'rei',
      name: 'Rei',
      subtitle: 'Nhân vật riêng',
      avatar: 'assets/rei/rei_avatar.webp',
      enabled: true,
      layers: [
        { id: 'solo_rei_bg',          label: 'Rei Solo — Cửa sổ Trăng & Bóng Rei', tag: 'BG',    gx: 20, gy: 14, box: [0.00000, 0.00000, 1.00000, 1.00000], src: 'assets/rei/layer_rei_bg.webp' },
        { id: 'solo_rei_signature',   label: 'Rei Solo — Chữ ký Rei...',           tag: 'NEON',  gx: 14, gy: 12, box: [0.02813, 0.51111, 0.24063, 0.7], src: 'assets/rei/layer_rei_signature.webp' },
        { id: 'solo_rei_chime',       label: 'Rei Solo — Chuông gió thủy tinh',    tag: 'PROP',  gx: 12, gy: 18, box: [0.84437, 0.0, 0.90375, 0.31444], src: 'assets/rei/layer_rei_chime.webp' },
        { id: 'solo_rei_backhair',    label: 'Rei Solo — Đuôi cáo & Tóc sau',      tag: 'HAIR',  gx: 44, gy: 32, box: [0.0175, 0.16, 1.0, 1.0], src: 'assets/rei/layer_rei_backhair.webp' },
        { id: 'solo_rei_body',        label: 'Rei Solo — Thân áo & Tay chống cằm', tag: 'BODY',  gx: 32, gy: 22, box: [0.355, 0.49333, 0.96313, 1.0], src: 'assets/rei/layer_rei_body.webp' },
        { id: 'solo_rei_head',        label: 'Rei Solo — Đầu, Tai cáo & Ruy-băng', tag: 'HEAD',  gx: 48, gy: 42, box: [0.205, 0.0, 1.0, 0.98667], src: 'assets/rei/layer_rei_head.webp' },
        { id: 'solo_rei_blink',       label: 'Rei Solo — Mí mắt nhắm',             tag: 'BLINK', gx: 24, gy: 16, box: [0.53875, 0.35556, 0.73813, 0.56778], src: 'assets/rei/layer_rei_blink.webp' },
        { id: 'solo_rei_bangs',       label: 'Rei Solo — Tóc mái & Kẹp chữ thập',  tag: 'HAIR',  gx: 26, gy: 20, box: [0.435, 0.17, 0.8675, 0.64667], src: 'assets/rei/layer_rei_bangs.webp' },
        { id: 'solo_rei_fg_blossoms', label: 'Rei Solo — Hoa tím & Bướm tiền cảnh', tag: 'FG',   gx: 32, gy: 16, box: [0.0, 0.58333, 1.0, 1.0], src: 'assets/rei/layer_rei_fg_blossoms.webp' }
      ]
    }
  };

  const SOLO_TRANSITION_META = {
    left:   { id: 'shiro', name: 'SHIRO', subtitle: 'Mưa Đêm & Đèn Sao',      rgb: '249, 168, 212', focusU: 0.62, focusV: 0.42, roomU: 0.23, roomV: 0.48, order: 0, motif: 'star' },
    center: { id: 'cin',   name: 'CIN',   subtitle: 'Thiên Sứ Cyber',         rgb: '125, 211, 252', focusU: 0.695, focusV: 0.423, roomU: 0.50, roomV: 0.40, order: 1, motif: 'diamond' },
    right:  { id: 'rei',   name: 'REI',   subtitle: 'Ánh Trăng & Chuông Gió', rgb: '192, 132, 252', focusU: 0.62, focusV: 0.46, roomU: 0.78, roomV: 0.48, order: 2, motif: 'petal' },
    room:   { id: 'room',  name: 'KEMONO NEON ROOM', subtitle: 'Phòng Chính 32 Lớp', rgb: '196, 181, 253', focusU: 0.50, focusV: 0.48, roomU: 0.50, roomV: 0.50, order: 1, motif: 'mote' }
  };

  function createSoloTransitionState() {
    return {
      active: false,
      fromChar: null,
      toChar: null,
      phase: 1.0,
      duration: 0.82,
      swapPoint: 0.42,
      swapped: true,
      slideDir: 0,
      seq: 0
    };
  }

  function startSoloTransition(st, fromChar, toChar, opts = {}) {
    const normFrom = (fromChar === 'left' || fromChar === 'center' || fromChar === 'right') ? fromChar : null;
    const normTo = (toChar === 'left' || toChar === 'center' || toChar === 'right') ? toChar : null;
    const mFrom = SOLO_TRANSITION_META[normFrom || 'room'];
    const mTo = SOLO_TRANSITION_META[normTo || 'room'];
    let slideDir = 0;
    if (normFrom && normTo && normFrom !== normTo) {
      slideDir = (mTo.order > mFrom.order) ? 1 : -1;
    }
    st.active = true;
    st.fromChar = normFrom;
    st.toChar = normTo;
    st.phase = 0.0;
    st.swapPoint = 0.42;
    st.duration = opts.reducedMotion ? 0.42 : 0.82;
    st.swapped = false;
    st.slideDir = slideDir;
    st.seq = (st.seq || 0) + 1;
    return st;
  }

  function stepSoloTransition(st, dt, opts = {}) {
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const rmScale = opts.reducedMotion ? 0.45 : 1.0;
    let shouldSwap = false;
    if (st.active) {
      const stepDt = clamp(Number(dt) || 0, 0, 0.055);
      st.phase = clamp(st.phase + stepDt / Math.max(0.18, st.duration || 0.82), 0, 1);
      if (!st.swapped && st.phase >= st.swapPoint) {
        st.swapped = true;
        shouldSwap = true;
      }
      if (st.phase >= 1.0) {
        st.phase = 1.0;
        st.active = false;
      }
    }

    const p = st.phase;
    const sp = st.swapPoint || 0.42;
    const toMeta = SOLO_TRANSITION_META[st.toChar || 'room'];
    const fromMeta = SOLO_TRANSITION_META[st.fromChar || 'room'];
    if (!st.active && !shouldSwap) {
      return {
        active: false,
        phase: 1.0,
        swapped: true,
        shouldSwap: false,
        fromChar: st.fromChar,
        toChar: st.toChar,
        slideDir: st.slideDir,
        veilAlpha: 0,
        irisOpen: 1.45,
        irisU: toMeta.focusU,
        irisV: toMeta.focusV,
        outZoom: 0,
        outPanX: 0,
        outPanY: 0,
        outRoll: 0,
        inBgZoom: 0,
        inCharZoom: 0,
        inCharSlideX: 0,
        inCharLiftY: 0,
        inRoll: 0,
        shutterBlurX: 0,
        shutterBlurZoom: 0,
        ribbonProgress: 0,
        ribbonAlpha: 0,
        bannerAlpha: 0,
        bannerSlideY: 0,
        particleProgress: 0,
        scopeBoost: 0,
        meta: toMeta
      };
    }

    // A room return has no second dolly. Conceal both sides of the layer swap,
    // including the slowest supported step, then release the room camera gradually.
    if (st.fromChar && !st.toChar) {
      const ease = x => x*x*x*(10+x*(-15+6*x));
      const pad = .055/st.duration;
      const fade = p < sp ? p/(sp-pad) : (1-p)/(1-sp-pad);
      const veil = ease(clamp(fade,0,1));
      return {
        active:st.active, phase:p, swapped:st.swapped, shouldSwap,
        fromChar:st.fromChar, toChar:null, slideDir:0, meta:toMeta,
        veilAlpha:veil, irisOpen:1, irisU:.5, irisV:.5,
        outZoom:0, outPanX:0, outPanY:0, outRoll:0,
        inBgZoom:0, inCharZoom:0, inCharSlideX:0, inCharLiftY:0, inRoll:0,
        shutterBlurX:0, shutterBlurZoom:0, ribbonProgress:0, ribbonAlpha:0,
        bannerAlpha:0, bannerSlideY:0, particleProgress:0, scopeBoost:0
      };
    }
    const outT = p < sp ? clamp(p / sp, 0, 1) : 1.0;
    const outEase = outT * outT * outT;
    const inT = p > sp ? clamp((p - sp) / (1.0 - sp), 0, 1) : 0.0;
    const inEase = 1.0 - Math.pow(1.0 - inT, 3.2);
    const rem = 1.0 - inEase;

    const veilAlpha = (p < sp)
      ? Math.pow(Math.sin(outT * Math.PI * 0.5), 1.45) * 0.94
      : Math.pow(rem, 1.35) * 0.94;
    const irisOpen = (p < sp)
      ? (1.36 - outEase * 1.14)
      : (0.22 + inEase * 1.22);
    const irisU = (p < sp)
      ? (!st.fromChar && st.toChar ? toMeta.roomU : fromMeta.focusU)
      : toMeta.focusU;
    const irisV = (p < sp)
      ? (!st.fromChar && st.toChar ? toMeta.roomV : fromMeta.focusV)
      : toMeta.focusV;

    let outZoom = 0, outPanX = 0, outPanY = 0, outRoll = 0;
    if (!st.swapped) {
      if (!st.fromChar && st.toChar) {
        // Main Room -> Solo: dolly zoom straight into the tapped character
        outZoom = outEase * 0.14 * rmScale;
        outPanX = -(toMeta.roomU - 0.5) * 0.34 * outEase * rmScale;
        outPanY = (toMeta.roomV - 0.5) * 0.24 * outEase * rmScale;
        outRoll = (toMeta.roomU - 0.5) * 0.024 * outEase * rmScale;
      } else if (st.fromChar && st.toChar) {
        // Direct Solo <-> Solo: smooth horizontal whip-slide
        outZoom = outEase * 0.042 * rmScale;
        outPanX = -st.slideDir * outEase * 0.135 * rmScale;
        outRoll = -st.slideDir * outEase * 0.015 * rmScale;
      }
    }

    let inBgZoom = 0, inCharZoom = 0, inCharSlideX = 0, inCharLiftY = 0, inRoll = 0;
    if (st.swapped) {
      inBgZoom = rem * 0.068 * rmScale;
      inCharZoom = rem * 0.118 * rmScale;
      inCharSlideX = (st.slideDir !== 0 ? st.slideDir * rem * 0.115 : 0) * rmScale;
      inCharLiftY = -rem * 0.034 * rmScale;
      const rollSign = st.slideDir !== 0 ? st.slideDir : (st.toChar === 'left' ? -1 : (st.toChar === 'right' ? 1 : -0.6));
      inRoll = rollSign * rem * 0.014 * rmScale;
    }

    const shutterPeak = Math.sin(clamp(p / 0.86, 0, 1) * Math.PI);
    const shutterBlurX = (st.slideDir !== 0
      ? (-st.slideDir * shutterPeak * 0.62)
      : ((st.toChar ? (toMeta.roomU - 0.5) : 0) * shutterPeak * 0.30)) * rmScale;
    const shutterBlurZoom = shutterPeak * (st.slideDir !== 0 ? 0.26 : 0.44) * rmScale;

    const ribT = clamp((p - 0.26) / 0.58, 0, 1);
    const ribbonAlpha = (ribT > 0 && ribT < 1) ? Math.sin(ribT * Math.PI) * 0.28 : 0;

    let bannerAlpha = 0;
    let bannerSlideY = 0;
    if (p >= 0.40 && p < 1.0) {
      const bIn = clamp((p - 0.40) / 0.18, 0, 1);
      const bOut = clamp((1.0 - p) / 0.20, 0, 1);
      const bInEase = 1.0 - Math.pow(1.0 - bIn, 3);
      bannerAlpha = Math.min(bInEase, bOut * bOut * (3 - 2 * bOut));
      bannerSlideY = (1.0 - bInEase) * 18;
    }

    const particleProgress = p >= 0.36 ? clamp((p - 0.36) / 0.64, 0, 1) : 0;
    const scopeBoost = Math.sin(p * Math.PI) * 0.54;

    return {
      active: st.active,
      phase: p,
      swapped: st.swapped,
      shouldSwap,
      fromChar: st.fromChar,
      toChar: st.toChar,
      slideDir: st.slideDir,
      veilAlpha,
      irisOpen,
      irisU,
      irisV,
      outZoom,
      outPanX,
      outPanY,
      outRoll,
      inBgZoom,
      inCharZoom,
      inCharSlideX,
      inCharLiftY,
      inRoll,
      shutterBlurX,
      shutterBlurZoom,
      ribbonProgress: ribT,
      ribbonAlpha,
      bannerAlpha,
      bannerSlideY,
      particleProgress,
      scopeBoost,
      meta: toMeta
    };
  }

  const SOLO_PORTRAIT_ANCHORS = {
    left:   { displayTitle: 'Shiro', blushRgb: '248, 152, 178', cheekOffsetY: 0.044, cheekScale: 0.036 },
    center: { displayTitle: 'Cin',   blushRgb: '244, 156, 186', cheekOffsetY: 0.042, cheekScale: 0.035 },
    right:  { displayTitle: 'Rei',   blushRgb: '240, 150, 182', cheekOffsetY: 0.040, cheekScale: 0.034 },
    room:   { displayTitle: 'Kemono Neon Room', blushRgb: '244, 156, 186', cheekOffsetY: 0.042, cheekScale: 0.035 }
  };

  function createSoloMicroLifeState() {
    return {
      charKey: null,
      affection: 0,
      tilt: 0,
      tiltVel: 0,
      nod: 0,
      nodVel: 0,
      earJoy: 0,
      eyeWarmth: 0,
      cheekBlush: 0
    };
  }

  function stepSoloPortraitMicroLife(st, input = {}, dt = 0) {
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const stepDt = clamp(Number(dt) || 0, 0, 0.055);
    const charKey = (input.charKey === 'left' || input.charKey === 'center' || input.charKey === 'right')
      ? input.charKey : null;
    if (st.charKey !== charKey) {
      st.charKey = charKey;
      st.affection = 0;
      st.tilt = 0;
      st.tiltVel = 0;
      st.nod = 0;
      st.nodVel = 0;
      st.earJoy = 0;
      st.eyeWarmth = 0;
      st.cheekBlush = 0;
    }
    if (!charKey) {
      return {
        charKey: null,
        affection: 0,
        headTilt: 0,
        headNod: 0,
        earJoy: 0,
        eyeWarmth: 0,
        cheekBlush: 0
      };
    }

    const rm = input.reducedMotion ? 0.35 : 1.0;
    const px = clamp(Number(input.pointerX) || 0, -1, 1);
    const py = clamp(Number(input.pointerY) || 0, -1, 1);
    const holdPet = clamp(Number(input.holdPet) || 0, 0, 1);
    const pulse = clamp(Number(input.pulse) || 0, 0, 1.2);
    const interactionDrive = clamp(holdPet * 0.95 + pulse * 0.65, 0, 1);

    if (interactionDrive > 0.02) {
      const targetAff = Math.max(st.affection, interactionDrive);
      st.affection += (targetAff - st.affection) * (1 - Math.exp(-stepDt * 7.5));
    } else {
      st.affection *= Math.exp(-stepDt * 1.15);
    }
    st.affection = clamp(st.affection, 0, 1);

    // Damped spring head tilt toward cursor & gentle affectionate lean when petted
    const targetTilt = clamp((px * 0.016 + holdPet * px * 0.012) * rm, -0.026, 0.026);
    const tiltAcc = -42.0 * (st.tilt - targetTilt) - 9.2 * st.tiltVel;
    st.tiltVel += tiltAcc * stepDt;
    st.tilt = clamp(st.tilt + st.tiltVel * stepDt, -0.028, 0.028);

    // Subtle micro-nod toward cursor vertical warmth & affectionate reaction
    const targetNod = clamp((py * 0.0045 + st.affection * 0.0055) * rm, -0.011, 0.011);
    const nodAcc = -38.0 * (st.nod - targetNod) - 8.6 * st.nodVel;
    st.nodVel += nodAcc * stepDt;
    st.nod = clamp(st.nod + st.nodVel * stepDt, -0.012, 0.012);

    const targetEyeWarmth = clamp((st.affection * 0.24 + holdPet * 0.08) * rm, 0, 0.28);
    st.eyeWarmth += (targetEyeWarmth - st.eyeWarmth) * (1 - Math.exp(-stepDt * 6.5));
    const targetBlush = clamp(st.affection * 0.40, 0, 0.42);
    st.cheekBlush += (targetBlush - st.cheekBlush) * (1 - Math.exp(-stepDt * 4.2));
    const targetEarJoy = clamp(st.affection * 0.042 * rm, 0, 0.045);
    st.earJoy += (targetEarJoy - st.earJoy) * (1 - Math.exp(-stepDt * 6.8));

    return {
      charKey,
      affection: st.affection,
      headTilt: st.tilt,
      headNod: st.nod,
      earJoy: st.earJoy,
      eyeWarmth: st.eyeWarmth,
      cheekBlush: st.cheekBlush
    };
  }

  const soloState = {
    target: null,
    displayChar: null,
    progress: 0,
    transitionFlash: 0,
    loaded: {},
    clickTimer: null,
    lastTap: { char: null, time: 0, x: 0, y: 0 }
  };
  const soloTransState = createSoloTransitionState();
  let lastSoloTrans = stepSoloTransition(soloTransState, 0, {});
  const soloMicroLifeState = createSoloMicroLifeState();
  let lastSoloMicroLife = stepSoloPortraitMicroLife(soloMicroLifeState, {}, 0);

  const vpNode = document.getElementById('viewport');
  const soloReturnPill = document.getElementById('soloReturnPill');
  const soloReturnAvatar = document.getElementById('soloReturnAvatar');
  const soloReturnTitle = document.getElementById('soloReturnTitle');
  const soloReturnBtn = document.getElementById('soloReturnBtn');
  const soloCharChips = Array.from(document.querySelectorAll('[data-solo-switch]'));

  function syncSoloPillUI(charKey) {
    const sc = charKey ? SOLO_CHARACTER_SCENES[charKey] : null;
    if (sc) {
      if (soloReturnAvatar && sc.avatar) soloReturnAvatar.src = sc.avatar;
      if (soloReturnTitle) soloReturnTitle.textContent = `${sc.name} · ${sc.subtitle}`;
      if (typeof syncSoloModeButton === 'function') syncSoloModeButton(charKey);
      if (soloReturnPill) {
        soloReturnPill.classList.add('visible');
        soloReturnPill.dataset.scene = sc.id;
      }
      if (soloReturnBtn) soloReturnBtn.classList.remove('active');
      if (vpNode) vpNode.dataset.soloChar = sc.id;
    } else {
      if (soloReturnTitle) soloReturnTitle.textContent = 'Phòng chính';
      if (soloReturnPill) {
        soloReturnPill.classList.remove('visible');
        soloReturnPill.dataset.scene = 'room';
      }
      if (soloReturnBtn) soloReturnBtn.classList.add('active');
      if (vpNode) vpNode.dataset.soloChar = 'none';
    }
    for (const chip of soloCharChips) {
      chip.classList.toggle('active', Boolean(charKey && chip.dataset.soloSwitch === charKey));
    }
  }

  function ensureSoloSceneLoaded(charKey) {
    const sc = SOLO_CHARACTER_SCENES[charKey];
    if (!sc || !sc.enabled || soloState.loaded[charKey]) return;
    soloState.loaded[charKey] = true;
    for (const def of sc.layers) {
      if (layerVisible[def.id] === undefined) layerVisible[def.id] = true;
      createLayerMesh(def);
    }
  }

  function enterSoloCharacter(charKey) {
    const sc = SOLO_CHARACTER_SCENES[charKey];
    if (!sc || !sc.enabled) return false;
    const currentVisible = soloState.displayChar || null;
    if (soloState.target === charKey && currentVisible === charKey && !soloTransState.active) {
      return false;
    }
    ensureSoloSceneLoaded(charKey);
    if (activeHubId && typeof setActiveHub === 'function') setActiveHub(null);
    if (holdState && holdState.active) holdState.active = null;
    soloState.pendingExit = false;
    soloState.target = charKey;
    soloState.transitionFlash = 0;
    startSoloTransition(soloTransState, currentVisible, charKey, { reducedMotion: prefersReducedMotion });
    syncSoloPillUI(charKey);
    if (typeof rebuildLayerListForActiveScene === 'function') rebuildLayerListForActiveScene(charKey);
    return true;
  }

  function exitSoloCharacter() {
    if (!soloState.target && (!soloState.displayChar || soloTransState.active)) return false;
    if (activeHubId) setActiveHub(null);
    if (soloState.clickTimer) {
      clearTimeout(soloState.clickTimer);
      soloState.clickTimer = null;
    }
    if (soloTransState.active) {
      // Let the current shot settle before returning, even on repeated Esc.
      soloState.pendingExit = true;
      return true;
    }
    soloState.pendingExit = false;
    const currentVisible = soloState.displayChar || soloState.target || null;
    soloState.target = null;
    soloState.transitionFlash = 0;
    startSoloTransition(soloTransState, currentVisible, null, { reducedMotion: prefersReducedMotion });
    syncSoloPillUI(null);
    if (typeof rebuildLayerListForActiveScene === 'function') rebuildLayerListForActiveScene(null);
    return true;
  }

  for (const chip of soloCharChips) {
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      const targetChar = chip.dataset.soloSwitch;
      if (targetChar) enterSoloCharacter(targetChar);
    });
  }

  if (soloReturnBtn) {
    soloReturnBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      exitSoloCharacter();
    });
  }


  // Dedicated Rei Solo interactive springs, Moonlight mode & sakura/butterfly VFX pool
  const soloReiFx = {
    moonBoost: false,
    moonMix: 0,
    chimeAngle: 0,
    chimeVel: 0,
    earPulse: 0,
    tailPulse: 0,
    sigPulse: 0,
    lastIrisAlpha: 1.0,
    liveEyes: [[0.592, 0.505], [0.682, 0.435]],
    petals: Array.from({ length: 28 }, (_, i) => ({
      u: (i * 0.6180339) % 1.0,
      v: (i * 0.2718281) % 1.0,
      size: 3.4 + (i % 5) * 1.1,
      vx: -0.022 - (i % 4) * 0.006,
      vy: 0.016 + (i % 5) * 0.004,
      rot: i * 0.9,
      vrot: (i % 2 === 0 ? 1 : -1) * (0.9 + (i % 4) * 0.35),
      phase: i * 1.37,
      col: i % 3 === 0 ? '245, 208, 254' : (i % 3 === 1 ? '216, 180, 254' : '233, 213, 255')
    })),
    butterflies: Array.from({ length: 7 }, (_, i) => ({
      u: 0.12 + (i * 0.13) % 0.78,
      v: 0.24 + (i * 0.19) % 0.56,
      vx: (i % 2 === 0 ? 1 : -1) * (0.012 + (i % 3) * 0.005),
      vy: -0.006 - (i % 3) * 0.003,
      size: 6.5 + (i % 4) * 2.2,
      phase: i * 1.7,
      col: i % 2 === 0 ? '248, 232, 255' : '216, 180, 254'
    })),
    rings: [],
    bursts: []
  };

  function spawnSoloReiRing(u, v, col, maxR = 0.18) {
    if (soloReiFx.rings.length > 10) soloReiFx.rings.shift();
    soloReiFx.rings.push({ u, v, r: 0.012, maxR, alpha: 0.90, col });
  }

  function spawnSoloReiBurst(u, v, kind = 'petal', count = 10) {
    for (let i = 0; i < count; i++) {
      if (soloReiFx.bursts.length > 64) soloReiFx.bursts.shift();
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = 0.04 + Math.random() * 0.085;
      soloReiFx.bursts.push({
        u, v,
        vx: Math.cos(ang) * spd * 0.65,
        vy: Math.sin(ang) * spd - 0.03,
        life: 1.0,
        decay: 0.75 + Math.random() * 0.45,
        size: 3.4 + Math.random() * 3.8,
        rot: Math.random() * Math.PI * 2,
        kind,
        col: kind === 'butterfly' ? '250, 240, 255' : (kind === 'crimson' ? '244, 114, 182' : '233, 213, 255')
      });
    }
  }

  function hitTestSoloReiHotspot(u, v) {
    if (u >= 0.820 && u <= 0.925 && v >= 0.010 && v <= 0.340) return 'chime';
    if (u >= 0.020 && u <= 0.250 && v >= 0.495 && v <= 0.710) return 'signature';
    if ((u >= 0.205 && u <= 0.485 && v >= 0.250 && v <= 0.580) || (u >= 0.530 && u <= 0.720 && v >= 0.000 && v <= 0.245)) return 'ears';
    if (u >= 0.020 && u <= 0.365 && v >= 0.640 && v <= 0.990) return 'tail';
    if (v >= 0.720 && (u <= 0.320 || u >= 0.760)) return 'blossoms';
    return null;
  }

  function triggerSoloReiHotspot(part) {
    if (part === 'chime') {
      soloReiFx.chimeVel += (soloReiFx.chimeAngle >= 0 ? -1.45 : 1.45);
      spawnSoloReiRing(0.874, 0.165, '233, 213, 255', 0.22);
      spawnSoloReiRing(0.874, 0.165, '186, 230, 253', 0.14);
      spawnSoloReiBurst(0.874, 0.185, 'star', 10);
      return true;
    }
    if (part === 'ears') {
      soloReiFx.earPulse = 1.0;
      spawnSoloReiRing(0.600, 0.140, '216, 180, 254', 0.17);
      spawnSoloReiBurst(0.580, 0.180, 'petal', 10);
      return true;
    }
    if (part === 'tail') {
      soloReiFx.tailPulse = 1.0;
      spawnSoloReiRing(0.200, 0.820, '216, 180, 254', 0.18);
      spawnSoloReiBurst(0.220, 0.800, 'petal', 12);
      return true;
    }
    if (part === 'signature') {
      soloReiFx.sigPulse = 1.0;
      spawnSoloReiRing(0.130, 0.600, '245, 208, 254', 0.16);
      spawnSoloReiBurst(0.140, 0.590, 'butterfly', 6);
      return true;
    }
    if (part === 'blossoms') {
      spawnSoloReiBurst(0.18, 0.84, 'butterfly', 5);
      spawnSoloReiBurst(0.86, 0.82, 'petal', 10);
      return true;
    }
    return false;
  }

  // =========================================================================
  // 1D. SHIRO SOLO INTERACTIVE FX STATE (Đèn Sao, Đèn lồng & Gấu thỏ pastel)
  // =========================================================================
  const soloShiroFx = {
    starlightBoost: false,
    starlightMix: 0,
    lanternAngle: 0,
    lanternVel: 0,
    earLAngle: 0,
    earLVel: 0,
    earRAngle: 0,
    earRVel: 0,
    plushSquish: 0,
    earPulse: 0,
    clipPulse: 0,
    catPulse: 0,
    photoPulse: 0,
    lastIrisAlpha: 1.0,
    liveEyes: [[0.585, 0.440], [0.700, 0.360]],
    petEmitTimer: 0,
    rings: [],
    bursts: [],
    motes: Array.from({ length: 34 }, (_, i) => ({
      u: (i * 0.271 + 0.08) % 1.0,
      v: (i * 0.389 + 0.11) % 1.0,
      r: 1.6 + (i % 5) * 0.9,
      speed: 0.008 + (i % 4) * 0.004,
      phase: i * 1.43,
      kind: i % 3 === 0 ? 'star' : 'mote',
      col: i % 3 === 0 ? '255, 228, 238' : (i % 3 === 1 ? '253, 230, 138' : '233, 213, 255')
    })),
    rain: Array.from({ length: 22 }, (_, i) => ({
      u: 0.02 + ((i * 0.137) % 0.35),
      v: 0.04 + ((i * 0.219) % 0.48),
      len: 0.026 + (i % 4) * 0.011,
      speed: 0.22 + (i % 5) * 0.055,
      alpha: 0.16 + (i % 3) * 0.07
    }))
  };

  function spawnSoloShiroRing(u, v, col, maxR) {
    if (soloShiroFx.rings.length >= 12) soloShiroFx.rings.shift();
    soloShiroFx.rings.push({ u, v, r: 0.012, maxR: maxR || 0.20, alpha: 0.90, col: col || '255, 214, 232' });
  }

  function spawnSoloShiroBurst(u, v, kind, count) {
    for (let i = 0; i < count; i++) {
      if (soloShiroFx.bursts.length >= 44) soloShiroFx.bursts.shift();
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
      const spd = (kind === 'heart' ? 0.055 : 0.085) + Math.random() * 0.095;
      soloShiroFx.bursts.push({
        u, v,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (kind === 'heart' ? 0.085 : 0.035),
        size: (kind === 'heart' ? 7 : 5) + Math.random() * 6,
        life: 1.0,
        decay: 0.72 + Math.random() * 0.45,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 3.0,
        kind,
        col: kind === 'heart'
          ? (i % 2 === 0 ? '255, 182, 213' : '255, 214, 235')
          : (i % 2 === 0 ? '253, 230, 138' : '233, 213, 255')
      });
    }
  }

  function hitTestSoloShiroHotspot(u, v) {
    if (Math.hypot((u - 0.136) / 0.115, (v - 0.270) / 0.195) <= 1.0) return 'lantern';
    if (Math.hypot((u - 0.595) / 0.165, (v - 0.790) / 0.155) <= 1.0) return 'plush';
    if (Math.hypot((u - 0.735) / 0.055, (v - 0.215) / 0.055) <= 1.0) return 'clips';
    if (Math.hypot((u - 0.430) / 0.095, (v - 0.335) / 0.145) <= 1.0) return 'earL';
    if (Math.hypot((u - 0.855) / 0.095, (v - 0.205) / 0.135) <= 1.0) return 'earR';
    if (Math.hypot((u - 0.295) / 0.085, (v - 0.435) / 0.090) <= 1.0) return 'cat';
    if (Math.hypot((u - 0.955) / 0.065, (v - 0.390) / 0.110) <= 1.0) return 'photo';
    return null;
  }

  function triggerSoloShiroHotspot(hs) {
    if (hs === 'lantern') {
      soloShiroFx.lanternVel += (Math.random() > 0.5 ? 1 : -1) * 1.15;
      spawnSoloShiroRing(0.136, 0.295, '253, 230, 138', 0.22);
      spawnSoloShiroBurst(0.136, 0.295, 'star', 10);
      return true;
    }
    if (hs === 'plush') {
      soloShiroFx.plushSquish = 1.0;
      spawnSoloShiroRing(0.595, 0.785, '255, 192, 221', 0.21);
      spawnSoloShiroBurst(0.595, 0.770, 'heart', 9);
      return true;
    }
    if (hs === 'clips') {
      soloShiroFx.clipPulse = 1.0;
      soloShiroFx.earRVel -= 1.35;
      soloShiroFx.earLVel += 0.75;
      spawnSoloShiroRing(0.735, 0.215, '255, 182, 213', 0.15);
      spawnSoloShiroBurst(0.735, 0.215, 'star', 8);
      return true;
    }
    if (hs === 'earL' || hs === 'earR') {
      soloShiroFx.earPulse = 1.0;
      if (hs === 'earL') soloShiroFx.earLVel += 1.95;
      else soloShiroFx.earRVel -= 1.95;
      const eu = hs === 'earL' ? 0.430 : 0.855;
      const ev = hs === 'earL' ? 0.335 : 0.205;
      spawnSoloShiroRing(eu, ev, '244, 212, 255', 0.16);
      spawnSoloShiroBurst(eu, ev, 'star', 8);
      return true;
    }
    if (hs === 'cat') {
      soloShiroFx.catPulse = 1.0;
      spawnSoloShiroRing(0.295, 0.435, '233, 213, 255', 0.16);
      spawnSoloShiroBurst(0.295, 0.435, 'star', 8);
      return true;
    }
    if (hs === 'photo') {
      soloShiroFx.photoPulse = 1.0;
      spawnSoloShiroRing(0.955, 0.390, '255, 214, 232', 0.15);
      spawnSoloShiroBurst(0.955, 0.390, 'star', 6);
      return true;
    }
    return false;
  }

  const soloSideXBtn = document.getElementById('soloSideXBtn');
  function syncSoloModeButton(charKey) {
    if (!soloSideXBtn) return;
    soloSideXBtn.style.display=charKey==='center'?'none':'';
    if (charKey === 'right') {
      soloSideXBtn.textContent = 'Trăng Tím';
      soloSideXBtn.title = 'Bật/tắt chế độ Ánh Trăng & Đàn Bướm';
      soloSideXBtn.classList.toggle('active', soloReiFx.moonBoost);
    } else if (charKey === 'left') {
      soloSideXBtn.textContent = 'Đèn Sao';
      soloSideXBtn.title = 'Bật/tắt chế độ Ánh Đèn Sao ấm áp';
      soloSideXBtn.classList.toggle('active', soloShiroFx.starlightBoost);
    }
  }

  if (soloSideXBtn) {
    soloSideXBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const curSolo = soloState.target || soloState.displayChar;
      if (curSolo === 'right') {
        soloReiFx.moonBoost = !soloReiFx.moonBoost;
        soloSideXBtn.classList.toggle('active', soloReiFx.moonBoost);
        soloReiFx.chimeVel += 1.25;
        soloState.transitionFlash = Math.max(soloState.transitionFlash, 0.45);
        spawnSoloReiRing(0.874, 0.165, '233, 213, 255', 0.25);
        spawnSoloReiBurst(0.62, 0.45, 'butterfly', 8);
        soloSideXBtn.setAttribute('aria-pressed',String(soloSideXBtn.classList.contains('active')));
        return;
      }
      if (curSolo === 'left') {
        soloShiroFx.starlightBoost = !soloShiroFx.starlightBoost;
        soloSideXBtn.classList.toggle('active', soloShiroFx.starlightBoost);
        soloShiroFx.lanternVel += 1.05;
        soloState.transitionFlash = Math.max(soloState.transitionFlash, 0.42);
        spawnSoloShiroRing(0.136, 0.295, '253, 230, 138', 0.26);
        spawnSoloShiroBurst(0.136, 0.295, 'star', 12);
        soloSideXBtn.setAttribute('aria-pressed',String(soloSideXBtn.classList.contains('active')));
      }
    });
  }


  // Dedicated WebGL Depth-Plane Mesh for Zero-Shadow Editorial Lyrics (occluded by Cin/Shiro/Rei!)
  const lyricTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, lyricTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));

  const lyricPosBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, lyricPosBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,1, 1,1, -1,-1, 1,-1]), gl.STATIC_DRAW);

  const lyricUvBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, lyricUvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,0, 1,0, 0,1, 1,1]), gl.STATIC_DRAW);

  const lyricIdxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lyricIdxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0,1,2, 1,3,2]), gl.STATIC_DRAW);

  function drawLyricDepthLayer(offX, offY, scale, glitchAmt, timeSec, edgeOnly = 0.0, rimTint = null, skipUpload = false, neonBloom = 0.0, coreGlow = 0.0) {
    if (!lyricHasContent) return;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, lyricTex);
    if (!skipUpload) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lyricCanvas);
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, lyricPosBuf);
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, lyricUvBuf);
    gl.enableVertexAttribArray(locUv);
    gl.vertexAttribPointer(locUv, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lyricIdxBuf);

    gl.uniform2f(locOff, offX, offY);
    gl.uniform1f(locScale, scale);
    gl.uniform1f(locShA, 0.0);
    gl.uniform2f(locShB, 0.0, 0.0);
    gl.uniform1f(locHover, 0.0);
    const lyricHubDim = (activeHubId || holdState.active) ? Math.min(0.76, holdState.progress * 0.76) : hoverState.any * 0.22;
    gl.uniform1f(locDim, edgeOnly > 0.005 ? 0.0 : lyricHubDim);
    const rt = rimTint || [1.0, 1.0, 1.0];
    gl.uniform3f(locRim, rt[0], rt[1], rt[2]);
    gl.uniform2f(locTexel, 1.0 / lyricCanvas.width, 1.0 / lyricCanvas.height);
    gl.uniform1f(locGlitch, glitchAmt);
    gl.uniform1f(locTime, timeSec);
    gl.uniform1f(locBgPulse, 0.0);
    gl.uniform1f(locAlpha, 1.0);
    gl.uniform1f(locNoRimEdge, 0.0);
    gl.uniform1f(locEyeShimmer, 0.0);
    gl.uniform1f(locEyeGlow, 0.0);
    gl.uniform1f(locWindowSky, 0.0);
    gl.uniform2f(locDofRad, 0.0, 0.0);
    gl.uniform1f(locDofBokeh, 0.0);
    gl.uniform1f(locRimLightStr, 0.0);
    gl.uniform1f(locGoboAmt, 0.0);

    // Optional wide additive neon bloom halo behind towering Slot 0 background lyrics
    if (neonBloom > 0.005 && edgeOnly <= 0.005) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.uniform1f(locGlow, 0.0);
      gl.uniform1f(locEdgeOnly, 0.0);
      gl.uniform1f(locLyricNeon, neonBloom);
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }

    // Crisp foreground/background glyph pass (or additive neon outline rim across character silhouettes)
    const isAdditiveRim = edgeOnly > 0.005;
    if (isAdditiveRim) gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.uniform1f(locLyricNeon, 0.0);
    gl.uniform1f(locGlow, coreGlow);
    gl.uniform1f(locEdgeOnly, edgeOnly);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    if (isAdditiveRim) gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  // Dedicated Independent Offscreen WebGL2 Texture for Inline Ad-Libs & Bilingual Sub-Lyrics (auto-contrasting depth plane!)
  const subLyricCanvas = document.createElement('canvas');
  subLyricCanvas.width = 1920;
  subLyricCanvas.height = 1080;
  const subLyricCtx = subLyricCanvas.getContext('2d');
  const subLyricTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, subLyricTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
  let subLyricHasContent = false;
  let subLyricDepthSlot = -1;

  function renderSubLyricTextureCanvas(frame, nowSec, stereoPan = 0) {
    const W = subLyricCanvas.width;
    const H = subLyricCanvas.height;
    subLyricCtx.clearRect(0, 0, W, H);
    subLyricHasContent = false;
    subLyricDepthSlot = -1;

    const vpEl = document.getElementById('viewport');
    if (!cfg.showLyrics || !cfg.splitSubLyrics || !frame || !frame.secondary) {
      if (vpEl) vpEl.dataset.subLyricSlot = 'none';
      return false;
    }

    const sec = frame.secondary;
    const holdFade = holdState.active
      ? Math.max(0, 1 - holdState.progress * 1.2)
      : (activeHubId ? Math.max(0.24, 1 - holdState.progress * 0.72) : 1.0);
    const segment=sec.response||frame.chunk;
    const chunkDur = Math.max(0.08,segment.end-segment.start);
    const chunkAge = Math.max(0,frame.adjT-segment.start);
    const chunkProg = Math.max(0, Math.min(1, chunkAge / chunkDur));
    const inFade = Math.min(1,chunkAge/(sec.response ? .075:.24));
    const inEase = 1 - Math.pow(1 - inFade, 3);
    const exitP = frame.exitP ?? 1.0;
    const tail=sec.response?Math.min(1,Math.max(0,(segment.end-frame.adjT)/.11)):1;
    const alpha = frame.chunkAlpha * holdFade * inEase * tail * (sec.role === 'adlib' ? .98 : .88);
    if (alpha < 0.01) {
      if (vpEl) vpEl.dataset.subLyricSlot = 'none';
      return false;
    }

    const planeScale = sec.slot === 1 ? 1.11 : (sec.slot === 2 ? 1.13 : 1.02);
    const { visibleW, visibleH } = computeVisibleCanvasSpan(W, H, planeScale);
    const safeMinX = W * 0.5 - visibleW * 0.45;
    const safeMaxX = W * 0.5 + visibleW * 0.45;
    const safeMinY = H * 0.5 - visibleH * 0.42;
    const safeMaxY = H * 0.5 + visibleH * 0.36;

    const isAdlib = sec.role === 'adlib';
    const isNight = cfg.nightTheme;
    const activePhase = (typeof liveAtmosTarget !== 'undefined' && liveAtmosTarget && liveAtmosTarget.phase)
      ? liveAtmosTarget.phase
      : (isNight ? 'night' : 'day');
    const pal = resolveLyricPalette(activePhase, isNight, 'normal');

    const fontSize = Math.max(
      isAdlib ? 34 : 30,
      Math.min(isAdlib ? 66 : 54, (isAdlib ? 50 : 42) * cfg.lyricScale)
    );
    const fontStr = isAdlib
      ? `italic 500 ${fontSize}px "Be Vietnam Pro", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`
      : `600 ${fontSize}px "Be Vietnam Pro", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;

    subLyricCtx.save();
    subLyricCtx.shadowColor = 'transparent';
    subLyricCtx.shadowBlur = 0;
    subLyricCtx.shadowOffsetX = 0;
    subLyricCtx.shadowOffsetY = 0;
    subLyricCtx.font = fontStr;
    subLyricCtx.textBaseline = 'middle';
    subLyricCtx.textAlign = 'left';

    const label = sec.text;
    const adlibDrift = isAdlib
      ? computeWhisperTypographyDrift(chunkProg, nowSec, stereoPan || 0, sec.align === 'right' ? 'right' : 'left', prefersReducedMotion)
      : { letterSpaceFactor: 0, driftX: 0, driftY: 0, tilt: 0 };
    const extraTrack = isAdlib ? (fontSize * adlibDrift.letterSpaceFactor * 0.72) : 0;
    const rawW = Math.max(1, subLyricCtx.measureText(label).width + (label.length > 1 ? extraTrack * (label.length - 1) : 0));
    const activeSoloChar = (typeof soloState !== 'undefined' && soloState && soloState.displayChar) ? soloState.displayChar : null;
    const soloSubProf = (activeSoloChar && SOLO_LYRIC_LAYOUTS[activeSoloChar]) ? SOLO_LYRIC_LAYOUTS[activeSoloChar].sub : null;
    const maxW = visibleW * (soloSubProf ? soloSubProf.maxW : (isAdlib ? 0.56 : 0.74));
    const fitScale = rawW > maxW ? (maxW / rawW) : 1.0;
    const drawnW = rawW * fitScale;

    const entryGlideY = (1 - inEase) * 12 - (1 - exitP) * 9;
    const driftX = isAdlib ? adlibDrift.driftX : Math.sin(nowSec * 0.65) * 2.5;
    const driftY = (isAdlib ? adlibDrift.driftY : Math.cos(nowSec * 0.95) * 1.8) + entryGlideY;
    const subNormX = soloSubProf ? soloSubProf.x : (sec.x ?? 0.5);
    const subNormY = soloSubProf ? soloSubProf.y : (sec.y ?? 0.78);
    let ax = W * 0.5 + (subNormX - 0.5) * visibleW + driftX;
    let ay = H * 0.5 + (subNormY - 0.5) * visibleH + driftY;
    ax = Math.max(safeMinX + drawnW * 0.5 + 16, Math.min(safeMaxX - drawnW * 0.5 - 16, ax));
    ay = Math.max(safeMinY + fontSize * 0.7, Math.min(safeMaxY - fontSize * 0.7, ay));

    subLyricCtx.globalAlpha = alpha;
    subLyricCtx.translate(ax, ay);
    if (isAdlib) subLyricCtx.rotate(adlibDrift.tilt * 0.85);
    if(sec.response){
      drawBacking(subLyricCtx,segment.words,frame.adjT,0,0,maxW,fontSize*1.15,
        cfg.filtersMaster?cfg.wordAccent:0,prefersReducedMotion,stereoPan);
      subLyricCtx.restore();
      subLyricHasContent=true;
      subLyricDepthSlot=sec.slot;
      if(vpEl)vpEl.dataset.subLyricSlot=String(subLyricDepthSlot);
      return true;
    }
    subLyricCtx.scale(fitScale, fitScale);
    subLyricCtx.translate(-rawW * 0.5, 0);

    subLyricCtx.lineJoin = 'round';
    subLyricCtx.lineWidth = isAdlib ? Math.max(2.4, fontSize * 0.048) : Math.max(3.4, fontSize * 0.072);
    subLyricCtx.strokeStyle = isAdlib ? pal.whisperStroke : pal.stroke;

    // Luminous reading sweep across sub-lyric / translation harmonized with room lighting
    const sweepStop = Math.max(0.05, Math.min(0.95, chunkProg));
    const gSweep = subLyricCtx.createLinearGradient(0, 0, rawW, 0);
    gSweep.addColorStop(0, isAdlib ? 'rgba(248, 250, 252, 0.95)' : pal.top);
    gSweep.addColorStop(sweepStop, '#ffffff');
    gSweep.addColorStop(Math.min(1, sweepStop + 0.16), isAdlib ? pal.whisperBot : pal.restTop);
    gSweep.addColorStop(1, isAdlib ? pal.whisperBot : pal.restBot);

    const drawSub = (mode) => {
      if (extraTrack < 0.2 || label.length <= 1) {
        if (mode === 'stroke') subLyricCtx.strokeText(label, 0, 0);
        else subLyricCtx.fillText(label, 0, 0);
        return;
      }
      let cx = 0;
      for (let i = 0; i < label.length; i++) {
        const ch = label[i];
        if (mode === 'stroke') subLyricCtx.strokeText(ch, cx, 0);
        else subLyricCtx.fillText(ch, cx, 0);
        cx += subLyricCtx.measureText(ch).width + extraTrack;
      }
    };
    drawSub('stroke');
    subLyricCtx.fillStyle = gSweep;
    drawSub('fill');
    subLyricCtx.restore();

    subLyricHasContent = true;
    subLyricDepthSlot = sec.slot;
    if (vpEl) vpEl.dataset.subLyricSlot = String(subLyricDepthSlot);
    return true;
  }

  function drawSubLyricDepthLayer(offX, offY, scale, glitchAmt, timeSec) {
    if (!subLyricHasContent) return;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, subLyricTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, subLyricCanvas);

    gl.bindBuffer(gl.ARRAY_BUFFER, lyricPosBuf);
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, lyricUvBuf);
    gl.enableVertexAttribArray(locUv);
    gl.vertexAttribPointer(locUv, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lyricIdxBuf);

    gl.uniform2f(locOff, offX, offY);
    gl.uniform1f(locScale, scale);
    gl.uniform1f(locShA, 0.0);
    gl.uniform2f(locShB, 0.0, 0.0);
    gl.uniform1f(locHover, 0.0);
    const subHubDim = (activeHubId || holdState.active) ? Math.min(0.78, holdState.progress * 0.78) : hoverState.any * 0.24;
    gl.uniform1f(locDim, subHubDim);
    gl.uniform3f(locRim, 1.0, 1.0, 1.0);
    gl.uniform2f(locTexel, 1.0 / subLyricCanvas.width, 1.0 / subLyricCanvas.height);
    gl.uniform1f(locGlitch, glitchAmt);
    gl.uniform1f(locTime, timeSec);
    gl.uniform1f(locBgPulse, 0.0);
    gl.uniform1f(locAlpha, 1.0);
    gl.uniform1f(locNoRimEdge, 0.0);
    gl.uniform1f(locEyeShimmer, 0.0);
    gl.uniform1f(locEyeGlow, 0.0);
    gl.uniform1f(locWindowSky, 0.0);
    gl.uniform1f(locLyricNeon, 0.0);
    gl.uniform2f(locDofRad, 0.0, 0.0);
    gl.uniform1f(locDofBokeh, 0.0);
    gl.uniform1f(locRimLightStr, 0.0);
    gl.uniform1f(locGoboAmt, 0.0);
    gl.uniform1f(locGlow, 0.0);
    gl.uniform1f(locEdgeOnly, 0.0);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  }

  // Dedicated Offscreen WebGL2 Texture for Parallax-Locked Window Weather (rendered behind vines & all 3 characters!)
  const weatherCanvas = document.createElement('canvas');
  weatherCanvas.width = 640;
  weatherCanvas.height = 440;
  const weatherCtx = weatherCanvas.getContext('2d');
  const weatherTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, weatherTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));

  // Upper-right window quad in NDC matching bg_room UV [0.58..1.00, 0.00..0.67]
  const weatherPosBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, weatherPosBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0.16, 1.0, 1.0, 1.0, 0.16, -0.34, 1.0, -0.34]), gl.STATIC_DRAW);

  function renderWindowWeatherTexture(ws, atmos, tSec, weatherMode, intensity, reducedMotion) {
    const W = weatherCanvas.width;
    const H = weatherCanvas.height;
    weatherCtx.clearRect(0, 0, W, H);
    const effInt = Math.max(0, Math.min(1.5, Number(intensity) || 0));
    const nf = atmos ? atmos.nightFactor : 0.8;
    const winRgb = atmos ? atmos.windowGlowRgb : '147, 197, 253';

    // Subtle atmospheric horizon tint inside the window glass
    const skyGrad = weatherCtx.createLinearGradient(W * 0.25, 0, W * 0.92, H * 0.92);
    const skyAlpha = (0.08 + (1.0 - Math.abs(nf - 0.35)) * 0.10) * Math.min(1.15, 0.55 + effInt * 0.45);
    skyGrad.addColorStop(0, `rgba(${winRgb}, ${(skyAlpha * 0.95).toFixed(3)})`);
    skyGrad.addColorStop(0.55, `rgba(${winRgb}, ${(skyAlpha * 0.40).toFixed(3)})`);
    skyGrad.addColorStop(1, `rgba(${winRgb}, 0)`);
    weatherCtx.fillStyle = skyGrad;
    weatherCtx.fillRect(0, 0, W, H);

    // Distant soft lightning glow (clamped anti-blowout)
    if (weatherMode === 'rain' && ws.lightningFlash > 0.01 && !reducedMotion) {
      const lg = weatherCtx.createRadialGradient(W * 0.72, H * 0.18, 12, W * 0.72, H * 0.28, W * 0.65);
      const la = Math.min(0.32, ws.lightningFlash * 0.75);
      lg.addColorStop(0, `rgba(224, 242, 254, ${la.toFixed(3)})`);
      lg.addColorStop(0.5, `rgba(147, 197, 253, ${(la * 0.42).toFixed(3)})`);
      lg.addColorStop(1, 'rgba(147, 197, 253, 0)');
      weatherCtx.fillStyle = lg;
      weatherCtx.fillRect(0, 0, W, H);
    }

    if (effInt > 0.02) {
      if (weatherMode === 'clear') {
        // Soft luminous cloud wisps drifting slowly across day/dawn/dusk glass
        const cloudA = (0.07 + (1.0 - nf * 0.55) * 0.08) * Math.min(1.2, effInt);
        for (let i = 0; i < 4; i++) {
          const cx = ((i * 0.29 + tSec * (0.012 + i * 0.003)) % 1.25 - 0.12) * W;
          const cy = H * (0.16 + i * 0.15 + Math.sin(tSec * 0.25 + i) * 0.02);
          const rx = W * (0.18 + (i % 2) * 0.07);
          const ry = H * 0.055;
          const cg = weatherCtx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
          cg.addColorStop(0, `rgba(${winRgb}, ${cloudA.toFixed(3)})`);
          cg.addColorStop(1, `rgba(${winRgb}, 0)`);
          weatherCtx.fillStyle = cg;
          weatherCtx.beginPath();
          weatherCtx.ellipse(cx, cy, rx, ry, -0.08, 0, Math.PI * 2);
          weatherCtx.fill();
        }
        // Shooting star streak on starry dusk/night sky
        if (ws.meteor && ws.meteor.active && atmos && atmos.starVisibility > 0.25) {
          const mp = ws.meteor.p;
          const fade = Math.sin(Math.min(1, mp) * Math.PI) * atmos.starVisibility;
          const hx = (ws.meteor.x + ws.meteor.dx * mp) * W;
          const hy = (ws.meteor.y + ws.meteor.dy * mp) * H;
          const tailLen = 0.22;
          const tx = (ws.meteor.x + ws.meteor.dx * Math.max(0, mp - tailLen)) * W;
          const ty = (ws.meteor.y + ws.meteor.dy * Math.max(0, mp - tailLen)) * H;
          const mg = weatherCtx.createLinearGradient(tx, ty, hx, hy);
          mg.addColorStop(0, 'rgba(224, 242, 254, 0)');
          mg.addColorStop(0.65, `rgba(186, 230, 253, ${(fade * 0.55).toFixed(3)})`);
          mg.addColorStop(1, `rgba(255, 255, 255, ${(fade * 0.95).toFixed(3)})`);
          weatherCtx.strokeStyle = mg;
          weatherCtx.lineWidth = 2.0;
          weatherCtx.lineCap = 'round';
          weatherCtx.beginPath();
          weatherCtx.moveTo(tx, ty);
          weatherCtx.lineTo(hx, hy);
          weatherCtx.stroke();
        }
      } else if (weatherMode === 'rain') {
        const count = Math.min(ws.particles.length, Math.round(ws.particles.length * Math.min(1, effInt * 0.85) * (reducedMotion ? 0.45 : 1)));
        const rainRgb = nf > 0.5 ? '186, 224, 255' : '226, 238, 255';
        weatherCtx.lineCap = 'round';
        for (let i = 0; i < count; i++) {
          const p = ws.particles[i];
          const px = p.x * W;
          const py = p.y * H;
          const len = (18 + p.z * 28) * (0.75 + effInt * 0.25);
          const tilt = (ws.windTilt || -0.14) * len;
          const a = (0.16 + p.z * 0.34) * Math.min(1.15, effInt);
          weatherCtx.strokeStyle = `rgba(${rainRgb}, ${a.toFixed(3)})`;
          weatherCtx.lineWidth = 0.85 + p.z * 0.95;
          weatherCtx.beginPath();
          weatherCtx.moveTo(px, py);
          weatherCtx.lineTo(px + tilt, py + len);
          weatherCtx.stroke();
        }
        // Subtle sliding raindrops clinging to window glass
        const dropCount = Math.min(ws.glassDrops.length, Math.round(ws.glassDrops.length * Math.min(1, effInt * 0.9) * (reducedMotion ? 0.5 : 1)));
        for (let i = 0; i < dropCount; i++) {
          const gd = ws.glassDrops[i];
          const gx = gd.x * W;
          const gy = gd.y * H;
          const r = 1.6 + gd.r * 2.4;
          // Faint trail above sliding bead
          const tg = weatherCtx.createLinearGradient(gx, gy - r * 7.5, gx, gy);
          tg.addColorStop(0, `rgba(${rainRgb}, 0)`);
          tg.addColorStop(1, `rgba(${rainRgb}, ${(0.18 * gd.alpha).toFixed(3)})`);
          weatherCtx.strokeStyle = tg;
          weatherCtx.lineWidth = r * 0.75;
          weatherCtx.beginPath();
          weatherCtx.moveTo(gx, gy - r * 7.5);
          weatherCtx.lineTo(gx, gy);
          weatherCtx.stroke();
          // Glass bead body + specular pearl
          weatherCtx.fillStyle = `rgba(${rainRgb}, ${(0.36 * gd.alpha).toFixed(3)})`;
          weatherCtx.beginPath();
          weatherCtx.ellipse(gx, gy, r * 0.78, r * 1.15, 0, 0, Math.PI * 2);
          weatherCtx.fill();
          weatherCtx.fillStyle = `rgba(255, 255, 255, ${(0.65 * gd.alpha).toFixed(3)})`;
          weatherCtx.beginPath();
          weatherCtx.arc(gx - r * 0.22, gy - r * 0.28, r * 0.26, 0, Math.PI * 2);
          weatherCtx.fill();
        }
      } else if (weatherMode === 'snow') {
        const count = Math.min(ws.particles.length, Math.round(ws.particles.length * Math.min(1, effInt * 0.85) * (reducedMotion ? 0.5 : 1)));
        // Soft frosty corner mist
        const frostG = weatherCtx.createRadialGradient(W * 0.88, H * 0.12, 10, W * 0.85, H * 0.18, W * 0.48);
        frostG.addColorStop(0, `rgba(224, 242, 254, ${(0.12 * Math.min(1.1, effInt)).toFixed(3)})`);
        frostG.addColorStop(1, 'rgba(224, 242, 254, 0)');
        weatherCtx.fillStyle = frostG;
        weatherCtx.fillRect(0, 0, W, H);

        for (let i = 0; i < count; i++) {
          const p = ws.particles[i];
          const px = (p.x + Math.sin(tSec * (0.9 + p.z * 0.8) + p.ph) * 0.018) * W;
          const py = p.y * H;
          const r = 1.6 + p.z * 4.2;
          const a = (0.28 + p.z * 0.50) * Math.min(1.1, effInt);
          const sg = weatherCtx.createRadialGradient(px, py, 0, px, py, r);
          sg.addColorStop(0, `rgba(255, 255, 255, ${a.toFixed(3)})`);
          sg.addColorStop(0.55, `rgba(219, 234, 254, ${(a * 0.55).toFixed(3)})`);
          sg.addColorStop(1, 'rgba(219, 234, 254, 0)');
          weatherCtx.fillStyle = sg;
          weatherCtx.beginPath();
          weatherCtx.arc(px, py, r, 0, Math.PI * 2);
          weatherCtx.fill();
        }
      } else if (weatherMode === 'sakura') {
        const count = Math.min(ws.particles.length, Math.round(ws.particles.length * 0.62 * Math.min(1, effInt * 0.9) * (reducedMotion ? 0.5 : 1)));
        for (let i = 0; i < count; i++) {
          const p = ws.particles[i];
          const px = (p.x + Math.sin(tSec * (1.1 + p.z * 0.7) + p.ph) * 0.028) * W;
          const py = p.y * H;
          const sz = 3.2 + p.z * 4.6;
          const rot = p.ph + tSec * (0.8 + p.z * 0.9);
          const flip = 0.42 + 0.58 * Math.abs(Math.cos(tSec * 1.6 + p.ph * 2.1));
          const a = (0.42 + p.z * 0.44) * Math.min(1.1, effInt);
          weatherCtx.save();
          weatherCtx.translate(px, py);
          weatherCtx.rotate(rot);
          weatherCtx.scale(1, flip);
          const pg = weatherCtx.createRadialGradient(-sz * 0.2, -sz * 0.1, 0, 0, 0, sz);
          pg.addColorStop(0, `rgba(255, 241, 245, ${a.toFixed(3)})`);
          pg.addColorStop(0.55, `rgba(249, 168, 212, ${(a * 0.88).toFixed(3)})`);
          pg.addColorStop(1, `rgba(244, 114, 182, ${(a * 0.22).toFixed(3)})`);
          weatherCtx.fillStyle = pg;
          weatherCtx.beginPath();
          weatherCtx.ellipse(0, 0, sz, sz * 0.56, 0, 0, Math.PI * 2);
          weatherCtx.fill();
          weatherCtx.restore();
        }
      }
    }

    // Softly feather left & bottom edges so weather dissolves invisibly into the window frame
    weatherCtx.save();
    weatherCtx.globalCompositeOperation = 'destination-in';
    const maskH = weatherCtx.createLinearGradient(0, 0, W * 0.20, 0);
    maskH.addColorStop(0, 'rgba(0,0,0,0)');
    maskH.addColorStop(1, 'rgba(0,0,0,1)');
    weatherCtx.fillStyle = maskH;
    weatherCtx.fillRect(0, 0, W, H);
    const maskV = weatherCtx.createLinearGradient(0, H * 0.78, 0, H);
    maskV.addColorStop(0, 'rgba(0,0,0,1)');
    maskV.addColorStop(1, 'rgba(0,0,0,0)');
    weatherCtx.fillStyle = maskV;
    weatherCtx.fillRect(0, H * 0.78, W, H * 0.22);
    weatherCtx.restore();
  }

  function drawWindowWeatherLayer(offX, offY, scale, timeSec, layer=null) {
    const canvas=layer?.canvas||weatherCanvas;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, layer?.tex||weatherTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);

    gl.bindBuffer(gl.ARRAY_BUFFER, layer?.pos||weatherPosBuf);
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, lyricUvBuf);
    gl.enableVertexAttribArray(locUv);
    gl.vertexAttribPointer(locUv, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lyricIdxBuf);

    gl.uniform2f(locOff, offX, offY);
    gl.uniform1f(locScale, scale);
    gl.uniform1f(locShA, 0.0);
    gl.uniform2f(locShB, 0.0, 0.0);
    gl.uniform1f(locHover, 0.0);
    gl.uniform1f(locDim, 0.0);
    gl.uniform3f(locRim, 1.0, 1.0, 1.0);
    gl.uniform2f(locTexel, 1.0 / canvas.width, 1.0 / canvas.height);
    gl.uniform1f(locGlitch, 0.0);
    gl.uniform1f(locTime, timeSec);
    gl.uniform1f(locBgPulse, 0.0);
    gl.uniform1f(locAlpha, 1.0);
    gl.uniform1f(locNoRimEdge, 1.0);
    gl.uniform1f(locEyeShimmer, 0.0);
    gl.uniform1f(locEyeGlow, 0.0);
    gl.uniform1f(locWindowSky, 0.0);
    gl.uniform1f(locLyricNeon, 0.0);
    if (!layer && lastOpticalDof && lastOpticalDof.enabled && lastOpticalDof.bg && lastOpticalDof.bg.screenRadius > 0.0001) {
      const [wRadU, wRadV] = computeLayerDofUvRadius(lastOpticalDof.bg.screenRadius, [0.58, 0.0, 1.0, 0.67], scale, ASPECT);
      gl.uniform2f(locDofRad, wRadU, wRadV);
      gl.uniform1f(locDofBokeh, lastOpticalDof.bg.bokehBoost);
    } else {
      gl.uniform2f(locDofRad, 0.0, 0.0);
      gl.uniform1f(locDofBokeh, 0.0);
    }
    gl.uniform1f(locRimLightStr, 0.0);
    gl.uniform1f(locGoboAmt, 0.0);
    gl.uniform1f(locGlow, 0.0);
    gl.uniform1f(locEdgeOnly, 0.0);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  }

  function cinPass(x,y,width,height,resolution){
    const canvas=document.createElement('canvas');
    canvas.width=width*resolution;canvas.height=height*resolution;
    const ctx=canvas.getContext('2d'),tex=gl.createTexture(),pos=gl.createBuffer();
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
    gl.bindBuffer(gl.ARRAY_BUFFER,pos);
    const l=x/800-1,r=(x+width)/800-1,a=1-y/450,b=1-(y+height)/450;
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([l,a,r,a,l,b,r,b]),gl.STATIC_DRAW);
    return (plane,t,paint)=>{
      ctx.setTransform(resolution,0,0,resolution,-x*resolution,-y*resolution);
      ctx.clearRect(x,y,width,height);
      paint(ctx);
      drawWindowWeatherLayer(plane.offX,plane.offY,plane.scale,t,{canvas,tex,pos});
    };
  }
  const cinWindowPass=cinPass(0,0,1600,740,.6);
  const cinDetailPass=cinPass(920,260,470,430,1);
  // Aurora room: rear wings behind everyone, middle pair behind Cin,
  // two foreground pollinators with matching light sources on the meshes.
  function createAuroraState() {
    return {
      mix: 0, phase: 0, bass: 0, air: 0, particles: false,
      flights: [
        // depth, rest position, path radii, rate, phase, wing radius, light hue
        [2, .748,.720, .144,.090, .82, .36, .036, 'cyan'],
        [2, .249,.693, .127,.102, .66, 3.2, .032, 'gold'],
        [1, .488,.226, .290,.091, .49, 2.1, .024, 'rose'],
        [1, .868,.295, .076,.158, .81, 1.5, .019, 'cyan'],
        [0, .200,.168, .119,.076, .68, 4.2, .017, 'cyan'],
        [0, .635,.145, .141,.081, .73, 5.1, .013, 'gold']
      ].map(([tier,x,y,rx,ry,speed,offset,size,hue]) => ({
        tier,x,y,rx,ry,speed,offset,size,hue,u:x,v:y,bank:0,flap:0,trail:[],age:0,ready:false
      }))
    };
  }

  function advanceAurora(state, dt, options) {
    const sat = x => Math.max(0, Math.min(1, Number(x) || 0));
    const step = Math.min(.05, Math.max(0, Number(dt) || 0));
    const reduced = options.reduced;
    state.mix = options.enabled ? sat(options.amount) : 0;
    state.particles = state.mix > .001 && options.particles;
    const targetBass = reduced ? 0 : sat(.82*options.bass + .42*options.kick);
    const targetAir = reduced ? 0 : sat(options.air);
    state.bass += (targetBass-state.bass)*(1-Math.exp(-step*(targetBass>state.bass?14:4)));
    state.air += (targetAir-state.air)*(1-Math.exp(-step*7));
    if (state.mix && !reduced) state.phase += step*(1+.35*state.bass);
    for (const f of state.flights) {
      if (!state.particles || reduced) {
        f.trail.length = 0;
        f.age = 0;
        f.ready = false;
        if (!state.particles) continue;
      }
      const t = state.phase*f.speed + f.offset;
      let x = f.x + f.rx*Math.cos(t);
      let y = f.y + f.ry*Math.sin(1.7*t) + .015*Math.sin(4.2*t);
      if (f === state.flights[0] && options.pointer && !reduced) {
        x = sat(options.pointer[0] + .034*Math.cos(t*3));
        y = sat(options.pointer[1] - .04 + .022*Math.sin(t*3));
      }
      const follow = f.ready ? 1-Math.exp(-step*4.8) : 1;
      f.bank = (f.ready ? Math.atan(5*(x-f.u))*.85 : 0) + .32*Math.sin(t*1.25);
      f.u += (x-f.u)*follow;
      f.v += (y-f.v)*follow;
      f.flap = .66 + .51*Math.sin(state.phase*(9.8+f.speed*3.5)+f.offset);
      f.ready = !reduced;
      if (reduced) { f.bank = .32*Math.sin(t); continue; }
      // Sample at a fixed interval so lifetime doesn't depend on FPS.
      f.age += step;
      if (f.age >= .034) {
        f.age %= .034;
        f.trail.push([f.u,f.v, t*31]);
        if (f.trail.length > 22) f.trail.shift();
      }
    }
  }

  const aurora = createAuroraState();
  const wingColors = {
    cyan: ['#27eaff','#2664ff','#aaffff'],
    gold: ['#ffb448','#f83568','#fff2a5'],
    rose: ['#ff79bf','#852eff','#ffdbff']
  };

  function paintAuroraWing(ctx, side, angle, palette) {
    // Each wing rotates around the thorax. The far wing folds away in perspective.
    const spread = Math.cos(angle);
    const lift = Math.sin(angle);
    ctx.save();
    ctx.transform(side*spread,-.38*lift,0,1,0,0);
    const glass = ctx.createLinearGradient(0,.1,1,-.65);
    glass.addColorStop(0,'#ffffff');
    glass.addColorStop(.22,palette[2]);
    glass.addColorStop(.61,palette[0]);
    glass.addColorStop(.86,palette[1]);
    glass.addColorStop(1,palette[2]);
    ctx.fillStyle = glass;
    ctx.strokeStyle = palette[2];
    ctx.lineWidth = .038;
    ctx.beginPath();
    ctx.moveTo(0,.08);
    ctx.bezierCurveTo(.07,-.36,.56,-.67,1,-.74);
    ctx.bezierCurveTo(.94,-.22,.83,.02,.43,.08);
    ctx.bezierCurveTo(.74,.09,.73,.34,.51,.43);
    ctx.quadraticCurveTo(.43,.53,.46,.75);
    ctx.quadraticCurveTo(.32,.57,.26,.43);
    ctx.bezierCurveTo(.08,.47,.08,.22,0,.08);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#f4fcff';
    ctx.lineWidth = .024;
    ctx.beginPath();
    ctx.moveTo(.04,.08); ctx.quadraticCurveTo(.54,-.22,.92,-.66);
    ctx.moveTo(.09,.05); ctx.quadraticCurveTo(.57,.01,.85,-.25);
    ctx.moveTo(.06,.08); ctx.quadraticCurveTo(.42,.14,.49,.38);
    ctx.moveTo(0,-.19); ctx.quadraticCurveTo(.04,-.38,.22,-.47);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    for (const [x,y,r] of [[.8,-.46,.055],[.71,-.35,.036],[.51,.22,.047]]) {
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  }

  function paintAuroraFlight(ctx, f, W, H, plane) {
    const project = (u,v) => plane
      ? uvToScreen(u,v,plane.offX,plane.offY,plane.scale,W,H)
      : [u*W,v*H];
    const [x,y] = project(f.u,f.v);
    const r = f.size*W*(1+.10*aurora.bass);
    const palette = wingColors[f.hue];
    const opacity = aurora.mix*(f.tier === 0 ? .82 : 1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = palette[2];
    for (let i=0;i<f.trail.length;i++) {
      const [tu,tv,phase] = f.trail[i];
      const [sx,sy] = project(tu,tv);
      const q = i/f.trail.length;
      // Scatter is fixed at emission so the trail does not jump as the buffer shifts.
      ctx.globalAlpha = opacity*q*.83;
      ctx.beginPath();
      const cx = sx+Math.sin(phase)*r*(1-q);
      const cy = sy+Math.cos(phase)*r*.8*(1-q);
      const w = r*(.011+.037*q);
      ctx.arc(cx,cy,w,0,Math.PI*2);
      if (Math.sin(phase*3)>.88) {
        ctx.moveTo(cx-3*w,cy);
        ctx.lineTo(cx,cy-1.15*w);
        ctx.lineTo(cx+3*w,cy);
        ctx.lineTo(cx,cy+1.15*w);
        ctx.moveTo(cx,cy-4*w);
        ctx.lineTo(cx+w,cy);
        ctx.lineTo(cx,cy+4*w);
        ctx.lineTo(cx-w,cy);
      }
      ctx.fill();
    }
    ctx.translate(x,y);
    ctx.rotate(f.bank);
    ctx.scale(r,r);
    const aura = ctx.createRadialGradient(0,0,0,0,0,2.1);
    aura.addColorStop(0,palette[2]);
    aura.addColorStop(.30,palette[0]+'a0');
    aura.addColorStop(1,palette[1]+'00');
    ctx.fillStyle = aura;
    ctx.globalAlpha = opacity*(.42+.26*aurora.air);
    ctx.fillRect(-2.1,-2.1,4.2,4.2);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = opacity*.94;
    for (const side of [-1,1]) {
      paintAuroraWing(ctx,side,Math.max(.04,Math.min(1.40,f.flap+side*f.bank*.36)),palette);
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(0,.03,.043,.29,0,0,Math.PI*2);
    ctx.fill();
    ctx.restore();
  }

  // Dedicated 3-Tier Depth-Interleaved WebGL2 Atmosphere Planes (back behind all chars, mid between Shiro/Rei & Cinnamley, front in front of props)
  const ATMOS_TEX_W = IS_SOFTWARE_GL ? 426 : 640;
  const ATMOS_TEX_H = IS_SOFTWARE_GL ? 240 : 360;
  const depthAtmosPlanes = ['back', 'mid', 'front'].map((tierId) => {
    const cvs = document.createElement('canvas');
    cvs.width = ATMOS_TEX_W;
    cvs.height = ATMOS_TEX_H;
    const ctx2d = cvs.getContext('2d');
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cvs);
    return { tierId, cvs, ctx: ctx2d, tex };
  });

  function renderDepthAtmosTextures(atmosState, atmosSnap, tSec) {
    if (!atmosSnap || !atmosSnap.enabled) return;
    const W = ATMOS_TEX_W, H = ATMOS_TEX_H;
    const tint = atmosSnap.rayTint || [0.68, 0.80, 1.0];
    const rC = Math.round(Math.min(255, tint[0] * 245));
    const gC = Math.round(Math.min(255, tint[1] * 245));
    const bC = Math.round(Math.min(255, tint[2] * 255));
    const weather = atmosSnap.weatherMode || 'clear';
    const str = atmosSnap.strength;
    const isNight = atmosSnap.nightFactor > 0.55;

    for (let ti = 0; ti < depthAtmosPlanes.length; ti++) {
      const plane = depthAtmosPlanes[ti];
      const ctx2d = plane.ctx;
      ctx2d.clearRect(0, 0, W, H);

      // Tier 0 (back): Volumetric Diagonal Window God-Rays behind all 3 Kemono characters
      if (ti === 0 && atmosSnap.rayAlpha > 0.004) {
        const ra = atmosSnap.rayAlpha * (prefersReducedMotion ? 1 : .94 + .62*windowLight.low);
        if (!prefersReducedMotion) windowReflection(ctx2d,W,H,soloState.displayChar,tSec,mouse.x,windowLight,str);
        ctx2d.save();
        const beamConfigs = [
          { x0: W * 0.84, y0: H * 0.04, x1: W * 0.14, y1: H * 0.88, spread: W * 0.14, ph: 0.0 },
          { x0: W * 0.94, y0: H * 0.16, x1: W * 0.34, y1: H * 0.98, spread: W * 0.17, ph: 1.9 },
          { x0: W * 0.72, y0: -H * 0.02, x1: W * 0.02, y1: H * 0.68, spread: W * 0.12, ph: 3.7 }
        ];
        for (let bi = 0; bi < beamConfigs.length; bi++) {
          const bc = beamConfigs[bi];
          const pulse = 0.74 + 0.26 * Math.sin(tSec * (0.42 + bi * 0.14) + bc.ph);
          const sway = Math.sin(tSec * 0.25 + bc.ph) * W * 0.028;
          const beamA = Math.min(0.24, ra * pulse * (bi === 1 ? 0.92 : 0.76));
          const grad = ctx2d.createLinearGradient(bc.x0 + sway * 0.3, bc.y0, bc.x1 + sway, bc.y1);
          grad.addColorStop(0.0, `rgba(${rC}, ${gC}, ${bC}, ${(beamA * 1.15).toFixed(3)})`);
          grad.addColorStop(0.42, `rgba(${rC}, ${gC}, ${bC}, ${(beamA * 0.55).toFixed(3)})`);
          grad.addColorStop(1.0, `rgba(${rC}, ${gC}, ${bC}, 0)`);
          ctx2d.fillStyle = grad;
          ctx2d.beginPath();
          ctx2d.moveTo(bc.x0 - bc.spread * 0.35 + sway * 0.3, bc.y0);
          ctx2d.lineTo(bc.x0 + bc.spread * 0.45 + sway * 0.3, bc.y0 + H * 0.06);
          ctx2d.lineTo(bc.x1 + bc.spread * 1.15 + sway, bc.y1);
          ctx2d.lineTo(bc.x1 - bc.spread * 0.85 + sway, bc.y1);
          ctx2d.closePath();
          ctx2d.fill();
        }
        ctx2d.restore();
      }

      if (ti < 2 && aurora.particles) {
        for (const f of aurora.flights) {
          if (f.tier === ti) paintAuroraFlight(ctx2d, f, W, H, null);
        }
      }

      // Draw depth-sorted floating particles belonging strictly to this depth tier
      const maxCount = atmosSnap.activeCounts[ti] || 0;
      let drawn = 0;
      for (let i = 0; i < atmosState.particles.length && drawn < maxCount; i++) {
        const p = atmosState.particles[i];
        if (p.tier !== ti) continue;
        drawn++;
        const px = p.x * W;
        const py = p.y * H;
        const twinkle = .62 + (prefersReducedMotion ? 0 : .26*windowLight.glint) + .38 * Math.sin(tSec * (1.3 + p.speed * 0.8) + p.phase);
        const tierBoost = ti === 2 ? 0.72 : (ti === 1 ? 0.95 : 0.78);
        const alpha = Math.min(0.88, p.alpha * twinkle * tierBoost * Math.min(1.35, str));
        if (alpha < 0.02) continue;

        const baseR = p.size * (W / 640) * (ti === 2 ? 1.85 : (ti === 1 ? 1.12 : 0.82));

        if (weather === 'sakura' && p.kind === 1) {
          const flip = 0.38 + 0.62 * Math.abs(Math.cos(tSec * 1.5 + p.phase));
          ctx2d.save();
          ctx2d.translate(px, py);
          ctx2d.rotate(p.rot);
          ctx2d.scale(1, flip);
          const pg = ctx2d.createRadialGradient(-baseR * 0.2, -baseR * 0.1, 0, 0, 0, baseR * 1.35);
          pg.addColorStop(0, `rgba(255, 242, 248, ${alpha.toFixed(3)})`);
          pg.addColorStop(0.58, `rgba(251, 182, 218, ${(alpha * 0.84).toFixed(3)})`);
          pg.addColorStop(1, `rgba(244, 114, 182, 0)`);
          ctx2d.fillStyle = pg;
          ctx2d.beginPath();
          ctx2d.ellipse(0, 0, baseR * 1.25, baseR * 0.68, 0, 0, Math.PI * 2);
          ctx2d.fill();
          ctx2d.restore();
        } else if (weather === 'snow' && p.kind === 1) {
          const sg = ctx2d.createRadialGradient(px, py, 0, px, py, baseR * 1.35);
          sg.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
          sg.addColorStop(0.5, `rgba(219, 234, 254, ${(alpha * 0.56).toFixed(3)})`);
          sg.addColorStop(1, `rgba(191, 219, 254, 0)`);
          ctx2d.fillStyle = sg;
          ctx2d.beginPath();
          ctx2d.arc(px, py, baseR * 1.35, 0, Math.PI * 2);
          ctx2d.fill();
        } else {
          // Luminous warm firefly/sun-mote or cool moonlit dust bokeh orb
          const isWarmOrb = (p.kind === 2) || (!isNight && weather === 'clear' && p.kind === 1);
          const orR = isWarmOrb ? Math.min(255, Math.round(rC * 0.65 + 95)) : Math.min(255, Math.round(rC * 0.72 + 72));
          const orG = isWarmOrb ? Math.min(255, Math.round(gC * 0.68 + 82)) : Math.min(255, Math.round(gC * 0.78 + 64));
          const orB = isWarmOrb ? Math.min(255, Math.round(bC * 0.52 + 88)) : 255;
          const rad = baseR * (ti === 2 ? 1.55 : 1.22);
          const mg = ctx2d.createRadialGradient(px, py, 0, px, py, rad);
          mg.addColorStop(0, `rgba(255, 252, 255, ${(alpha * 0.92).toFixed(3)})`);
          mg.addColorStop(0.36, `rgba(${orR}, ${orG}, ${orB}, ${(alpha * 0.62).toFixed(3)})`);
          mg.addColorStop(1, `rgba(${orR}, ${orG}, ${orB}, 0)`);
          ctx2d.fillStyle = mg;
          ctx2d.beginPath();
          ctx2d.arc(px, py, rad, 0, Math.PI * 2);
          ctx2d.fill();
        }
      }
    }
  }

  function drawDepthAtmosPlane(tierIdx, offX, offY, scale, timeSec) {
    if (!lastDepthAtmos || !lastDepthAtmos.enabled) return;
    const plane = depthAtmosPlanes[tierIdx];
    if (!plane) return;

    const prevStencil = stencilPassActive;
    if (prevStencil) {
      gl.stencilMask(0x00);
      gl.stencilFunc(gl.ALWAYS, 0, 0xFF);
    }

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, plane.tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, plane.cvs);

    gl.bindBuffer(gl.ARRAY_BUFFER, lyricPosBuf);
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, lyricUvBuf);
    gl.enableVertexAttribArray(locUv);
    gl.vertexAttribPointer(locUv, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lyricIdxBuf);

    const tierZ = ATMOS_DEPTH_TIERS[tierIdx].opticalZ;
    const planeDof = (lastOpticalDof && lastOpticalDof.enabled)
      ? computeLayerOpticalDof(tierZ, lastOpticalDof.focalZ, lastOpticalDof.effStrength, {
          enabled: true,
          tol: lastOpticalDof.tol,
          isSoftwareGl: IS_SOFTWARE_GL
        })
      : { screenRadius: 0, bokehBoost: 0 };
    const [aRadU, aRadV] = planeDof.screenRadius > 0.0001
      ? computeLayerDofUvRadius(planeDof.screenRadius, [0, 0, 1, 1], scale, ASPECT)
      : [0, 0];

    gl.uniform2f(locOff, offX, offY);
    gl.uniform1f(locScale, scale);
    gl.uniform1f(locShA, 0.0);
    gl.uniform2f(locShB, 0.0, 0.0);
    gl.uniform1f(locHover, 0.0);
    gl.uniform1f(locDim, 0.0);
    gl.uniform3f(locRim, 1.0, 1.0, 1.0);
    gl.uniform2f(locTexel, 1.0 / ATMOS_TEX_W, 1.0 / ATMOS_TEX_H);
    gl.uniform1f(locGlitch, 0.0);
    gl.uniform1f(locTime, timeSec);
    gl.uniform1f(locBgPulse, 0.0);
    gl.uniform1f(locAlpha, 1.0);
    gl.uniform1f(locNoRimEdge, 1.0);
    gl.uniform1f(locEyeShimmer, 0.0);
    gl.uniform1f(locEyeGlow, 0.0);
    gl.uniform1f(locWindowSky, 0.0);
    gl.uniform1f(locLyricNeon, 0.0);
    gl.uniform2f(locDofRad, aRadU, aRadV);
    gl.uniform1f(locDofBokeh, planeDof.bokehBoost);
    gl.uniform1f(locRimLightStr, 0.0);
    gl.uniform1f(locGoboAmt, 0.0);
    gl.uniform1f(locGlow, 0.0);
    gl.uniform1f(locEdgeOnly, 0.0);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  }

  // =========================================================================
  // 5B. PRO-GRADE MULTI-PASS WEBGL FBO POST-PROCESSING FILTER SHADER
  // =========================================================================
  const POST_VS = `
    attribute vec2 aQuad;
    varying vec2 vUv;
    void main() {
      vUv = aQuad * 0.5 + 0.5;
      gl_Position = vec4(aQuad, 0.0, 1.0);
    }
  `;

  const POST_FS = `
    precision highp float;
    uniform sampler2D uScene;
    uniform sampler2D uDiffusion;
    uniform float uScatter;
    uniform vec2  uRes;
    uniform float uTime;
    uniform float uBass;
    uniform float uMid;
    uniform float uHigh;
    uniform float uKick;
    uniform float uSnare;
    uniform float uVocal;
    uniform float uDrop;
    uniform float uEnabled;
    uniform float uNight;
    uniform float uFisheye;
    uniform float uFishBeat;
    uniform float uChroma;
    uniform float uRays;
    uniform float uGlitch;
    uniform float uDetail;
    uniform float uGrade;
    uniform float uGrain;
    uniform float uFocus;
    uniform float uIntroFlash;
    uniform vec2  uFocusPt;
    uniform vec3  uRayTint;
    uniform vec3  uShadowTint;
    uniform vec3  uHiTint;
    uniform float uWeatherDim;
    uniform float uLightning;
    uniform float uBloom;
    uniform float uCineDof;
    uniform vec2  uCineFocusPt;
    uniform float uCutBreath;
    uniform float uSketchMix;
    uniform vec2  uMotionVel;
    uniform float uMotionZoom;
    uniform float uMotionRoll;
    uniform float uMotionFocal;
    uniform float uMotionChroma;
    uniform float uCineMix;
    uniform float uAnamorphic;
    uniform vec3  uCineShadow;
    uniform vec3  uCineHi;
    uniform vec3  uCineFlare;
    uniform float uCineSat;
    uniform vec2  uCineWeave;
    uniform float uCineEdge;
    uniform float uRackFocus;
    uniform float uPerLayerDof;
    uniform float uMist;
    uniform vec4 uWordOptics; // envelope, word progress, optical mode, seed
    uniform float uVibrance;
    uniform vec4 uDropCrt;    // mix, scanline, edgeChroma, timePhase
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 uv = clamp(vUv + uCineWeave, 0.0005, 0.9995);
      if (uEnabled < 0.5) {
        vec3 baseCol = texture2D(uScene, uv).rgb;
        if (uNight > 0.001) {
          float bLuma = dot(baseCol, vec3(0.299, 0.587, 0.114));
          vec3 nTint = mix(vec3(0.56, 0.67, 0.96), vec3(0.84, 0.90, 1.06), smoothstep(0.22, 0.85, bLuma));
          baseCol = mix(baseCol, baseCol * nTint * 0.84, uNight);
        }
        if (uFocus > 0.001) {
          float fv = 1.0 - smoothstep(0.26, 0.92, length((vUv - 0.5) * vec2(1.15, 1.0))) * (0.34 * uFocus);
          baseCol *= fv;
        }
        gl_FragColor = vec4(clamp(baseCol, 0.0, 1.0), 1.0);
        return;
      }

      // 1. Pure Optical Fisheye Barrel Distortion (with subtle bass-kick lens breath & focus tighten)
      vec2 centered = uv - 0.5;
      float aspect = uRes.x / max(1.0, uRes.y);
      vec2 p = vec2(centered.x * aspect, centered.y);
      float r2 = dot(p, p);
      float fishK = (uFisheye * (1.0 + uFishBeat * 0.24) * (1.0 - uFocus * 0.22)) * 0.55;
      if (fishK > 0.0001) {
        float maxR2 = 0.25 * (aspect * aspect + 1.0);
        float zoom = 1.0 / (1.0 + fishK * maxR2);
        vec2 warped = p * zoom * (1.0 + fishK * r2);
        uv = 0.5 + vec2(warped.x / aspect, warped.y);
      }

      // 2. Snare-Triggered Digital Micro-Glitch Slice (clean cyber-anime aesthetic)
      float glitchAmt = clamp(uSnare * 1.15 + max(0.0, uHigh - 0.65) * 0.35 + uDrop * 0.22, 0.0, 1.0) * uGlitch * (1.0 - uFocus * 0.45);
      if (glitchAmt > 0.02) {
        float bandY = floor(uv.y * 42.0 + floor(uTime * 18.0) * 3.7);
        float rnd = hash12(vec2(bandY, floor(uTime * 24.0)));
        if (rnd > 0.89) {
          float shift = (hash12(vec2(bandY + 7.1, floor(uTime * 24.0))) - 0.5) * 0.018 * glitchAmt;
          uv.x = clamp(uv.x + shift, 0.0, 1.0);
        }
      }

      // 3. Radial 3-Channel Prism Chromatic Dispersion + 180-deg Optical Shutter Motion Blur + Cinema Focus-Pull Bokeh DOF
      float edgeMask = smoothstep(0.08, 0.62, length(centered));
      vec2 caOff = centered * (0.0020 + uKick * 0.013 + uBass * 0.0045 + uDrop * 0.0032 + uFocus * 0.0038 + uIntroFlash * 0.0065) * edgeMask * uChroma;
      // Peripheral lens response. Reuse the existing RGB taps, keeping faces still.
      float aperture = smoothstep(0.32, 0.5, abs(centered.x));
      float strength = aperture * uWordOptics.x;
      if (strength > 0.001) {
        float phase = uWordOptics.y;
        float mode = uWordOptics.z;
        float seed = uWordOptics.w;
        if (mode < 1.5) {
          // Fixed triangular facets slide apart without noise between frames.
          vec2 cell = vec2(uv.x*aspect+uv.y*.42,uv.y)*13.0;
          vec2 f = fract(cell);
          float facet = hash12(floor(cell)+vec2(step(f.x,f.y),seed))-.5;
          uv += strength*facet*vec2(.029,.018);
          caOff += strength*facet*.03*centered;
        } else if (mode < 2.5) {
          float band = hash12(vec2(floor(uv.y*68.0),seed));
          uv.x += strength*.019*smoothstep(.64,.99,band)*sin(phase*6.283+band*11.0);
          caOff.x += strength*.006*band;
        } else {
          float ridge = length(p)-mix(.36,1.04,phase);
          float ring = 1.0-smoothstep(.0,.155,abs(ridge));
          uv -= strength*centered*ring*.021;
          caOff += strength*centered*(.006+.016*ring);
        }
        uv=clamp(uv,.0005,.9995);
      }
      vec3 centerSample = texture2D(uScene, clamp(uv, 0.0, 1.0)).rgb;
      float rCh = texture2D(uScene, clamp(uv + caOff, 0.0, 1.0)).r;
      float gCh = (uChroma > 0.01) ? texture2D(uScene, clamp(uv - caOff * 0.14, 0.0, 1.0)).g : centerSample.g;
      float bCh = texture2D(uScene, clamp(uv - caOff * 0.92, 0.0, 1.0)).b;
      vec3 col = vec3(rCh, gCh, bCh);

      // Sharpen luminance before optical blur. Reject noise and hard silhouettes.
      ${IS_SOFTWARE_GL ? '' : `
      if (uDetail > 0.001) {
        vec2 stepUV = 1.0 / max(uRes, vec2(1.0));
        vec2 dx = vec2(stepUV.x, 0.0), dy = vec2(0.0, stepUV.y);
        vec3 surround = (texture2D(uScene, uv+dx).rgb + texture2D(uScene, uv-dx).rgb
                       + texture2D(uScene, uv+dy).rgb + texture2D(uScene, uv-dy).rgb) * 0.25;
        vec3 weights = vec3(0.299, 0.587, 0.114);
        float y = dot(centerSample, weights);
        float diff = y - dot(surround, weights);
        float mask = smoothstep(0.005, 0.035, abs(diff)) * (1.0 - smoothstep(0.14, 0.36, abs(diff)));
        float limit = max(0.0, min(0.065, min(y, 1.0-y)*0.42));
        col += vec3(clamp(diff * mask * uDetail, -limit, limit));
      }`}

      // 3A. Focal-Protected Optical Camera Shutter Motion Blur (12-tap Gaussian 180-deg shutter + micro velocity dispersion on GPU, lean 2-tap on Software GL)
      vec2 effFocusPt = mix(uCineFocusPt, uFocusPt, smoothstep(0.02, 0.25, uFocus));
      float mbFocalDist = smoothstep(0.14, 0.56, length((uv - effFocusPt) * vec2(aspect * 0.78, 1.0)));
      float mbFocalMask = mix(1.0, 0.34 + 0.66 * mbFocalDist, clamp(uMotionFocal, 0.0, 1.0));
      vec2 mVel = (uMotionVel + centered * uMotionZoom + vec2(-centered.y * aspect, centered.x / aspect) * uMotionRoll) * mbFocalMask;
      float mLen = length(mVel);
      ${IS_SOFTWARE_GL ? `
      if (mLen > 0.0012) {
        if (mLen > 0.038) mVel *= (0.038 / mLen);
        vec3 mbA = texture2D(uScene, clamp(uv + mVel * 0.44, 0.001, 0.999)).rgb;
        vec3 mbB = texture2D(uScene, clamp(uv - mVel * 0.44, 0.001, 0.999)).rgb;
        col = col * 0.44 + (mbA + mbB) * 0.28;
      }` : `
      if (mLen > 0.00045) {
        if (mLen > 0.038) mVel *= (0.038 / mLen);
        float mbJitter = (hash12(gl_FragCoord.xy + fract(uTime * 37.3) * 96.0) - 0.5) * 0.11;
        vec3 mbAcc = col * 1.25;
        float mbW = 1.25;
        for (int i = 0; i < 12; i++) {
          float fi = ((float(i) + 0.5) / 12.0) - 0.5 + mbJitter * 0.085;
          float tapW = exp(-fi * fi * 7.2);
          vec2 tapUv = clamp(uv + mVel * fi, 0.001, 0.999);
          mbAcc += texture2D(uScene, tapUv).rgb * tapW;
          mbW += tapW;
        }
        vec3 mbCol = mbAcc / mbW;
        if (uMotionChroma > 0.01 && mLen > 0.0025) {
          vec2 cShift = mVel * (0.16 * clamp(uMotionChroma, 0.0, 0.65));
          float mr = texture2D(uScene, clamp(uv + cShift, 0.001, 0.999)).r;
          float mb = texture2D(uScene, clamp(uv - cShift, 0.001, 0.999)).b;
          mbCol = mix(mbCol, vec3(mr, mbCol.g, mb), clamp(uMotionChroma * 0.48, 0.0, 0.30));
        }
        col = mbCol;
      }`}

      ${IS_SOFTWARE_GL ? '' : `
      float effDof = max(uFocus, max(uCineDof * 0.85, uRackFocus * 0.72));
      if (effDof > 0.01) {
        float dofDist = smoothstep(0.24, 0.78, length((uv - effFocusPt) * vec2(aspect * 0.72, 1.0)));
        if (uPerLayerDof < 0.5) {
          float blurRad = dofDist * effDof * 0.0046;
          if (blurRad > 0.0003) {
            vec2 bX = vec2(blurRad / max(1.0, aspect), 0.0);
            vec2 bY = vec2(0.0, blurRad);
            vec3 bokeh = (
              texture2D(uScene, clamp(uv + bX + bY * 0.55, 0.0, 1.0)).rgb +
              texture2D(uScene, clamp(uv - bX + bY * 0.55, 0.0, 1.0)).rgb +
              texture2D(uScene, clamp(uv + bX * 0.55 - bY, 0.0, 1.0)).rgb +
              texture2D(uScene, clamp(uv - bX * 0.55 - bY, 0.0, 1.0)).rgb
            ) * 0.25;
            col = mix(col, bokeh, clamp(dofDist * effDof * 0.68, 0.0, 0.68));
          }
        }
        if (uFocus > 0.01 && uIntroFlash > 0.005) {
          col += vec3(0.09, 0.11, 0.18) * uIntroFlash * (1.0 - dofDist * 0.55);
        }
      }`}

      // 4. Soft Atmospheric Window Light Wash (organic broad diffusion from upper-right window, no harsh procedural spokes)
      if (uRays > 0.01) {
        vec2 rayOrigin = vec2(0.92, 0.86);
        vec2 d = uv - rayOrigin;
        float ang = atan(d.y, d.x);
        float dist = length(d);
        float softBand = 0.68 + 0.32 * sin(ang * 4.5 + uTime * 0.22);
        float falloff = smoothstep(1.05, 0.08, dist) * smoothstep(0.28, 0.92, uv.x) * smoothstep(0.18, 0.78, uv.y);
        float rayInt = (0.048 + uMid * 0.055 + uVocal * 0.075 + uHigh * 0.045 + uDrop * 0.035) * uRays * (1.0 - uWeatherDim * 0.42);
        col += uRayTint * softBand * falloff * rayInt;
      }

      // 4B. Gentle distant storm lightning wash from upper-right window (clamped, never blows out faces)
      if (uLightning > 0.005) {
        float winFall = smoothstep(0.28, 0.96, vUv.x) * smoothstep(0.26, 0.96, vUv.y);
        col += vec3(0.42, 0.60, 0.88) * winFall * clamp(uLightning, 0.0, 0.22);
      }

      // 5. Audio Drop & Kick Rim Aura (subtle synthwave ambient room bounce around frame edges)
      float beatEdge = (uDrop * 0.068 + uKick * 0.042) * edgeMask * (1.0 - uFocus * 0.55);
      if (beatEdge > 0.002) {
        vec3 beatTint = mix(vec3(0.78, 0.48, 1.00), vec3(0.42, 0.76, 1.00), uNight);
        col += beatTint * beatEdge;
      }

      // 5B. Soft 8-Tap Highlight Bloom & Circadian Halation (strictly gated above 0.72 luma so skin never washes out)
      ${IS_SOFTWARE_GL ? '' : `
      if (uScatter > .001) {
        vec3 diffuse = texture2D(uDiffusion,uv).rgb;
        vec3 room = max(vec3(0.0),1.0-col);
        float localLight = dot(diffuse,vec3(.299,.587,.114));
        col += diffuse * room * (uScatter * mix(.57,.32,smoothstep(.16,.68,localLight)));
      } else if (uBloom > 0.008) {
        vec2 texel = (1.0 / max(vec2(320.0), uRes)) * (3.2 + uNight * 1.2);
        vec2 dTex = texel * 1.18;
        vec3 s0 = texture2D(uScene, clamp(uv + vec2( texel.x, 0.0), 0.0, 1.0)).rgb;
        vec3 s1 = texture2D(uScene, clamp(uv + vec2(-texel.x, 0.0), 0.0, 1.0)).rgb;
        vec3 s2 = texture2D(uScene, clamp(uv + vec2(0.0,  texel.y), 0.0, 1.0)).rgb;
        vec3 s3 = texture2D(uScene, clamp(uv + vec2(0.0, -texel.y), 0.0, 1.0)).rgb;
        vec3 s4 = texture2D(uScene, clamp(uv + vec2( dTex.x,  dTex.y), 0.0, 1.0)).rgb;
        vec3 s5 = texture2D(uScene, clamp(uv + vec2(-dTex.x,  dTex.y), 0.0, 1.0)).rgb;
        vec3 s6 = texture2D(uScene, clamp(uv + vec2( dTex.x, -dTex.y), 0.0, 1.0)).rgb;
        vec3 s7 = texture2D(uScene, clamp(uv + vec2(-dTex.x, -dTex.y), 0.0, 1.0)).rgb;
        vec3 lumW = vec3(0.299, 0.587, 0.114);
        vec3 bloomAcc = (
          s0 * smoothstep(0.72, 0.98, dot(s0, lumW)) +
          s1 * smoothstep(0.72, 0.98, dot(s1, lumW)) +
          s2 * smoothstep(0.72, 0.98, dot(s2, lumW)) +
          s3 * smoothstep(0.72, 0.98, dot(s3, lumW)) +
          s4 * smoothstep(0.72, 0.98, dot(s4, lumW)) +
          s5 * smoothstep(0.72, 0.98, dot(s5, lumW)) +
          s6 * smoothstep(0.72, 0.98, dot(s6, lumW)) +
          s7 * smoothstep(0.72, 0.98, dot(s7, lumW))
        ) * 0.125;
        vec3 halationTint = mix(vec3(1.0, 0.96, 1.02), normalize(uRayTint + vec3(0.35)), 0.35);
        // Preserve line contrast inside white hair and luminous windows.
        float headroom = 1.0 - 0.94 * smoothstep(0.36, 0.96, dot(col, lumW));
        float adaptation = mix(1.12,.62,smoothstep(.18,.82,dot(bloomAcc,lumW)));
        col += bloomAcc * halationTint * headroom * adaptation * uBloom * (1.0 - uWeatherDim * 0.25);
      }`}

      // 5C. Cinematic Anamorphic Horizontal Streak Flare & 35mm Warm Film Halation (strictly specular-gated > 0.76 luma)
      if (uAnamorphic > 0.008) {
        float anaStep = (3.8 / max(320.0, uRes.x)) * (1.0 + uDrop * 0.22);
        vec3 lwAna = vec3(0.299, 0.587, 0.114);
        vec3 anamorphicTint = mix(uRayTint, uCineFlare, 0.65);
        vec3 filmHalationTint = vec3(1.00, 0.44, 0.26);
        ${IS_SOFTWARE_GL ? `
        vec3 aL = texture2D(uScene, clamp(uv - vec2(anaStep * 3.8, 0.0), 0.0, 1.0)).rgb;
        vec3 aR = texture2D(uScene, clamp(uv + vec2(anaStep * 3.8, 0.0), 0.0, 1.0)).rgb;
        vec3 hi = (aL * smoothstep(0.76, 0.98, dot(aL, lwAna)) + aR * smoothstep(0.76, 0.98, dot(aR, lwAna))) * 0.5;
        col += hi * (anamorphicTint * 0.32 + filmHalationTint * 0.12) * uAnamorphic;` : `
        vec3 a1L = texture2D(uScene, clamp(uv - vec2(anaStep * 1.5, 0.0), 0.0, 1.0)).rgb;
        vec3 a1R = texture2D(uScene, clamp(uv + vec2(anaStep * 1.5, 0.0), 0.0, 1.0)).rgb;
        vec3 a2L = texture2D(uScene, clamp(uv - vec2(anaStep * 4.2, 0.0), 0.0, 1.0)).rgb;
        vec3 a2R = texture2D(uScene, clamp(uv + vec2(anaStep * 4.2, 0.0), 0.0, 1.0)).rgb;
        vec3 a3L = texture2D(uScene, clamp(uv - vec2(anaStep * 8.4, 0.0), 0.0, 1.0)).rgb;
        vec3 a3R = texture2D(uScene, clamp(uv + vec2(anaStep * 8.4, 0.0), 0.0, 1.0)).rgb;
        vec3 innerHi = (
          a1L * smoothstep(0.76, 0.98, dot(a1L, lwAna)) +
          a1R * smoothstep(0.76, 0.98, dot(a1R, lwAna))
        ) * 0.5;
        vec3 outerHi = (
          a2L * smoothstep(0.78, 0.99, dot(a2L, lwAna)) * 0.65 +
          a2R * smoothstep(0.78, 0.99, dot(a2R, lwAna)) * 0.65 +
          a3L * smoothstep(0.80, 0.99, dot(a3L, lwAna)) * 0.35 +
          a3R * smoothstep(0.80, 0.99, dot(a3R, lwAna)) * 0.35
        ) * 0.5;
        col += outerHi * anamorphicTint * (uAnamorphic * 0.34);
        col += innerHi * filmHalationTint * (uAnamorphic * 0.14);`}
      }

      // 5D. Black Pro-Mist 1/4 Optical Highlight Diffusion (silky specular veil around lanterns/halo/moonlight, preserving eyes & lineart)
      if (uMist > 0.008) {
        vec2 mistStep = (1.0 / max(vec2(320.0), uRes));
        vec3 lwMist = vec3(0.299, 0.587, 0.114);
        vec3 mistTint = mix(vec3(1.0, 0.975, 1.015), mix(uHiTint, uCineFlare, 0.48), 0.52);
        ${IS_SOFTWARE_GL ? `
        vec2 mR = mistStep * 6.5;
        vec3 m0 = texture2D(uScene, clamp(uv + vec2( mR.x,  mR.y), 0.0, 1.0)).rgb;
        vec3 m1 = texture2D(uScene, clamp(uv + vec2(-mR.x,  mR.y), 0.0, 1.0)).rgb;
        vec3 m2 = texture2D(uScene, clamp(uv + vec2( mR.x, -mR.y), 0.0, 1.0)).rgb;
        vec3 m3 = texture2D(uScene, clamp(uv + vec2(-mR.x, -mR.y), 0.0, 1.0)).rgb;
        vec3 mistAcc = (
          m0 * smoothstep(0.60, 0.96, dot(m0, lwMist)) +
          m1 * smoothstep(0.60, 0.96, dot(m1, lwMist)) +
          m2 * smoothstep(0.60, 0.96, dot(m2, lwMist)) +
          m3 * smoothstep(0.60, 0.96, dot(m3, lwMist))
        ) * 0.25;
        float mistHeadroom = 1.0 - 0.84 * smoothstep(0.44, 0.96, dot(col, lwMist));
        col += mistAcc * mistTint * mistHeadroom * (uMist * 0.26);` : `
        vec2 mA = mistStep * 5.2;
        vec2 mB = mistStep * 11.4;
        vec3 ma0 = texture2D(uScene, clamp(uv + vec2( mA.x, 0.0), 0.0, 1.0)).rgb;
        vec3 ma1 = texture2D(uScene, clamp(uv + vec2(-mA.x, 0.0), 0.0, 1.0)).rgb;
        vec3 ma2 = texture2D(uScene, clamp(uv + vec2(0.0,  mA.y), 0.0, 1.0)).rgb;
        vec3 ma3 = texture2D(uScene, clamp(uv + vec2(0.0, -mA.y), 0.0, 1.0)).rgb;
        vec3 mb0 = texture2D(uScene, clamp(uv + vec2( mB.x,  mB.y), 0.0, 1.0)).rgb;
        vec3 mb1 = texture2D(uScene, clamp(uv + vec2(-mB.x,  mB.y), 0.0, 1.0)).rgb;
        vec3 mb2 = texture2D(uScene, clamp(uv + vec2( mB.x, -mB.y), 0.0, 1.0)).rgb;
        vec3 mb3 = texture2D(uScene, clamp(uv + vec2(-mB.x, -mB.y), 0.0, 1.0)).rgb;
        vec3 innerMist = (
          ma0 * smoothstep(0.58, 0.95, dot(ma0, lwMist)) +
          ma1 * smoothstep(0.58, 0.95, dot(ma1, lwMist)) +
          ma2 * smoothstep(0.58, 0.95, dot(ma2, lwMist)) +
          ma3 * smoothstep(0.58, 0.95, dot(ma3, lwMist))
        ) * 0.25;
        vec3 outerMist = (
          mb0 * smoothstep(0.64, 0.98, dot(mb0, lwMist)) +
          mb1 * smoothstep(0.64, 0.98, dot(mb1, lwMist)) +
          mb2 * smoothstep(0.64, 0.98, dot(mb2, lwMist)) +
          mb3 * smoothstep(0.64, 0.98, dot(mb3, lwMist))
        ) * 0.25;
        float mistHeadroom = 1.0 - 0.86 * smoothstep(0.42, 0.96, dot(col, lwMist));
        col += (innerMist * 0.62 + outerMist * 0.38) * mistTint * mistHeadroom * (uMist * (0.28 + uNight * 0.06));`}
      }

      // 6. Subtle Cyber Scanline (only visible gently with Glitch slider)
      if (uGlitch > 0.01) {
        float scan = 0.5 + 0.5 * sin(uv.y * uRes.y * 1.15);
        col *= 1.0 - (0.022 + glitchAmt * 0.055) * uGlitch * scan;
      }

      // 6. Cinematic Color Grading, Circadian Lighting & Fisheye + Focus Spotlight Vignette
      if (uGrade > 0.01) {
        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        vec3 graded = col * mix(uShadowTint, uHiTint, smoothstep(0.22, 0.82, luma));
        if (uWeatherDim > 0.005) {
          graded = mix(graded, graded * vec3(0.88, 0.93, 1.03), uWeatherDim * 0.55);
        }
        vec3 bounded = clamp(graded, 0.0, 1.0);
        vec3 contrast = bounded * bounded * (3.0 - 2.0 * bounded) + max(graded - 1.0, 0.0);
        graded = mix(graded, contrast, (0.16 + 0.08 * uNight + 0.10 * uFocus) * min(1.5, uGrade));
        float vigStr = (0.26 + uBass * 0.16 + uNight * 0.16 + uFisheye * 0.12 + uFocus * 0.30) * min(1.4, uGrade);
        float vig = 1.0 - smoothstep(0.32 - uFocus * 0.06, 0.95 - uFocus * 0.08, length(centered * vec2(1.15, 1.0))) * vigStr;
        col = mix(col, graded * vig, clamp(uGrade, 0.0, 1.0));
      }

      // 7. Dedicated Night Theme Ambience (deep midnight room while keeping neon/eyes crisp)
      if (uNight > 0.001) {
        float nluma = dot(col, vec3(0.299, 0.587, 0.114));
        float emissiveKeep = smoothstep(0.68, 0.96, nluma);
        vec3 midnight = col * mix(vec3(0.64, 0.73, 0.98), vec3(0.94, 0.97, 1.06), emissiveKeep);
        // Subtle cool moonlight wash from upper-right window
        float moonGrad = smoothstep(0.20, 0.95, vUv.x) * smoothstep(0.25, 0.95, vUv.y);
        midnight += uRayTint * 0.075 * moonGrad;
        col = mix(col, midnight, uNight * 0.82);
      }

      // 7A. Filmic Scene-Cut Optical Shutter Breath (gentle 1-stop shadow settle + soft horizontal anamorphic blend, zero strobe flash)
      ${IS_SOFTWARE_GL ? '' : `
      if (uCutBreath > 0.008) {
        vec2 cutShift = vec2((0.0028 * uCutBreath) / max(1.0, aspect), 0.0);
        vec3 cutBlur = (
          texture2D(uScene, clamp(uv + cutShift, 0.0, 1.0)).rgb +
          texture2D(uScene, clamp(uv - cutShift, 0.0, 1.0)).rgb
        ) * 0.5;
        col = mix(col, cutBlur, uCutBreath * 0.26);
        col *= 1.0 - uCutBreath * 0.13;
      }`}

      // 7B. Cinematic ACES Filmic Tone Curve, 35mm Film Stock Split-Tone, Cylindrical Edge Optics & Oval Falloff
      if (uCineMix > 0.008) {
        float cMix = clamp(uCineMix, 0.0, 1.6);
        vec3 x = max(vec3(0.0), col * (1.06 + 0.08 * min(1.2, cMix)));
        vec3 aces = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
        vec3 baseGraded = mix(col, aces, clamp(cMix * 0.68, 0.0, 0.90));
        float cLuma = dot(baseGraded, vec3(0.299, 0.587, 0.114));
        vec3 satCol = mix(vec3(cLuma), baseGraded, uCineSat);
        vec3 cineTint = mix(uCineShadow, uCineHi, smoothstep(0.16, 0.80, cLuma));
        vec3 filmic = satCol * cineTint;
        // Subtle 35mm print shadow toe lift (keeps deep shadows velvety rather than crushed)
        filmic = filmic + uCineShadow * (0.024 * (1.0 - smoothstep(0.0, 0.36, cLuma)));
        // Subtle cylindrical anamorphic peripheral sheen outside center safe circle (preserves crisp Kemono faces)
        float periph = smoothstep(0.42, 0.88, length(centered * vec2(1.24, 0.94))) * uCineEdge;
        filmic += (uCineFlare * 0.058 - vec3(0.012, 0.005, 0.0)) * periph * (0.45 + 0.55 * smoothstep(0.26, 0.82, cLuma));
        float ovalR = length(centered * vec2(1.28, 0.86));
        float ovalVig = 1.0 - smoothstep(0.36, 0.96, ovalR) * (0.28 * min(1.35, cMix));
        float lookBlend = clamp(0.34 + cMix * 0.54, 0.0, 0.95);
        col = mix(col, clamp(filmic * ovalVig, 0.0, 1.0), lookBlend);
      }

      // 7B-1. Skin-Safe Filmic Vibrance (gently deepens cool/ambient hues without oversaturating warm faces)
      if (abs(uVibrance) > 0.005) {
        float vLuma = dot(col, vec3(0.299, 0.587, 0.114));
        float maxC = max(col.r, max(col.g, col.b));
        float minC = min(col.r, min(col.g, col.b));
        float satC = maxC - minC;
        float skinProtect = 1.0 - 0.55 * smoothstep(0.05, 0.28, col.r - col.b) * smoothstep(0.32, 0.80, vLuma);
        float vibAmt = uVibrance * (1.0 - satC) * smoothstep(0.08, 0.38, vLuma) * (1.0 - smoothstep(0.84, 0.98, vLuma)) * skinProtect;
        col = clamp(mix(vec3(vLuma), col, 1.0 + vibAmt), 0.0, 1.25);
      }

      // 7B-2. Soft-Knee Filmic Highlight Rolloff (prevents additive bloom/neon clipping on bright frames)
      vec3 overHi = max(vec3(0.0), col - vec3(0.86));
      col = min(col, vec3(0.86)) + overHi / (vec3(1.0) + overHi * 5.0);

      // 7C. Kemono Cold-Press Sketchbook Paper & Delicate Graphite Ink Contour Pass
      ${IS_SOFTWARE_GL ? '' : `
      if (uSketchMix > 0.008) {
        vec2 stx = (1.15 / max(vec2(320.0), uRes));
        vec3 lw = vec3(0.299, 0.587, 0.114);
        float lL = dot(texture2D(uScene, clamp(uv - vec2(stx.x, 0.0), 0.0, 1.0)).rgb, lw);
        float lR = dot(texture2D(uScene, clamp(uv + vec2(stx.x, 0.0), 0.0, 1.0)).rgb, lw);
        float lU = dot(texture2D(uScene, clamp(uv - vec2(0.0, stx.y), 0.0, 1.0)).rgb, lw);
        float lD = dot(texture2D(uScene, clamp(uv + vec2(0.0, stx.y), 0.0, 1.0)).rgb, lw);
        float grad = length(vec2(lR - lL, lD - lU));
        float inkLine = smoothstep(0.055, 0.22, grad);
        // Subtle woven cold-press paper fiber grain (locked to screen coordinates, zero flicker)
        vec2 pCell = floor(gl_FragCoord.xy * 0.55);
        float fiberA = hash12(pCell);
        float fiberB = hash12(floor(gl_FragCoord.xy * vec2(0.22, 0.85)));
        float paperTooth = (fiberA * 0.55 + fiberB * 0.45 - 0.5) * 0.075;
        float cLuma = dot(col, lw);
        vec3 pastelWash = mix(vec3(cLuma), col, 0.78) * vec3(1.015, 0.995, 0.965) + vec3(paperTooth);
        // Warm paper tooth lifts shadows very softly while fine graphite/ink edges anchor the illustration
        vec3 paperCol = mix(pastelWash, vec3(0.955, 0.935, 0.905) + vec3(paperTooth * 0.6), 0.08);
        vec3 graphiteInk = vec3(0.145, 0.125, 0.195);
        paperCol = mix(paperCol, graphiteInk, inkLine * 0.58);
        col = mix(col, clamp(paperCol, 0.0, 1.0), clamp(uSketchMix, 0.0, 1.0));
      }`}

      // 7D. Adaptive Low-Stimulation Drop CRT (fine scanlines + peripheral-only edge chroma, zero at center)
      if (uDropCrt.x > 0.008) {
        float edgeR = smoothstep(0.36, 0.96, length(centered * vec2(1.12, 1.0)));
        if (uDropCrt.z > 0.0002 && edgeR > 0.01) {
          vec2 crtShift = vec2(uDropCrt.z * edgeR, 0.0);
          float cR = texture2D(uScene, clamp(uv + crtShift, 0.001, 0.999)).r;
          float cB = texture2D(uScene, clamp(uv - crtShift, 0.001, 0.999)).b;
          col.r = mix(col.r, cR, 0.58 * uDropCrt.x * edgeR);
          col.b = mix(col.b, cB, 0.58 * uDropCrt.x * edgeR);
        }
        float scanWave = 0.5 + 0.5 * sin(gl_FragCoord.y * 3.14159 + uDropCrt.w * 2.2);
        float scanFactor = 1.0 - (1.0 - scanWave) * uDropCrt.y * (0.48 + 0.52 * edgeR);
        float phosphorRoll = 0.985 + 0.015 * sin(vUv.y * 9.0 - uDropCrt.w * 3.4);
        col *= scanFactor * phosphorRoll;
        col += vec3(0.012, 0.018, 0.032) * (uDropCrt.x * edgeR * 0.45);
      }

      // 8. Fine 35mm Filmic Grain
      if (uGrain > 0.01) {
        float g = (hash12(gl_FragCoord.xy + fract(uTime * 47.3) * 100.0) - 0.5);
        col += g * (0.030 + uHigh * 0.018) * uGrain;
      }

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `;

  const postProg = gl.createProgram();
  gl.attachShader(postProg, compileShader(gl.VERTEX_SHADER, POST_VS));
  gl.attachShader(postProg, compileShader(gl.FRAGMENT_SHADER, POST_FS));
  gl.linkProgram(postProg);
  if (!gl.getProgramParameter(postProg, gl.LINK_STATUS)) {
    console.error('Post program link error:', gl.getProgramInfoLog(postProg));
  }

  const pLocQuad   = gl.getAttribLocation(postProg, 'aQuad');
  const pLocScene  = gl.getUniformLocation(postProg, 'uScene');
  const pLocDiffusion = gl.getUniformLocation(postProg, 'uDiffusion');
  const pLocScatter = gl.getUniformLocation(postProg, 'uScatter');
  const pLocRes    = gl.getUniformLocation(postProg, 'uRes');
  const pLocTime   = gl.getUniformLocation(postProg, 'uTime');
  const pLocBass   = gl.getUniformLocation(postProg, 'uBass');
  const pLocMid    = gl.getUniformLocation(postProg, 'uMid');
  const pLocHigh   = gl.getUniformLocation(postProg, 'uHigh');
  const pLocKick   = gl.getUniformLocation(postProg, 'uKick');
  const pLocSnare  = gl.getUniformLocation(postProg, 'uSnare');
  const pLocVocal  = gl.getUniformLocation(postProg, 'uVocal');
  const pLocDrop   = gl.getUniformLocation(postProg, 'uDrop');
  const pLocEn      = gl.getUniformLocation(postProg, 'uEnabled');
  const pLocNight    = gl.getUniformLocation(postProg, 'uNight');
  const pLocFisheye  = gl.getUniformLocation(postProg, 'uFisheye');
  const pLocFishBeat = gl.getUniformLocation(postProg, 'uFishBeat');
  const pLocChroma  = gl.getUniformLocation(postProg, 'uChroma');
  const pLocRays   = gl.getUniformLocation(postProg, 'uRays');
  const pLocGlitch = gl.getUniformLocation(postProg, 'uGlitch');
  const pLocDetail = gl.getUniformLocation(postProg, 'uDetail');
  const pLocGrade  = gl.getUniformLocation(postProg, 'uGrade');
  const pLocGrain  = gl.getUniformLocation(postProg, 'uGrain');
  const pLocFocus  = gl.getUniformLocation(postProg, 'uFocus');
  const pLocIntroFlash = gl.getUniformLocation(postProg, 'uIntroFlash');
  const pLocFocusPt    = gl.getUniformLocation(postProg, 'uFocusPt');
  const pLocRayTint    = gl.getUniformLocation(postProg, 'uRayTint');
  const pLocShadowTint = gl.getUniformLocation(postProg, 'uShadowTint');
  const pLocHiTint     = gl.getUniformLocation(postProg, 'uHiTint');
  const pLocWeatherDim = gl.getUniformLocation(postProg, 'uWeatherDim');
  const pLocLightning  = gl.getUniformLocation(postProg, 'uLightning');
  const pLocBloom      = gl.getUniformLocation(postProg, 'uBloom');
  const pLocCineDof    = gl.getUniformLocation(postProg, 'uCineDof');
  const pLocCineFocusPt = gl.getUniformLocation(postProg, 'uCineFocusPt');
  const pLocCutBreath  = gl.getUniformLocation(postProg, 'uCutBreath');
  const pLocSketch     = gl.getUniformLocation(postProg, 'uSketchMix');
  const pLocMotionVel    = gl.getUniformLocation(postProg, 'uMotionVel');
  const pLocMotionZoom   = gl.getUniformLocation(postProg, 'uMotionZoom');
  const pLocMotionRoll   = gl.getUniformLocation(postProg, 'uMotionRoll');
  const pLocMotionFocal  = gl.getUniformLocation(postProg, 'uMotionFocal');
  const pLocMotionChroma = gl.getUniformLocation(postProg, 'uMotionChroma');
  const pLocCineMix    = gl.getUniformLocation(postProg, 'uCineMix');
  const pLocAnamorphic = gl.getUniformLocation(postProg, 'uAnamorphic');
  const pLocCineShadow = gl.getUniformLocation(postProg, 'uCineShadow');
  const pLocCineHi     = gl.getUniformLocation(postProg, 'uCineHi');
  const pLocCineFlare  = gl.getUniformLocation(postProg, 'uCineFlare');
  const pLocCineSat    = gl.getUniformLocation(postProg, 'uCineSat');
  const pLocCineWeave  = gl.getUniformLocation(postProg, 'uCineWeave');
  const pLocCineEdge   = gl.getUniformLocation(postProg, 'uCineEdge');
  const pLocRackFocus    = gl.getUniformLocation(postProg, 'uRackFocus');
  const pLocPerLayerDof  = gl.getUniformLocation(postProg, 'uPerLayerDof');
  const pLocWordOptics=gl.getUniformLocation(postProg,'uWordOptics');
  const pLocMist         = gl.getUniformLocation(postProg, 'uMist');
  const pLocVibrance     = gl.getUniformLocation(postProg, 'uVibrance');
  const pLocDropCrt      = gl.getUniformLocation(postProg, 'uDropCrt');

  const quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);

  // Diffuse highlights at 1/4, 1/8 and 1/16 resolution, then blend the
  // wider lobes back into the finer levels. No full-size scratch textures.
  const DIFFUSION_FS = `
    precision highp float;
    uniform sampler2D uSource;
    uniform vec2 uDelta;
    uniform float uGain;
    uniform float uExtract;
    varying vec2 vUv;
    vec3 tap(vec2 shift) {
      vec3 c = texture2D(uSource, vUv + shift).rgb;
      if (uExtract < .5) return c;
      float peak = max(c.r, max(c.g,c.b));
      float energy = dot(c,vec3(.26,.58,.16));
      return c*c * smoothstep(.69,.985,.6*peak+.4*energy);
    }
    void main() {
      vec2 a = uDelta;
      vec2 b = vec2(-a.x,a.y);
      vec3 spread = tap(a)+tap(-a)+tap(b)+tap(-b);
      gl_FragColor = vec4(spread*(.25*uGain),0.0);
    }
  `;

  function createDiffusionPass() {
    const program = gl.createProgram();
    gl.attachShader(program, compileShader(gl.VERTEX_SHADER, POST_VS));
    gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, DIFFUSION_FS));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('Skipping Aurora diffusion', gl.getProgramInfoLog(program));
      return null;
    }
    const quad = gl.getAttribLocation(program, 'aQuad');
    const delta = gl.getUniformLocation(program, 'uDelta');
    const gain = gl.getUniformLocation(program, 'uGain');
    const extract = gl.getUniformLocation(program, 'uExtract');
    const levels = [4,8,16].map(divisor => ({
      divisor, texture: gl.createTexture(), target: gl.createFramebuffer(), w: 0, h: 0
    }));
    let failed = false;
    return function diffuse() {
      if (failed) return null;
      gl.activeTexture(gl.TEXTURE0);
      for (const level of levels) {
        const w = Math.max(1,Math.ceil(fboW/level.divisor));
        const h = Math.max(1,Math.ceil(fboH/level.divisor));
        if (w === level.w && h === level.h) continue;
        level.w = w;
        level.h = h;
        gl.bindTexture(gl.TEXTURE_2D, level.texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        gl.bindFramebuffer(gl.FRAMEBUFFER,level.target);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,level.texture,0);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
          failed = true;
          return null;
        }
      }
      gl.useProgram(program);
      gl.disable(gl.BLEND);
      gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);
      gl.enableVertexAttribArray(quad);
      gl.vertexAttribPointer(quad,2,gl.FLOAT,false,0,0);
      function pass(src, dest, radius, energy, first) {
        gl.bindFramebuffer(gl.FRAMEBUFFER,dest.target);
        gl.viewport(0,0,dest.w,dest.h);
        gl.bindTexture(gl.TEXTURE_2D,src.texture);
        gl.uniform2f(delta,radius/src.w,radius/src.h);
        gl.uniform1f(gain,energy);
        gl.uniform1f(extract,first ? 1 : 0);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      }
      const [near,mid,far] = levels;
      pass({texture:sceneTex,w:fboW,h:fboH},near,1,1,true);
      pass(near,mid,.85,1,false);
      pass(mid,far,1.2,1,false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE);
      pass(far,mid,1.05,.85,false);
      pass(mid,near,.75,.70,false);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.disableVertexAttribArray(quad);
      return near.texture;
    };
  }
  const diffuseRoom = IS_SOFTWARE_GL ? null : createDiffusionPass();

  let sceneFbo = null, sceneTex = null, sceneStencilRb = null, fboW = 0, fboH = 0, fboReady = false, fboHasStencil = false;
  let stencilPassActive = false;

  function ensureSceneFbo(w, h) {
    if (sceneFbo && fboW === w && fboH === h) return fboReady;
    if (sceneTex) gl.deleteTexture(sceneTex);
    if (sceneStencilRb) gl.deleteRenderbuffer(sceneStencilRb);
    if (sceneFbo) gl.deleteFramebuffer(sceneFbo);
    fboW = w; fboH = h;
    fboHasStencil = false;
    sceneTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, sceneTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

    sceneFbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTex, 0);

    // Attach stencil buffer so occluded background-lyric highlight outline masks strictly onto character silhouettes
    const isWebGL2 = (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext);
    sceneStencilRb = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, sceneStencilRb);
    gl.renderbufferStorage(gl.RENDERBUFFER, isWebGL2 ? gl.DEPTH24_STENCIL8 : gl.STENCIL_INDEX8, w, h);
    gl.framebufferRenderbuffer(
      gl.FRAMEBUFFER,
      isWebGL2 ? gl.DEPTH_STENCIL_ATTACHMENT : gl.STENCIL_ATTACHMENT,
      gl.RENDERBUFFER,
      sceneStencilRb
    );
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
      fboReady = true;
      fboHasStencil = true;
    } else {
      // Graceful fallback to color-only FBO if driver rejects stencil renderbuffer
      gl.framebufferRenderbuffer(
        gl.FRAMEBUFFER,
        isWebGL2 ? gl.DEPTH_STENCIL_ATTACHMENT : gl.STENCIL_ATTACHMENT,
        gl.RENDERBUFFER,
        null
      );
      gl.deleteRenderbuffer(sceneStencilRb);
      sceneStencilRb = null;
      fboReady = (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE);
      fboHasStencil = false;
    }
    gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return fboReady;
  }

