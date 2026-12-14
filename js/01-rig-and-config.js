'use strict';
// 32-layer definitions, Live2D rig landmarks, FX presets & spring physics

  // =========================================================================
  // 1. 32 SEPARATED ANATOMICAL & ASSET LAYERS (STRICT Z-ORDER + LIVE2D EYES)
  // =========================================================================
  const LAYER_DEFS = [
    { id: 'bg_room',         label: '01. Nền phòng & cửa sổ',        tag: 'BG',    gx: 18, gy: 12, box: [0.00000, 0.00000, 1.00000, 1.00000], src: "assets/layer_bg_room.webp" },
    { id: 'bg_vines',        label: '02. Dây leo & chữ thập neon',   tag: 'VINE',  gx: 24, gy: 14, box: [0.00000, 0.00000, 1.00000, 0.58444], src: "assets/layer_bg_vines.webp" },
    { id: 'left_tail',       label: '03. Đuôi bông (Trái)',          tag: 'TAIL',  gx: 14, gy: 20, box: [0.00000, 0.40778, 0.13562, 1.00000], src: "assets/layer_left_tail.webp" },
    { id: 'left_hoodie',     label: '04. Áo hoodie hồng (Trái)',     tag: 'BODY',  gx: 18, gy: 18, box: [0.03188, 0.49444, 0.40000, 1.00000], src: "assets/layer_left_hoodie.webp" },
    { id: 'left_plush',      label: '05. Gấu bông Cinnamoroll',      tag: 'PLUSH', gx: 16, gy: 16, box: [0.15812, 0.57000, 0.36438, 0.90111], src: "assets/layer_left_plush.webp" },
    { id: 'left_head',       label: '06. Đầu & khuôn mặt (Trái)',    tag: 'HEAD',  gx: 56, gy: 52, box: [0.08500, 0.21444, 0.37500, 0.65667], src: "assets/layer_left_head.webp" },
    { id: 'left_iris',       label: '07. Tròng mắt (Trái)',          tag: 'EYE',   gx: 20, gy: 14, box: [0.19687, 0.43889, 0.29375, 0.52111], src: "assets/layer_left_iris.webp" },
    { id: 'left_bangs',      label: '08. Tóc mái trước (Trái)',      tag: 'HAIR',  gx: 16, gy: 16, box: [0.16312, 0.28333, 0.33250, 0.56333], src: "assets/layer_left_bangs.webp" },
    { id: 'left_blink',      label: '09. Mí mắt nhắm (Trái)',        tag: 'BLINK', gx: 20, gy: 14, box: [0.17875, 0.38111, 0.32250, 0.53778], src: "assets/layer_left_blink.webp" },
    { id: 'left_ear_L',      label: '10. Tai thỏ cụp trái (Trái)',   tag: 'EAR',   gx: 14, gy: 14, box: [0.10187, 0.24667, 0.23125, 0.47000], src: "assets/layer_left_ear_L.webp" },
    { id: 'left_ear_R',      label: '11. Tai thỏ cụp phải (Trái)',   tag: 'EAR',   gx: 12, gy: 16, box: [0.29125, 0.30111, 0.38000, 0.58889], src: "assets/layer_left_ear_R.webp" },
    { id: 'right_tail',      label: '12. Đuôi cáo lớn (Phải)',       tag: 'TAIL',  gx: 14, gy: 22, box: [0.84437, 0.29000, 1.00000, 1.00000], src: "assets/layer_right_tail.webp" },
    { id: 'right_backhair',  label: '13. Tóc tím dài sau (Phải)',    tag: 'HAIR',  gx: 24, gy: 22, box: [0.51687, 0.25333, 1.00000, 0.98667], src: "assets/layer_right_backhair.webp" },
    { id: 'right_body',      label: '14. Áo khoác tối (Phải)',       tag: 'BODY',  gx: 18, gy: 16, box: [0.57250, 0.54889, 0.97688, 1.00000], src: "assets/layer_right_body.webp" },
    { id: 'right_ear_L',     label: '15. Tai cáo trái (Phải)',       tag: 'EAR',   gx: 14, gy: 14, box: [0.55750, 0.30333, 0.67125, 0.55000], src: "assets/layer_right_ear_L.webp" },
    { id: 'right_ear_R',     label: '16. Tai cáo cao phải (Phải)',   tag: 'EAR',   gx: 14, gy: 16, box: [0.66625, 0.12778, 0.81250, 0.40222], src: "assets/layer_right_ear_R.webp" },
    { id: 'right_head',      label: '17. Đầu & khuôn mặt (Phải)',    tag: 'HEAD',  gx: 56, gy: 52, box: [0.58437, 0.25333, 0.91875, 0.68222], src: "assets/layer_right_head.webp" },
    { id: 'right_iris',      label: '18. Tròng mắt (Phải)',          tag: 'EYE',   gx: 20, gy: 14, box: [0.68875, 0.44222, 0.76938, 0.55889], src: "assets/layer_right_iris.webp" },
    { id: 'right_bangs',     label: '19. Tóc mái & kẹp (Phải)',      tag: 'HAIR',  gx: 16, gy: 16, box: [0.63750, 0.31556, 0.80625, 0.59889], src: "assets/layer_right_bangs.webp" },
    { id: 'right_blink',     label: '20. Mí mắt nhắm (Phải)',        tag: 'BLINK', gx: 20, gy: 14, box: [0.65812, 0.39778, 0.78312, 0.58111], src: "assets/layer_right_blink.webp" },
    { id: 'center_backhair', label: '21. Tóc trắng dài sau (Giữa)',  tag: 'HAIR',  gx: 26, gy: 26, box: [0.26562, 0.11000, 0.73188, 0.95111], src: "assets/layer_center_backhair.webp" },
    { id: 'center_body',     label: '22. Áo khoác trắng (Giữa)',     tag: 'BODY',  gx: 20, gy: 20, box: [0.30875, 0.34111, 0.73188, 0.97333], src: "assets/layer_center_body.webp" },
    { id: 'center_ear_L',    label: '23. Tai cáo trái (Giữa)',       tag: 'EAR',   gx: 14, gy: 14, box: [0.31375, 0.19222, 0.43062, 0.40778], src: "assets/layer_center_ear_L.webp" },
    { id: 'center_ear_R',    label: '24. Tai cáo cao phải (Giữa)',   tag: 'EAR',   gx: 14, gy: 16, box: [0.48562, 0.01556, 0.60000, 0.26111], src: "assets/layer_center_ear_R.webp" },
    { id: 'center_head',     label: '25. Đầu & khuôn mặt (Giữa)',    tag: 'HEAD',  gx: 56, gy: 52, box: [0.35437, 0.12000, 0.65063, 0.47333], src: "assets/layer_center_head.webp" },
    { id: 'center_iris',     label: '26. Tròng mắt (Giữa)',          tag: 'EYE',   gx: 20, gy: 14, box: [0.46937, 0.30444, 0.55312, 0.39000], src: "assets/layer_center_iris.webp" },
    { id: 'center_bangs',    label: '27. Tóc mái trước (Giữa)',      tag: 'HAIR',  gx: 16, gy: 16, box: [0.40687, 0.15778, 0.59188, 0.41222], src: "assets/layer_center_bangs.webp" },
    { id: 'center_blink',    label: '28. Mí mắt nhắm (Giữa)',        tag: 'BLINK', gx: 20, gy: 14, box: [0.44250, 0.25667, 0.57563, 0.40667], src: "assets/layer_center_blink.webp" },
    { id: 'center_halo',     label: '29. Vòng hào quang (Giữa)',     tag: 'HALO',  gx: 16, gy: 10, box: [0.30688, 0.00778, 0.52000, 0.20556], src: "assets/layer_center_halo.webp" },
    { id: 'fg_duvet',        label: '30. Chăn giường tiền cảnh',     tag: 'FG',    gx: 20, gy: 10, box: [0.00000, 0.61111, 1.00000, 1.00000], src: "assets/layer_fg_duvet.webp" },
    { id: 'fg_headphones',   label: '31. Tai nghe LED (Góc trái)',   tag: 'PROP',  gx: 12, gy: 10, box: [0.00000, 0.71222, 0.22375, 0.97778], src: "assets/layer_fg_headphones.webp" },
    { id: 'fg_laptop',       label: '32. Laptop & EQ (Góc phải)',    tag: 'PROP',  gx: 12, gy: 12, box: [0.76187, 0.61111, 1.00000, 0.96556], src: "assets/layer_fg_laptop.webp" }
  ];

  const AUDIO_SRC = "assets/music/naive.mp3";
  const ASPECT = 16 / 9;

  // =========================================================================
  // 2. CALIBRATED LIVE2D HIERARCHICAL RIG LANDMARKS
  // =========================================================================
  const DEFAULT_RIG = {
    center: {
      torso:  { x: 0.520, y: 0.720 },
      neck:   { x: 0.525, y: 0.425 },
      halo:   { x: 0.415, y: 0.105 },
      earL:   { x: 0.412, y: 0.275, tx: 0.322, ty: 0.235 },
      earR:   { x: 0.532, y: 0.185, tx: 0.555, ty: 0.032 },
      hairL:  { x: 0.415, y: 0.360, tx: 0.295, ty: 0.740 },
      hairR:  { x: 0.595, y: 0.360, tx: 0.695, ty: 0.700 }
    },
    left: {
      torso:  { x: 0.215, y: 0.730 },
      neck:   { x: 0.245, y: 0.535 },
      earL:   { x: 0.195, y: 0.310, tx: 0.125, ty: 0.440 },
      earR:   { x: 0.315, y: 0.350, tx: 0.355, ty: 0.550 },
      tail:   { x: 0.095, y: 0.680, tx: 0.025, ty: 0.450 }
    },
    right: {
      torso:  { x: 0.785, y: 0.740 },
      neck:   { x: 0.745, y: 0.555 },
      earL:   { x: 0.645, y: 0.360, tx: 0.575, ty: 0.320 },
      earR:   { x: 0.725, y: 0.280, tx: 0.675, ty: 0.140 },
      hairR:  { x: 0.835, y: 0.440, tx: 0.975, ty: 0.700 },
      tail:   { x: 0.905, y: 0.740, tx: 0.965, ty: 0.340 }
    }
  };

  function cloneRig(r) { return JSON.parse(JSON.stringify(r)); }
  let rig = cloneRig(DEFAULT_RIG);

  const layerVisible = {};
  LAYER_DEFS.forEach(d => { layerVisible[d.id] = true; });

  const FX_PRESETS = {
    aurora:    { fxAurora: 1, nightTheme: true, fxFisheye: 0.06, fxChroma: 0.24, fxRays: 0.38, fxGlitch: 0.0, fxGrade: 0.74, fxGrain: 0.28, fxSketch: 0.00, fxMotionBlur: 0.40, fxCinematic: 0.48, fxMist: 0.42, fxDof: 0.45, fxRimLight: 1.12, fxDepthAtmos: 0.95, fxRainGlass: 0.78, fxFurSheen: 0.72, fxEyeCatch: 0.85, fxLapBounce: 0.75, fxDropCrt: 0.62 },
    clean:     { fxAurora: 0, nightTheme: false, fxFisheye: 0.00, fxChroma: 0.25, fxRays: 0.55, fxGlitch: 0.00, fxGrade: 0.55, fxGrain: 0.35, fxSketch: 0.00, fxMotionBlur: 0.35, fxCinematic: 0.25, fxMist: 0.18, fxDof: 0.45, fxRimLight: 0.55, fxDepthAtmos: 0.65, fxRainGlass: 0.65, fxFurSheen: 0.60, fxEyeCatch: 0.80, fxLapBounce: 0.55, fxDropCrt: 0.00 },
    night:     { fxAurora: 0, nightTheme: true,  fxFisheye: 0.55, fxChroma: 0.75, fxRays: 0.70, fxGlitch: 0.55, fxGrade: 0.85, fxGrain: 0.60, fxSketch: 0.00, fxMotionBlur: 0.75, fxCinematic: 0.65, fxMist: 0.45, fxDof: 0.85, fxRimLight: 0.90, fxDepthAtmos: 0.95, fxRainGlass: 0.85, fxFurSheen: 0.75, fxEyeCatch: 0.90, fxLapBounce: 0.82, fxDropCrt: 0.68 },
    cinematic: { fxAurora: 0, nightTheme: true,  fxFisheye: 0.22, fxChroma: 0.55, fxRays: 0.90, fxGlitch: 0.12, fxGrade: 1.15, fxGrain: 0.85, fxSketch: 0.00, fxMotionBlur: 1.25, fxCinematic: 1.35, fxMist: 0.62, fxDof: 1.35, fxRimLight: 1.15, fxDepthAtmos: 1.25, fxRainGlass: 0.95, fxFurSheen: 0.88, fxEyeCatch: 0.95, fxLapBounce: 0.85, fxDropCrt: 0.50 },
    breakcore: { fxAurora: 0, nightTheme: true,  fxFisheye: 0.85, fxChroma: 1.40, fxRays: 0.90, fxGlitch: 1.35, fxGrade: 1.10, fxGrain: 0.90, fxSketch: 0.00, fxMotionBlur: 1.45, fxCinematic: 0.80, fxMist: 0.35, fxDof: 0.65, fxRimLight: 1.25, fxDepthAtmos: 1.10, fxRainGlass: 0.70, fxFurSheen: 0.78, fxEyeCatch: 0.95, fxLapBounce: 1.05, fxDropCrt: 1.05 },
    sketch:    { fxAurora: 0, nightTheme: false, fxFisheye: 0.08, fxChroma: 0.12, fxRays: 0.42, fxGlitch: 0.00, fxGrade: 0.48, fxGrain: 0.25, fxSketch: 0.72, fxMotionBlur: 0.20, fxCinematic: 0.15, fxMist: 0.14, fxDof: 0.25, fxRimLight: 0.35, fxDepthAtmos: 0.45, fxRainGlass: 0.35, fxFurSheen: 0.30, fxEyeCatch: 0.55, fxLapBounce: 0.30, fxDropCrt: 0.00 }
  };

  const cfg = {
    shotMode: 1,
    shiroAct: 0.85,
    reiAct: 0.85,
    prismRoom: 0.85,
    wordTrail: 0.85,
    cinWeather: 'auto',
    mvMode: true,
    wordAccent: 0.95,
    ...FX_PRESETS.aurora,
    parallax: 1.0,
    audio: 1.0,
    spring: 1.0,
    hair: 1.0,
    breath: 1.0,
    glow: 1.0,
    bgFg: 1.0,
    glitchThresh: 0.55,
    shadow: 1.0,
    shadowSoft: 1.0,
    shadows: true,
    volume: 0.85,
    showMesh: false,
    showBones: false,
    autoCam: true,
    particles: true,
    filtersMaster: true,
    musicPunch: 1.0,
    showLyrics: true,
    lyricBehind: true,
    lyricOffsetMs: 0,
    lyricScale: 1.0,
    fxDetail: 0.55,
    blinkSpeed: 1.0,
    eyeLife: true,
    autoDirector: true,
    dropShowIntensity: 1.0,
    timeMode: 'auto',
    weatherMode: 'clear',
    weatherIntensity: 1.0,
    showCornerClock: true,
    bpmStereoGroove: true,
    splitSubLyrics: true,
    cinemaMode: true,
    cinemaScope: true,
    cinemaShotMode: 'auto',
    triggerSens: 1.0,
    trigSub: true,
    trigBass: true,
    trigVocal: true,
    trigAir: true,
    dofFocusMode: 'auto',
    cinemaLook: 'anime',
    verseEnv: true,
    ambientEnabled: false,
    ambientVolume: 0.45,
    ambientAutoWeather: true,
    ambientRain: true,
    ambientWind: true,
    ambientPurr: true,
    ambientVinyl: true
  };

  const PRESETS = {
    chill:    { parallax: 0.80, audio: 0.75, spring: 0.80, hair: 0.90, breath: 0.90, glow: 0.80, bgFg: 0.75, glitchThresh: 0.72 },
    balanced: { parallax: 1.00, audio: 1.00, spring: 1.00, hair: 1.00, breath: 1.00, glow: 1.00, bgFg: 1.00, glitchThresh: 0.55 },
    hyper:    { parallax: 1.30, audio: 1.55, spring: 1.30, hair: 1.35, breath: 1.15, glow: 1.45, bgFg: 1.45, glitchThresh: 0.38 }
  };

  // =========================================================================
  // 3. 2ND-ORDER DAMPED SPRING PHYSICS (FOR NATURAL IDLE & PARALLAX FOLLOW-THROUGH)
  // =========================================================================
  class Spring {
    constructor(stiffness, damping) {
      this.x = 0; this.v = 0; this.k = stiffness; this.c = damping;
    }
    impulse(dv) { this.v += dv; }
    step(target, dt) {
      const f = -this.k * (this.x - target) - this.c * this.v;
      this.v += f * dt;
      this.x += this.v * dt;
      return this.x;
    }
  }

  const springs = {
    cHead:  new Spring(34, 8.8),
    cNod:   new Spring(40, 9.5),
    cEarL:  new Spring(58, 7.6),
    cEarR:  new Spring(54, 7.2),
    cHairL: new Spring(24, 5.0),
    cHairR: new Spring(22, 4.8),
    cHaloY: new Spring(20, 4.4),
    cHaloR: new Spring(16, 4.0),
    lHead:  new Spring(30, 8.4),
    lEarL:  new Spring(34, 5.2),
    lEarR:  new Spring(32, 5.0),
    lTail:  new Spring(30, 5.4),
    rHead:  new Spring(32, 8.6),
    rEarL:  new Spring(56, 7.5),
    rEarR:  new Spring(50, 7.0),
    rHairR: new Spring(22, 4.6),
    rTail:    new Spring(28, 5.2),
    cBangs:   new Spring(30, 6.2),
    lBangs:   new Spring(32, 6.4),
    rBangs:   new Spring(30, 6.0),
    lGazeX:   new Spring(46, 11.2),
    lGazeY:   new Spring(46, 11.2),
    cGazeX:   new Spring(50, 11.8),
    cGazeY:   new Spring(50, 11.8),
    rGazeX:   new Spring(44, 11.0),
    rGazeY:   new Spring(44, 11.0),
    bgPulse:  new Spring(95, 11.5),
    fgPhone:  new Spring(160, 12.5),
    fgLaptop: new Spring(135, 11.5),
    fgDuvet:  new Spring(75, 10.0),
    plushSquish:    new Spring(92, 7.6),
    plushTilt:      new Spring(46, 6.2),
    haloRipple:     new Spring(28, 4.6),
    propHeadphones: new Spring(115, 8.2),
    propLaptop:     new Spring(110, 8.4),
    breeze:         new Spring(11, 3.8),
    fxKick:   new Spring(140, 15.0),
    fxSnare:  new Spring(170, 16.5),
    lyricCamX:    new Spring(46, 9.2),
    lyricCamY:    new Spring(46, 9.2),
    lyricCamZoom: new Spring(54, 10.2),
    lyricCamRoll: new Spring(42, 8.8)
  };

