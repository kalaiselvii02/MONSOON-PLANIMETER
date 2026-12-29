(() => {
  'use strict';

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // UI elements
  const hud = document.getElementById('hud');
  const terrainLegend = document.getElementById('terrain-legend');
  const guideBanner = document.getElementById('guide-banner');
  const areaValueEl = document.getElementById('area-value');
  const stageValueEl = document.getElementById('stage-value');
  const targetValueEl = document.getElementById('target-value');
  const progressFill = document.getElementById('progress-fill');
  const progressValueEl = document.getElementById('progress-value');
  const warningToast = document.getElementById('warning-toast');
  const cellCountEl = document.getElementById('cell-count');
  const pinCountEl = document.getElementById('pin-count');
  const cursorPosEl = document.getElementById('cursor-pos');
  const runoffPill = document.getElementById('runoff-pill');
  const runoffFill = document.getElementById('runoff-fill');
  const runoffValueEl = document.getElementById('runoff-value');
  const overlayTitle = document.getElementById('overlay-title');
  const overlayPause = document.getElementById('overlay-pause');
  const overlayResult = document.getElementById('overlay-result');
  const resultPanel = document.getElementById('result-panel');
  const resultEyebrow = document.getElementById('result-eyebrow');
  const resultTitle = document.getElementById('result-title');
  const resultMessage = document.getElementById('result-message');
  const resultMeasured = document.getElementById('result-measured');
  const resultTarget = document.getElementById('result-target');
  const btnResultRetry = document.getElementById('btn-result-retry');
  const btnResultNext = document.getElementById('btn-result-next');
  const btnStart = document.getElementById('btn-start');
  const btnLevels = document.getElementById('btn-levels');
  const btnInstructions = document.getElementById('btn-instructions');
  const btnInstructionsBack = document.getElementById('btn-instructions-back');
  const btnInstructionsPlay = document.getElementById('btn-instructions-play');
  const btnLevelsBack = document.getElementById('btn-levels-back');
  const btnLevelsPlay = document.getElementById('btn-levels-play');
  const menuMain = document.getElementById('menu-main');
  const menuInstructions = document.getElementById('menu-instructions');
  const menuLevels = document.getElementById('menu-levels');
  const selectedLevelTag = document.getElementById('selected-level-tag');
  const levelCards = Array.from(document.querySelectorAll('.level-card'));
  const btnSound = document.getElementById('btn-sound');
  const btnLevel = document.getElementById('btn-level');
  const btnHudRestart = document.getElementById('btn-hud-restart');
  const btnPause = document.getElementById('btn-pause');
  const btnResume = document.getElementById('btn-resume');
  const btnRestart = document.getElementById('btn-restart');
  const btnClear = document.getElementById('btn-clear');

  const STATE = {
    TITLE: 'title',
    PLAYING: 'playing',
    PAUSED: 'paused',
    RESULT: 'result',
  };

  // Scale factor converting canvas px^2 to approximate terrace m^2
  const SQ_METERS_PER_PX = 0.04;
  const TARGET_TOLERANCE = 0.15; // ±15% accuracy window
  const MIRROR_STEP_DEG = 44;
  const MIRROR_STEP_RAD = (MIRROR_STEP_DEG * Math.PI) / 180;

  // Shared top-down palette to keep both levels visually consistent
  const PALETTE = {
    groundBase: '#2c553b',
    mountainOuter: '#355c47',
    mountainMid: '#436e55',
    mountainPeak: '#548265',
    bundDark: '#1f3e2b',
    bundMain: '#6f9c65',
    bundHighlight: '#a8c98f',
    waterDeep: '#3a7b80',
    waterMid: '#589fa1',
    waterShimmer: 'rgba(218, 245, 242, 0.45)',
    terraceColors: [
      '#78b06c',
      '#619d62',
      '#4d8a58',
      '#3c774d',
      '#2e6442',
    ],
    cloudShadow: 'rgba(18, 38, 30, 0.14)',
    cloudWisp: 'rgba(232, 244, 240, 0.12)',
  };

  // Normalized level layouts (0..1) so they scale cleanly to any screen size
  const LEVELS = [
    {
      name: 'Level 1',
      title: 'Upper Spring Basin',
      targetArea: 220,
      mountains: [
        { cx: 0.08, cy: 0.12, rx: 0.28, ry: 0.26, rot: -0.25 },
        { cx: 0.92, cy: 0.1, rx: 0.26, ry: 0.22, rot: 0.3 },
        { cx: 0.96, cy: 0.92, rx: 0.2, ry: 0.18, rot: -0.4 },
      ],
      queenTerraces: [
        { cx: 0.46, cy: 0.46, rx: 0.28, ry: 0.22, rot: -0.08, rings: 5 },
        { cx: 0.66, cy: 0.72, rx: 0.2, ry: 0.15, rot: 0.18, rings: 4 },
        { cx: 0.24, cy: 0.74, rx: 0.18, ry: 0.14, rot: -0.22, rings: 4 },
      ],
      channels: [
        [
          { x: 0.12, y: 0.02 },
          { x: 0.22, y: 0.2 },
          { x: 0.34, y: 0.3 },
          { x: 0.46, y: 0.42 },
          { x: 0.42, y: 0.62 },
          { x: 0.54, y: 0.8 },
          { x: 0.48, y: 1.02 },
        ],
        [
          { x: 0.46, y: 0.42 },
          { x: 0.68, y: 0.4 },
          { x: 0.84, y: 0.56 },
          { x: 1.02, y: 0.66 },
        ],
      ],
      switches: [
        { id: 'S1', x: 0.28, y: 0.34, mirrors: ['M1'] },
      ],
      mirrors: [
        { id: 'M1', x: 0.42, y: 0.28 },
      ],
      guided: true,
    },
    {
      name: 'Level 2',
      title: 'Crescent Gorge',
      targetArea: 360,
      mountains: [
        { cx: 0.06, cy: 0.5, rx: 0.2, ry: 0.38, rot: 0.1 },
        { cx: 0.94, cy: 0.42, rx: 0.22, ry: 0.34, rot: -0.12 },
        { cx: 0.5, cy: 0.04, rx: 0.32, ry: 0.16, rot: 0 },
      ],
      queenTerraces: [
        { cx: 0.5, cy: 0.5, rx: 0.26, ry: 0.24, rot: 0.12, rings: 5 },
        { cx: 0.32, cy: 0.28, rx: 0.16, ry: 0.13, rot: -0.2, rings: 4 },
        { cx: 0.68, cy: 0.74, rx: 0.18, ry: 0.13, rot: -0.15, rings: 4 },
      ],
      channels: [
        [
          { x: 0.48, y: -0.02 },
          { x: 0.54, y: 0.18 },
          { x: 0.44, y: 0.34 },
          { x: 0.5, y: 0.52 },
          { x: 0.36, y: 0.72 },
          { x: 0.22, y: 1.02 },
        ],
        [
          { x: 0.5, y: 0.52 },
          { x: 0.68, y: 0.56 },
          { x: 0.8, y: 0.74 },
          { x: 0.86, y: 1.02 },
        ],
        [
          { x: 0.26, y: 0.3 },
          { x: 0.44, y: 0.34 },
          { x: 0.64, y: 0.38 },
          { x: 0.78, y: 0.62 },
        ],
      ],
      switches: [
        { id: 'S1', x: 0.3, y: 0.42, mirrors: ['M1', 'M2'] },
        { id: 'S2', x: 0.66, y: 0.32, mirrors: ['M2', 'M3'] },
        { id: 'S3', x: 0.34, y: 0.72, mirrors: ['M3', 'M4'] },
        { id: 'S4', x: 0.72, y: 0.74, mirrors: ['M4', 'M5', 'M1'] },
      ],
      mirrors: [
        { id: 'M1', x: 0.26, y: 0.28 },
        { id: 'M2', x: 0.46, y: 0.38 },
        { id: 'M3', x: 0.62, y: 0.5 },
        { id: 'M4', x: 0.44, y: 0.68 },
        { id: 'M5', x: 0.78, y: 0.64 },
      ],
    },
  ];

  const game = {
    state: STATE.TITLE,
    levelIndex: 0,
    width: 0,
    height: 0,
    dpr: 1,
    time: 0,
    lastTimestamp: 0,
    gridStep: 60,
    gridCols: 0,
    gridRows: 0,
    gridCells: [],
    pointer: {
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      active: false,
      isDragging: false,
      inputMode: 'mouse',
    },
    keys: new Set(),
    pins: [],
    loopClosed: false,
    enclosedCells: [],
    planimeter: {
      poleX: 0,
      poleY: 0,
      elbowX: 0,
      elbowY: 0,
      wheelAngle: 0,
      rollerAngle: 0,
      lastX: 0,
      lastY: 0,
      wheelSpeed: 0,
    },
    rain: [],
    ripples: [],
    particles: [],
    clouds: [],
    switches: [],
    mirrors: [],
    waterFlowOffset: 0,
    runoffLevel: 0.2,
    runoffPhase: 0,
    hasMovedCursor: false,
    level2Unlocked: false,
    muted: false,
  };

  // ---------------------------------------------------------------------------
  // Lightweight Web Audio API Sound Engine (No external audio files needed)
  // ---------------------------------------------------------------------------
  const audio = {
    ctx: null,
    masterGain: null,
    ambientGain: null,
    chimeTimer: 0,
  };

  function ensureAudio() {
    if (audio.ctx) {
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    audio.ctx = new AudioCtx();
    audio.masterGain = audio.ctx.createGain();
    audio.masterGain.gain.value = game.muted ? 0 : 0.45;
    audio.masterGain.connect(audio.ctx.destination);

    // Gentle filtered monsoon rain ambience
    const bufferSize = audio.ctx.sampleRate * 2;
    const buffer = audio.ctx.createBuffer(1, bufferSize, audio.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.25;
    }
    const rainNoise = audio.ctx.createBufferSource();
    rainNoise.buffer = buffer;
    rainNoise.loop = true;

    const filter = audio.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 680;

    audio.ambientGain = audio.ctx.createGain();
    audio.ambientGain.gain.value = 0.08;

    rainNoise.connect(filter);
    filter.connect(audio.ambientGain);
    audio.ambientGain.connect(audio.masterGain);
    rainNoise.start();
  }

  function playTone(freq, duration = 0.16, type = 'sine', volume = 0.18, delay = 0) {
    if (game.muted) return;
    ensureAudio();
    if (!audio.ctx) return;

    const now = audio.ctx.currentTime + delay;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audio.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function sfxTracePin() {
    playTone(520 + game.pins.length * 28, 0.12, 'triangle', 0.16);
  }

  function sfxSwitchActivate() {
    playTone(340, 0.12, 'square', 0.06);
    playTone(510, 0.22, 'triangle', 0.16, 0.05);
  }

  function sfxVictory() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, i) => playTone(n, 0.36, 'triangle', 0.18, i * 0.1));
  }

  function sfxFailure() {
    playTone(260, 0.22, 'sine', 0.16, 0);
    playTone(210, 0.3, 'sine', 0.16, 0.14);
  }

  function toggleMute() {
    game.muted = !game.muted;
    if (audio.masterGain && audio.ctx) {
      audio.masterGain.gain.setTargetAtTime(game.muted ? 0 : 0.45, audio.ctx.currentTime, 0.04);
    }
    if (!game.muted) ensureAudio();
    if (btnSound) {
      btnSound.textContent = game.muted ? 'Muted' : 'Sound On';
    }
  }

  function spawnParticles(x, y, color = '#f0d8a3', count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 45 + Math.random() * 90;
      game.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 2 + Math.random() * 2.5,
        color,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Responsive Canvas Setup
  // ---------------------------------------------------------------------------
  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    game.width = Math.max(1, Math.floor(rect.width));
    game.height = Math.max(1, Math.floor(rect.height));
    game.dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(game.width * game.dpr);
    canvas.height = Math.floor(game.height * game.dpr);
    ctx.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);

    game.gridStep = Math.max(48, Math.min(84, Math.floor(game.width / 18)));
    buildGrid();
    buildMirrorsAndSwitches();
    game.planimeter.poleX = game.width * 0.14;
    game.planimeter.poleY = game.height * 0.5;
    if (game.pointer.x === 0 && game.pointer.y === 0) {
      game.pointer.x = game.width * 0.5;
      game.pointer.y = game.height * 0.5;
    }
    const clamped = clampToPlayableGrid(game.pointer.x, game.pointer.y);
    game.pointer.x = clamped.x;
    game.pointer.y = clamped.y;
    game.pointer.targetX = clamped.x;
    game.pointer.targetY = clamped.y;
    game.planimeter.lastX = game.pointer.x;
    game.planimeter.lastY = game.pointer.y;

    seedAtmosphere();
  }

  function seedAtmosphere() {
    const dropCount = Math.min(120, Math.max(45, Math.floor((game.width * game.height) / 13000)));
    game.rain = Array.from({ length: dropCount }, () => createRaindrop(true));

    game.clouds = Array.from({ length: 5 }, (_, i) => ({
      x: (game.width / 4) * i - game.width * 0.1,
      y: game.height * (0.16 + ((i * 0.21) % 0.72)),
      rx: game.width * (0.13 + (i % 2) * 0.06),
      ry: game.height * (0.09 + (i % 3) * 0.03),
      speed: 14 + i * 3.5,
      rot: -0.2 + (i % 3) * 0.18,
    }));
  }

  function createRaindrop(randomY = false) {
    return {
      x: Math.random() * (game.width + 120) - 40,
      y: randomY ? Math.random() * game.height : -20 - Math.random() * 80,
      length: 12 + Math.random() * 14,
      speed: 400 + Math.random() * 200,
      alpha: 0.1 + Math.random() * 0.16,
    };
  }

  function spawnRipple(x, y, maxRadius = 24) {
    game.ripples.push({
      x,
      y,
      radius: 2,
      maxRadius,
      alpha: 0.5,
    });
  }

  // ---------------------------------------------------------------------------
  // State Transitions & HUD
  // ---------------------------------------------------------------------------
  const TERRAIN = {
    terrace: { label: 'Terrace', fill: 'rgba(132, 198, 114, 0.14)', border: 'rgba(200, 236, 176, 0.28)' },
    channel: { label: 'Channel', fill: 'rgba(92, 190, 200, 0.22)', border: 'rgba(170, 234, 240, 0.4)' },
    mountain: { label: 'Mountain', fill: 'rgba(160, 178, 168, 0.18)', border: 'rgba(216, 226, 218, 0.28)' },
    meadow: { label: 'Meadow', fill: 'rgba(30, 62, 44, 0.08)', border: 'rgba(180, 212, 180, 0.16)' },
  };

  function distToSegment(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - ax, py - ay);
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1);
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  function classifyTerrain(cx, cy, level) {
    const w = game.width;
    const h = game.height;

    // Channels take priority so streams remain unmistakably readable
    const channelHalfW = Math.max(16, w * 0.02);
    for (const ch of level.channels) {
      for (let i = 0; i < ch.length - 1; i++) {
        const d = distToSegment(
          cx,
          cy,
          ch[i].x * w,
          ch[i].y * h,
          ch[i + 1].x * w,
          ch[i + 1].y * h
        );
        if (d <= channelHalfW) return 'channel';
      }
    }

    // Mountains
    for (const m of level.mountains) {
      const dx = cx - m.cx * w;
      const dy = cy - m.cy * h;
      const cos = Math.cos(-m.rot);
      const sin = Math.sin(-m.rot);
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;
      const rx = m.rx * w;
      const ry = m.ry * h;
      if ((lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 0.92) {
        return 'mountain';
      }
    }

    // Queen terraces
    for (const qt of level.queenTerraces) {
      const dx = cx - qt.cx * w;
      const dy = cy - qt.cy * h;
      const cos = Math.cos(-qt.rot);
      const sin = Math.sin(-qt.rot);
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;
      const rx = qt.rx * w;
      const ry = qt.ry * h;
      if ((lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1.0) {
        return 'terrace';
      }
    }

    return 'meadow';
  }

  function buildMirrorsAndSwitches() {
    const level = LEVELS[game.levelIndex];
    const w = game.width;
    const h = game.height;

    game.mirrors = (level.mirrors || []).map((m) => ({
      id: m.id,
      x: m.x * w,
      y: m.y * h,
      angleDeg: 0,
      targetAngleRad: 0,
      currentAngleRad: 0,
      pulse: 0,
    }));

    game.switches = (level.switches || []).map((s) => ({
      id: s.id,
      x: s.x * w,
      y: s.y * h,
      mirrors: s.mirrors,
      on: false,
      pulse: 0,
    }));
  }

  function activateSwitch(sw) {
    sw.on = !sw.on;
    sw.pulse = 1;
    spawnRipple(sw.x, sw.y, 34);
    spawnParticles(sw.x, sw.y, '#a8e6e2', 12);
    sfxSwitchActivate();

    for (const mirrorId of sw.mirrors) {
      const m = game.mirrors.find((item) => item.id === mirrorId);
      if (m) {
        m.angleDeg = (m.angleDeg + MIRROR_STEP_DEG) % 360;
        m.targetAngleRad += MIRROR_STEP_RAD;
        m.pulse = 1;
        spawnRipple(m.x, m.y, 30);
        spawnParticles(m.x, m.y, '#f0d8a3', 8);
      }
    }
  }

  function getSwitchAt(x, y) {
    for (const sw of game.switches) {
      if (Math.hypot(x - sw.x, y - sw.y) <= 22) {
        return sw;
      }
    }
    return null;
  }

  function buildGrid() {
    const step = game.gridStep;
    const level = LEVELS[game.levelIndex];
    game.gridCols = Math.ceil(game.width / step);
    game.gridRows = Math.ceil(game.height / step);
    game.gridCells = [];

    for (let r = 0; r < game.gridRows; r++) {
      const row = [];
      for (let c = 0; c < game.gridCols; c++) {
        const x = c * step;
        const y = r * step;
        const cx = x + step * 0.5;
        const cy = y + step * 0.5;
        row.push({
          col: c,
          row: r,
          x,
          y,
          cx,
          cy,
          terrain: classifyTerrain(cx, cy, level),
        });
      }
      game.gridCells.push(row);
    }
  }

  function getCellAt(x, y) {
    const col = clamp(Math.floor(x / game.gridStep), 0, Math.max(0, game.gridCols - 1));
    const row = clamp(Math.floor(y / game.gridStep), 0, Math.max(0, game.gridRows - 1));
    return game.gridCells[row]?.[col] || null;
  }

  function setState(nextState) {
    game.state = nextState;
    if (nextState !== STATE.PLAYING) {
      game.keys.clear();
      game.pointer.isDragging = false;
    }
    overlayTitle.classList.toggle('hidden', nextState !== STATE.TITLE);
    overlayPause.classList.toggle('hidden', nextState !== STATE.PAUSED);
    overlayResult.classList.toggle('hidden', nextState !== STATE.RESULT);
    hud.classList.toggle('hidden', nextState === STATE.TITLE);
    terrainLegend.classList.toggle('hidden', nextState === STATE.TITLE);
    if (guideBanner) {
      const showGuide = nextState === STATE.PLAYING && Boolean(LEVELS[game.levelIndex].guided);
      guideBanner.classList.toggle('hidden', !showGuide);
    }
  }

  function evaluateEnclosure() {
    const level = LEVELS[game.levelIndex];
    const measured = computePolygonAreaPx(game.pins) * SQ_METERS_PER_PX;
    const target = level.targetArea;
    const diff = measured - target;
    const errorRatio = Math.abs(diff) / target;
    const areaOk = errorRatio <= TARGET_TOLERANCE;
    const accuracy = Math.max(0, Math.round((1 - errorRatio) * 100));

    // Unified puzzle validation for Level 2
    const switchesActivated = game.switches.some((sw) => sw.on);
    const floodedCount = game.enclosedCells.filter((c) => c.terrain === 'channel').length;
    const floodHazardHit =
      !level.guided && game.runoffLevel >= 0.85 && floodedCount >= 2;
    const needsSwitch = !level.guided && !switchesActivated;
    const passed = areaOk && !floodHazardHit && !needsSwitch;

    resultPanel.classList.toggle('success', passed);
    resultPanel.classList.toggle('failure', !passed);
    resultPanel.classList.remove('victory-anim');
    void resultPanel.offsetWidth; // restart animation cleanly
    if (passed) {
      resultPanel.classList.add('victory-anim');
      sfxVictory();
      // Celebratory ripple & particle burst on canvas
      for (let i = 0; i < 5; i++) {
        const bx = game.width * (0.3 + i * 0.1);
        const by = game.height * (0.45 + (i % 2) * 0.1);
        spawnRipple(bx, by, 50 + i * 14);
        spawnParticles(bx, by, i % 2 === 0 ? '#f0d8a3' : '#a8e6e2', 12);
      }
    } else {
      sfxFailure();
    }

    const justUnlockedLevel2 = passed && game.levelIndex === 0 && !game.level2Unlocked;
    if (justUnlockedLevel2) {
      game.level2Unlocked = true;
      updateLevelLocks();
    }

    resultEyebrow.textContent = passed ? 'Victory · Survey Accepted' : 'Validation Failed';
    resultTitle.textContent = passed
      ? game.levelIndex === 0
        ? 'Level 1 Complete!'
        : 'Level 2 Mastered!'
      : 'Try Again';
    resultMeasured.textContent = `${measured.toFixed(1)} m²`;
    resultTarget.textContent = `${target.toFixed(1)} m²`;

    if (passed) {
      resultMessage.textContent = justUnlockedLevel2
        ? `Victory! ${accuracy}% accuracy — Level 2 (Crescent Gorge) is now unlocked!`
        : `Excellent trace! ${accuracy}% accuracy with ${game.enclosedCells.length} enclosed cells.`;
    } else if (!areaOk) {
      resultMessage.textContent = `Your plot is ${Math.abs(diff).toFixed(1)} m² too ${diff < 0 ? 'small' : 'large'}. Aim within ±${Math.round(TARGET_TOLERANCE * 100)}% of the target.`;
    } else if (floodHazardHit) {
      resultMessage.textContent =
        'Overflow hazard! Your plot enclosed flooded channel cells during peak runoff.';
    } else {
      resultMessage.textContent =
        'Activate at least one switch (click or press E) to align the mirror water channels first.';
    }

    btnResultNext.textContent =
      game.levelIndex === LEVELS.length - 1 ? 'Replay Level 1' : 'Next Level';
    btnResultNext.classList.toggle('hidden', !passed);
    setState(STATE.RESULT);
  }

  function showMenuView(view) {
    menuMain.classList.toggle('view-hidden', view !== 'main');
    menuInstructions.classList.toggle('view-hidden', view !== 'instructions');
    menuLevels.classList.toggle('view-hidden', view !== 'levels');
  }

  function updateLevelLocks() {
    levelCards.forEach((card, i) => {
      const locked = i === 1 && !game.level2Unlocked;
      card.classList.toggle('locked', locked);
      card.disabled = locked;
      const badge = card.querySelector('.level-badge');
      if (badge) {
        badge.textContent = locked ? '02 · LOCKED' : `0${i + 1}`;
      }
    });
    if (btnLevel) {
      btnLevel.disabled = !game.level2Unlocked && game.levelIndex === 0;
      btnLevel.title = game.level2Unlocked
        ? 'Switch level'
        : 'Complete Level 1 to unlock Level 2';
    }
  }

  function setLevel(index) {
    const safeIndex = (index + LEVELS.length) % LEVELS.length;
    if (safeIndex === 1 && !game.level2Unlocked) return;
    game.levelIndex = safeIndex;
    const lvl = LEVELS[game.levelIndex];
    btnLevel.textContent = lvl.name;
    selectedLevelTag.textContent = `Selected: ${lvl.name} · ${lvl.title}`;
    levelCards.forEach((card, i) => {
      card.classList.toggle('selected', i === game.levelIndex);
    });
    updateLevelLocks();
    if (game.width > 0) {
      buildGrid();
      buildMirrorsAndSwitches();
    }
    clearPins();
  }

  function clearPins() {
    game.pins = [];
    game.loopClosed = false;
    game.enclosedCells = [];
    updateHUD();
  }

  function isPointInPolygon(px, py, polygon) {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].x;
      const yi = polygon[i].y;
      const xj = polygon[j].x;
      const yj = polygon[j].y;

      const intersect =
        yi > py !== yj > py &&
        px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function recomputeEnclosure() {
    game.enclosedCells = [];
    if (!game.loopClosed || game.pins.length < 3) return;

    for (let r = 0; r < game.gridRows; r++) {
      const row = game.gridCells[r];
      for (let c = 0; c < game.gridCols; c++) {
        const cell = row[c];
        if (isPointInPolygon(cell.cx, cell.cy, game.pins)) {
          game.enclosedCells.push(cell);
        }
      }
    }
  }

  function computePolygonAreaPx(points) {
    if (points.length < 3) return 0;
    let sum = 0;
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      sum += a.x * b.y - b.x * a.y;
    }
    return Math.abs(sum) * 0.5;
  }

  function updateHUD() {
    const areaM2 = computePolygonAreaPx(game.pins) * SQ_METERS_PER_PX;
    const targetM2 = LEVELS[game.levelIndex].targetArea;
    if (stageValueEl) {
      stageValueEl.textContent = `L${game.levelIndex + 1}`;
    }
    areaValueEl.textContent = `${areaM2.toFixed(1)} m²`;
    if (targetValueEl) {
      targetValueEl.textContent = `${targetM2.toFixed(1)} m²`;
    }
    if (progressFill && progressValueEl) {
      const pct = Math.min(100, Math.round((areaM2 / targetM2) * 100));
      progressFill.style.width = `${pct}%`;
      progressValueEl.textContent = `${pct}%`;
    }
    if (cellCountEl) {
      cellCountEl.textContent = String(game.enclosedCells.length);
    }
    pinCountEl.textContent = String(game.pins.length);
    if (cursorPosEl) {
      const gx = Math.floor(game.pointer.x / game.gridStep);
      const gy = Math.floor(game.pointer.y / game.gridStep);
      cursorPosEl.textContent = `${gx}, ${gy}`;
    }
    if (guideBanner && LEVELS[game.levelIndex].guided) {
      const cursorPill = cursorPosEl?.closest('.hud-pill');
      const pinPill = pinCountEl?.closest('.hud-pill');
      const areaPill = areaValueEl?.closest('.hud-pill');
      const targetPill = targetValueEl?.closest('.hud-pill');
      [cursorPill, pinPill, areaPill, targetPill].forEach((el) =>
        el?.classList.remove('hud-highlight')
      );

      if (!game.hasMovedCursor && game.pins.length === 0) {
        guideBanner.textContent =
          'Step 1/4 · Move: Use Arrow keys (WASD) or the mouse to glide across the grid.';
        cursorPill?.classList.add('hud-highlight');
      } else if (game.pins.length === 0) {
        guideBanner.textContent =
          'Step 2/4 · Trace: Click or press Space on a glowing corner to drop your first pin.';
        pinPill?.classList.add('hud-highlight');
      } else if (game.pins.length < 3) {
        guideBanner.textContent =
          `Step 3/4 · Trace: Place ${3 - game.pins.length} more pin${3 - game.pins.length === 1 ? '' : 's'} along the dashed guide.`;
        pinPill?.classList.add('hud-highlight');
      } else if (!game.loopClosed) {
        guideBanner.textContent =
          'Step 4/4 · Calculate: Close the loop back on Pin 1 to calculate area & match the Target!';
        areaPill?.classList.add('hud-highlight');
        targetPill?.classList.add('hud-highlight');
      } else {
        guideBanner.textContent = 'Great! Territory enclosed & area calculated.';
        areaPill?.classList.add('hud-highlight');
      }
    } else if (guideBanner) {
      document
        .querySelectorAll('.hud-pill.hud-highlight')
        .forEach((el) => el.classList.remove('hud-highlight'));
    }
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function clampToPlayableGrid(x, y) {
    const step = game.gridStep;
    const minX = step * 0.5;
    const minY = step * 0.5;
    const maxX = Math.max(minX, Math.min(game.width - minX, (game.gridCols - 0.5) * step));
    const maxY = Math.max(minY, Math.min(game.height - minY, (game.gridRows - 0.5) * step));
    return {
      x: clamp(x, minX, maxX),
      y: clamp(y, minY, maxY),
    };
  }

  function placePin(x, y) {
    // Snap to current grid cell center for clean connected boundaries
    const cell = getCellAt(x, y);
    const px = cell ? cell.cx : x;
    const py = cell ? cell.cy : y;

    // Starting a new trace after a closed loop
    if (game.loopClosed) {
      game.pins = [];
      game.loopClosed = false;
      game.enclosedCells = [];
    }

    // Check if closing the loop back onto the first pin
    if (game.pins.length >= 3) {
      const first = game.pins[0];
      if (Math.hypot(px - first.x, py - first.y) <= game.gridStep * 0.45) {
        game.loopClosed = true;
        recomputeEnclosure();
        spawnRipple(first.x, first.y, 44);
        updateHUD();
        evaluateEnclosure();
        return;
      }
    }

    // Ignore duplicate consecutive pin on the exact same cell
    const last = game.pins[game.pins.length - 1];
    if (last && Math.hypot(px - last.x, py - last.y) < 1) return;

    game.pins.push({ x: px, y: py });
    spawnRipple(px, py, 28);
    spawnParticles(px, py, '#e5c683', 7);
    sfxTracePin();
    updateHUD();
  }

  // ---------------------------------------------------------------------------
  // Update Loop
  // ---------------------------------------------------------------------------
  function update(dt) {
    if (game.state === STATE.PAUSED) return;

    game.time += dt;
    game.waterFlowOffset = (game.waterFlowOffset + dt * (0.42 + game.runoffLevel * 0.45)) % 1;

    // Calm runoff in guided Level 1; predictable cyclic surge in Level 2
    if (game.state === STATE.PLAYING) {
      game.runoffPhase += dt * (LEVELS[game.levelIndex].guided ? 0.12 : 0.22);
      if (LEVELS[game.levelIndex].guided) {
        game.runoffLevel = 0.22 + Math.sin(game.runoffPhase) * 0.08;
      } else {
        game.runoffLevel = 0.565 + Math.sin(game.runoffPhase - Math.PI * 0.5) * 0.415;
      }
      updateRunoffHUD();
    }

    // Keyboard boundary-tracing cursor movement
    if (game.state === STATE.PLAYING) {
      let dx = 0;
      let dy = 0;
      if (game.keys.has('ArrowLeft') || game.keys.has('a') || game.keys.has('A')) dx -= 1;
      if (game.keys.has('ArrowRight') || game.keys.has('d') || game.keys.has('D')) dx += 1;
      if (game.keys.has('ArrowUp') || game.keys.has('w') || game.keys.has('W')) dy -= 1;
      if (game.keys.has('ArrowDown') || game.keys.has('s') || game.keys.has('S')) dy += 1;

      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        const speed = 340;
        const next = clampToPlayableGrid(
          game.pointer.targetX + (dx / len) * speed * dt,
          game.pointer.targetY + (dy / len) * speed * dt
        );
        game.pointer.targetX = next.x;
        game.pointer.targetY = next.y;
        game.pointer.active = true;
        game.pointer.inputMode = 'keyboard';
        game.hasMovedCursor = true;
      }

      // Smoothly interpolate cursor toward clamped target inside playable grid
      const smooth = 1 - Math.exp(-18 * dt);
      game.pointer.x += (game.pointer.targetX - game.pointer.x) * smooth;
      game.pointer.y += (game.pointer.targetY - game.pointer.y) * smooth;
      const safe = clampToPlayableGrid(game.pointer.x, game.pointer.y);
      game.pointer.x = safe.x;
      game.pointer.y = safe.y;

      updateHUD();

      // Update terrace-sluice planimeter arm & boundary wheels
      updatePlanimeter(dt);
    }

    if (game.pointer.active && game.state === STATE.PLAYING) {
      const cell = getCellAt(game.pointer.x, game.pointer.y);
      if (
        !LEVELS[game.levelIndex].guided &&
        game.runoffLevel >= 0.85 &&
        cell &&
        cell.terrain === 'channel'
      ) {
        if (Math.random() < dt * 3) {
          spawnRipple(game.pointer.x, game.pointer.y, 26);
        }
      }
    }

    // Smoothly rotate mirror panels toward their target angle (44° per switch)
    const mirrorEase = 1 - Math.exp(-9 * dt);
    for (const m of game.mirrors) {
      m.currentAngleRad += (m.targetAngleRad - m.currentAngleRad) * mirrorEase;
      m.pulse = Math.max(0, m.pulse - dt * 2.2);
    }
    for (const sw of game.switches) {
      sw.pulse = Math.max(0, sw.pulse - dt * 2.4);
    }

    // Drift top-down cloud shadows & wisps
    for (const c of game.clouds) {
      c.x += c.speed * dt;
      if (c.x - c.rx > game.width + 60) {
        c.x = -c.rx - 60;
      }
    }

    // Monsoon rain streaks
    const windX = -70;
    for (const drop of game.rain) {
      drop.x += windX * dt;
      drop.y += drop.speed * dt;
      if (drop.y > game.height + 20) {
        Object.assign(drop, createRaindrop(false));
      }
    }

    // Gentle ambient ripples across the flooded terraces
    if (Math.random() < dt * 4) {
      spawnRipple(
        game.width * (0.18 + Math.random() * 0.64),
        game.height * (0.18 + Math.random() * 0.64),
        10 + Math.random() * 14
      );
    }

    // Subtle ambient pentatonic chime while playing
    if (game.state === STATE.PLAYING && !game.muted && audio.ctx) {
      audio.chimeTimer += dt;
      if (audio.chimeTimer >= 3.2) {
        audio.chimeTimer = 0;
        const scale = [261.63, 293.66, 329.63, 392, 440, 523.25];
        const note = scale[Math.floor(Math.random() * scale.length)];
        playTone(note, 0.9, 'sine', 0.045);
      }
    }

    // Update burst particles
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const p = game.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) {
        game.particles.splice(i, 1);
      }
    }

    for (let i = game.ripples.length - 1; i >= 0; i--) {
      const r = game.ripples[i];
      r.radius += 22 * dt;
      r.alpha = Math.max(0, 0.45 * (1 - r.radius / r.maxRadius));
      if (r.radius >= r.maxRadius) {
        game.ripples.splice(i, 1);
      }
    }
  }

  function updatePlanimeter(dt) {
    const pm = game.planimeter;
    const tx = game.pointer.x;
    const ty = game.pointer.y;
    const vx = tx - pm.lastX;
    const vy = ty - pm.lastY;
    const moveDist = Math.hypot(vx, vy);

    // Two-bar inverse kinematics (pole arm + tracer arm)
    const armLen = Math.max(game.width, game.height) * 0.52;
    const dx = tx - pm.poleX;
    const dy = ty - pm.poleY;
    const dist = clamp(Math.hypot(dx, dy), 20, armLen * 1.98);
    const angle = Math.atan2(dy, dx);
    const cosA = clamp(dist / (2 * armLen), -1, 1);
    const offset = Math.acos(cosA);
    pm.elbowX = pm.poleX + Math.cos(angle - offset) * armLen;
    pm.elbowY = pm.poleY + Math.sin(angle - offset) * armLen;

    // Boundary wheel integrates displacement perpendicular to tracer arm
    const armAngle = Math.atan2(ty - pm.elbowY, tx - pm.elbowX);
    const perp = -vx * Math.sin(armAngle) + vy * Math.cos(armAngle);
    const wheelDelta = perp * 0.085;
    pm.wheelAngle += wheelDelta;

    // Sluice roller wheel rotates directly with total tracing travel
    pm.rollerAngle += moveDist * 0.09;
    pm.wheelSpeed = dt > 0 ? Math.min(1, Math.abs(moveDist) / (dt * 420)) : 0;

    pm.lastX = tx;
    pm.lastY = ty;
  }

  function drawBeginnerGuide() {
    if (!LEVELS[game.levelIndex].guided || game.loopClosed) return;
    const step = game.gridStep;
    const cx = Math.floor(game.gridCols * 0.46);
    const cy = Math.floor(game.gridRows * 0.46);
    const halfW = 1;
    const halfH = 1;

    const corners = [
      { x: (cx - halfW + 0.5) * step, y: (cy - halfH + 0.5) * step },
      { x: (cx + halfW + 0.5) * step, y: (cy - halfH + 0.5) * step },
      { x: (cx + halfW + 0.5) * step, y: (cy + halfH + 0.5) * step },
      { x: (cx - halfW + 0.5) * step, y: (cy + halfH + 0.5) * step },
    ];

    const pulse = 0.5 + 0.5 * Math.sin(game.time * 4);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    for (let i = 1; i < corners.length; i++) {
      ctx.lineTo(corners[i].x, corners[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = `rgba(229, 198, 131, ${0.06 + pulse * 0.04})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(240, 216, 163, ${0.38 + pulse * 0.25})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -game.time * 18;
    ctx.stroke();
    ctx.setLineDash([]);

    for (const c of corners) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, 10 + pulse * 4, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(240, 216, 163, ${0.42 + pulse * 0.3})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  function reflectVector(dx, dy, mirrorAngleRad) {
    // Normal vector perpendicular to mirror surface orientation
    const nx = -Math.sin(mirrorAngleRad);
    const ny = Math.cos(mirrorAngleRad);
    const dot = dx * nx + dy * ny;
    return {
      dx: dx - 2 * dot * nx,
      dy: dy - 2 * dot * ny,
    };
  }

  function drawWaterFlowStreams() {
    if (game.mirrors.length === 0) return;
    const first = game.mirrors[0];
    const startX = game.width * 0.14;
    const startY = game.height * 0.04;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawStreamSegment = (x1, y1, x2, y2) => {
      // Soft aqua glow
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = 'rgba(88, 188, 194, 0.34)';
      ctx.lineWidth = 10;
      ctx.stroke();

      // Core water flow
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = 'rgba(168, 236, 234, 0.85)';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([12, 16]);
      ctx.lineDashOffset = -game.time * 90;
      ctx.stroke();
      ctx.setLineDash([]);
    };

    // Incoming spring stream -> first mirror
    drawStreamSegment(startX, startY, first.x, first.y);

    // Reflect water flow sequentially using each mirror's live currentAngleRad
    let curX = first.x;
    let curY = first.y;
    let dirLen = Math.hypot(first.x - startX, first.y - startY) || 1;
    let dirX = (first.x - startX) / dirLen;
    let dirY = (first.y - startY) / dirLen;

    for (let i = 0; i < game.mirrors.length; i++) {
      const m = game.mirrors[i];
      const refl = reflectVector(dirX, dirY, m.currentAngleRad);
      const rLen = Math.hypot(refl.dx, refl.dy) || 1;
      dirX = refl.dx / rLen;
      dirY = refl.dy / rLen;

      // Splash glow at mirror contact point
      ctx.beginPath();
      ctx.arc(m.x, m.y, 7 + Math.sin(game.time * 8 + i) * 1.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(186, 244, 242, 0.45)';
      ctx.fill();

      const segLen = Math.min(game.width, game.height) * 0.42;
      const nextX = clamp(m.x + dirX * segLen, 0, game.width);
      const nextY = clamp(m.y + dirY * segLen, 0, game.height);
      drawStreamSegment(curX, curY, nextX, nextY);

      // Smooth flowing water beads traveling along the redirected stream
      for (let p = 0; p < 5; p++) {
        const t = (game.waterFlowOffset + p / 5) % 1;
        const px = curX + (nextX - curX) * t;
        const py = curY + (nextY - curY) * t;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(232, 252, 250, ${0.85 * Math.sin(t * Math.PI)})`;
        ctx.fill();
      }

      curX = nextX;
      curY = nextY;
    }

    // Flowing water droplets along the hillside sluice channels
    const level = LEVELS[game.levelIndex];
    for (const ch of level.channels) {
      if (ch.length < 2) continue;
      for (let i = 0; i < ch.length - 1; i++) {
        const ax = ch[i].x * game.width;
        const ay = ch[i].y * game.height;
        const bx = ch[i + 1].x * game.width;
        const by = ch[i + 1].y * game.height;
        for (let p = 0; p < 3; p++) {
          const t = (game.waterFlowOffset + p / 3 + i * 0.17) % 1;
          const px = ax + (bx - ax) * t;
          const py = ay + (by - ay) * t;
          ctx.beginPath();
          ctx.arc(px, py, 2.4, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(220, 248, 246, ${0.72 * Math.sin(t * Math.PI)})`;
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  function drawMirrorsAndSwitches() {
    ctx.save();

    // Signal conduits linking each switch to its connected mirrors
    for (const sw of game.switches) {
      for (const mirrorId of sw.mirrors) {
        const m = game.mirrors.find((item) => item.id === mirrorId);
        if (!m) continue;
        ctx.beginPath();
        ctx.moveTo(sw.x, sw.y);
        ctx.lineTo(m.x, m.y);
        ctx.strokeStyle = sw.pulse > 0.05
          ? 'rgba(168, 232, 224, 0.7)'
          : 'rgba(229, 198, 131, 0.28)';
        ctx.lineWidth = sw.pulse > 0.05 ? 2.4 : 1.4;
        ctx.setLineDash([5, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Mirror panels
    for (const m of game.mirrors) {
      ctx.save();
      ctx.translate(m.x, m.y);

      if (m.pulse > 0.01) {
        ctx.beginPath();
        ctx.arc(0, 0, 26 + (1 - m.pulse) * 14, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(176, 238, 232, ${m.pulse * 0.6})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.rotate(m.currentAngleRad);

      // Brass mirror backing frame
      ctx.fillStyle = '#20382e';
      ctx.strokeStyle = '#e5c683';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-24, -6, 48, 12, 4);
      ctx.fill();
      ctx.stroke();

      // Reflective glass strip
      ctx.fillStyle = '#a8e6e2';
      ctx.beginPath();
      ctx.roundRect(-20, -2.5, 40, 5, 2);
      ctx.fill();

      // Pivot bolt
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#f3e1b5';
      ctx.fill();

      ctx.restore();

      // Angle badge below mirror
      const label = `${m.angleDeg}°`;
      ctx.font = '600 10px system-ui, -apple-system, sans-serif';
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(20, 39, 32, 0.82)';
      ctx.fillRect(m.x - tw * 0.5 - 4, m.y + 18, tw + 8, 14);
      ctx.fillStyle = '#d7f4f0';
      ctx.fillText(label, m.x - tw * 0.5, m.y + 28.5);
    }

    // Interactive switches
    for (const sw of game.switches) {
      ctx.save();
      ctx.translate(sw.x, sw.y);

      if (sw.pulse > 0.01) {
        ctx.beginPath();
        ctx.arc(0, 0, 20 + (1 - sw.pulse) * 16, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(240, 216, 163, ${sw.pulse * 0.65})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fillStyle = sw.on ? '#2c6b66' : '#1b3329';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = sw.on ? '#a8e6e2' : '#e5c683';
      ctx.stroke();

      // Switch toggle dot
      ctx.beginPath();
      ctx.arc(sw.on ? 4.5 : -4.5, 0, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#f3f6f1';
      ctx.fill();

      // Switch label
      ctx.font = '700 9px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f0d8a3';
      ctx.fillText(sw.id, 0, -22);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawPlanimeterMechanism() {
    const pm = game.planimeter;
    const tx = game.pointer.x;
    const ty = game.pointer.y;

    ctx.save();

    // Soft arm shadow on the flooded terraces
    ctx.strokeStyle = 'rgba(10, 22, 16, 0.28)';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pm.poleX + 5, pm.poleY + 7);
    ctx.lineTo(pm.elbowX + 5, pm.elbowY + 7);
    ctx.lineTo(tx + 5, ty + 7);
    ctx.stroke();

    // Brass pole arm & tracer arm
    ctx.strokeStyle = '#9f7d3d';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(pm.poleX, pm.poleY);
    ctx.lineTo(pm.elbowX, pm.elbowY);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    ctx.strokeStyle = '#e5c683';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(pm.poleX, pm.poleY);
    ctx.lineTo(pm.elbowX, pm.elbowY);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    // Fixed terrace-sluice anchor pole
    ctx.beginPath();
    ctx.arc(pm.poleX, pm.poleY, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#182924';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#d5b26c';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(pm.poleX, pm.poleY, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#f3e1b5';
    ctx.fill();

    // Elbow hinge + rotating integrating boundary wheel
    const midX = pm.elbowX + (tx - pm.elbowX) * 0.28;
    const midY = pm.elbowY + (ty - pm.elbowY) * 0.28;
    drawRotatingWheel(midX, midY, 13, pm.wheelAngle, 6, '#e5c683', pm.wheelSpeed);

    // Elbow pivot cap
    ctx.beginPath();
    ctx.arc(pm.elbowX, pm.elbowY, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#203b30';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#f0d8a3';
    ctx.stroke();

    // Secondary sluice roller wheel near the tracer cursor
    const nearX = tx - (tx - pm.elbowX) * 0.14;
    const nearY = ty - (ty - pm.elbowY) * 0.14;
    drawRotatingWheel(nearX, nearY, 8.5, pm.rollerAngle, 4, '#a8e0d8', pm.wheelSpeed);

    ctx.restore();
  }

  function drawRotatingWheel(cx, cy, radius, angle, spokes, color, activity) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    // Wheel body
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20, 39, 32, 0.9)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.stroke();

    // Rotating spokes
    ctx.strokeStyle = activity > 0.08 ? '#f8edd0' : color;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
      ctx.stroke();
    }

    // Center hub
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#f3f6f1';
    ctx.fill();

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Rendering (Clean 2D Top-Down Perspective)
  // ---------------------------------------------------------------------------
  function render() {
    const w = game.width;
    const h = game.height;
    const level = LEVELS[game.levelIndex];

    // 1. Base valley ground
    ctx.fillStyle = PALETTE.groundBase;
    ctx.fillRect(0, 0, w, h);

    // 2. Mountains (top-down layered contour ridges)
    for (const m of level.mountains) {
      drawMountain(m, w, h);
    }

    // 3. Queen terraces (concentric stepped paddy basins)
    for (const qt of level.queenTerraces) {
      drawQueenTerrace(qt, w, h);
    }

    // 4. Winding water channels / irrigation streams
    for (const ch of level.channels) {
      drawWaterChannel(ch, w, h);
    }

    // 5. Interactive square grid overlay with distinguishable terrain cells
    drawContourGrid(w, h);

    // 6. Water ripples
    drawRipples();

    // 7. Drifting top-down cloud shadows & soft wisps
    drawClouds();

    // 8. Mirror panels, redirected water flow, beginner guide, switches, survey polygon, planimeter & reticle
    drawWaterFlowStreams();
    drawMirrorsAndSwitches();
    if (game.state !== STATE.TITLE) {
      drawBeginnerGuide();
      drawSurveyPolygon();
      drawPlanimeterMechanism();
      drawPointerReticle();
    }

    // 9. Burst particles, monsoon rain & runoff warning overlay
    drawParticles();
    drawRain();
    drawRunoffWarning();
  }

  function drawContourGrid(w, h) {
    const step = game.gridStep;
    ctx.save();
    ctx.lineWidth = 1;

    for (let r = 0; r < game.gridRows; r++) {
      const row = game.gridCells[r];
      for (let c = 0; c < game.gridCols; c++) {
        const cell = row[c];
        const style = TERRAIN[cell.terrain];
        ctx.fillStyle = style.fill;
        ctx.fillRect(cell.x, cell.y, step, step);
        ctx.strokeStyle = style.border;
        ctx.strokeRect(cell.x + 0.5, cell.y + 0.5, step - 1, step - 1);
      }
    }

    ctx.restore();
  }

  function drawMountain(m, w, h) {
    const cx = m.cx * w;
    const cy = m.cy * h;
    const rx = m.rx * w;
    const ry = m.ry * h;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(m.rot);

    const layers = [
      { scale: 1.0, fill: PALETTE.mountainOuter, stroke: 'rgba(20, 42, 32, 0.35)' },
      { scale: 0.72, fill: PALETTE.mountainMid, stroke: 'rgba(170, 206, 175, 0.14)' },
      { scale: 0.44, fill: PALETTE.mountainPeak, stroke: 'rgba(210, 232, 205, 0.2)' },
    ];

    for (const layer of layers) {
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * layer.scale, ry * layer.scale, 0, 0, Math.PI * 2);
      ctx.fillStyle = layer.fill;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = layer.stroke;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawQueenTerrace(qt, w, h) {
    const cx = qt.cx * w;
    const cy = qt.cy * h;
    const baseRx = qt.rx * w;
    const baseRy = qt.ry * h;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(qt.rot);

    for (let i = 0; i < qt.rings; i++) {
      const ratio = 1 - i * (0.76 / qt.rings);
      const rx = baseRx * ratio;
      const ry = baseRy * ratio;
      const color = PALETTE.terraceColors[i % PALETTE.terraceColors.length];

      // Flooded terrace basin
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      // Subtle top-down water reflection band
      ctx.save();
      ctx.clip();
      ctx.fillStyle = i % 2 === 0 ? 'rgba(170, 224, 218, 0.14)' : 'rgba(150, 210, 205, 0.08)';
      ctx.beginPath();
      ctx.ellipse(-rx * 0.18, -ry * 0.22, rx * 0.85, ry * 0.55, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Earthen contour bund (outer shadow + grassy ridge + top highlight)
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.bundDark;
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.strokeStyle = PALETTE.bundMain;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.strokeStyle = PALETTE.bundHighlight;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();
  }

  function traceSmoothChannel(points, w, h) {
    ctx.beginPath();
    ctx.moveTo(points[0].x * w, points[0].y * h);
    for (let i = 1; i < points.length - 1; i++) {
      const xc = ((points[i].x + points[i + 1].x) * 0.5) * w;
      const yc = ((points[i].y + points[i + 1].y) * 0.5) * h;
      ctx.quadraticCurveTo(points[i].x * w, points[i].y * h, xc, yc);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x * w, last.y * h);
  }

  function drawWaterChannel(points, w, h) {
    const channelWidth = Math.max(12, Math.min(24, w * 0.018));
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Channel bank shadow
    traceSmoothChannel(points, w, h);
    ctx.strokeStyle = PALETTE.bundDark;
    ctx.lineWidth = channelWidth + 8;
    ctx.stroke();

    // Grassy bank lip
    traceSmoothChannel(points, w, h);
    ctx.strokeStyle = PALETTE.bundMain;
    ctx.lineWidth = channelWidth + 4;
    ctx.stroke();

    // Deep water body
    traceSmoothChannel(points, w, h);
    ctx.strokeStyle = PALETTE.waterDeep;
    ctx.lineWidth = channelWidth;
    ctx.stroke();

    // Lighter center stream
    traceSmoothChannel(points, w, h);
    ctx.strokeStyle = PALETTE.waterMid;
    ctx.lineWidth = channelWidth * 0.55;
    ctx.stroke();

    // Animated flowing shimmer dashes
    traceSmoothChannel(points, w, h);
    ctx.strokeStyle = PALETTE.waterShimmer;
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 24]);
    ctx.lineDashOffset = -game.time * 38;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  function drawClouds() {
    for (const c of game.clouds) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);

      // Soft ground shadow cast on terraces
      ctx.beginPath();
      ctx.ellipse(22, 26, c.rx, c.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.cloudShadow;
      ctx.fill();

      // Clean translucent top-down cloud wisp
      ctx.beginPath();
      ctx.ellipse(0, 0, c.rx * 0.9, c.ry * 0.85, 0, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.cloudWisp;
      ctx.fill();

      ctx.restore();
    }
  }

  function drawRipples() {
    for (const r of game.ripples) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(220, 244, 238, ${r.alpha})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawSurveyPolygon() {
    const pins = game.pins;
    if (pins.length === 0) return;

    const step = game.gridStep;

    // Highlight enclosed grid cells when the boundary is closed
    if (game.loopClosed && game.enclosedCells.length > 0) {
      ctx.save();
      for (const cell of game.enclosedCells) {
        ctx.fillStyle = 'rgba(229, 198, 131, 0.24)';
        ctx.fillRect(cell.x + 1, cell.y + 1, step - 2, step - 2);
        ctx.strokeStyle = 'rgba(240, 216, 163, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(cell.x + 2, cell.y + 2, step - 4, step - 4);
      }
      ctx.restore();
    }

    if (pins.length >= 2) {
      ctx.beginPath();
      ctx.moveTo(pins[0].x, pins[0].y);
      for (let i = 1; i < pins.length; i++) {
        ctx.lineTo(pins[i].x, pins[i].y);
      }
      if (game.loopClosed || pins.length >= 3) {
        ctx.closePath();
        ctx.fillStyle = game.loopClosed
          ? 'rgba(120, 196, 128, 0.16)'
          : 'rgba(213, 178, 108, 0.12)';
        ctx.fill();
      }
      ctx.strokeStyle = game.loopClosed ? '#f0d8a3' : '#e5c683';
      ctx.lineWidth = game.loopClosed ? 3 : 2.2;
      ctx.setLineDash(game.loopClosed ? [] : [7, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (game.pointer.active && game.state === STATE.PLAYING && !game.loopClosed) {
      const last = pins[pins.length - 1];
      const cell = getCellAt(game.pointer.x, game.pointer.y);
      const tx = cell ? cell.cx : game.pointer.x;
      const ty = cell ? cell.cy : game.pointer.y;
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(tx, ty);
      ctx.strokeStyle = 'rgba(240, 216, 163, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    for (let i = 0; i < pins.length; i++) {
      const p = pins[i];
      const isFirstCloseTarget =
        i === 0 && !game.loopClosed && pins.length >= 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, isFirstCloseTarget ? 9.5 : 7, 0, Math.PI * 2);
      ctx.fillStyle = isFirstCloseTarget ? '#3b734e' : '#182924';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = isFirstCloseTarget ? '#f8e6b8' : '#e5c683';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#f3f6f1';
      ctx.fill();
    }
  }

  function drawPointerReticle() {
    if (!game.pointer.active || game.state !== STATE.PLAYING) return;
    const { x, y } = game.pointer;
    const step = game.gridStep;
    const gx = Math.floor(x / step);
    const gy = Math.floor(y / step);
    const cellX = gx * step;
    const cellY = gy * step;
    const pulse = 1 + Math.sin(game.time * 5.5) * 0.14;

    ctx.save();

    // Active grid cell highlight
    ctx.fillStyle = 'rgba(229, 198, 131, 0.08)';
    ctx.fillRect(cellX, cellY, step, step);
    ctx.strokeStyle = 'rgba(229, 198, 131, 0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cellX, cellY, step, step);

    // Subtle full-crosshair guide lines
    ctx.strokeStyle = 'rgba(240, 216, 163, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 28, y);
    ctx.lineTo(x - 10, y);
    ctx.moveTo(x + 10, y);
    ctx.lineTo(x + 28, y);
    ctx.moveTo(x, y - 28);
    ctx.lineTo(x, y - 10);
    ctx.moveTo(x, y + 10);
    ctx.lineTo(x, y + 28);
    ctx.stroke();

    // Pulsing outer survey ring
    ctx.strokeStyle = 'rgba(240, 216, 163, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, 13 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp inner precision dot
    ctx.fillStyle = '#f3f6f1';
    ctx.beginPath();
    ctx.arc(x, y, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#182924';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Coordinate & terrain badge next to the cursor
    const cell = getCellAt(x, y);
    const terrainLabel = cell ? TERRAIN[cell.terrain].label : '';
    const label = terrainLabel ? `${gx}, ${gy} · ${terrainLabel}` : `${gx}, ${gy}`;
    ctx.font = '600 11px system-ui, -apple-system, sans-serif';
    const textW = ctx.measureText(label).width;
    const badgeX = Math.min(game.width - textW - 18, x + 16);
    const badgeY = Math.max(24, y - 14);
    ctx.fillStyle = 'rgba(20, 39, 32, 0.85)';
    ctx.fillRect(badgeX - 5, badgeY - 12, textW + 10, 17);
    ctx.strokeStyle = 'rgba(213, 178, 108, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(badgeX - 5, badgeY - 12, textW + 10, 17);
    ctx.fillStyle = '#f3f6f1';
    ctx.fillText(label, badgeX, badgeY);

    ctx.restore();
  }

  function updateRunoffHUD() {
    if (!runoffPill || !runoffFill || !runoffValueEl) return;
    const pct = Math.round(game.runoffLevel * 100);
    runoffFill.style.width = `${pct}%`;
    runoffValueEl.textContent = `${pct}%`;
    runoffPill.classList.toggle('warning', game.runoffLevel >= 0.6 && game.runoffLevel < 0.85);
    runoffPill.classList.toggle('danger', game.runoffLevel >= 0.85);
    if (warningToast) {
      const showWarn = game.state === STATE.PLAYING && game.runoffLevel >= 0.6;
      warningToast.classList.toggle('hidden', !showWarn);
      const isDanger = game.runoffLevel >= 0.85;
      warningToast.classList.toggle('danger', isDanger);
      warningToast.textContent = isDanger
        ? 'Flood Peak! Avoid Channel Cells'
        : 'Runoff Rising — Watch Channel Overflow';
    }
  }

  function drawRunoffWarning() {
    if (game.state !== STATE.PLAYING || game.runoffLevel < 0.6) return;
    const isDanger = game.runoffLevel >= 0.85;
    const pulse = 0.5 + 0.5 * Math.sin(game.time * (isDanger ? 9 : 4.5));
    const alpha = isDanger ? 0.14 + pulse * 0.16 : 0.06 + pulse * 0.07;

    ctx.save();

    // Level 2 active overflowing monsoon runoff on channel cells
    if (!LEVELS[game.levelIndex].guided && game.runoffLevel >= 0.78) {
      const step = game.gridStep;
      const floodAlpha = 0.18 + (game.runoffLevel - 0.78) * 1.1;
      for (let r = 0; r < game.gridRows; r++) {
        const row = game.gridCells[r];
        for (let c = 0; c < game.gridCols; c++) {
          const cell = row[c];
          if (cell.terrain === 'channel') {
            ctx.fillStyle = `rgba(235, 118, 96, ${Math.min(0.42, floodAlpha * (0.7 + pulse * 0.3))})`;
            ctx.fillRect(cell.x, cell.y, step, step);
            ctx.strokeStyle = `rgba(255, 180, 160, ${0.45 + pulse * 0.35})`;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(cell.x + 1, cell.y + 1, step - 2, step - 2);
          }
        }
      }
    }

    const grad = ctx.createRadialGradient(
      game.width * 0.5,
      game.height * 0.5,
      Math.min(game.width, game.height) * 0.28,
      game.width * 0.5,
      game.height * 0.5,
      Math.max(game.width, game.height) * 0.68
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(
      1,
      isDanger
        ? `rgba(235, 110, 96, ${alpha})`
        : `rgba(240, 196, 98, ${alpha})`
    );
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, game.width, game.height);
    ctx.restore();
  }

  function drawParticles() {
    ctx.save();
    for (const p of game.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawRain() {
    ctx.save();
    ctx.lineCap = 'round';
    for (const drop of game.rain) {
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - drop.length * 0.2, drop.y + drop.length);
      ctx.strokeStyle = `rgba(222, 240, 236, ${drop.alpha})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function getCanvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  }

  // ---------------------------------------------------------------------------
  // Main Loop
  // ---------------------------------------------------------------------------
  function loop(timestamp) {
    if (!game.lastTimestamp) game.lastTimestamp = timestamp;
    const dt = Math.min(0.05, (timestamp - game.lastTimestamp) / 1000);
    game.lastTimestamp = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // ---------------------------------------------------------------------------
  // Event Wiring
  // ---------------------------------------------------------------------------
  window.addEventListener('resize', resizeCanvas);

  canvas.addEventListener('pointermove', (e) => {
    const pos = getCanvasCoords(e);
    const sw = getSwitchAt(pos.x, pos.y);
    if (sw) {
      activateSwitch(sw);
      return;
    }
    const clamped = clampToPlayableGrid(pos.x, pos.y);
    game.pointer.targetX = clamped.x;
    game.pointer.targetY = clamped.y;
    game.pointer.active = true;
    game.pointer.inputMode = 'mouse';
    if (game.state === STATE.PLAYING) game.hasMovedCursor = true;

    // Smooth click-and-drag boundary tracing across cells
    if (game.state === STATE.PLAYING && game.pointer.isDragging && !game.loopClosed) {
      const cell = getCellAt(clamped.x, clamped.y);
      const last = game.pins[game.pins.length - 1];
      if (cell && (!last || Math.hypot(cell.cx - last.x, cell.cy - last.y) > game.gridStep * 0.6)) {
        placePin(clamped.x, clamped.y);
      }
    }
  });

  canvas.addEventListener('pointerleave', () => {
    game.pointer.isDragging = false;
    if (game.pointer.inputMode === 'mouse') {
      game.pointer.active = false;
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (game.state !== STATE.PLAYING) return;
    if (e.button === 2) {
      clearPins();
      return;
    }
    const pos = getCanvasCoords(e);
    const sw = getSwitchAt(pos.x, pos.y);
    if (sw) {
      activateSwitch(sw);
      return;
    }
    const clamped = clampToPlayableGrid(pos.x, pos.y);
    game.pointer.targetX = clamped.x;
    game.pointer.targetY = clamped.y;
    game.pointer.active = true;
    game.pointer.isDragging = true;
    game.pointer.inputMode = 'mouse';
    placePin(clamped.x, clamped.y);
  });

  window.addEventListener('pointerup', () => {
    game.pointer.isDragging = false;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key) &&
      game.state === STATE.PLAYING
    ) {
      e.preventDefault();
    }

    game.keys.add(e.key);

    if (e.key === 'Escape') {
      if (game.state === STATE.PLAYING) setState(STATE.PAUSED);
      else if (game.state === STATE.PAUSED) setState(STATE.PLAYING);
    } else if ((e.key === 'c' || e.key === 'C') && game.state === STATE.PLAYING) {
      clearPins();
    } else if ((e.key === 'r' || e.key === 'R') && game.state !== STATE.TITLE && !e.repeat) {
      resetLevelState();
      setState(STATE.PLAYING);
    } else if ((e.key === 'e' || e.key === 'E') && game.state === STATE.PLAYING && !e.repeat) {
      const sw = getSwitchAt(game.pointer.x, game.pointer.y);
      if (sw) activateSwitch(sw);
    } else if ((e.key === ' ' || e.key === 'Enter') && game.state === STATE.PLAYING && !e.repeat) {
      game.pointer.active = true;
      placePin(game.pointer.x, game.pointer.y);
    }
  });

  window.addEventListener('keyup', (e) => {
    game.keys.delete(e.key);
  });

  function startSurvey() {
    ensureAudio();
    clearPins();
    showMenuView('main');
    setState(STATE.PLAYING);
  }

  if (btnSound) {
    btnSound.addEventListener('click', toggleMute);
  }

  btnStart.addEventListener('click', startSurvey);
  btnInstructionsPlay.addEventListener('click', startSurvey);
  btnLevelsPlay.addEventListener('click', startSurvey);

  btnInstructions.addEventListener('click', () => showMenuView('instructions'));
  btnInstructionsBack.addEventListener('click', () => showMenuView('main'));
  btnLevels.addEventListener('click', () => showMenuView('levels'));
  btnLevelsBack.addEventListener('click', () => showMenuView('main'));

  levelCards.forEach((card) => {
    card.addEventListener('click', () => {
      const idx = Number(card.dataset.level);
      setLevel(idx);
    });
  });

  btnLevel.addEventListener('click', () => {
    setLevel(game.levelIndex + 1);
  });

  btnPause.addEventListener('click', () => setState(STATE.PAUSED));
  btnResume.addEventListener('click', () => setState(STATE.PLAYING));

  function resetLevelState() {
    clearPins();
    game.runoffPhase = 0;
    game.runoffLevel = 0.2;
    game.hasMovedCursor = false;
    game.keys.clear();
    game.pointer.isDragging = false;
    buildMirrorsAndSwitches();
    updateRunoffHUD();
    updateHUD();
  }

  btnRestart.addEventListener('click', () => {
    resetLevelState();
    setState(STATE.PLAYING);
  });

  if (btnHudRestart) {
    btnHudRestart.addEventListener('click', () => {
      resetLevelState();
      setState(STATE.PLAYING);
    });
  }

  btnClear.addEventListener('click', clearPins);

  btnResultRetry.addEventListener('click', () => {
    clearPins();
    game.keys.clear();
    game.pointer.isDragging = false;
    setState(STATE.PLAYING);
  });

  btnResultNext.addEventListener('click', () => {
    setLevel(game.levelIndex + 1);
    resetLevelState();
    setState(STATE.PLAYING);
  });

  // Boot
  resizeCanvas();
  setLevel(0);
  setState(STATE.TITLE);
  requestAnimationFrame(loop);
})();
