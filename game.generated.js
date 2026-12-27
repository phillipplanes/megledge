
    (function () {
      'use strict';

      // =========================================================================
      // =========================================================================
      const TANKS = [
        { id: 'AL80',  name: 'Aluminum 80 (AL80)', label: 'Aluminum 80', short: 'AL 80', slotSpec: '77 CU FT', cuft: 77.4,  maxPsi: 3000, buoyEmpty: 4.4, desc: 'Standard aluminum cylinder — lighter trim, shorter bottom reserve. Swings ~6 lb buoyant as it empties.' },
        { id: 'HP100', name: 'Steel 100 (HP100)', label: 'HP Steel 100', short: 'HP 100', slotSpec: '100 CU FT', cuft: 100.0, maxPsi: 3442, buoyEmpty: -1.0, desc: 'High-pressure steel — ideal balance for 80–120 ft fossil ledges. Stays negative empty: less lead needed.' },
        { id: 'HP120', name: 'Steel 120 (HP120)', label: 'HP Steel 120', short: 'HP 120', slotSpec: '120 CU FT', cuft: 120.0, maxPsi: 3442, buoyEmpty: -2.0, desc: 'Heavy expedition steel — maximum bottom gas in stiff current. Sinks even when empty.' }
      ];

      // CCR onboard diluent cylinders are small because the loop recycles gas.
      // The 3 L FX23 is the default and is included with the rebreather.
      const CCR_TANKS = [
        { id: 'DIL2L', name: 'Steel 2L diluent (FX15)', label: 'Steel 2L (FX15)', short: '2L FX15', slotSpec: '15 CU FT', cuft: 15.0, maxPsi: 3442, buoyEmpty: -1.1, desc: 'Compact 2 L diluent cylinder for the CCR loop.' },
        { id: 'DIL3L', name: 'Steel 3L diluent (FX23)', label: 'Steel 3L (FX23)', short: '3L FX23', slotSpec: '23 CU FT', cuft: 23.0, maxPsi: 3442, buoyEmpty: -1.2, desc: 'Common 3 L diluent cylinder, included with the CCR package.' }
      ];

      // Independent open-circuit bailout choices. These are game-scale options,
      // not a substitute for a real dive-specific bailout gas plan.
      const BAILOUT_TANKS = [
        { id: 'BAIL13', name: 'Aluminum 13 bailout', label: 'AL 13', cuft: 13.0, maxPsi: 3000 },
        { id: 'BAIL19', name: 'Aluminum 19 bailout', label: 'AL 19', cuft: 19.0, maxPsi: 3000 },
        { id: 'BAIL20', name: 'Pony 20 bailout', label: 'PONY 20', cuft: 20.0, maxPsi: 3000 }
      ];
      function activeBailoutTank() { return game.selectedBailout || BAILOUT_TANKS[2]; }
      function briefingBailoutTank() { return Economy.rebreatherActive() ? activeBailoutTank() : BAILOUT_TANKS[2]; }
      function diveBailoutTank() { return game.ccrActive ? activeBailoutTank() : BAILOUT_TANKS[2]; }

      const GAS_MIXES = [
        { id: 'AIR',   name: 'Air (21% O2)',     fO2: 0.21, mod: 187, badge: 'AIR 21%', desc: 'Deepest MOD, shortest NDL.' },
        { id: 'EAN28', name: 'Nitrox EAN28',     fO2: 0.28, mod: 132, badge: 'EAN28',   desc: 'Safe to 132 ft • Extended NDL.' },
        { id: 'EAN32', name: 'Nitrox EAN32',     fO2: 0.32, mod: 111, badge: 'EAN32',   desc: 'Popular ledge mix • MOD 111 ft.' },
        { id: 'EAN36', name: 'Nitrox EAN36',     fO2: 0.36, mod: 95,  badge: 'EAN36',   desc: 'Long NDL • Shallow MOD 95 ft!' }
      ];

      const VIS_PROFILES = [
        {
          id: 'CLEAR_ALL',
          name: 'Crystal Gulf Stream',
          rangeLabel: '75–85 ft',
          desc: 'Clean blue offshore eddy top-to-bottom.',
          topVisFt: 85, bottomVisFt: 75,
          topTint: 0x0e7490, bottomTint: 0x052f4a
        },
        {
          id: 'CLEAR_TOP_BLACKOUT_BOT',
          name: 'Clear Top → 10ft Silt Layer',
          rangeLabel: '60 ft → 10 ft',
          desc: 'Clear upper water, heavy 5-ft storm silt cloud hugging the bottom — pulses open into short vis windows!',
          topVisFt: 62, bottomVisFt: 10,
          topTint: 0x0d6e8f, bottomTint: 0x16241d
        },
        {
          id: 'MURKY_TOP_CLEAR_BOT',
          name: 'Murky Surface → Clear Ledge',
          rangeLabel: '10 ft → 65 ft',
          desc: 'Soupy plankton bloom on top, opening into 65-ft visibility on the ledge.',
          topVisFt: 10, bottomVisFt: 65,
          topTint: 0x183d36, bottomTint: 0x063756
        },
        {
          id: 'BLACKOUT_ALL',
          name: '10ft Blackout Surge',
          rangeLabel: '10 ft',
          desc: 'Extreme low-vis storm surge — windows when it slackens; dive light & Perdix compass between them!',
          topVisFt: 10, bottomVisFt: 10,
          topTint: 0x122624, bottomTint: 0x0c1715
        },
        {
          id: 'MURKY_ALL',
          name: 'Green Coastal Runoff',
          rangeLabel: '14–18 ft',
          desc: 'Heavy particulate haze from top to bottom — watch for clearing windows to spot teeth.',
          topVisFt: 18, bottomVisFt: 14,
          topTint: 0x133834, bottomTint: 0x0b2220
        },
        {
          id: 'MODERATE_LAYERED',
          name: 'Moderate Thermocline',
          rangeLabel: '35 ft → 16 ft',
          desc: 'Decent mid-water visibility narrowing to 16 ft below the thermocline.',
          topVisFt: 35, bottomVisFt: 16,
          topTint: 0x0b5875, bottomTint: 0x092836
        }
      ];

      const DIFFICULTIES = {
        beginner: {
          key: 'beginner', name: 'BEGINNER', cls: 'text-emerald-300', border: 'border-emerald-400/30', accent: 'accent-emerald-400',
          desc: 'Shallower ledges, lazy drift, clean water. Narcosis unlikely.',
          depthMin: 65, depthMax: 90,
          ktMin: 0.0, ktMax: 0.6, surgeChance: 0.08,
          visIds: ['CLEAR_ALL', 'MURKY_TOP_CLEAR_BOT', 'MODERATE_LAYERED']
        },
        intermediate: {
          key: 'intermediate', name: 'INTERMEDIATE', cls: 'text-cyan-300', border: 'border-cyan-400/30', accent: 'accent-cyan-400',
          desc: 'Typical NC meg ledge: mid-depth, working drift, mixed vis.',
          depthMin: 85, depthMax: 110,
          ktMin: 0.2, ktMax: 1.4, surgeChance: 0.20,
          visIds: ['CLEAR_ALL', 'MURKY_TOP_CLEAR_BOT', 'MODERATE_LAYERED', 'MURKY_ALL', 'CLEAR_TOP_BLACKOUT_BOT']
        },
        advanced: {
          key: 'advanced', name: 'ADVANCED', cls: 'text-amber-300', border: 'border-amber-400/30', accent: 'accent-amber-400',
          desc: 'Deep ledge, ripping current, silt-outs. Full 125 ft & 2 kt possible.',
          depthMin: 100, depthMax: 125,
          ktMin: 0.4, ktMax: 2.0, surgeChance: 0.35,
          visIds: ['CLEAR_ALL', 'MURKY_TOP_CLEAR_BOT', 'MODERATE_LAYERED', 'MURKY_ALL', 'CLEAR_TOP_BLACKOUT_BOT', 'BLACKOUT_ALL']
        }
      };

      const SUITS = [
        { mil: 0, name: 'none',         minTempF: 82, liftLbs: 2,  comfortF: 84, desc: 'Bare skin — tropical bathwater only. The thermocline will bite.' },
        { mil: 3, name: '3mm full',      minTempF: 72, liftLbs: 9,  comfortF: 74, desc: 'Light fullsuit — fine above the thermocline.' },
        { mil: 5, name: '5mm full',      minTempF: 64, liftLbs: 15, comfortF: 66, desc: 'Mid-season suit — hood recommended below 70°F.' },
        { mil: 7, name: '7mm semi-dry', minTempF: 0,  liftLbs: 21, comfortF: 58, desc: 'Winter ledges — hood, gloves & sealed wrist seals. Cooks you in warm surface water.' }
      ];
      function suitByMil(mil) { return SUITS.find(s => s.mil === mil) || SUITS[2]; }
      const AIR_LB_PER_CUFT = 0.0807;     // weight of 1 cu ft of air
      const DIVER_FIXED_BUOY_LBS = 2.0;   // body + lungs + regs/fins/light, net slightly positive
      const TOOTH_LB_PER_IN = 0.18;       // fossil weight per inch of tooth
      const LOBSTER_LBS = 1.5;            // bagged spiny lobster

      function recommendSuit(tempF) { return SUITS.find(s => tempF >= s.minTempF) || SUITS[SUITS.length - 1]; }
      function tankBuoyFullLbs(tank) { return tank.buoyEmpty - tank.cuft * AIR_LB_PER_CUFT; }
      function recommendedLeadLbs() {
        return Math.max(2, Math.round(game.suit.liftLbs + tankBuoyFullLbs(game.selectedTank) + DIVER_FIXED_BUOY_LBS));
      }

      const DIVE_SITES = [
        { name: 'Frying Pan Meg Ledge', note: 'Frying Pan Shoals • ~36 mi offshore • hardpan ledge + fossil rubble' },
        { name: 'Tower Ledge Rubble Field', note: 'Frying Pan Tower • ~40 mi offshore • small gravel bars + broken wreck ribs' },
        { name: 'Onslow Bay Fossil Ledge', note: 'Onslow Bay • ~28 mi offshore • scour pockets + large boulder outcrops' },
        { name: 'Carolina Beach Hardpan', note: 'Carolina Beach line • ~26 mi offshore • low pavement + pale shell-hash bands' },
        { name: 'Wrightsville Rubble Ridge', note: 'Wrightsville Beach line • ~30 mi offshore • storm-scoured ridge + listing wreck' }
      ];

      // Site identity is independent of purchased difficulty and randomized weather.
      const SITE_HABITATS = [
        { mode: 'ridge', relief: 1, ripple: 0.22, scale: 1, clusters: 24, feature: 0.26, patches: 0, sand: 0x88795d, crest: 0xb4a482, stone: 0x525d6b, gravel: 0x7c7156, pattern: 'bands', grassPatches: 0, wreck: null },
        { mode: 'patches', relief: 0.55, ripple: 0.16, scale: 0.7, clusters: 30, feature: 0.18, patches: 5, sand: 0x827b68, crest: 0xaaa28a, stone: 0x61675f, gravel: 0x59594c, pattern: 'gravel', grassPatches: 2, wreck: 'broken' },
        { mode: 'patches', relief: 1.25, ripple: 0.18, scale: 1.8, clusters: 16, feature: 0.6, patches: 4, sand: 0x90816b, crest: 0xc0ad88, stone: 0x65716d, gravel: 0x77786a, pattern: 'pockets', grassPatches: 3, wreck: null },
        { mode: 'patches', relief: 0.22, ripple: 0.1, scale: 0.55, clusters: 28, feature: 0.12, patches: 6, sand: 0xb5a88c, crest: 0xd2c6a8, stone: 0x93968a, gravel: 0xc5bda3, pattern: 'shell', grassPatches: 5, wreck: null },
        { mode: 'ridge', relief: 1.5, ripple: 0.42, scale: 1.35, clusters: 22, feature: 0.45, patches: 0, sand: 0x716d61, crest: 0xa89d81, stone: 0x48575e, gravel: 0x545b57, pattern: 'scour', grassPatches: 0, wreck: 'hull' }
      ];
      function siteHabitat() { return SITE_HABITATS[Math.max(0, DIVE_SITES.indexOf(game.site))]; }

      const ASCENT_PRESETS = [
        { name: 'SLOW', fpm: 14, climbMult: 0.72 },
        { name: 'STD',  fpm: 24, climbMult: 1.0  },
        { name: 'FAST', fpm: 38, climbMult: 1.48 }
      ];

      const LIGHT_MODES = [
        { name: 'DIM',    intensity: 1.6, angle: 0.52, penumbra: 0.50, cls: 'text-cyan-300' },
        { name: 'MID',    intensity: 3.1, angle: 0.52, penumbra: 0.50, cls: 'text-cyan-200' },
        { name: 'HIGH',   intensity: 4.6, angle: 0.52, penumbra: 0.50, cls: 'text-cyan-100' },
        // FLOOD: extra-wide soft cone, a touch dimmer than the focused beam —
        // covers a whole outcrop at the cost of punch.
        { name: 'FLOOD',  intensity: 3.9, angle: 0.85, penumbra: 0.60, cls: 'text-cyan-200' },
        { name: 'STROBE', intensity: 5.4, angle: 0.52, penumbra: 0.50, cls: 'text-amber-300' },
        { name: 'OFF',    intensity: 0.0, angle: 0.52, penumbra: 0.50, cls: 'text-slate-500' }
      ];
      // Index of the OFF mode (kept name-based where possible, index where hot).
      const LIGHT_MODE_STROBE_IDX = 4;
      const LIGHT_MODE_OFF_IDX = 5;

      const HUD_SCALES = [
        { label: 'S', scale: 0.84 },
        { label: 'M', scale: 1.0  },
        { label: 'L', scale: 1.16 }
      ];

      const NDL_TABLE = [
        { depth: 35, ndl: 205 }, { depth: 40, ndl: 140 }, { depth: 50, ndl: 80 },
        { depth: 60, ndl: 55 },  { depth: 70, ndl: 40 },  { depth: 80, ndl: 30 },
        { depth: 90, ndl: 25 },  { depth: 100, ndl: 20 }, { depth: 110, ndl: 16 },
        { depth: 120, ndl: 13 }, { depth: 130, ndl: 10 }, { depth: 140, ndl: 8 }
      ];

      function computeEAD(depthFt, fO2) {
        const fN2 = 1.0 - fO2;
        return Math.max(0, ((depthFt + 33) * (fN2 / 0.79)) - 33);
      }

      function getNDLForEAD(ead) {
        if (ead <= 35) return 205;
        for (let i = 0; i < NDL_TABLE.length - 1; i++) {
          const a = NDL_TABLE[i], b = NDL_TABLE[i + 1];
          if (ead >= a.depth && ead <= b.depth) {
            return a.ndl + ((ead - a.depth) / (b.depth - a.depth)) * (b.ndl - a.ndl);
          }
        }
        return 6;
      }

      function computeTurnPressure(bottomDepthFt, tank) {
        const stressedSac = 0.75; // cu ft/min under workload
        const ascentMin = Math.max(1, (bottomDepthFt - 15) / 30);
        const avgAscentAta = ((bottomDepthFt + 15) / 2 / 33) + 1;
        const stopAta = (15 / 33) + 1;
        const cuftNeeded = stressedSac * avgAscentAta * ascentMin + stressedSac * stopAta * 3;
        const psiPerCuFt = tank.maxPsi / tank.cuft;
        return Math.min(tank.maxPsi, Math.round(cuftNeeded * psiPerCuFt + 500));
      }

      function degToCompass(deg) {        const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
        return dirs[Math.round(((deg % 360) / 45)) % 8];
      }

      function formatTime(sec) {
        const s = Math.max(0, Math.floor(sec));
        return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      }

      // =========================================================================
      // =========================================================================
      function createProceduralTextures() {
        const sandCanvas = document.createElement('canvas');
        sandCanvas.width = 512; sandCanvas.height = 512;
        const sCtx = sandCanvas.getContext('2d');
        sCtx.fillStyle = '#978769';
        sCtx.fillRect(0, 0, 512, 512);

        for (let p = 0; p < 55; p++) {
          const px = Math.random() * 512;
          const py = Math.random() * 512;
          const rad = 28 + Math.random() * 75;
          const grad = sCtx.createRadialGradient(px, py, 2, px, py, rad);
          const darkPatch = Math.random() < 0.45;
          grad.addColorStop(0, darkPatch ? 'rgba(92, 82, 64, 0.24)' : 'rgba(182, 166, 134, 0.22)');
          grad.addColorStop(1, 'rgba(151, 135, 105, 0)');
          sCtx.fillStyle = grad;
          sCtx.beginPath();
          sCtx.arc(px, py, rad, 0, Math.PI * 2);
          sCtx.fill();
        }
        for (let i = 0; i < 6500; i++) {
          const gx = Math.random() * 512;
          const gy = Math.random() * 512;
          const r = Math.random();
          sCtx.fillStyle = r < 0.35 ? 'rgba(35,32,28,0.34)' : (r < 0.7 ? 'rgba(225,212,184,0.28)' : 'rgba(115,103,82,0.32)');
          sCtx.fillRect(gx, gy, 1.5, 1.5);
        }
        const sandTex = new THREE.CanvasTexture(sandCanvas);
        sandTex.wrapS = sandTex.wrapT = THREE.RepeatWrapping;
        sandTex.repeat.set(34, 34);

        const bumpCanvas = document.createElement('canvas');
        bumpCanvas.width = 256; bumpCanvas.height = 256;
        const bCtx = bumpCanvas.getContext('2d');
        bCtx.fillStyle = '#808080';
        bCtx.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 3200; i++) {
          const bx = Math.random() * 256;
          const by = Math.random() * 256;
          bCtx.fillStyle = Math.random() < 0.5 ? 'rgba(210,210,210,0.3)' : 'rgba(55,55,55,0.3)';
          bCtx.fillRect(bx, by, 2, 2);
        }
        const sandBump = new THREE.CanvasTexture(bumpCanvas);
        sandBump.wrapS = sandBump.wrapT = THREE.RepeatWrapping;
        sandBump.repeat.set(34, 34);

        const caustCanvas = document.createElement('canvas');
        caustCanvas.width = 256; caustCanvas.height = 256;
        const cCtx = caustCanvas.getContext('2d');
        cCtx.fillStyle = '#000000';
        cCtx.fillRect(0, 0, 256, 256);
        cCtx.strokeStyle = 'rgba(140, 230, 255, 0.42)';
        cCtx.lineWidth = 2.2;
        for (let i = 0; i < 38; i++) {
          const cx = Math.random() * 256;
          const cy = Math.random() * 256;
          const r = 14 + Math.random() * 34;
          cCtx.beginPath();
          cCtx.ellipse(cx, cy, r, r * 0.65, Math.random() * Math.PI, 0, Math.PI * 2);
          cCtx.stroke();
        }
        const causticsTex = new THREE.CanvasTexture(caustCanvas);
        causticsTex.wrapS = causticsTex.wrapT = THREE.RepeatWrapping;
        causticsTex.repeat.set(22, 22);

        const rockCanvas = document.createElement('canvas');
        rockCanvas.width = 256; rockCanvas.height = 256;
        const rCtx = rockCanvas.getContext('2d');
        // NC offshore hardbottom = "live rock": the limestone itself is rarely
        // visible. Nearly every surface is filmed over with encrusting life —
        // dark algae/bryozoan turf, hydroid mats, boring-sponge holes — so the
        // base reads dark charcoal-olive, with only sparse bright splotches
        // where orange/purple encrusting sponges, white hydroids or coralline
        // pink catch the light. No bright granite.
        rCtx.fillStyle = '#3d3a30';
        rCtx.fillRect(0, 0, 256, 256);
        // large soft tonal patches: olive algae turf vs brown bryozoan film
        for (let i = 0; i < 26; i++) {
          const rx = Math.random() * 256;
          const ry = Math.random() * 256;
          const rad = 14 + Math.random() * 34;
          const g = rCtx.createRadialGradient(rx, ry, 1, rx, ry, rad);
          const t = Math.random();
          if (t < 0.5) g.addColorStop(0, 'rgba(74, 76, 52, 0.5)');      // olive turf
          else if (t < 0.85) g.addColorStop(0, 'rgba(56, 46, 38, 0.5)');// brown film
          else g.addColorStop(0, 'rgba(28, 28, 26, 0.5)');               // shadowed pit fields
          g.addColorStop(1, 'rgba(0,0,0,0)');
          rCtx.fillStyle = g;
          rCtx.beginPath();
          rCtx.arc(rx, ry, rad, 0, Math.PI * 2);
          rCtx.fill();
        }
        // fine grain: dark grit, boring-sponge specks, rare pale shell chip
        for (let i = 0; i < 950; i++) {
          const rx = Math.random() * 256;
          const ry = Math.random() * 256;
          const rad = 1 + Math.random() * 3;
          const t = Math.random();
          rCtx.fillStyle = t < 0.55 ? 'rgba(24, 22, 18, 0.45)'          // grit / dark bores
            : t < 0.85 ? 'rgba(88, 86, 60, 0.28)'                       // olive-brown speckle
            : t < 0.95 ? 'rgba(150, 142, 118, 0.22)'                    // occasional pale chip
            : 'rgba(20, 18, 16, 0.6)';                                  // deep boring holes
          rCtx.beginPath();
          rCtx.arc(rx, ry, rad, 0, Math.PI * 2);
          rCtx.fill();
        }
        // sparse bright splotches: encrusting sponges, hydroids, coralline pink
        for (let i = 0; i < 22; i++) {
          const rx = Math.random() * 256;
          const ry = Math.random() * 256;
          const rad = 3 + Math.random() * 8;
          const t = Math.random();
          const g = rCtx.createRadialGradient(rx, ry, 0.5, rx, ry, rad);
          if (t < 0.34) { g.addColorStop(0, 'rgba(196, 118, 44, 0.62)'); }        // orange encrusting sponge
          else if (t < 0.55) { g.addColorStop(0, 'rgba(164, 88, 148, 0.55)'); }   // purple sponge
          else if (t < 0.72) { g.addColorStop(0, 'rgba(222, 210, 190, 0.5)'); }   // white/pale hydroid mat
          else if (t < 0.88) { g.addColorStop(0, 'rgba(120, 158, 96, 0.5)'); }    // green algae patch
          else { g.addColorStop(0, 'rgba(198, 130, 148, 0.5)'); }                 // coralline pink
          g.addColorStop(1, 'rgba(0,0,0,0)');
          rCtx.fillStyle = g;
          rCtx.beginPath();
          rCtx.arc(rx, ry, rad, 0, Math.PI * 2);
          rCtx.fill();
        }
        for (let i = 0; i < 60; i++) {
          const px = Math.random() * 256;
          const py = Math.random() * 256;
          rCtx.fillStyle = 'rgba(16, 14, 12, 0.55)';                  // dark solution/boring holes
          rCtx.beginPath();
          rCtx.ellipse(px, py, 1 + Math.random() * 3.2, 1 + Math.random() * 2.4, Math.random() * Math.PI, 0, Math.PI * 2);
          rCtx.fill();
        }
        const rockTex = new THREE.CanvasTexture(rockCanvas);
        rockTex.wrapS = rockTex.wrapT = THREE.RepeatWrapping;
        rockTex.repeat.set(3, 3);

        const coralCanvas = document.createElement('canvas');
        coralCanvas.width = 256; coralCanvas.height = 256;
        const coCtx = coralCanvas.getContext('2d');
        coCtx.fillStyle = '#b45309';
        coCtx.fillRect(0, 0, 256, 256);
        coCtx.strokeStyle = '#fde68a';
        coCtx.lineWidth = 3;
        for (let y = 8; y < 256; y += 14) {
          coCtx.beginPath();
          for (let x = 0; x <= 256; x += 8) {
            const wy = y + Math.sin(x * 0.14 + y * 0.3) * 4;
            if (x === 0) coCtx.moveTo(x, wy);
            else coCtx.lineTo(x, wy);
          }
          coCtx.stroke();
        }
        const coralTex = new THREE.CanvasTexture(coralCanvas);
        coralTex.wrapS = coralTex.wrapT = THREE.RepeatWrapping;
        coralTex.repeat.set(2, 2);

        const ropeCanvas = document.createElement('canvas');
        ropeCanvas.width = 64; ropeCanvas.height = 128;
        const rpCtx = ropeCanvas.getContext('2d');
        rpCtx.fillStyle = '#eab308';
        rpCtx.fillRect(0, 0, 64, 128);
        rpCtx.strokeStyle = '#a16207';
        rpCtx.lineWidth = 4;
        for (let y = -64; y < 192; y += 14) {
          rpCtx.beginPath(); rpCtx.moveTo(0, y); rpCtx.lineTo(64, y + 32); rpCtx.stroke();
          rpCtx.beginPath(); rpCtx.moveTo(64, y); rpCtx.lineTo(0, y + 32); rpCtx.stroke();
        }
        const ropeTex = new THREE.CanvasTexture(ropeCanvas);
        ropeTex.wrapS = ropeTex.wrapT = THREE.RepeatWrapping;
        ropeTex.repeat.set(1, 55);

        const toothCanvas = document.createElement('canvas');
        toothCanvas.width = 128; toothCanvas.height = 128;
        const tCtx = toothCanvas.getContext('2d');
        const tGrad = tCtx.createLinearGradient(0, 0, 128, 128);
        tGrad.addColorStop(0, '#181c22');
        tGrad.addColorStop(0.5, '#2b323c');
        tGrad.addColorStop(1, '#12151a');
        tCtx.fillStyle = tGrad;
        tCtx.fillRect(0, 0, 128, 128);
        tCtx.strokeStyle = 'rgba(203, 213, 225, 0.14)';
        tCtx.lineWidth = 1;
        for (let x = 4; x < 128; x += 5) {
          tCtx.beginPath(); tCtx.moveTo(x, 0); tCtx.lineTo(64, 128); tCtx.stroke();
        }
        const toothTex = new THREE.CanvasTexture(toothCanvas);

        const gravelCanvas = document.createElement('canvas');
        gravelCanvas.width = 256; gravelCanvas.height = 256;
        const gCtx = gravelCanvas.getContext('2d');
        gCtx.fillStyle = '#8f8266';
        gCtx.fillRect(0, 0, 256, 256);
        for (let p = 0; p < 950; p++) {
          const px = Math.random() * 256, py = Math.random() * 256;
          const pr = 1.5 + Math.random() * 4.5;
          const tone = Math.random();
          gCtx.fillStyle = tone < 0.35 ? 'rgba(58,53,43,0.5)' : (tone < 0.7 ? 'rgba(198,184,152,0.5)' : 'rgba(118,108,88,0.45)');
          gCtx.beginPath();
          gCtx.ellipse(px, py, pr, pr * 0.75, Math.random() * Math.PI, 0, Math.PI * 2);
          gCtx.fill();
        }
        gCtx.strokeStyle = 'rgba(228,220,198,0.55)';
        gCtx.lineWidth = 1.4;
        for (let s2 = 0; s2 < 70; s2++) {
          const sx = Math.random() * 256, sy = Math.random() * 256;
          const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 4.5;
          gCtx.beginPath();
          gCtx.arc(sx, sy, r, a, a + 1.2 + Math.random() * 1.4);
          gCtx.stroke();
        }
        const gravelTex = new THREE.CanvasTexture(gravelCanvas);
        gravelTex.wrapS = gravelTex.wrapT = THREE.RepeatWrapping;

        const sharkCanvas = document.createElement('canvas');
        sharkCanvas.width = 256; sharkCanvas.height = 128;
        const shCtx = sharkCanvas.getContext('2d');
        shCtx.fillStyle = '#a3937a';
        shCtx.fillRect(0, 0, 256, 128);
        for (let m = 0; m < 40; m++) {
          const mx = Math.random() * 256, my = Math.random() * 128, mr = 12 + Math.random() * 26;
          const mgr = shCtx.createRadialGradient(mx, my, 1, mx, my, mr);
          mgr.addColorStop(0, Math.random() < 0.5 ? 'rgba(140,124,98,0.3)' : 'rgba(188,172,142,0.28)');
          mgr.addColorStop(1, 'rgba(163,147,122,0)');
          shCtx.fillStyle = mgr;
          shCtx.beginPath(); shCtx.arc(mx, my, mr, 0, Math.PI * 2); shCtx.fill();
        }
        for (let sp = 0; sp < 110; sp++) {
          const sx2 = Math.random() * 256, sy2 = Math.random() * 96;
          const sr = 1.5 + Math.random() * 3.5;
          shCtx.fillStyle = `rgba(${94 + Math.floor(Math.random() * 26)}, ${52 + Math.floor(Math.random() * 16)}, ${36 + Math.floor(Math.random() * 10)}, ${0.4 + Math.random() * 0.3})`;
          shCtx.beginPath(); shCtx.ellipse(sx2, sy2, sr, sr * 0.8, Math.random() * Math.PI, 0, Math.PI * 2); shCtx.fill();
        }
        const sharkTex = new THREE.CanvasTexture(sharkCanvas);
        sharkTex.wrapS = sharkTex.wrapT = THREE.RepeatWrapping;

        const lobCanvas = document.createElement('canvas');
        lobCanvas.width = 128; lobCanvas.height = 128;
        const lbCtx = lobCanvas.getContext('2d');
        lbCtx.fillStyle = '#7e3820';
        lbCtx.fillRect(0, 0, 128, 128);
        for (let l2 = 0; l2 < 130; l2++) {
          const lx = Math.random() * 128, ly = Math.random() * 128;
          lbCtx.fillStyle = `rgba(238, 214, 140, ${0.35 + Math.random() * 0.4})`;
          lbCtx.beginPath(); lbCtx.ellipse(lx, ly, 1.2 + Math.random() * 2.6, 1 + Math.random() * 1.8, Math.random() * Math.PI, 0, Math.PI * 2); lbCtx.fill();
        }
        for (let d2 = 0; d2 < 60; d2++) {
          const dx2 = Math.random() * 128, dy2 = Math.random() * 128;
          lbCtx.fillStyle = 'rgba(46, 22, 14, 0.5)';
          lbCtx.beginPath(); lbCtx.ellipse(dx2, dy2, 2 + Math.random() * 4, 1.5 + Math.random() * 2.5, Math.random() * Math.PI, 0, Math.PI * 2); lbCtx.fill();
        }
        const lobsterTex = new THREE.CanvasTexture(lobCanvas);
        lobsterTex.wrapS = lobsterTex.wrapT = THREE.RepeatWrapping;

        const finCanvas = document.createElement('canvas');
        finCanvas.width = 128; finCanvas.height = 128;
        const fnCtx = finCanvas.getContext('2d');
        const finGrad = fnCtx.createLinearGradient(0, 0, 128, 0);
        finGrad.addColorStop(0, '#93825f');   // root
        finGrad.addColorStop(0.55, '#8d7d5c');
        finGrad.addColorStop(0.85, '#7d6e50'); // trailing edge
        finGrad.addColorStop(1, '#6a5c42');
        fnCtx.fillStyle = finGrad;
        fnCtx.fillRect(0, 0, 128, 128);
        for (let fr = 2; fr < 128; fr += 3) {
          fnCtx.strokeStyle = `rgba(52, 44, 34, ${0.14 + Math.random() * 0.12})`;
          fnCtx.lineWidth = 1;
          fnCtx.beginPath();
          fnCtx.moveTo(fr, 0);
          fnCtx.lineTo(fr + (Math.random() - 0.5) * 2, 128);
          fnCtx.stroke();
        }
        const edgeGrad = fnCtx.createLinearGradient(128, 0, 96, 0);
        edgeGrad.addColorStop(0, 'rgba(38, 32, 24, 0.55)');
        edgeGrad.addColorStop(1, 'rgba(38, 32, 24, 0)');
        fnCtx.fillStyle = edgeGrad;
        fnCtx.fillRect(96, 0, 32, 128);
        const finTex = new THREE.CanvasTexture(finCanvas);
        finTex.wrapS = finTex.wrapT = THREE.RepeatWrapping;

        return { sandTex, sandBump, causticsTex, rockTex, coralTex, ropeTex, toothTex, gravelTex, sharkTex, lobsterTex, finTex };
      }

      // =========================================================================
      // =========================================================================
      class DiveAudio {
        constructor() {
          this.ctx = null;
          this.masterGain = null;
          this.ambientGain = null;
          this.ambientFilter = null;
          this.dpvGain = null;
          this.dpvOsc = null;
          this.earOsc = null;
          this.earGain = null;
          this.earLevel = 0;
          this.noiseBuffer = null;
          this.breathTimer = 1.1;
          this.isInhaling = true;
          this.lastBeepTime = 0;
          this.active = false;
        }

        init() {
          if (this.ctx) {
            if (this.ctx.state === 'suspended') this.ctx.resume();
            this.active = true;
            return;
          }
          try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();
            if (this.ctx.state === 'suspended' && this.ctx.resume) this.ctx.resume();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = 0.55;
            this.masterGain.connect(this.ctx.destination);

            const sampleRate = this.ctx.sampleRate;
            const length = sampleRate * 3;
            this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
            const data = this.noiseBuffer.getChannelData(0);
            for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

            const ambSrc = this.ctx.createBufferSource();
            ambSrc.buffer = this.noiseBuffer;
            ambSrc.loop = true;

            this.ambientFilter = this.ctx.createBiquadFilter();
            this.ambientFilter.type = 'lowpass';
            this.ambientFilter.frequency.value = 125;

            this.ambientGain = this.ctx.createGain();
            this.ambientGain.gain.value = 0.11;

            ambSrc.connect(this.ambientFilter);
            this.ambientFilter.connect(this.ambientGain);
            this.ambientGain.connect(this.masterGain);
            ambSrc.start();

            this.dpvOsc = this.ctx.createOscillator();
            this.dpvOsc.type = 'sawtooth';
            this.dpvOsc.frequency.value = 92;
            const dpvFilter = this.ctx.createBiquadFilter();
            dpvFilter.type = 'lowpass';
            dpvFilter.frequency.value = 210;
            this.dpvGain = this.ctx.createGain();
            this.dpvGain.gain.value = 0.0;
            this.dpvOsc.connect(dpvFilter);
            dpvFilter.connect(this.dpvGain);
            this.dpvGain.connect(this.masterGain);
            this.dpvOsc.start();

            // One reusable sine tone for ear pressure; silent until overdue.
            this.earOsc = this.ctx.createOscillator();
            this.earOsc.type = 'sine';
            this.earOsc.frequency.value = 2100;
            this.earGain = this.ctx.createGain();
            this.earGain.gain.value = 0;
            this.earOsc.connect(this.earGain);
            this.earGain.connect(this.masterGain);
            this.earOsc.start();

            this.active = true;
          } catch (err) {
            console.warn('Web Audio unavailable:', err);
          }
        }

        setMuted(muted) {
          if (!this.masterGain || !this.ctx) return;
          this.masterGain.gain.setTargetAtTime(muted ? 0.0 : 0.55, this.ctx.currentTime, 0.08);
        }

        setEarPressure(active, pain = 0, seconds = 0) {
          if (!this.ctx || !this.earOsc || !this.earGain) return;
          // Escalate pitch and level gradually; keep a firm ceiling beneath alarms.
          const intensity = active ? Math.min(1, 0.15 + Math.max(0, pain) * 0.55 + Math.min(1, seconds / 18) * 0.3) : 0;
          const level = Math.round(intensity * 50) / 50;
          if (level === this.earLevel) return;
          this.earLevel = level;
          const now = this.ctx.currentTime;
          this.earOsc.frequency.setTargetAtTime(2100 + level * 900, now, 0.1);
          this.earGain.gain.setTargetAtTime(active ? 0.012 + level * 0.055 : 0, now, active ? 0.12 : 0.025);
        }

        update(dt, exertion, currentKnots, depth, dpvMode, onExhaleCallback, breathingMode) {
          if (!this.active || !this.ctx || this.ctx.state !== 'running') return;

          const targetFreq = 100 + currentKnots * 65 + Math.min(depth, 120) * 0.35;
          const targetVol = 0.08 + (currentKnots / 3.0) * 0.12;
          this.ambientFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.2);
          this.ambientGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.2);

          if (this.dpvGain && this.dpvOsc) {
            const targetDpvGain = dpvMode !== 0 ? 0.09 : 0.0;
            const targetDpvFreq = dpvMode === -1 ? 112 : 92;
            this.dpvOsc.frequency.setTargetAtTime(targetDpvFreq, this.ctx.currentTime, 0.08);
            this.dpvGain.gain.setTargetAtTime(targetDpvGain, this.ctx.currentTime, 0.08);
          }

          this.breathTimer -= dt;
          if (this.breathTimer <= 0) {
            const ccrLoop = breathingMode === 'ccr';
            const cycleScale = 1.0 - (exertion / 100) * 0.52;
            if (this.isInhaling) {
              const dur = (ccrLoop ? 1.75 : 1.45) * cycleScale;
              if (ccrLoop) this.playCcrBreath(true, dur, 0.045 + (exertion / 100) * 0.035);
              else this.playInhale(dur, 0.115 + (exertion / 100) * 0.09);
              this.breathTimer = dur + 0.35 * cycleScale;
              this.isInhaling = false;
            } else {
              const dur = (ccrLoop ? 1.85 : 1.65) * cycleScale;
              if (ccrLoop) {
                // A closed loop recirculates exhaled gas: no normal bubble burst.
                this.playCcrBreath(false, dur, 0.040 + (exertion / 100) * 0.030);
              } else {
                this.playExhaleBubbles(dur, 0.17 + (exertion / 100) * 0.10);
                if (onExhaleCallback) onExhaleCallback();
              }
              this.breathTimer = dur + 0.95 * cycleScale;
              this.isInhaling = true;
            }
          }
        }

        playInhale(duration, volume) {
          const now = this.ctx.currentTime;
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer;

          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(920, now);
          bp.frequency.linearRampToValueAtTime(1250, now + duration);
          bp.Q.value = 2.4;

          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(volume, now + duration * 0.25);
          gain.gain.linearRampToValueAtTime(volume * 0.65, now + duration * 0.8);
          gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

          src.connect(bp);
          bp.connect(gain);
          gain.connect(this.masterGain);
          src.start(now, Math.random() * 1.0, duration + 0.05);
        }

        playExhaleBubbles(duration, volume) {
          const now = this.ctx.currentTime;
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer;

          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(240, now);
          bp.Q.value = 1.6;

          const lp = this.ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(340, now);

          const lfo = this.ctx.createOscillator();
          const lfoGain = this.ctx.createGain();
          lfo.frequency.value = 10 + Math.random() * 4;
          lfoGain.gain.value = 75;
          lfo.connect(lfoGain);
          lfoGain.connect(bp.frequency);

          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(volume, now + 0.14);
          gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

          src.connect(bp);
          bp.connect(lp);
          lp.connect(gain);
          gain.connect(this.masterGain);

          lfo.start(now);
          src.start(now, Math.random() * 1.0, duration + 0.05);
          lfo.stop(now + duration + 0.05);

          const popCount = 5 + Math.floor(Math.random() * 3);
          for (let p = 0; p < popCount; p++) {
            const popOffset = 0.08 + (p / popCount) * (duration * 0.78) + Math.random() * 0.07;
            const osc = this.ctx.createOscillator();
            const pGain = this.ctx.createGain();
            osc.type = 'sine';
            const startF = 165 + Math.random() * 75;
            osc.frequency.setValueAtTime(startF, now + popOffset);
            osc.frequency.exponentialRampToValueAtTime(startF * 1.45, now + popOffset + 0.09);

            pGain.gain.setValueAtTime(0.001, now + popOffset);
            pGain.gain.linearRampToValueAtTime(volume * 0.5, now + popOffset + 0.018);
            pGain.gain.exponentialRampToValueAtTime(0.001, now + popOffset + 0.10);

            osc.connect(pGain);
            pGain.connect(this.masterGain);
            osc.start(now + popOffset);
            osc.stop(now + popOffset + 0.12);
          }
        }


        playCcrBreath(inhaling, duration, volume) {
          const now = this.ctx.currentTime;
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.Q.value = 3.2;
          bp.frequency.setValueAtTime(inhaling ? 480 : 360, now);
          bp.frequency.linearRampToValueAtTime(inhaling ? 680 : 290, now + duration);
          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(volume, now + duration * 0.28);
          gain.gain.linearRampToValueAtTime(volume * 0.55, now + duration * 0.78);
          gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
          src.connect(bp); bp.connect(gain); gain.connect(this.masterGain);
          src.start(now, Math.random() * 1.0, duration + 0.05);

          // Subtle mushroom-valve / solenoid mechanical tick, not bubble pops.
          const osc = this.ctx.createOscillator();
          const click = this.ctx.createGain();
          osc.type = 'square';
          osc.frequency.value = inhaling ? 720 : 540;
          click.gain.setValueAtTime(volume * 0.12, now);
          click.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
          osc.connect(click); click.connect(this.masterGain);
          osc.start(now); osc.stop(now + 0.04);
        }

        playCcrVent(duration = 0.22) {
          if (!this.active || !this.ctx || this.ctx.state !== 'running') return;
          const now = this.ctx.currentTime;
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const lp = this.ctx.createBiquadFilter();
          lp.type = 'lowpass'; lp.frequency.value = 900;
          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.045, now + 0.025);
          gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
          src.connect(lp); lp.connect(gain); gain.connect(this.masterGain);
          src.start(now, Math.random(), duration + 0.03);
        }

        playBcdSound(isInflate) {
          if (!this.active || !this.ctx || this.ctx.state !== 'running') return;
          const now = this.ctx.currentTime;
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const filt = this.ctx.createBiquadFilter();
          filt.type = isInflate ? 'bandpass' : 'lowpass';
          filt.frequency.value = isInflate ? 1450 : 480;
          const g = this.ctx.createGain();
          if (isInflate) {
            g.gain.setValueAtTime(0.06, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
            src.connect(filt); filt.connect(g); g.connect(this.masterGain);
            src.start(now, Math.random(), 0.18);
          } else {
            g.gain.setValueAtTime(0.17, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
            src.connect(filt); filt.connect(g); g.connect(this.masterGain);
            src.start(now, Math.random(), 0.3);
            const popCount = 7 + Math.floor(Math.random() * 4);
            for (let p = 0; p < popCount; p++) {
              const popOffset = 0.02 + (p / popCount) * 0.2 + Math.random() * 0.05;
              const osc = this.ctx.createOscillator();
              const pGain = this.ctx.createGain();
              osc.type = 'sine';
              const startF = 190 + Math.random() * 90;
              osc.frequency.setValueAtTime(startF, now + popOffset);
              osc.frequency.exponentialRampToValueAtTime(startF * 1.5, now + popOffset + 0.1);
              pGain.gain.setValueAtTime(0.001, now + popOffset);
              pGain.gain.linearRampToValueAtTime(0.085, now + popOffset + 0.02);
              pGain.gain.exponentialRampToValueAtTime(0.001, now + popOffset + 0.12);
              osc.connect(pGain);
              pGain.connect(this.masterGain);
              osc.start(now + popOffset);
              osc.stop(now + popOffset + 0.14);
            }
          }
        }

        playPerdixAlert(isCritical = false) {
          if (!this.active || !this.ctx || this.ctx.state !== 'running') return;
          const now = this.ctx.currentTime;
          const cooldown = isCritical ? 1.5 : 2.6;
          if (now - this.lastBeepTime < cooldown) return;
          this.lastBeepTime = now;

          const chirp = (offset) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(2048, now + offset);
            gain.gain.setValueAtTime(0.001, now + offset);
            gain.gain.linearRampToValueAtTime(isCritical ? 0.048 : 0.032, now + offset + 0.008);
            gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.065);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(now + offset);
            osc.stop(now + offset + 0.075);
          };

          chirp(0);
          if (isCritical) chirp(0.11);
        }

        playPickupChime() {
          if (!this.active || !this.ctx || this.ctx.state !== 'running') return;
          const now = this.ctx.currentTime;
          [523.25, 659.25, 880.0].forEach((n, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(n, now + idx * 0.065);
            gain.gain.setValueAtTime(0.001, now + idx * 0.065);
            gain.gain.linearRampToValueAtTime(0.11, now + idx * 0.065 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.32);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(now + idx * 0.065);
            osc.stop(now + idx * 0.065 + 0.35);
          });
        }

        playSafetyStopComplete() {
          if (!this.active || !this.ctx || this.ctx.state !== 'running') return;
          const now = this.ctx.currentTime;
          [880, 1174.66, 1567.98].forEach((n, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(n, now + idx * 0.11);
            gain.gain.setValueAtTime(0.001, now + idx * 0.11);
            gain.gain.linearRampToValueAtTime(0.11, now + idx * 0.11 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.36);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(now + idx * 0.11);
            osc.stop(now + idx * 0.11 + 0.38);
          });
        }
      }

      const audio = new DiveAudio();

      const SHARK_MODEL_TARGET_LEN = 5.6;   // world units, matches procedural shark scale
      const SHARK_MODEL_YAW = 0;            // if the shark swims backwards, set this to Math.PI
      let sharkTemplate = null;
      let baitTemplate = null;      // embedded bait fish GLB (static mesh; cloned per member)
      let yellowtailTemplate = null; // embedded yellowtail GLB (static mesh; cloned per member)
      let cudaTemplate = null;       // embedded barracuda GLB (static mesh; cloned per fish)
      let stingrayTemplate = null;    // embedded stingray GLB (static mesh; cloned per ray)

      const swimShaderRefs = [];
      function patchSwimMaterial(mat, opts) {
        if (!mat || mat.userData._swimFlex) return;
        mat.userData._swimFlex = true;
        mat.customProgramCacheKey = () => JSON.stringify(opts);
        const uSwimT = { value: 0 };
        const uSwimLen = { value: opts.len || 1 };
        const uSwimAmp = { value: opts.amp || 0.1 };
        mat.onBeforeCompile = (shader) => {
          shader.uniforms.uSwimT = uSwimT;
          shader.uniforms.uSwimLen = uSwimLen;
          shader.uniforms.uSwimAmp = uSwimAmp;
          const lat = opts.longX ? 'transformed.z' : 'transformed.x';
          const along = opts.longX ? 'transformed.x' : 'transformed.z';
          const anchor = opts.skinned ? '#include <skinning_vertex>' : '#include <begin_vertex>';
          const flex =
            'float swimAlong = ' + along + ';\n' +
            (opts.tailOnly
              ? 'float swimTail = clamp((-0.08 * uSwimLen - swimAlong) / (0.42 * uSwimLen), 0.0, 1.0);\n'
              : 'float swimTail = clamp((0.2 * uSwimLen - swimAlong) / (0.9 * uSwimLen), 0.0, 1.0);\n') +
            'swimTail = swimTail * swimTail;\n' +
            lat + ' += sin(uSwimT * ' + (opts.freq || 4.0).toFixed(2) + ' + (modelMatrix[3].x + modelMatrix[3].z) * 2.3) * uSwimAmp * swimTail;' +
            (opts.pectoral ? '\nfloat finMask = smoothstep(0.045 * uSwimLen, 0.085 * uSwimLen, abs(transformed.x)) * (1.0 - smoothstep(0.18 * uSwimLen, 0.32 * uSwimLen, abs(transformed.z - 0.03 * uSwimLen))) * (1.0 - smoothstep(0.02 * uSwimLen, 0.15 * uSwimLen, transformed.y));\ntransformed.y += sin(uSwimT * 5.0 + sign(transformed.x) * 0.6) * 0.022 * uSwimLen * finMask;\ntransformed.z += cos(uSwimT * 5.0) * 0.012 * uSwimLen * finMask;' : '');
          shader.vertexShader = 'uniform float uSwimT;\nuniform float uSwimLen;\nuniform float uSwimAmp;\n' + shader.vertexShader;
          shader.vertexShader = shader.vertexShader.replace(anchor, anchor + '\n' + flex);
          swimShaderRefs.push(shader);
        };
      }
      // BEGIN NEW WILDLIFE MODELS
      // Offline-prepared rest meshes face +Z; source rigs remain in models/.
      const wildlifeTemplates = new Map();
      const wildlifeClips = new Map();
      const wildlifeMixers = new WeakMap();
      const wildlifeSlots = new Map();
      let wildlifeLoading = false;
      function prepareLobsterMotion(root, visual) {
        const motion = { curl: { value: 0 }, tuck: { value: 0 } };
        root.userData.lobsterMotion = motion;
        visual.traverse(obj => {
          if (!obj.isMesh || !obj.geometry || !obj.geometry.getAttribute) return;
          const parts = obj.geometry.getAttribute('_lobster_part') || obj.geometry.getAttribute('_LOBSTER_PART');
          if (!parts) return;
          obj.geometry.setAttribute('lobsterPart', parts);
          const patch = original => {
            const mat = original.clone();
            mat.userData.sharedWildlife = false; // owned by this lobster; geometry remains shared
            mat.customProgramCacheKey = () => 'lobster-tail-flip-v1';
            mat.onBeforeCompile = shader => {
              shader.uniforms.uLobsterCurl = motion.curl;
              shader.uniforms.uLobsterTuck = motion.tuck;
              shader.vertexShader = 'attribute vec2 lobsterPart;\nuniform float uLobsterCurl;\nuniform float uLobsterTuck;\n' + shader.vertexShader;
              shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
                #include <begin_vertex>
                float lobsterAngle = uLobsterCurl * lobsterPart.x;
                float lobsterC = cos(lobsterAngle), lobsterS = sin(lobsterAngle);
                vec2 lobsterTail = transformed.yz - vec2(0.49, -0.025);
                transformed.yz = vec2(lobsterC * lobsterTail.x - lobsterS * lobsterTail.y,
                  lobsterS * lobsterTail.x + lobsterC * lobsterTail.y) + vec2(0.49, -0.025);
                float lobsterTuck = clamp(uLobsterTuck * lobsterPart.y, 0.0, 1.0);
                transformed.x *= 1.0 - lobsterTuck * 0.62;
                transformed.y += lobsterTuck * 0.12;
              `);
              shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `
                #include <beginnormal_vertex>
                float lobsterNormalAngle = uLobsterCurl * lobsterPart.x;
                float lobsterNC = cos(lobsterNormalAngle), lobsterNS = sin(lobsterNormalAngle);
                objectNormal.yz = vec2(lobsterNC * objectNormal.y - lobsterNS * objectNormal.z,
                  lobsterNS * objectNormal.y + lobsterNC * objectNormal.z);
                objectNormal.x /= 1.0 - clamp(uLobsterTuck * lobsterPart.y, 0.0, 1.0) * 0.62;
                objectNormal = normalize(objectNormal);
              `);
            };
            return mat;
          };
          obj.material = Array.isArray(obj.material) ? obj.material.map(patch) : patch(obj.material);
          obj.frustumCulled = false;
        });
      }
      function releaseWildlifeMixer(root) {
        const mixer = wildlifeMixers.get(root);
        if (!mixer) return;
        const visual = mixer.getRoot();
        mixer.stopAllAction();
        mixer.uncacheRoot(visual);
        visual.traverse(obj => { if (obj.isSkinnedMesh && obj.skeleton && obj.skeleton.dispose) obj.skeleton.dispose(); });
        wildlifeMixers.delete(root);
      }
      function disposeWildlifePart(root) {
        releaseWildlifeMixer(root);
        root.traverse(obj => {
          if (obj.geometry && !obj.geometry.userData.sharedWildlife) obj.geometry.dispose();
          const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
          materials.forEach(mat => { if (mat && !mat.userData.sharedWildlife) mat.dispose(); });
        });
      }
      function applyWildlifeVisual(root, id) {
        const template = wildlifeTemplates.get(id);
        if (!template) return;
        const clips = wildlifeClips.get(id) || [];
        if (clips.length && (!THREE.SkeletonUtils || !THREE.SkeletonUtils.clone || !THREE.AnimationMixer)) return;
        releaseWildlifeMixer(root);
        [...root.children].forEach(child => { root.remove(child); disposeWildlifePart(child); });
        const visual = clips.length ? THREE.SkeletonUtils.clone(template) : template.clone(true);
        root.add(visual);
        if (clips.length) {
          const mixer = new THREE.AnimationMixer(visual);
          mixer.clipAction(clips[0]).play();
          mixer.update(Math.random() * clips[0].duration);
          wildlifeMixers.set(root, mixer);
        }
        // Preserve the collectible root and all its legal-size/collection metadata.
        if (id === 'lobster') {
          prepareLobsterMotion(root, visual);
          root.userData.antL = root.userData.antR = root.userData.tailPivot = null;
          root.userData.legs = null;
          if (root.userData.berried) {
            const mat = new THREE.MeshStandardMaterial({ color: 0xff8c1a, roughness: 0.7 });
            for (let i = 0; i < 6; i++) {
              const egg = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), mat);
              egg.position.set(i % 2 ? 0.055 : -0.055, 0.08, -0.18 - i * 0.055);
              root.add(egg);
            }
          }
        }
      }
      function registerWildlife(root, id) {
        if (!wildlifeSlots.has(id)) wildlifeSlots.set(id, new Set());
        wildlifeSlots.get(id).add(root);
        applyWildlifeVisual(root, id);
        return root;
      }
      function loadNewWildlife() {
        if (wildlifeLoading || !window.MegModelAssets) return;
        wildlifeLoading = true;
        const lengths = { grouper: 4.0, hogfish: 2.0, 'great-white': 20, lobster: 2.1 };
        const jobs = Object.keys(lengths).filter(id => !wildlifeTemplates.has(id)).map(id => {
          return window.MegModelAssets.load(THREE, id, gltf => {
            const model = gltf.scene;
            model.traverse(obj => {
              if (!obj.isMesh) return;
              obj.geometry.userData.sharedWildlife = true;
              const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
              materials.forEach(mat => {
                mat.userData.sharedWildlife = true;
                if (id !== 'lobster' && id !== 'great-white') patchSwimMaterial(mat, {
                  len: lengths[id], amp: lengths[id] * (id === 'hogfish' ? 0.006 : 0.035),
                  freq: id === 'great-white' ? 2.0 : id === 'grouper' ? 2.4 : 1.4,
                  tailOnly: id === 'grouper' || id === 'hogfish', pectoral: id === 'hogfish'
                });
              });
              obj.frustumCulled = false; // vertex-flex bounds are conservative
            });
            wildlifeClips.set(id, gltf.animations || []);
            wildlifeTemplates.set(id, model);
            const slots = wildlifeSlots.get(id);
            if (slots) slots.forEach(root => applyWildlifeVisual(root, id));
          }, error => console.warn(id + ' model unavailable; keeping procedural wildlife:', error));
        });
        Promise.all(jobs).then(() => { wildlifeLoading = false; });
      }
      function createImportedFish(id) {
        const root = new THREE.Group();
        const white = id === 'great-white';
        const length = white ? 20 : id === 'grouper' ? 4.0 : 2.0;
        const mat = new THREE.MeshStandardMaterial({ color: white ? 0x8097a0 : id === 'grouper' ? 0x7c8170 : 0xb98670, roughness: 0.65 });
        const body = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat);
        body.scale.set(length * 0.13, length * 0.16, length * 0.5);
        root.add(body);
        return registerWildlife(root, id);
      }
      // END NEW WILDLIFE MODELS

      (function loadSharkModel() {
        try {
          if (!window.MegModelAssets || typeof THREE.GLTFLoader === 'undefined') return;
          window.MegModelAssets.load(THREE, 'shark', (gltf) => {
            try {
              const model = gltf.scene;
              model.traverse((o) => {
                if (o.isMesh || o.isSkinnedMesh) {
                  o.frustumCulled = false; // skinned bounds can be wrong; never cull
                  if (o.material) { o.castShadow = false; o.receiveShadow = false; }
                }
              });
              const box = new THREE.Box3().setFromObject(model);
              const size = box.getSize(new THREE.Vector3());
              const len = Math.max(size.x, size.y, size.z);
              model.scale.setScalar(SHARK_MODEL_TARGET_LEN / len);
              if (size.x > size.z) model.rotation.y = Math.PI / 2; // align long axis to Z
              const box2 = new THREE.Box3().setFromObject(model);
              model.position.sub(box2.getCenter(new THREE.Vector3()));
              if (SHARK_MODEL_YAW) model.rotation.y += SHARK_MODEL_YAW;
              sharkTemplate = model;
              model.traverse((o) => {
                if ((o.isMesh || o.isSkinnedMesh) && o.material) {
                  patchSwimMaterial(o.material, {
                    len, longX: size.x > size.z, amp: len * 0.05, freq: 2.3, skinned: o.isSkinnedMesh
                  });
                }
              });
              console.log('Sand tiger model loaded (' + len.toFixed(2) + 'u source length).');
            } catch (e) { console.warn('Shark model setup failed:', e); }
          }, (err) => console.warn('GLB parse error:', err));
        } catch (e) { console.warn('Shark model load failed:', e); }
      })();

      const BAIT_MODEL_TARGET_LEN = 0.5;   // world units, matches the old cone fish scale
      const BAIT_MODEL_YAW = 0;            // if bait fish swim backwards, set to Math.PI
      (function loadBaitModel() {
        try {
          if (!window.MegModelAssets || typeof THREE.GLTFLoader === 'undefined') return;
          window.MegModelAssets.load(THREE, 'bait', (gltf) => {
            try {
              let geo = null, mat = null;
              gltf.scene.traverse((o) => {
                if (o.isMesh && o.geometry && !geo) { geo = o.geometry; mat = o.material; }
              });
              if (!geo) { console.warn('Bait GLB has no mesh; keeping procedural fish.'); return; }
              const baked = new THREE.Group();
              const fishMesh = new THREE.Mesh(geo, mat);
              fishMesh.frustumCulled = false;
              baked.add(fishMesh);
              const box = new THREE.Box3().setFromObject(baked);
              const size = box.getSize(new THREE.Vector3());
              const len = Math.max(size.x, size.y, size.z);
              baked.scale.setScalar(BAIT_MODEL_TARGET_LEN / len);
              if (size.x > size.z) baked.rotation.y = Math.PI / 2; // align long axis to Z
              const box2 = new THREE.Box3().setFromObject(baked);
              baked.position.sub(box2.getCenter(new THREE.Vector3()));
              if (BAIT_MODEL_YAW) baked.rotation.y += BAIT_MODEL_YAW;
              baitTemplate = baked;
              patchSwimMaterial(mat, { len, longX: size.x > size.z, amp: len * 0.10, freq: 6.5 });
              console.log('Bait fish model loaded (' + len.toFixed(2) + 'u source length).');
            } catch (e) { console.warn('Bait model setup failed:', e); }
          }, (err) => console.warn('Bait GLB parse error:', err));
        } catch (e) { console.warn('Bait model load failed:', e); }
      })();

      const YELLOW_MODEL_TARGET_LEN = 1.2;   // world units, matches the old sphere-body school fish
      const YELLOW_MODEL_YAW = 0;            // GLB nose is at +z after the long-axis bake; matches lookAt (v197 flip reverted)
      (function loadYellowtailModel() {
        try {
          if (!window.MegModelAssets || typeof THREE.GLTFLoader === 'undefined') return;
          window.MegModelAssets.load(THREE, 'yellowtail', (gltf) => {
            try {
              let geo = null, mat = null;
              gltf.scene.traverse((o) => {
                if (o.isMesh && o.geometry && !geo) { geo = o.geometry; mat = o.material; }
              });
              if (!geo) { console.warn('Yellowtail GLB has no mesh; keeping procedural fish.'); return; }
              const baked = new THREE.Group();
              const fishMesh = new THREE.Mesh(geo, mat);
              fishMesh.frustumCulled = false;
              baked.add(fishMesh);
              const box = new THREE.Box3().setFromObject(baked);
              const size = box.getSize(new THREE.Vector3());
              const len = Math.max(size.x, size.y, size.z);
              baked.scale.setScalar(YELLOW_MODEL_TARGET_LEN / len);
              if (size.x > size.z) baked.rotation.y = Math.PI / 2; // align long axis to Z
              const box2 = new THREE.Box3().setFromObject(baked);
              baked.position.sub(box2.getCenter(new THREE.Vector3()));
              if (YELLOW_MODEL_YAW) baked.rotation.y += YELLOW_MODEL_YAW;
              yellowtailTemplate = baked;
              patchSwimMaterial(mat, { len, longX: size.x > size.z, amp: len * 0.11, freq: 4.5 });
              console.log('Yellowtail model loaded (' + len.toFixed(2) + 'u source length).');
            } catch (e) { console.warn('Yellowtail model setup failed:', e); }
          }, (err) => console.warn('Yellowtail GLB parse error:', err));
        } catch (e) { console.warn('Yellowtail model load failed:', e); }
      })();

      const CUDA_MODEL_TARGET_LEN = 5.5;   // world units, matches the procedural barracuda scale
      const CUDA_MODEL_YAW = 0;            // if barracudas swim backwards, set to Math.PI
      (function loadCudaModel() {
        try {
          if (!window.MegModelAssets || typeof THREE.GLTFLoader === 'undefined') return;
          window.MegModelAssets.load(THREE, 'barracuda', (gltf) => {
            try {
              let geo = null, mat = null;
              gltf.scene.traverse((o) => {
                if (o.isMesh && o.geometry && !geo) { geo = o.geometry; mat = o.material; }
              });
              if (!geo) { console.warn('Barracuda GLB has no mesh; keeping procedural cuda.'); return; }
              const baked = new THREE.Group();
              const fishMesh = new THREE.Mesh(geo, mat);
              fishMesh.frustumCulled = false;
              baked.add(fishMesh);
              const box = new THREE.Box3().setFromObject(baked);
              const size = box.getSize(new THREE.Vector3());
              const len = Math.max(size.x, size.y, size.z);
              baked.scale.setScalar(CUDA_MODEL_TARGET_LEN / len);
              if (size.x > size.z) baked.rotation.y = Math.PI / 2; // align long axis to Z
              const box2 = new THREE.Box3().setFromObject(baked);
              baked.position.sub(box2.getCenter(new THREE.Vector3()));
              if (CUDA_MODEL_YAW) baked.rotation.y += CUDA_MODEL_YAW;
              cudaTemplate = baked;
              patchSwimMaterial(mat, { len, longX: size.x > size.z, amp: len * 0.05, freq: 3.2 });
              console.log('Barracuda model loaded (' + len.toFixed(2) + 'u source length).');
            } catch (e) { console.warn('Barracuda model setup failed:', e); }
          }, (err) => console.warn('Barracuda GLB parse error:', err));
        } catch (e) { console.warn('Barracuda model load failed:', e); }
      })();

      const STINGRAY_MODEL_TARGET_SPAN = 5.5; // ft fin-tip-to-fin-tip wingspan: a big adult female
      const STINGRAY_MODEL_YAW = 0;           // if the ray swims backwards, set to Math.PI
      (function loadStingrayModel() {
        try {
          if (!window.MegModelAssets || typeof THREE.GLTFLoader === 'undefined') return;
          window.MegModelAssets.load(THREE, 'stingray', (gltf) => {
            try {
              let geo = null, mat = null;
              gltf.scene.traverse((o) => {
                if (o.isMesh && o.geometry && !geo) { geo = o.geometry; mat = o.material; }
              });
              if (!geo) { console.warn('Stingray GLB has no mesh; keeping procedural ray.'); return; }
              const baked = new THREE.Group();
              const rayMesh = new THREE.Mesh(geo, mat);
              rayMesh.frustumCulled = false;
              baked.add(rayMesh);
              const box = new THREE.Box3().setFromObject(baked);
              const size = box.getSize(new THREE.Vector3());
              // This model's wings lie on X; the Z axis runs longer only because
              // of the whip tail. Scaling by the longest axis shrank the disc by
              // ~40% and the yaw swap made the ray glide sideways, so scale by
              // the wing span and keep the nose-tail axis on travel (Z).
              baked.scale.setScalar(STINGRAY_MODEL_TARGET_SPAN / size.x);
              const box2 = new THREE.Box3().setFromObject(baked);
              baked.position.sub(box2.getCenter(new THREE.Vector3()));
              if (STINGRAY_MODEL_YAW) baked.rotation.y += STINGRAY_MODEL_YAW;
              stingrayTemplate = baked;
              console.log('Stingray model loaded (' + size.x.toFixed(2) + 'u source span).');
            } catch (e) { console.warn('Stingray model setup failed:', e); }
          }, (err) => console.warn('Stingray GLB parse error:', err));
        } catch (e) { console.warn('Stingray model load failed:', e); }
      })();

      // =========================================================================
      // =========================================================================
      // BEGIN EAR PRESSURE MODULE — simulator tuning, not a physiological model.
      const EarPressure = Object.freeze({
        create: () => ({ clearedDepth: 0, previousDepth: 0, descentFpm: 0,
          strain: 0, pain: 0, warningSeconds: 0, due: false, ascending: false, nearBottom: false }),
        update(state, depth, dt, bottomDepth = Infinity) {
          state.descentFpm = dt > 0 ? (depth - state.previousDepth) * 60 / dt : 0;
          state.previousDepth = depth;
          if (depth < 1) { Object.assign(state, this.create()); state.previousDepth = depth; return; }
          if (state.descentFpm < -1) state.ascending = true;
          else if (state.descentFpm > 1) state.ascending = false;
          state.nearBottom = bottomDepth - depth <= 20;
          // No clearing is required during ascent or while working near the bottom.
          state.clearedDepth = Math.min(state.clearedDepth, depth);
          if (state.nearBottom) state.clearedDepth = depth;
          const interval = depth - state.clearedDepth;
          state.due = !state.ascending && !state.nearBottom && interval >= 30 - 1e-6;
          state.warningSeconds = state.due ? Math.min(60, state.warningSeconds + dt) : 0;
          state.strain = state.due ? Math.max(0, interval - 30) : 0;
          const target = state.due ? Math.min(1, 0.2 + state.strain / 15) : 0;
          state.pain = state.due
            ? state.pain + (target - state.pain) * Math.min(1, dt * 3)
            : 0;
        },
        equalize(state, depth) {
          if (!state.due || state.ascending || state.nearBottom) return 'not-needed';
          if (state.descentFpm > 60) return 'fast';
          state.clearedDepth = depth;
          state.strain = 0;
          state.pain = 0;
          state.warningSeconds = 0;
          state.due = false;
          return 'cleared';
        }
      });
      // END EAR PRESSURE MODULE

      const game = {
        phase: 'splash',
        difficulty: (typeof localStorage !== 'undefined' && ['beginner','intermediate','advanced'].includes(localStorage.getItem('megledge-difficulty'))) ? localStorage.getItem('megledge-difficulty') : 'intermediate',
        surfaceTempF: 72, bottomTempF: 62,
        suit: SUITS[2],
        suitManual: false,
        wx: { icon: '☀️', sun: 'SUNNY', swellFt: 2, swellSec: 6, airTempF: 78, desc: 'Calm seas — easy giant stride & ladder exit.' },
        thermal: 0,
        thermalWarned: 0,
        leadWeightLbs: 12,
        bottomDepth: 98,
        currentKnots: 0.6,
        currentDirDeg: 45,
        currentVec: new THREE.Vector3(0.707, 0, -0.707),
        visProfile: VIS_PROFILES[1],
        visWin: { phase: 'murk', t: 0, dur: 40, boost: 0, peakFt: 0 },
        site: DIVE_SITES[0],

        selectedTank: TANKS[1],
        selectedOcTank: TANKS[1],
        selectedCcrTank: CCR_TANKS[1],
        selectedBailout: BAILOUT_TANKS[2],
        selectedMix: GAS_MIXES[2],
        hasPony: true,
        hasDpv: true,
        hasO2Rig: false,

        ascPresetIdx: 1,
        hudScaleIdx: 0,
        // Build tag shown on the About page (bumped every release)
        buildTag: 'v208-dark-flag-buttons · fb23bec',

        hudPrefs: {
          sizeIdx: 0,
          pos: 'bottom-center',
          show: { statusRow: true, compass: true, depth: true, ndl: true, gas: true, stats: true, bcd: true, ctrlLegend: true }
        },

        psi: 3442,
        ponyPsi: 3000,
        usingPony: false,
        ponyUsed: false,
        breathingO2: false,   // breathing from the 10-ft pure O2 deco line
        dpvBattery: 100,
        maxDepth: 0,
        diveTimeSec: 0,
        realTimeSec: 0,

        exertion: 10,
        sacRate: 0.55,
        bloodO2: 99,
        co2Buildup: 0,
        nitrogenLoad: 0,
        residualNitrogenLoad: 0,
        diveNumber: 1,
        recommendedSiMin: 60,
        selectedSiMin: 60,
        o2Toxicity: 0,
        narcosis: 0,
        impairment: 0,
        co2Blackout: 0,
        dcsHit: false,
        dcsSeverity: 0,
        dcsRolled: false,
        turnPsi: 1500,
        turnBlown: false,
        bcdGasVol: 0.45,
        bcdSurfaceMoles: 0.52,
        netBuoyancyLbs: 0,

        depthHistory: [],
        ascentRateFpm: 0,
        ears: EarPressure.create(),
        fastAscentViolations: 0,
        ndlViolated: false,
        ppo2Violated: false,

        safetyStopArmed: false,
        safetyStopActive: false,
        safetyStopDone: false,
        safetyStopRemaining: 180,

        holdingLine: false,
        holdingRock: null,
        nearLine: false,
        aimingAtLine: false,
        nearbyRock: null,
        aimingAtRock: false,
        shelteredBehindRock: false,
        boardedAtLadder: false,
        lightOn: true,
        lightMode: 2,

        teethTotal: 12,
        collectedTeeth: [],
        lobsterBag: [],
        soundOn: (typeof localStorage !== 'undefined' && localStorage.getItem('megledge-sound') === 'off') ? false : true,
        targetedTooth: null,
        incidentCause: null,
        hasShipwreck: false,
        ccrActive: false,
        ccr: {
          setpointIdx: 0, setpoint: 0.7, ppo2: 0.7, displayPpo2: 0.7, cells: [0.7, 0.7, 0.7],
          o2CuFt: 13, o2Psi: 3000, scrubberMin: 120, scrubberMax: 120,
          prevAta: 1, alarm: '', critical: false, fault: null, faultCell: -1,
          ventTimer: 0, bailout: false,
          preflight: { cells: false, loop: false, sorb: false, bailout: false }
        }
      };
      let CCR = null;

      const player = {
        pos: new THREE.Vector3(0, -6.5, 4),
        vel: new THREE.Vector3(),
        camY: -6.5,
        bobAmt: 0,
        yaw: 0,
        pitch: -0.3,
        keys: {}
      };

      try {
        const savedHud = JSON.parse(localStorage.getItem('megHudPrefs') || 'null');
        if (savedHud && typeof savedHud === 'object' && savedHud.show) {
          if ([0, 1, 2].includes(savedHud.sizeIdx)) game.hudPrefs.sizeIdx = savedHud.sizeIdx;
          if (typeof savedHud.pos === 'string') game.hudPrefs.pos = savedHud.pos;
          Object.keys(game.hudPrefs.show).forEach((k) => {
            if (typeof savedHud.show[k] === 'boolean') game.hudPrefs.show[k] = savedHud.show[k];
          });
        }
      } catch (e) { /* localStorage unavailable */ }

      // =========================================================================
      // =========================================================================
      const canvas = document.getElementById('game-canvas');
      const IS_TOUCH_DEVICE = ('ontouchstart' in window || navigator.maxTouchPoints > 0);
      if (IS_TOUCH_DEVICE) document.body.classList.add('is-touch');
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_TOUCH_DEVICE ? 1.5 : 2));
      renderer.setSize(window.innerWidth, window.innerHeight);

      const textures = createProceduralTextures();

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0b4c6b);
      scene.fog = new THREE.FogExp2(0x0b4c6b, 0.025);

      const camera = new THREE.PerspectiveCamera(IS_TOUCH_DEVICE ? 60 : 72, window.innerWidth / window.innerHeight, 0.2, 340);
      camera.rotation.order = 'YXZ';
      scene.add(camera);

      const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x091a2a, 0.95);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(0xcffafe, 1.15);
      sunLight.position.set(40, 120, 30);
      scene.add(sunLight);

      // Flood-style primary light: ~30 deg cone (was 23) so the lit patch on
      // the sand is wide enough to search around a find without sweeping constantly.
      const diveLight = new THREE.SpotLight(0xe0f7ff, 4.4, 130, 0.52, 0.50, 1.0);
      diveLight.position.set(0.32, -0.32, -0.2);
      const diveLightTarget = new THREE.Object3D();
      diveLightTarget.position.set(0, 0, -25);
      camera.add(diveLight);
      camera.add(diveLightTarget);
      diveLight.target = diveLightTarget;

      const dpvGroup = new THREE.Group();
      const dpvYellowMat = new THREE.MeshStandardMaterial({ color: 0xf5c518, roughness: 0.45, metalness: 0.1 });
      const dpvBlackMat = new THREE.MeshStandardMaterial({ color: 0x14181e, roughness: 0.42, metalness: 0.55 });
      const dpvBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.155, 0.155, 1.0, 16),
        dpvYellowMat
      );
      dpvBody.rotation.x = Math.PI / 2;
      dpvGroup.add(dpvBody);
      const dpvTail = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 10), dpvYellowMat);
      dpvTail.position.z = 0.5;
      dpvGroup.add(dpvTail);
      const dpvNose = new THREE.Mesh(
        new THREE.SphereGeometry(0.155, 14, 10),
        dpvYellowMat
      );
      dpvNose.scale.set(1, 1, 1.55);
      dpvNose.position.z = -0.5;
      dpvGroup.add(dpvNose);
      const dpvCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.162, 0.162, 0.1, 16),
        dpvBlackMat
      );
      dpvCollar.rotation.x = Math.PI / 2;
      dpvCollar.position.z = -0.18;
      dpvGroup.add(dpvCollar);
      const dpvShroud = new THREE.Mesh(
        new THREE.CylinderGeometry(0.23, 0.21, 0.3, 16, 1, true),
        new THREE.MeshStandardMaterial({ color: 0x232a33, roughness: 0.5, metalness: 0.35, side: THREE.DoubleSide })
      );
      dpvShroud.rotation.x = Math.PI / 2;
      dpvShroud.position.z = 0.56;
      dpvGroup.add(dpvShroud);
      const dpvProp = new THREE.Mesh(
        new THREE.TorusGeometry(0.1, 0.02, 5, 9),
        new THREE.MeshStandardMaterial({ color: 0x8b95a3, roughness: 0.35, metalness: 0.7 })
      );
      dpvProp.position.z = 0.72;
      dpvGroup.add(dpvProp);
      const dpvLcdCanvas = document.createElement('canvas');
      dpvLcdCanvas.width = 256; dpvLcdCanvas.height = 128;
      const dpvLcdCtx = dpvLcdCanvas.getContext('2d');
      const dpvLcdTex = new THREE.CanvasTexture(dpvLcdCanvas);
      function drawDpvLcd(pct) {
        const c = dpvLcdCtx;
        c.fillStyle = '#0a0f0c';
        c.fillRect(0, 0, 256, 128);
        const fill = Math.max(0, Math.min(100, pct)) / 100;
        const blinkOff = pct <= 20 && (Math.floor(performance.now() / 400) % 2 === 1);
        const fillCol = pct <= 20 ? '#ff453a' : pct <= 40 ? '#ffb340' : '#30d158';
        const bx = 34, by = 36, bw = 156, bh = 56, r = 10;
        c.strokeStyle = '#3ddc84';
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(bx + r, by); c.arcTo(bx + bw, by, bx + bw, by + bh, r);
        c.arcTo(bx + bw, by + bh, bx, by + bh, r); c.arcTo(bx, by + bh, bx, by, r);
        c.arcTo(bx, by, bx + bw, by, r); c.closePath(); c.stroke();
        c.fillRect(bx + bw + 8, by + 16, 10, bh - 32);
        if (fill > 0 && !blinkOff) {
          c.fillStyle = fillCol;
          const iw = (bw - 12) * fill;
          const ih = bh - 12;
          c.fillRect(bx + 6, by + 6, iw, ih);
        }
        c.fillStyle = '#9be8b8';
        c.font = 'bold 30px monospace';
        c.textBaseline = 'middle';
        c.fillText('E', 8, by + bh / 2 + 1);
        c.fillText('F', 220, by + bh / 2 + 1);
        c.font = 'bold 22px monospace';
        c.fillStyle = blinkOff ? '#7a2018' : (pct <= 20 ? '#ff453a' : '#9be8b8');
        c.textAlign = 'center';
        c.fillText(`${Math.max(0, Math.round(pct))}%  ${pct <= 0 ? 'DEAD' : 'PWR'}`, 128, 110);
        c.textAlign = 'left';
        dpvLcdTex.needsUpdate = true;
      }
      drawDpvLcd(100);
      const dpvLcdScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.34, 0.17),
        new THREE.MeshBasicMaterial({ map: dpvLcdTex })
      );
      const dpvLcdBezel = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.035, 0.21),
        new THREE.MeshStandardMaterial({ color: 0x14181e, roughness: 0.4, metalness: 0.55 })
      );
      dpvLcdBezel.position.set(0, 0.155, 0.05);
      dpvGroup.add(dpvLcdBezel);
      dpvLcdScreen.position.set(0, 0.175, 0.05);
      dpvLcdScreen.rotation.x = -Math.PI / 2 + 0.32; // face the diver, tilted up from the hull
      dpvGroup.add(dpvLcdScreen);
      dpvGroup.scale.setScalar(0.85);
      dpvGroup.position.set(0.54, -0.6, -1.04);
      dpvGroup.rotation.z = -0.12;
      camera.add(dpvGroup);

      const canLightGroup = new THREE.Group();
      const canBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.052, 0.21, 12),
        new THREE.MeshStandardMaterial({ color: 0x0e1116, roughness: 0.5, metalness: 0.4 })
      );
      canBody.rotation.x = Math.PI / 2;
      canLightGroup.add(canBody);
      const canSleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.056, 0.056, 0.055, 12),
        new THREE.MeshStandardMaterial({ color: 0xf5c518, roughness: 0.5, metalness: 0.15 })
      );
      canSleeve.rotation.x = Math.PI / 2;
      canSleeve.position.z = -0.07;
      canLightGroup.add(canSleeve);
      const canHead = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.048, 0.075, 12),
        new THREE.MeshStandardMaterial({ color: 0x1a1f27, roughness: 0.4, metalness: 0.55 })
      );
      canHead.rotation.x = Math.PI / 2;
      canHead.position.z = -0.135;
      canLightGroup.add(canHead);
      const canLensMat = new THREE.MeshStandardMaterial({
        color: 0x101418,
        emissive: 0xcfeaff,
        emissiveIntensity: 0.05,
        roughness: 0.15
      });
      const canLens = new THREE.Mesh(new THREE.CircleGeometry(0.045, 12), canLensMat);
      canLens.position.z = -0.18;
      canLightGroup.add(canLens);
      const canGoodman = new THREE.Mesh(
        new THREE.TorusGeometry(0.07, 0.014, 6, 10),
        new THREE.MeshStandardMaterial({ color: 0x0b0d11, roughness: 0.75 })
      );
      canGoodman.rotation.y = Math.PI / 2;
      canGoodman.position.set(0, 0.02, 0.02);
      canLightGroup.add(canGoodman);
      const canBtnRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.024, 0.007, 6, 12),
        new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.55, metalness: 0.4 })
      );
      canBtnRing.rotation.x = Math.PI / 2;
      canBtnRing.position.set(0, 0.052, -0.06);
      canLightGroup.add(canBtnRing);
      const canBtnMat = new THREE.MeshStandardMaterial({
        color: 0x14171c, roughness: 0.8,
        emissive: 0x22c55e, emissiveIntensity: 0.06
      });
      const canButton = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.016, 10), canBtnMat);
      canButton.position.set(0, 0.055, -0.06);
      canLightGroup.add(canButton);
      let canBtnBlinkT = 0; // seconds of green blink remaining after a mode change
      canLightGroup.position.set(0.32, -0.34, -0.26);
      canLightGroup.scale.setScalar(0.62);
      camera.add(canLightGroup);

      const handRig = new THREE.Group();
      const gloveMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.18, 0.32),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })
      );
      handRig.add(gloveMesh);
      const binerMesh = new THREE.Mesh(
        new THREE.TorusGeometry(0.09, 0.022, 6, 12),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.8, roughness: 0.2 })
      );
      binerMesh.position.set(0, 0, -0.18);
      handRig.add(binerMesh);
      handRig.visible = false;
      scene.add(handRig);

      const grabHaloMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.65 })
      );
      grabHaloMesh.visible = false;
      scene.add(grabHaloMesh);

      let worldGroup = new THREE.Group();
      scene.add(worldGroup);

      let teethObjects = [];
      let kelpMeshes = [];
      let seagrassWind = [];
      let sharks = [];
      let barracudas = [];
      let lobsters = [];
      let reefResidents = [];
      let hidingFish = [];   // fish sheltering under ledge slabs / in solution holes
      let flounders = [];
      let seaTurtles = [];
      let eagleRays = [];

      let fishSchools = [];
      let baitSchools = [];
      let rockColliders = [];
      let overheadColliders = [];   // ledge-slab undersides: ceilings you can't swim through

      // Orbiting wildlife re-derive their position from a center + radius every
      // frame, so a per-frame push gets overwritten. Instead, move the ring:
      // keep every collider either fully inside the ring's hole or fully outside
      // the ring's path, so nothing on the orbit ever clips solid geometry.
      function keepOrbitOutsideColliders(orbit, bodyR) {
        if (!rockColliders || !rockColliders.length) return;
        for (let i = 0; i < rockColliders.length; i++) {
          const rc = rockColliders[i];
          const dx = orbit.centerX - rc.x;
          const dz = orbit.centerZ - rc.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.001) continue;
          const clear = rc.radius + bodyR;
          const orbR = orbit.radius || 0;
          if (Math.abs(d - orbR) >= clear) continue;      // ring already clears this collider
          if (orbR - clear > 1) {
            // Fit the collider inside the ring's hole: move center toward it
            const target = Math.max(0.001, orbR - clear);
            orbit.centerX = rc.x + (dx / d) * target;
            orbit.centerZ = rc.z + (dz / d) * target;
          } else {
            // Ring too small to swallow it: shove the whole ring outward
            const target = orbR + clear + 0.1;
            orbit.centerX = rc.x + (dx / d) * target;
            orbit.centerZ = rc.z + (dz / d) * target;
          }
        }
      }

      // Face along the ACTUAL frame-to-frame motion (post collision-push, post
      // orbit-shift). Facing a precomputed look target lets pushed or
      // reversed swimmers glide sideways or backwards for seconds at a time.
      function faceAlongMotion(obj, prevX, prevY, prevZ, dt, rate = 6.0) {
        const mx = obj.position.x - prevX;
        const mz = obj.position.z - prevZ;
        const mxz = Math.hypot(mx, mz);
        if (mxz * mxz < 0.000004) return;
        const my = obj.position.y - prevY;
        // Clamp the vertical share of the look target (~40° pitch max).
        // Near-vertical motion vectors make lookAt roll degenerately, which
        // is what made sharks swim on their side after a big position pop.
        const myc = THREE.MathUtils.clamp(my, -mxz * 0.85, mxz * 0.85);
        smoothFaceTowards(obj, obj.position.x + mx * 8, obj.position.y + myc * 8, obj.position.z + mz * 8, dt, rate);
      }

      /* =====================================================================
       * SWIM CORE (protected module) — every swimming creature moves through
       * these primitives. Nothing else in the game advances creature motion.
       *
       * Contract for the rest of the codebase:
       *   - Outside code may CALL SwimCore.* and set spawn-time userData
       *     (centerX/centerZ/radius/y/speed/angle), but must never mutate
       *     motion fields mid-dive or reimplement orbit logic elsewhere.
       *   - The module is frozen: no monkey-patching, no field injection.
       *
       * Natural-swimming behaviors inside:
       *   kickGlide  — fish don't hold one speed; every tail beat surges and
       *                every between-beat is a glide (speed +-20% sine).
       *   bank       — creatures roll INTO turns proportional to turn rate,
       *                the way real fish hold a banked arc through a circle.
       *   orbitCruise — the shared orbit path (sharks, barracudas): floor
       *                clearance, vertical swell, rock avoidance, diver spook,
       *                turn-limited facing, banking, kick-and-glide speed.
       * ===================================================================== */
      const SwimCore = (() => {
        function kickGlide(t, seed, freq = 1.7) {
          return 0.8 + 0.4 * (0.5 + 0.5 * Math.sin(t * freq + seed));
        }
        function bank(obj, angVel, maxRoll, dt, k = 3.0) {
          // ALL creatures swim UPRIGHT. Banked turns read as a roll on these
          // models, so bank() is now a no-op that actively holds roll at 0:
          // faceAlongMotion's quaternion slerp already converges on a level
          // orientation, so no rotateZ is applied. Signature kept so the
          // SwimCore contract and all callers stay untouched.
          return 0;
        }
        function orbitCruise(obj, dt, cfg) {
          const o = obj.userData;
          const kick = kickGlide(game.realTimeSec, o.angle || 0, cfg.beat || 1.6);
          const angVel = (o.speed || 0.2) * kick;
          o.angle += angVel * dt;
          const px = obj.position.x, py = obj.position.y, pz = obj.position.z;
          const nx = o.centerX + Math.cos(o.angle) * o.radius;
          const nz = o.centerZ + Math.sin(o.angle) * o.radius;
          let rawY = o.y + Math.sin(o.angle * 2) * cfg.sineAmp;
          const fy = getRenderedFloorY(nx, nz);
          if (rawY < fy + cfg.floorClear) rawY = fy + cfg.floorClear;
          const ny = easedY(o, rawY, dt);
          obj.position.set(nx, ny, nz);
          keepOrbitOutsideColliders(o, cfg.orbitClear);
          resolveWildlifeCollision(obj, cfg.bodyR, undefined, Math.min(1, dt * 6));
          const rep = diverRepel(obj.position.x, obj.position.z, obj.position.y, cfg.repelR);
          if (rep) {
            obj.position.x += rep.x;
            obj.position.z += rep.z;
            o.centerX += rep.x;
            o.centerZ += rep.z;
          }
          faceAlongMotion(obj, px, py, pz, dt, cfg.faceRate || 6.0);
          if (cfg.maxRoll) bank(obj, angVel * Math.sign(o.speed || 1), cfg.maxRoll, dt);
          return kick;
        }
        return Object.freeze({ kickGlide, bank, orbitCruise });
      })();

      // BEGIN LOBSTER ESCAPE
      const LobsterEscape = Object.freeze({
        duration: 1.25,
        pose(elapsed) {
          if (elapsed < 0 || elapsed >= this.duration) return { curl: 0, tuck: 0, lift: 0, speed: 0 };
          const preparation = Math.min(1, elapsed / 0.12);
          const settling = Math.max(0, Math.min(1, (elapsed - 0.96) / 0.29));
          const tuck = preparation * (1 - settling);
          const phase = Math.max(0, elapsed - 0.12) / 0.28;
          const cycle = phase - Math.floor(phase);
          const pulse = elapsed >= 0.12 && elapsed < 0.96 ? Math.sin(cycle * Math.PI) : 0;
          const kick = elapsed < 0.96 && cycle < 0.5 ? Math.sin(cycle * Math.PI * 2) * 5 : 0;
          return { curl: pulse > 0 ? -1.25 * pulse : 0, tuck, lift: tuck * 0.7,
            speed: elapsed < 0.12 ? 0 : (0.7 + kick) * (1 - settling) };
        }
      });
      // END LOBSTER ESCAPE
      const lobsterBackward = new THREE.Vector3();
      function updateLobster(lob, idx, dt) {
        const ud = lob.userData;
        if (ud.lobsterCollected) return;
        ud.startleCooldown = Math.max(0, (ud.startleCooldown || 0) - dt);
        const d = lob.position.distanceTo(player.pos);
        if (d < 4.6 && ud.escapeElapsed == null && ud.startleCooldown <= 0) {
          ud.escapeElapsed = 0;
          ud.startleCooldown = 7 + Math.random() * 5;
          const dx = player.pos.x - lob.position.x, dz = player.pos.z - lob.position.z;
          const distance = Math.hypot(dx, dz);
          lobsterBackward.set(0, 0, -1).applyQuaternion(lob.quaternion);
          ud.escapeFaceX = distance > 0.01 ? dx / distance : -lobsterBackward.x;
          ud.escapeFaceZ = distance > 0.01 ? dz / distance : -lobsterBackward.z;
        }
        let pose = { curl: 0, tuck: 0, lift: 0, speed: 0 };
        if (ud.escapeElapsed != null) {
          ud.escapeElapsed += dt;
          pose = LobsterEscape.pose(ud.escapeElapsed);
          // Intentional exception to fish-facing-motion: lobsters face the threat
          // and propel themselves along LOCAL -Z, so their tails lead the escape.
          smoothFaceTowards(lob, lob.position.x + ud.escapeFaceX, lob.position.y,
            lob.position.z + ud.escapeFaceZ, dt, 18);
          lobsterBackward.set(0, 0, -1).applyQuaternion(lob.quaternion);
          lobsterBackward.y = 0; lobsterBackward.normalize();
          lob.position.addScaledVector(lobsterBackward, pose.speed * dt);
          lob.position.y = LobsterPopulation.floorY(lob.position.x, lob.position.z, getRenderedFloorY) + pose.lift + (ud.tailPivot ? pose.tuck * 0.5 : 0);
          resolveWildlifeCollision(lob, 0.9, false, Math.min(1, dt * 8));
          if (ud.escapeElapsed >= LobsterEscape.duration) ud.escapeElapsed = null;
        }
        if (ud.lobsterMotion) {
          ud.lobsterMotion.curl.value = pose.curl;
          ud.lobsterMotion.tuck.value = pose.tuck;
        }
        const wave = Math.sin(game.realTimeSec * 3.2 + idx) * 0.16;
        if (ud.antL) ud.antL.rotation.z = 0.28 + wave * (1 - pose.tuck);
        if (ud.antR) ud.antR.rotation.z = -0.28 - wave * (1 - pose.tuck);
        if (ud.legs) ud.legs.forEach((leg, i) => {
          if (leg.userData.restZ === undefined) leg.userData.restZ = leg.rotation.z;
          leg.rotation.y = Math.sin(game.realTimeSec * 5.5 + i * 0.9) * 0.05 * (1 - pose.tuck);
          leg.rotation.z = leg.userData.restZ + Math.sign(leg.position.x) * pose.tuck * 1.15;
        });
        if (ud.tailPivot) ud.tailPivot.rotation.x = pose.curl || Math.sin(game.realTimeSec * 2.1 + idx) * 0.05;
      }

      // BEGIN LOBSTER POPULATION
      const LobsterPopulation = Object.freeze({
        plan(rocks, overheads, anchorX, anchorZ, random = Math.random) {
          const count = 3 + Math.min(2, Math.floor(random() * 3));
          const positions = [];
          const clear = (x, z) => {
            if (Math.hypot(x - anchorX, z - anchorZ) < 18) return false;
            if (positions.some(p => Math.hypot(p.x - x, p.z - z) < 8)) return false;
            if (rocks.some(r => Math.hypot(x - r.x, z - r.z) < r.radius + 1)) return false;
            return !overheads.some(r => Math.hypot(x - r.x, z - r.z) < Math.hypot(r.halfW, r.halfD) + 1.2);
          };
          const features = rocks.filter(r => !r.isCoral && Math.hypot(r.x - anchorX, r.z - anchorZ) < 85)
            .map(rock => ({ rock, order: random() })).sort((a, b) => a.order - b.order);
          for (const { rock } of features) {
            const phase = random() * Math.PI * 2;
            for (let i = 0; i < 12; i++) {
              const angle = phase + i * Math.PI / 6;
              const radius = rock.radius + 1.6;
              const x = rock.x + Math.cos(angle) * radius, z = rock.z + Math.sin(angle) * radius;
              if (clear(x, z)) { positions.push({ x, z }); break; }
            }
            if (positions.length === count) break;
          }
          // Deterministic open-floor fallback fills the quota even on sparse sites.
          const phase = random() * Math.PI * 2;
          for (let radius = 24; positions.length < count && radius <= 180; radius += 8) {
            for (let i = 0; i < 48 && positions.length < count; i++) {
              const angle = phase + i * Math.PI / 24;
              const x = anchorX + Math.cos(angle) * radius, z = anchorZ + Math.sin(angle) * radius;
              if (clear(x, z)) positions.push({ x, z });
            }
          }
          return positions;
        },
        floorY(x, z, height) {
          return Math.max(height(x, z), height(x - 0.7, z), height(x + 0.7, z),
            height(x, z - 0.7), height(x, z + 0.7)) + 0.08;
        }
      });
      // END LOBSTER POPULATION

      function spawnDiveLobsters(anchor) {
        lobsters.forEach(lob => { worldGroup.remove(lob); disposeWildlifePart(lob); });
        lobsters = [];
        wildlifeSlots.delete('lobster');
        const positions = LobsterPopulation.plan(rockColliders, overheadColliders, anchor.x, anchor.z);
        positions.forEach(position => {
          const lob = createSpinyLobster();
          lob.position.set(position.x, LobsterPopulation.floorY(position.x, position.z, getRenderedFloorY), position.z);
          lob.rotation.y = Math.random() * Math.PI * 2;
          lob.userData.startleCooldown = 0;
          worldGroup.add(lob);
          lobsters.push(lob);
        });
      }

      // BEGIN REEF TERRITORY
      const ReefTerritory = Object.freeze({
        create(species, homeX, homeZ, random = Math.random, cover = null) {
          const grouper = species === 'grouper';
          return { species, homeX, homeZ, targetX: homeX, targetZ: homeZ,
            range: grouper ? 3 : 8, speed: grouper ? 0.22 : 0.6,
            pause: random() * (grouper ? 15 : 6), seed: random() * Math.PI * 2,
            mode: grouper ? 'hover' : 'feed', alert: 0, curiosityWait: 10 + random() * 25,
            stillTime: 0, station: null, lift: 0, cover };
        },
        pathFree(position, x, z, free) {
          const steps = Math.max(1, Math.ceil(Math.hypot(x - position.x, z - position.z) / 0.5));
          for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            if (!free(position.x + (x - position.x) * t, position.z + (z - position.z) * t)) return false;
          }
          return true;
        },
        target(state, position, x, z, free) {
          if (!this.pathFree(position, x, z, free)) return false;
          state.targetX = x; state.targetZ = z;
          return true;
        },
        wander(state, position, free, random, minimum = 0.5) {
          // A deterministic angular sweep also finds exits after unlucky random picks.
          const phase = random() * Math.PI * 2;
          for (let i = 0; i < 24; i++) {
            const angle = phase + i * 2.399963;
            const radius = state.range * (0.45 + 0.55 * random());
            const x = state.homeX + Math.cos(angle) * radius;
            const z = state.homeZ + Math.sin(angle) * radius;
            if (Math.hypot(x - position.x, z - position.z) < minimum) continue;
            if (this.target(state, position, x, z, free)) return true;
          }
          return false;
        },
        seekCover(state, position, diver, free) {
          if (!state.cover) {
            const dx = position.x - diver.x, dz = position.z - diver.z;
            const d = Math.max(0.1, Math.hypot(dx, dz));
            return this.target(state, position, position.x + dx / d * 3, position.z + dz / d * 3, free);
          }
          const rock = state.cover;
          const desired = Math.atan2(rock.z - diver.z, rock.x - diver.x);
          const current = Math.atan2(position.z - rock.z, position.x - rock.x);
          const delta = Math.atan2(Math.sin(desired - current), Math.cos(desired - current));
          const angle = current + Math.max(-0.35, Math.min(0.35, delta));
          const radius = rock.radius + 2.4;
          // Short waypoints keep the solid feature between fish and diver, never
          // asking the collision solver to push a fish through the wreck.
          return this.target(state, position, rock.x + Math.cos(angle) * radius,
            rock.z + Math.sin(angle) * radius, free);
        },
        observe(state, position, dt) {
          if (!state.station) state.station = { x: position.x, y: position.y || 0, z: position.z };
          const moved = Math.hypot(position.x - state.station.x,
            (position.y || 0) - state.station.y, position.z - state.station.z);
          if (moved >= 0.5) {
            state.station = { x: position.x, y: position.y || 0, z: position.z };
            state.stillTime = 0;
          } else state.stillTime += dt;
        },
        step(state, position, dt, free = () => true, random = Math.random, diver = null) {
          const grouper = state.species === 'grouper';
          state.alert = Math.max(0, state.alert - dt);
          state.curiosityWait = Math.max(0, state.curiosityWait - dt);
          let speed = state.speed;
          if (diver) {
            const distance = Math.hypot(diver.x - position.x, diver.z - position.z,
              (diver.y || 0) - (position.y || 0));
            const closing = diver.closing || 0;
            if (grouper && (distance < 14 || (closing > 1.2 && distance < 20))) {
              state.mode = 'retreat'; state.alert = 6; state.pause = 0;
              this.seekCover(state, position, diver, free);
            } else if (grouper && state.alert > 0) {
              this.seekCover(state, position, diver, free); state.pause = 0;
            } else if (!grouper && (distance < 3 || (closing > 1.5 && distance < 7))) {
              if (state.mode !== 'avoid' || Math.hypot(state.targetX - position.x, state.targetZ - position.z) < 0.4) {
                const dx = position.x - diver.x, dz = position.z - diver.z;
                const d = Math.max(0.1, Math.hypot(dx, dz));
                this.target(state, position, position.x + dx / d * 4, position.z + dz / d * 4, free);
              }
              state.mode = 'avoid'; state.alert = 4; state.pause = 0; state.curiosityWait = 25;
            } else if (!grouper && state.alert === 0 && state.curiosityWait === 0 &&
                distance > 5 && distance < 10 && closing < 0.8 && random() < 1 - Math.exp(-dt * 0.06)) {
              const dx = position.x - diver.x, dz = position.z - diver.z;
              const d = Math.max(0.1, Math.hypot(dx, dz));
              const x = diver.x + dx / d * 4.5, z = diver.z + dz / d * 4.5;
              if (Math.hypot(x - state.homeX, z - state.homeZ) < state.range * 1.5 && this.target(state, position, x, z, free)) {
                state.mode = 'inspect'; state.pause = 0; state.curiosityWait = 35;
              }
            }
          }
          if (state.alert > 0) speed = grouper ? 1.8 : 1.5;
          else if (state.mode === 'retreat' || state.mode === 'avoid') {
            if (grouper) { state.homeX = position.x; state.homeZ = position.z; }
            state.mode = grouper ? 'hover' : 'feed'; state.pause = 2;
          }
          // Begin recovery at 150 real seconds, leaving 30 seconds before the
          // user's hard three-minute limit. Observe actual post-collision motion.
          if (state.stillTime >= 150) {
            state.mode = 'relocate'; state.pause = 0; speed = Math.max(speed, 0.35);
            if (Math.hypot(state.targetX - position.x, state.targetZ - position.z) < 1 || state.stillTime >= 155) {
              if (!this.wander(state, position, free, random, 1)) { state.lift = 1.2; return; }
            }
          }
          if (state.pause > 0) { state.pause = Math.max(0, state.pause - dt); return; }
          const dx = state.targetX - position.x, dz = state.targetZ - position.z;
          const distance = Math.hypot(dx, dz);
          if (distance < 0.12) {
            if (state.alert > 0) return;
            this.wander(state, position, free, random);
            state.mode = grouper ? 'hover' : 'feed';
            state.pause = grouper ? 8 + random() * 24 : 2 + random() * 5;
            return;
          }
          const step = Math.min(distance, speed * dt);
          const x = position.x + dx / distance * step, z = position.z + dz / distance * step;
          if (free(x, z)) { position.x = x; position.z = z; }
          else { state.targetX = position.x; state.targetZ = position.z; state.pause = 0; }
        },
        homes(rocks, anchorX, anchorZ, random = Math.random) {
          const features = rocks.filter(r => !r.isCoral && r.height >= 0.6)
            .slice().sort((a, b) => Math.hypot(a.x - anchorX, a.z - anchorZ) - Math.hypot(b.x - anchorX, b.z - anchorZ));
          const homes = [];
          for (const species of ['grouper', 'hogfish', 'grouper', 'hogfish']) {
            const shuffled = features.map(rock => ({ rock, order: random() })).sort((a, b) => a.order - b.order).map(item => item.rock);
            const preferred = species === 'grouper'
              ? [...shuffled.filter(r => r.isWreck), ...shuffled.filter(r => !r.isWreck)] : shuffled;
            let home;
            for (const rock of preferred) {
              const start = Math.atan2(anchorZ - rock.z, anchorX - rock.x) + random() * 0.6;
              for (let i = 0; i < 8; i++) {
                const angle = start + i * Math.PI / 4;
                const distance = rock.radius + (species === 'grouper' ? 2.4 : 5);
                const x = rock.x + Math.cos(angle) * distance;
                const z = rock.z + Math.sin(angle) * distance;
                if (species === 'grouper' && Math.hypot(x - anchorX, z - anchorZ) < 33) continue;
                if (homes.some(h => Math.hypot(h.x - x, h.z - z) < 14)) continue;
                if (rocks.some(r => Math.hypot(r.x - x, r.z - z) < r.radius + 1.2)) continue;
                home = { species, x, z, cover: { x: rock.x, z: rock.z, radius: rock.radius, height: rock.height } }; break;
              }
              if (home) break;
            }
            if (!home) {
              const angle = homes.length * 1.7 + random();
              const radius = species === 'grouper' ? 45 + random() * 25 : 35;
              home = { species, x: anchorX + Math.cos(angle) * radius, z: anchorZ + Math.sin(angle) * radius };
            }
            homes.push(home);
          }
          return homes;
        }
      });
      // END REEF TERRITORY

      function updateReefResident(fish, dt) {
        const ud = fish.userData;
        const px = fish.position.x, py = fish.position.y, pz = fish.position.z;
        const distance = Math.hypot(player.pos.x - px, player.pos.y - py, player.pos.z - pz);
        const closing = ud.diverDistance === undefined ? 0 : (ud.diverDistance - distance) / Math.max(dt, 0.001);
        ud.diverDistance = distance;
        const free = (x, z) => !rockColliders.some(r =>
          fish.position.y - 0.65 < r.y + r.height && Math.hypot(r.x - x, r.z - z) < r.radius + 1.2);
        ReefTerritory.step(ud, fish.position, dt, free, Math.random,
          { x: player.pos.x, y: player.pos.y, z: player.pos.z, closing });
        const floor = getRenderedFloorY(fish.position.x, fish.position.z);
        const feeding = ud.species === 'hogfish' && ud.mode === 'feed' && ud.pause > 0;
        const hover = ud.species === 'grouper' ? 1.1 : feeding ? 0.8 : 1.3;
        if (ud.lift > 0) {
          // A trapped fish lifts into clear water instead of freezing against a rock.
          const ceiling = overheadColliders.filter(r => py < r.ceilY)
            .reduce((limit, r) => Math.hypot(px - r.x, pz - r.z) < Math.hypot(r.halfW, r.halfD) ? Math.min(limit, r.ceilY - 0.8) : limit, Infinity);
          fish.position.y += Math.max(0, Math.min(dt * 0.35, ceiling - fish.position.y));
          if (ud.stillTime < 1) ud.lift = 0;
        } else fish.position.y = easedY(ud, floor + hover + Math.sin(game.realTimeSec * 0.6 + ud.seed) * 0.025, dt);
        resolveWildlifeCollision(fish, 0.75, undefined, Math.min(1, dt * 3));
        faceAlongMotion(fish, px, py, pz, dt, 2.5);
        if (ud.mode === 'inspect' && Math.hypot(fish.position.x - px, fish.position.z - pz) < 0.002) {
          smoothFaceTowards(fish, player.pos.x, fish.position.y, player.pos.z, dt, 1.5);
        }
        const visual = fish.children[0];
        if (ud.species === 'hogfish' && visual) {
          const pitch = feeding ? 0.22 + Math.sin(game.realTimeSec * 2.2 + ud.seed) * 0.025 : 0;
          visual.rotation.x += (pitch - visual.rotation.x) * Math.min(1, dt * 3);
        }
        ReefTerritory.observe(ud, fish.position, dt);
      }

      // BEGIN GREAT WHITE PASS
      const GreatWhitePass = Object.freeze({
        create: () => ({ wait: 8, active: false, endX: 0, endZ: 0 }),
        shouldStart(state, dt, depth, bottomDepth, ascentFpm, maxDepth, nearLine, random = Math.random) {
          state.wait = Math.max(0, state.wait - dt);
          if (state.active || state.wait > 0 || !nearLine) return false;
          // Start an approach while the diver is still below/above the sighting band.
          const half = bottomDepth * 0.5;
          if (Math.abs(depth - half) > Math.max(15, bottomDepth * 0.3)) return false;
          const ascending = ascentFpm > 3 && maxDepth > half + 8;
          const descending = ascentFpm < -3;
          const rate = ascending ? 0.4 : descending ? 0.025 : 0;
          return random() < 1 - Math.exp(-rate * dt);
        },
        route(startX, startZ, lineX, lineZ, side = 1) {
          const dx = lineX - startX, dz = lineZ - startZ;
          const distance = Math.max(1, Math.hypot(dx, dz));
          const crossX = lineX - dz / distance * 18 * side;
          const crossZ = lineZ + dx / distance * 18 * side;
          const length = Math.max(1, Math.hypot(crossX - startX, crossZ - startZ));
          return { endX: crossX + (crossX - startX) / length * 65,
            endZ: crossZ + (crossZ - startZ) / length * 65 };
        },
        finish(state, random = Math.random) {
          state.active = false;
          state.wait = 75 + random() * 45;
        }
      });
      // END GREAT WHITE PASS

      function updateGreatWhite(shark, dt, depth) {
        const ud = shark.userData, encounter = ud.encounter;
        const mixer = wildlifeMixers.get(shark);
        if (mixer) {
          const tempo = encounter.active ? 1.18 : 1;
          mixer.timeScale += (tempo - mixer.timeScale) * Math.min(1, dt * 2);
          mixer.update(dt);
        }
        const line = getAnchorLinePointAtY(-game.bottomDepth * 0.5);
        const nearLine = Math.hypot(player.pos.x - line.x, player.pos.z - line.z) < 45;
        if (GreatWhitePass.shouldStart(encounter, dt, depth, game.bottomDepth,
            game.ascentRateFpm, game.maxDepth, nearLine)) {
          Object.assign(encounter, GreatWhitePass.route(shark.position.x, shark.position.z,
            line.x, line.z, Math.random() < 0.5 ? -1 : 1));
          encounter.active = true;
        }
        if (encounter.active) {
          const px = shark.position.x, py = shark.position.y, pz = shark.position.z;
          const dx = encounter.endX - px, dz = encounter.endZ - pz;
          const distance = Math.hypot(dx, dz);
          const step = Math.min(distance, dt * 4.2);
          if (distance > 0.001) {
            shark.position.x += dx / distance * step;
            shark.position.z += dz / distance * step;
          }
          const floor = getRenderedFloorY(shark.position.x, shark.position.z);
          shark.position.y = easedY(ud, Math.max(line.y, floor + 4), dt);
          resolveWildlifeCollision(shark, 2.4, undefined, Math.min(1, dt * 6));
          const repel = diverRepel(shark.position.x, shark.position.z, shark.position.y, 12);
          if (repel) { shark.position.x += repel.x; shark.position.z += repel.z; }
          faceAlongMotion(shark, px, py, pz, dt, 3.5);
          if (distance < 1) {
            GreatWhitePass.finish(encounter);
            // Join the holding orbit at the current position, with no position snap.
            ud.centerX = line.x; ud.centerZ = line.z;
            ud.radius = Math.max(40, Math.hypot(shark.position.x - line.x, shark.position.z - line.z));
            ud.angle = Math.atan2(shark.position.z - line.z, shark.position.x - line.x);
            ud.speed = 3.2 / ud.radius;
          }
        } else {
          ud.y = line.y;
          SwimCore.orbitCruise(shark, dt, { sineAmp: 0.35, floorClear: 4,
            orbitClear: 2.5, bodyR: 2.4, repelR: 12, faceRate: 3.5, maxRoll: 0, beat: 1.4 });
        }
      }

      // Horizontal push vector that carries a point `clearR` ft away from the
      // diver (ignored when far above/below him). Returned as {x, z} or null.
      let _repelLastT = null, _repelDt = 0.016;
      function diverRepel(px, pz, py, clearR) {
        const dx = px - player.pos.x;
        const dz = pz - player.pos.z;
        if (Math.abs(py - player.pos.y) > 5.5) return null;   // different depth band, no crowding
        const dSq = dx * dx + dz * dz;
        if (dSq >= clearR * clearR || dSq < 0.000001) return null;
        const d = Math.sqrt(dSq);
        const push = clearR - d;
        // Gentle avoidance: apply a fraction of the remaining gap each frame
        // (an exponential ease over ~half a second) instead of teleporting the
        // creature out of the diver's bubble in one frame. The avoidance now
        // reads as a smooth swimming curve, not a spooked sideways shove.
        // One dt is shared per frame, whatever creature asks first.
        const now = game.realTimeSec;
        if (_repelLastT === null) { _repelLastT = now; _repelDt = 0.016; }
        else if (now !== _repelLastT) {
          _repelDt = Math.min(0.1, Math.max(0.001, now - _repelLastT));
          _repelLastT = now;
        }
        const ease = Math.min(1, _repelDt * 2.0);
        return { x: (dx / d) * push * ease, z: (dz / d) * push * ease };
      }

      function resolveWildlifeCollision(obj, radius, hideUnder, smoothK) {
        if (!rockColliders || !rockColliders.length) return;
        // smoothK: fraction of the push applied this frame (1 = snap).
        // Passing ~dt*6 slides wildlife out of rocks instead of lurching sideways.
        const k = smoothK === undefined ? 1 : smoothK;
        for (let i = 0; i < rockColliders.length; i++) {
          const rc = rockColliders[i];
          const dx = obj.position.x - rc.x;
          const dz = obj.position.z - rc.z;
          const dSq = dx * dx + dz * dz;
          const clearance = rc.radius + radius;
          if (dSq >= clearance * clearance) continue;
          if (obj.position.y - radius > rc.y + rc.height) continue;
          const d = Math.sqrt(dSq) || 0.0001;
          let dMin = clearance;
          if (hideUnder) dMin = Math.max(clearance * 0.4, clearance - 0.5);
          if (d < dMin) {
            const push = (dMin - d) * k;
            obj.position.x += (dx / d) * push;
            obj.position.z += (dz / d) * push;
          }
        }
      }

      let floorMesh = null;
      const FLOOR_SIZE = 640;
      const FLOOR_SEGS = 144;
      let floorHeights = null;
      let marineSnow = null;
      let toothBeacons = [];        // hidden debug reveal: bright markers over every remaining find
      let toothBeaconsOn = false;
      let snowPrevPos = null; // last frame player pos, to give particulates true relative motion
      let godRays = [];
      let sparkleParticles = [];
      let causticsMesh = null;
      let bubbleParticles = [];
      let siltParticles = [];
      let siltFree = [];
      let siltBudget = null;
      let hiddenDebris = [];
      let safetyBuoyMesh = null;
      let o2StationPos = null;       // world position of the 10-ft pure O2 deco station
      let o2HaloRing = null;         // pulsing ring shown when the O2 reg is grabbable
      let waterSurfaceMesh = null;
      let boatGroup = null;
      let terrainSeed = 1.0;
      let terrainMode = 'ridge';     // 'ridge' = sinuous riverbed ledge, 'patches' = large irregular hardbottom ledge patches
      let ledgePatches = [];         // { x, z, rx, rz, rot, h, seed } for patch mode

      const splashToothGroup = createMegalodonTooth(18.0, false);
      if (splashToothGroup.userData.sandMound) splashToothGroup.userData.sandMound.visible = false;
      splashToothGroup.position.set(0, -18, 0);
      splashToothGroup.rotation.set(0.18, 0, Math.PI + 0.12);
      scene.add(splashToothGroup);

      function getSeabedY(x, z) {
        const habitat = siteHabitat();
        const base = -game.bottomDepth;
        const dune1 = Math.sin(x * 0.042 + terrainSeed) * Math.cos(z * 0.042 - terrainSeed) * 3.2;
        const dune2 = Math.sin((x + z) * 0.095 + terrainSeed * 2) * 1.05;
        const ripple = Math.sin(x * 0.28 + z * 0.18 + terrainSeed) * habitat.ripple;

        let ledgeStep = 0;
        if (terrainMode === 'ridge') {
          const ledgeAxis = (z - 12) * 0.85 - Math.sin(x * 0.038 + terrainSeed) * 18;
          const absLedge = Math.abs(ledgeAxis);
          if (absLedge < 22) {
            const norm = 1 - absLedge / 22;
            const terrace = norm * 3.0;
            const smoothTerrace = terrace - (Math.sin(terrace * Math.PI * 2) / (Math.PI * 2)) * 0.55;
            ledgeStep = smoothTerrace * 1.35 + norm * 1.1;
          }
        } else {
          // Large irregular raised patches of exposed hardbottom ledge — wobbled
          // ellipse outlines so no two patch edges look machine-cut.
          for (let p = 0; p < ledgePatches.length; p++) {
            const pt = ledgePatches[p];
            const dx = x - pt.x, dz = z - pt.z;
            const ca = Math.cos(pt.rot), sa = Math.sin(pt.rot);
            const ux = (dx * ca + dz * sa) / pt.rx;
            const uz = (-dx * sa + dz * ca) / pt.rz;
            const ang = Math.atan2(uz, ux);
            const wob = 1 + 0.26 * Math.sin(ang * 3 + pt.seed) + 0.13 * Math.sin(ang * 5 + pt.seed * 2.3);
            const d = Math.hypot(ux, uz) / wob;
            if (d < 1.25) {
              const norm = Math.max(0, 1 - d / 1.25);
              const terrace = norm * 3.0;
              const smoothTerrace = terrace - (Math.sin(terrace * Math.PI * 2) / (Math.PI * 2)) * 0.55;
              ledgeStep = Math.max(ledgeStep, (smoothTerrace * 1.35 + norm * 1.1) * pt.h / 4.1);
            }
          }
        }

        const scour = Math.sin(x * 0.12 + z * 0.10) * Math.cos(z * 0.14 - terrainSeed) * 0.72;
        return base + (dune1 + dune2 + ledgeStep + scour) * habitat.relief + ripple;
      }

      function riverbedMixAt(x, z) {
        if (terrainMode === 'ridge') {
          const laAbs = Math.abs((z - 12) * 0.85 - Math.sin(x * 0.038 + terrainSeed) * 18);
          return Math.max(0, 1 - laAbs / 22);
        }
        let m = 0;
        for (let p = 0; p < ledgePatches.length; p++) {
          const pt = ledgePatches[p];
          const dx = x - pt.x, dz = z - pt.z;
          const ca = Math.cos(pt.rot), sa = Math.sin(pt.rot);
          const d = Math.hypot((dx * ca + dz * sa) / pt.rx, (-dx * sa + dz * ca) / pt.rz);
          if (d < 1.45) m = Math.max(m, 1 - d / 1.45);
        }
        return m;
      }

      function getRenderedFloorY(x, z) {
        if (!floorHeights) return getSeabedY(x, z);
        const half = FLOOR_SIZE * 0.5;
        const gridX1 = FLOOR_SEGS + 1;
        const fx = ((x + half) / FLOOR_SIZE) * FLOOR_SEGS;
        const fz = ((z + half) / FLOOR_SIZE) * FLOOR_SEGS;
        const ix = Math.max(0, Math.min(FLOOR_SEGS - 1, Math.floor(fx)));
        const iz = Math.max(0, Math.min(FLOOR_SEGS - 1, Math.floor(fz)));
        const u = Math.max(0, Math.min(1, fx - ix));
        const v = Math.max(0, Math.min(1, fz - iz));

        const hA = floorHeights[iz * gridX1 + ix];
        const hD = floorHeights[iz * gridX1 + (ix + 1)];
        const hB = floorHeights[(iz + 1) * gridX1 + ix];
        const hC = floorHeights[(iz + 1) * gridX1 + (ix + 1)];

        if (u + v <= 1) {
          return hA + u * (hD - hA) + v * (hB - hA);
        }
        return hC + (1 - u) * (hB - hC) + (1 - v) * (hD - hC);
      }

      function getRenderedFloorNormal(x, z) {
        const eps = 0.75;
        const hL = getRenderedFloorY(x - eps, z);
        const hR = getRenderedFloorY(x + eps, z);
        const hD = getRenderedFloorY(x, z - eps);
        const hU = getRenderedFloorY(x, z + eps);
        return new THREE.Vector3(hL - hR, 2.0 * eps, hD - hU).normalize();
      }

      function getAnchorLinePointAtY(y) {
        const depthRatio = Math.max(0, Math.min(1, -y / game.bottomDepth));
        const driftScale = game.currentKnots * 4.2;
        const bowFactor = Math.sin(depthRatio * Math.PI) * (game.currentKnots * 1.3);
        const x = game.currentVec.x * (depthRatio * driftScale + bowFactor);
        const z = -5 + game.currentVec.z * (depthRatio * driftScale + bowFactor);
        return new THREE.Vector3(x, y, z);
      }

      // =====================================================================
      // Deployable reel line (dark/murky-water navigation aid).
      // Clipped to the anchor with [L]; pays out along the diver's ACTUAL
      // collision-resolved path, so it bends around every boulder and ledge
      // the diver went around and can never cross solid rock. A follow-line
      // HUD arrow guides the diver back along it (or back to it if lost).
      // =====================================================================
      const REEL_CAPACITY_FT = 150;
      let reelAnchorPos = null;   // set per site in buildUnderwaterWorld
      let reelState = null;       // { pts, length, mesh, warned, rebuildT, hudT }
      let reelHudEl = null, reelHudArrow = null, reelHudText = null;

      function reelReset() {
        if (reelState && reelState.mesh) {
          if (reelState.mesh.parent) reelState.mesh.parent.remove(reelState.mesh);
          reelState.mesh.geometry.dispose();
        }
        reelState = null;
        if (reelHudEl) reelHudEl.style.display = 'none';
      }

      function reelEnsureHud() {
        if (reelHudEl) { reelHudEl.style.display = 'flex'; return; }
        reelHudEl = document.createElement('div');
        reelHudEl.id = 'reel-hud';
        reelHudEl.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:25;display:flex;align-items:center;gap:8px;padding:6px 12px;border-radius:10px;background:rgba(2,6,23,0.82);border:1px solid rgba(163,230,53,0.55);font-family:monospace;font-size:12px;color:#d9f99d;pointer-events:none;white-space:nowrap;';
        reelHudArrow = document.createElement('span');
        reelHudArrow.textContent = '➤';
        reelHudArrow.style.cssText = 'display:inline-block;font-size:14px;color:#a3e635;';
        reelHudText = document.createElement('span');
        reelHudEl.appendChild(reelHudArrow);
        reelHudEl.appendChild(reelHudText);
        document.body.appendChild(reelHudEl);
      }

      function toggleReelLine() {
        if (!reelAnchorPos) return;
        const dAnchor = Math.hypot(player.pos.x - reelAnchorPos.x, player.pos.z - reelAnchorPos.z);
        if (!reelState) {
          if (dAnchor > 8 || Math.abs(player.pos.y - reelAnchorPos.y) > 6) {
            showToast('REEL: SWIM TO THE ANCHOR TO CLIP OFF [L]', 'amber');
            return;
          }
          reelState = { pts: [reelAnchorPos.clone()], length: 0, mesh: null, warned: false, rebuildT: 0, hudT: 0 };
          reelEnsureHud();
          showToast('REEL CLIPPED TO ANCHOR — LINE PAYS OUT AS YOU SWIM', 'emerald');
        } else {
          if (dAnchor > 8) { showToast('REEL: RETURN TO THE ANCHOR TO REWIND [L]', 'amber'); return; }
          reelReset();
          showToast('REEL REWOUND — LINE RECOVERED', 'cyan');
        }
      }

      // Safety net: the diver already collides with solids so the recorded
      // path normally clears them; nudge any point that ends up inside rock.
      function reelPushClearOfSolids(p) {
        for (let pass = 0; pass < 2; pass++) {
          for (const rc of rockColliders) {
            if (rc.isCoral) continue;
            if (p.y > rc.y + rc.height + 0.3) continue;
            const dx = p.x - rc.x, dz = p.z - rc.z;
            const d = Math.hypot(dx, dz);
            const need = rc.radius + 0.3;
            if (d < need) {
              const dUse = d < 0.001 ? 1 : d;
              p.x = rc.x + (dx / dUse) * need;
              p.z = rc.z + (dz / dUse) * need;
            }
          }
        }
        const fy = getRenderedFloorY(p.x, p.z) + 0.25;
        if (p.y < fy) p.y = fy;
      }

      function reelBuildMesh() {
        if (!reelState || reelState.pts.length < 2) return;
        const curve = new THREE.CatmullRomCurve3(reelState.pts);
        const geo = new THREE.TubeGeometry(curve, Math.min(240, reelState.pts.length * 3), 0.05, 5, false);
        if (reelState.mesh) {
          reelState.mesh.geometry.dispose();
          reelState.mesh.geometry = geo;
        } else {
          // High-vis yellow-green with slight emissive: readable in murk and
          // picks up the dive light without needing to be lit directly.
          const mat = new THREE.MeshStandardMaterial({ color: 0xa3e635, emissive: 0x365314, emissiveIntensity: 0.55, roughness: 0.6 });
          reelState.mesh = new THREE.Mesh(geo, mat);
          worldGroup.add(reelState.mesh);
        }
      }

      function reelUpdateHud(dt) {
        if (!reelHudEl) return;
        reelState.hudT -= dt;
        if (reelState.hudT > 0) return;
        reelState.hudT = 0.12;
        const pts = reelState.pts;
        let bestI = 0, bestD = Infinity;
        for (let i = 0; i < pts.length; i++) {
          const dx = pts[i].x - player.pos.x, dz = pts[i].z - player.pos.z;
          const d = dx * dx + dz * dz;
          if (d < bestD) { bestD = d; bestI = i; }
        }
        const distLine = Math.sqrt(bestD);
        let tx, tz, label;
        if (distLine > 12 && pts.length > 1) {
          // Off the line: guide back to the nearest point on it.
          tx = pts[bestI].x - player.pos.x;
          tz = pts[bestI].z - player.pos.z;
          label = 'RETURN TO LINE ' + distLine.toFixed(0) + ' FT';
        } else {
          // On/near the line: point along it toward the anchor.
          const j = Math.max(0, bestI - 1);
          tx = pts[j].x - player.pos.x;
          tz = pts[j].z - player.pos.z;
          let homeFt = 0;
          for (let i = bestI; i > 0; i--) homeFt += pts[i].distanceTo(pts[i - 1]);
          label = 'REEL ' + reelState.length.toFixed(0) + '/' + REEL_CAPACITY_FT + ' FT — HOME ' + homeFt.toFixed(0) + ' FT';
        }
        // player forward = (-sin yaw, -cos yaw); positive yaw turns left.
        const worldYaw = Math.atan2(-tx, -tz);
        let rel = worldYaw - player.yaw;
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;
        reelHudArrow.style.transform = 'rotate(' + (-90 - rel * 180 / Math.PI).toFixed(1) + 'deg)';
        reelHudText.textContent = label;
      }

      function reelUpdate(dt) {
        const pts = reelState.pts;
        const last = pts[pts.length - 1];
        const dist = Math.hypot(player.pos.x - last.x, player.pos.y - last.y, player.pos.z - last.z);
        if (dist > 1.5) {
          if (reelState.length + dist <= REEL_CAPACITY_FT) {
            const p = new THREE.Vector3(player.pos.x, player.pos.y, player.pos.z);
            reelPushClearOfSolids(p);
            reelState.length += p.distanceTo(last);
            pts.push(p);
          } else if (!reelState.warned) {
            reelState.warned = true;
            showToast('REEL EMPTY — 150 FT LIMIT. FOLLOW THE LINE BACK', 'amber');
          }
        }
        // Soft tether at capacity: past the last paid-out point, ease back
        // toward it so the line stays taut instead of stretching invisibly.
        if (reelState.length >= REEL_CAPACITY_FT - 0.01 && dist > 2.0) {
          const k = Math.min(1, dt * 2.5);
          player.pos.x += (last.x - player.pos.x) * k;
          player.pos.y += (last.y - player.pos.y) * k;
          player.pos.z += (last.z - player.pos.z) * k;
        }
        reelState.rebuildT -= dt;
        if (reelState.rebuildT <= 0) {
          reelState.rebuildT = 0.25;
          reelBuildMesh();
        }
        reelUpdateHud(dt);
      }

      let ropeHitProxy = null;
      const grabRaycaster = new THREE.Raycaster();
      const grabRayVec = new THREE.Vector2();
      function lineRayHit(ndcX, ndcY) {
        if (!ropeHitProxy || !camera) return false;
        grabRayVec.set(ndcX, ndcY);
        grabRaycaster.setFromCamera(grabRayVec, camera);
        return grabRaycaster.intersectObject(ropeHitProxy, false).length > 0;
      }
      // Smooth facing & vertical easing so wildlife never snaps or travels
      // in abrupt diagonal lunges.
      const _faceHelper = new THREE.Object3D();
      function smoothFaceTowards(obj, lx, ly, lz, dt, rate = 4.0) {
        _faceHelper.position.copy(obj.position);
        _faceHelper.lookAt(lx, ly, lz);
        obj.quaternion.slerp(_faceHelper.quaternion, Math.min(1, dt * rate));
      }
      function easedY(ud, rawY, dt, rate = 1.6) {
        if (ud.curY === undefined) ud.curY = rawY;
        ud.curY += (rawY - ud.curY) * Math.min(1, dt * rate);
        return ud.curY;
      }

      // "Not a tooth" probe: canned responses for non-tooth taps.
      const notToothRaycaster = new THREE.Raycaster();
      notToothRaycaster.far = 45;
      const notToothVec = new THREE.Vector2();
      let notToothCooldown = 0;
      const NOT_TOOTH_LINES = [
        'NOT A TOOTH — JUST A ROCK, KEEP LOOKING',
        'NOT A TOOTH — SHARP SHELLS OFTEN LOOK LIKE TEETH',
        'NOT A TOOTH — ONLY RUBBLE HERE, HUNT THE LEDGE BASE',
        'NOT A TOOTH — THE MEG DROPPED THAT ONE EONS AGO',
        'NOT A TOOTH — NICE TRY! SCAN THE SHELL HASH BANDS'
      ];
      function probeNotTooth(ndcX, ndcY) {
        const now = performance.now();
        if (now - notToothCooldown < 2500) return;
        notToothVec.set(ndcX, ndcY);
        notToothRaycaster.setFromCamera(notToothVec, camera);
        const hits = notToothRaycaster.intersectObjects(worldGroup.children, true);
        const hit = hits.find((h) => {
          if (!h.object.visible) return false;
          let o = h.object;
          while (o) {
            const ud = o.userData || {};
            if (ud.noProbe || ud.sizeInches !== undefined || 'lobsterCollected' in ud) return false;
            o = o.parent;
          }
          return true;
        });
        if (!hit) return;
        notToothCooldown = now;
        const line = hit.object.userData.notToothTag === 'shard'
          ? NOT_TOOTH_LINES[1]
          : NOT_TOOTH_LINES[Math.floor(Math.random() * NOT_TOOTH_LINES.length)];
        showToast(line, 'amber');
      }

      function gazeNearestLinePoint(fallback) {
        if (!camera) return fallback;
        grabRayVec.set(0, 0);
        grabRaycaster.setFromCamera(grabRayVec, camera);
        const camPos = grabRaycaster.ray.origin;
        const fwd = grabRaycaster.ray.direction;
        let best = null, bestPerp = 2.5;
        const bottomY = -(game.bottomDepth + 3);
        const tv = new THREE.Vector3();
        for (let i = 0; i <= 24; i++) {
          const y = -1.5 + (i / 24) * (bottomY + 1.5);
          const p = getAnchorLinePointAtY(y);
          tv.subVectors(p, camPos);
          const along = tv.dot(fwd);
          if (along <= 0.5) continue;
          const perp = tv.addScaledVector(fwd, -along).length();
          if (perp < bestPerp) { bestPerp = perp; best = p; }
        }
        return best || fallback;
      }

      // Realistic Aurora/NC meg tooth distribution: the overwhelming majority are
      // 3-5", with >5.5" museum-grade teeth far under 1% of finds.
      function rollToothInches() {
        // Bigger teeth live on the deeper, rougher ledges: difficulty shifts
        // both the odds of the premium buckets and the size inside each one.
        const tShift = game.difficulty === 'advanced' ? -0.03 : (game.difficulty === 'beginner' ? 0.03 : 0);
        const sBonus  = game.difficulty === 'advanced' ? 0.20 : (game.difficulty === 'beginner' ? -0.20 : 0);
        const r = Math.min(0.999, Math.max(0.001, Math.random() + tShift));
        const inRange = (lo, hi) => lo + sBonus + Math.random() * (hi - lo);
        if (r > 0.995) return inRange(5.5, 6.2);   // giant
        if (r > 0.935) return inRange(5.0, 5.4);    // nice 5"+
        if (r > 0.45)  return inRange(4.0, 4.9);    // bulk of the haul
        return inRange(3.0, 3.9);
      }

      // Bury-mounds must look like the sea floor they sit on: reuse the exact
      // height-band + riverbed-gravel palette the floor mesh is vertex-painted with.
      // What color is the seabed here? Silt puffs copy it so the cloud you
      // blow off a find matches the ground it came from.
      // 0..1 smoothstep for wide, seam-free color transitions on the seabed.
      function smoothstep01(v) {
        const t = Math.max(0, Math.min(1, v));
        return t * t * (3 - 2 * t);
      }

      // Seabed palette by height, blended smoothly between bands instead of
      // hard cutoffs, so crest/trough/stone/scour shade into each other.
      function seabedBandColor(h) {
        const habitat = siteHabitat();
        const c = new THREE.Color(habitat.sand);                        // sand trough (base)
        c.lerp(new THREE.Color(habitat.crest), smoothstep01((h - -0.4) / 3.2));   // trough -> sand crest
        c.lerp(new THREE.Color(habitat.stone), smoothstep01((h - 1.2) / 3.6));    // crest -> exposed ledge stone
        c.lerp(new THREE.Color(0x4a4337), smoothstep01((-1.0 - h) / 3.2));   // trough -> scour dark
        return c;
      }

      function floorColorAt(x, z) {
        const h = getSeabedY(x, z) + game.bottomDepth;
        const c = seabedBandColor(h);
        const riverbedMix = riverbedMixAt(x, z);
        const habitat = siteHabitat();
        if (riverbedMix > 0) c.lerp(new THREE.Color(habitat.gravel), riverbedMix * 0.7);
        const wave = habitat.pattern === 'shell' ? Math.sin(x * 0.4 + Math.sin(z * 0.07) * 2)
          : habitat.pattern === 'gravel' ? Math.sin(z * 0.16 + Math.sin(x * 0.05) * 3)
          : habitat.pattern === 'pockets' ? Math.sin(x * 0.09) * Math.cos(z * 0.11)
          : Math.sin(x * 0.07 + z * (habitat.pattern === 'scour' ? 0.17 : 0.025));
        c.lerp(new THREE.Color(habitat.gravel), smoothstep01((wave - 0.05) / 0.9) * 0.45);
        return c;
      }

      function tintSandMoundToFloor(toothMesh, x, z) {
        const mound = toothMesh.userData.sandMound;
        if (!mound || !mound.material) return;
        mound.material.color.copy(floorColorAt(x, z));
      }

      function createMegalodonTooth(sizeInches, isBroken = false, colorHex = 0x39424e) {
        const rootGroup = new THREE.Group();
        const toothModel = new THREE.Group();
        const scale = sizeInches * 0.10;    // ~2x true scale: true size (in/12 ft) vanishes at diver distance, this keeps findable-but-not-monster proportions

        const bladeHeight = isBroken ? 0.72 * scale : 1.15 * scale;
        const bladeGeo = new THREE.ConeGeometry(0.42 * scale, bladeHeight, 7);
        bladeGeo.scale(1.0, 1.0, 0.23);
        const bladeMat = new THREE.MeshStandardMaterial({
          map: textures.toothTex,
          color: colorHex,
          roughness: 0.22,
          metalness: 0.32,
          emissive: 0x0b1622,
          emissiveIntensity: 0.28
        });
        const blade = new THREE.Mesh(bladeGeo, bladeMat);
        blade.position.y = (isBroken ? 0.26 : 0.42) * scale;
        if (isBroken) blade.rotation.z = 0.14;
        toothModel.add(blade);

        const bourlette = new THREE.Mesh(
          new THREE.BoxGeometry(0.76 * scale, 0.13 * scale, 0.19 * scale),
          new THREE.MeshStandardMaterial({ color: 0x2b241d, roughness: 0.65 })
        );
        bourlette.position.y = -0.14 * scale;
        toothModel.add(bourlette);

        // Real meg root: a SOLID, blocky, very dark grey mass with two corner
        // lobes and a nutrient notch — never a thin handle-like arc.
        const rootMat = new THREE.MeshStandardMaterial({ color: 0x1c1e21, roughness: 0.6, metalness: 0.04 });
        const root = new THREE.Mesh(new THREE.CylinderGeometry(0.30 * scale, 0.34 * scale, 0.26 * scale, 7), rootMat);
        root.scale.set(1.1, 1.0, 0.52);
        root.position.y = -0.26 * scale;
        toothModel.add(root);
        for (const lx of [-1, 1]) {
          const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.13 * scale, 7, 6), rootMat);
          lobe.position.set(lx * 0.27 * scale, -0.36 * scale, 0);
          toothModel.add(lobe);
        }

        toothModel.position.y = 0.08 * scale;
        rootGroup.add(toothModel);

        const moundGeo = new THREE.SphereGeometry(0.95 * scale, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
        moundGeo.scale(1.42, 0.34, 1.42);
        const moundMat = new THREE.MeshStandardMaterial({
          map: textures.sandTex,
          bumpMap: textures.sandBump,
          bumpScale: 0.14,
          color: 0xffffff,          // tinted per-spot to match the adjacent floor band
          roughness: 0.93,
          metalness: 0.03
        });
        const sandMound = new THREE.Mesh(moundGeo, moundMat);
        sandMound.position.y = -0.12;
        rootGroup.add(sandMound);
        rootGroup.userData.toothModel = toothModel;
        rootGroup.userData.bladeMat = bladeMat;
        rootGroup.userData.sandMound = sandMound;

        return rootGroup;
      }

      const TOOTH_VALUE_SCALE = 0.5;
      const FOSSIL_VARIANTS = [
        { id: 'mako',      label: 'BENEDENI MAKO',  kind: 'tooth', w: 0.30, size: [2.0, 3.4], slender: 1.75, curved: 0.06, cusps: 0, serr: 0.05, value: 130 },
        { id: 'sandtiger', label: 'SAND TIGER',     kind: 'tooth', w: 0.24, size: [1.2, 2.4], slender: 2.3,  curved: 0.34, cusps: 1, serr: 0,    value: 75 },
        { id: 'snaggle',   label: 'SNAGGLETOOTH',   kind: 'tooth', w: 0.22, size: [1.0, 2.1], slender: 1.15, curved: 0.12, cusps: 0, serr: 1,    value: 85 },
        { id: 'lemon',     label: 'LEMON SHARK',    kind: 'tooth', w: 0.13, size: [0.8, 1.7], slender: 1.35, curved: 0.08, cusps: 0, serr: 0.4,  value: 48 },
        { id: 'whalerib',  label: 'WHALE RIB',      kind: 'bone',  w: 0.06, size: [5.0, 9.0], value: 70 },
        { id: 'whalevert', label: 'WHALE VERTEBRA', kind: 'bone', w: 0.035,size: [2.5, 4.0], value: 90 },
        { id: 'earbone',   label: 'WHALE EAR BONE', kind: 'bone',  w: 0.015,size: [1.5, 2.5], value: 160 }
      ];
      function pickFossilVariant() {
        let r = Math.random(), acc = 0;
        for (const v of FOSSIL_VARIANTS) { acc += v.w; if (r <= acc) return v; }
        return FOSSIL_VARIANTS[0];
      }

      function attachSandMound(rootGroup, scale) {
        const moundGeo = new THREE.SphereGeometry(0.95 * scale, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
        moundGeo.scale(1.42, 0.34, 1.42);
        const moundMat = new THREE.MeshStandardMaterial({
          map: textures.sandTex, bumpMap: textures.sandBump, bumpScale: 0.14,
          color: 0xffffff, roughness: 0.93, metalness: 0.03
        });
        const sandMound = new THREE.Mesh(moundGeo, moundMat);
        sandMound.position.y = -0.12;
        rootGroup.add(sandMound);
        rootGroup.userData.sandMound = sandMound;
        return rootGroup;
      }

      function createSharkToothFossil(sp, sizeInches, isBroken, colorHex) {
        const rootGroup = new THREE.Group();
        const toothModel = new THREE.Group();
        const scale = sizeInches * 0.10;    // ~2x true scale: true size (in/12 ft) vanishes at diver distance, this keeps findable-but-not-monster proportions

        const bladeHeight = (isBroken ? 0.72 : 1.15) * scale * sp.slender;
        const bladeGeo = new THREE.ConeGeometry(0.42 * scale / Math.sqrt(sp.slender), bladeHeight, 6);
        bladeGeo.scale(1.0, 1.0, 0.2);
        const bladeMat = new THREE.MeshStandardMaterial({
          map: textures.toothTex, color: colorHex,
          roughness: 0.24, metalness: 0.3, emissive: 0x0b1622, emissiveIntensity: 0.28
        });
        const blade = new THREE.Mesh(bladeGeo, bladeMat);
        blade.position.y = (isBroken ? 0.26 : 0.42) * scale * Math.sqrt(sp.slender);
        blade.rotation.z = sp.curved + (isBroken ? 0.14 : 0);
        toothModel.add(blade);

        if (sp.serr > 0.05) {
          const serrCount = Math.round(3 + sp.serr * 7);
          for (let s = 0; s < serrCount; s++) {
            const sy = (0.05 + (s / serrCount) * 0.8) * bladeHeight;
            for (const sx of [-1, 1]) {
              const tooth = new THREE.Mesh(
                new THREE.ConeGeometry(0.045 * scale * (0.6 + sp.serr * 0.7), 0.09 * scale, 4),
                bladeMat
              );
              tooth.position.set(sx * 0.4 * scale / Math.sqrt(sp.slender), sy, 0);
              tooth.rotation.z = sx * 0.6;
              toothModel.add(tooth);
            }
          }
        }
        if (sp.cusps) {
          for (const sx of [-1, 1]) {
            const cusp = new THREE.Mesh(
              new THREE.ConeGeometry(0.09 * scale, 0.28 * scale, 5), bladeMat
            );
            cusp.position.set(sx * 0.34 * scale, 0.12 * scale, 0);
            cusp.rotation.z = sx * 0.35;
            toothModel.add(cusp);
          }
        }

        const bourlette = new THREE.Mesh(
          new THREE.BoxGeometry(0.7 * scale, 0.12 * scale, 0.17 * scale),
          new THREE.MeshStandardMaterial({ color: 0x2b241d, roughness: 0.65 })
        );
        bourlette.position.y = -0.13 * scale;
        toothModel.add(bourlette);

        const rootMat = new THREE.MeshStandardMaterial({ color: 0x1c1e21, roughness: 0.6, metalness: 0.04 });
        const root = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * scale, 0.32 * scale, 0.24 * scale, 7), rootMat);
        root.scale.set(1.1, 1.0, 0.52);
        root.position.y = -0.25 * scale;
        toothModel.add(root);
        for (const lx of [-1, 1]) {
          const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.12 * scale, 7, 6), rootMat);
          lobe.position.set(lx * 0.25 * scale, -0.34 * scale, 0);
          toothModel.add(lobe);
        }

        toothModel.position.y = 0.08 * scale;
        rootGroup.add(toothModel);
        rootGroup.userData.toothModel = toothModel;
        rootGroup.userData.bladeMat = bladeMat;
        return attachSandMound(rootGroup, scale);
      }

      function createBoneFossil(sp, sizeInches) {
        const rootGroup = new THREE.Group();
        const boneModel = new THREE.Group();
        const scale = sizeInches * 0.10;    // ~2x true scale: true size (in/12 ft) vanishes at diver distance, this keeps findable-but-not-monster proportions
        const boneMat = new THREE.MeshStandardMaterial({ color: 0xcfc4a6, roughness: 0.82, metalness: 0.06 });

        if (sp.id === 'whalerib') {
          const curve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(-0.5 * scale, 0, 0),
            new THREE.Vector3(0, 0.22 * scale, 0.06 * scale),
            new THREE.Vector3(0.5 * scale, 0, 0)
          );
          const rib = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.09 * scale, 8), boneMat);
          boneModel.add(rib);
          const knob = new THREE.Mesh(new THREE.SphereGeometry(0.13 * scale, 8, 6), boneMat);
          knob.position.set(-0.52 * scale, 0, 0);
          knob.scale.set(1.3, 1, 1);
          boneModel.add(knob);
        } else if (sp.id === 'whalevert') {
          const centrum = new THREE.Mesh(new THREE.CylinderGeometry(0.3 * scale, 0.3 * scale, 0.22 * scale, 14), boneMat);
          centrum.rotation.z = Math.PI / 2;
          boneModel.add(centrum);
          for (const sx of [-1, 1]) {
            const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.34 * scale, 0.34 * scale, 0.06 * scale, 14), boneMat);
            plate.rotation.z = Math.PI / 2;
            plate.position.x = sx * 0.15 * scale;
            boneModel.add(plate);
          }
          const canal = new THREE.Mesh(new THREE.TorusGeometry(0.11 * scale, 0.045 * scale, 6, 10, Math.PI), boneMat);
          canal.position.y = 0.3 * scale;
          canal.rotation.z = Math.PI;
          boneModel.add(canal);
        } else {
          const bulla = new THREE.Mesh(new THREE.SphereGeometry(0.24 * scale, 12, 9), boneMat);
          bulla.scale.set(1.45, 0.85, 0.95);
          boneModel.add(bulla);
          const lip = new THREE.Mesh(new THREE.TorusGeometry(0.2 * scale, 0.05 * scale, 6, 12), boneMat);
          lip.rotation.y = Math.PI / 2;
          lip.position.set(-0.18 * scale, 0.04 * scale, 0);
          lip.scale.set(1, 0.8, 1);
          boneModel.add(lip);
        }

        rootGroup.add(boneModel);
        rootGroup.userData.toothModel = boneModel;
        return attachSandMound(rootGroup, scale);
      }

      function createAlternateFossil(sp, sizeInches, isBroken, colorHex) {
        return sp.kind === 'bone' ? createBoneFossil(sp, sizeInches) : createSharkToothFossil(sp, sizeInches, isBroken, colorHex);
      }

      function createFinMesh(height, rootChord, sweep, mat) {
        const s = new THREE.Shape();
        s.moveTo(0, 0);
        s.quadraticCurveTo(rootChord * 0.5, height * 0.62, sweep, height);      // leading edge sweeping back to the tip
        s.quadraticCurveTo(rootChord * 0.72, height * 0.42, rootChord, 0);       // concave trailing edge
        s.lineTo(0, 0);
        const geo = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false });
        return new THREE.Mesh(geo, mat);
      }

      function createShark() {
        if (sharkTemplate && THREE.SkeletonUtils && THREE.SkeletonUtils.clone) {
          try {
            const g = new THREE.Group();
            g.add(THREE.SkeletonUtils.clone(sharkTemplate));
            g.userData.tailPivot = null;   // no procedural tail/pect pivots on the model
            g.userData.pectPivots = null;   // swim motion comes from banking + body sway in the anim loop
            return g;
          } catch (e) { console.warn('Shark clone failed, using procedural build:', e); }
        }
        const g = new THREE.Group();
        const topMat = new THREE.MeshStandardMaterial({
          map: textures.sharkTex,
          bumpMap: textures.sandBump,
          bumpScale: 0.012,
          color: 0xc9b795,
          roughness: 0.42,
          metalness: 0.16
        });
        const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe9e3d3, roughness: 0.55 });
        const finMat = new THREE.MeshStandardMaterial({ map: textures.finTex, color: 0xa08d6c, roughness: 0.52, side: THREE.DoubleSide });

        const torso = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 14), topMat);
        torso.scale.set(0.92, 0.78, 3.6);
        g.add(torso);

        const belly = new THREE.Mesh(new THREE.SphereGeometry(0.88, 14, 10), bellyMat);
        belly.scale.set(0.85, 0.65, 3.3);
        belly.position.set(0, -0.24, 0.15);
        g.add(belly);

        const snout = new THREE.Mesh(new THREE.ConeGeometry(0.62, 2.5, 14), topMat);
        snout.rotation.x = Math.PI / 2;
        snout.scale.set(1.02, 1.0, 0.58);
        snout.position.set(0, -0.03, 3.35);
        g.add(snout);

        const mouthMat = new THREE.MeshStandardMaterial({ color: 0x33121a, roughness: 0.9 });
        const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), mouthMat);
        mouth.scale.set(0.95, 0.45, 1.15);
        mouth.position.set(0, -0.46, 2.85);
        g.add(mouth);
        const snagMat = new THREE.MeshStandardMaterial({ color: 0xf3ecd8, roughness: 0.28, metalness: 0.05 });
        const pectPivotRefs = [];
        for (let row = 0; row < 3; row++) {
          for (let tn = 0; tn < 5; tn++) {
            const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.3 - row * 0.05, 5), snagMat);
            const spread = 0.11 + row * 0.02;
            tooth.position.set((tn - 2) * spread, -0.3 - row * 0.075, 2.52 + row * 0.33);
            tooth.rotation.x = Math.PI * (row % 2 === 0 ? 1.06 : 0.92);
            tooth.rotation.z = (tn - 2) * 0.05;
            g.add(tooth);
          }
        }

        const scleraMat = new THREE.MeshStandardMaterial({ color: 0xd8d2bc, roughness: 0.4 });
        const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0a0d14 });
        for (const side of [-1, 1]) {
          const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 10), scleraMat);
          sclera.position.set(side * 0.5, 0.12, 2.55);
          g.add(sclera);
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), pupilMat);
          eye.position.set(side * 0.545, 0.12, 2.55);
          g.add(eye);
          for (let gl = 0; gl < 5; gl++) {
            const gill = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.045), new THREE.MeshStandardMaterial({ color: 0x2f2a22, roughness: 0.8 }));
            gill.position.set(side * 0.78, -0.04, 1.62 - gl * 0.24);
            gill.rotation.y = -side * 0.28;
            g.add(gill);
          }
        }

        const dorsal1 = createFinMesh(1.55, 1.0, 0.6, finMat);
        dorsal1.rotation.y = Math.PI / 2;
        dorsal1.position.set(0, 0.76, 1.0);
        g.add(dorsal1);

        const dorsal2 = createFinMesh(0.95, 0.7, 0.42, finMat);
        dorsal2.rotation.y = Math.PI / 2;
        dorsal2.position.set(0, 0.76, -1.7);
        g.add(dorsal2);

        const analFin = createFinMesh(0.62, 0.5, 0.3, finMat);
        analFin.rotation.y = Math.PI / 2;
        analFin.rotation.z = Math.PI;
        analFin.position.set(0, -0.66, -1.65);
        g.add(analFin);

        for (const side of [-1, 1]) {
          const pecFin = createFinMesh(1.25, 0.55, 0.42, finMat);
          pecFin.rotation.y = Math.PI / 2;
          const pecPivot = new THREE.Group();
          pecPivot.add(pecFin);
          pecPivot.rotation.z = -side * 1.82;
          pecPivot.position.set(side * 0.8, -0.2, 1.3);
          g.add(pecPivot);
          pectPivotRefs.push(pecPivot);

          const pelFin = createFinMesh(0.55, 0.35, 0.24, finMat);
          pelFin.rotation.y = Math.PI / 2;
          const pelPivot = new THREE.Group();
          pelPivot.add(pelFin);
          pelPivot.rotation.z = -side * 1.75;
          pelPivot.position.set(side * 0.6, -0.62, -0.75);
          g.add(pelPivot);
        }

        const tailPivot = new THREE.Group();
        tailPivot.position.set(0, 0, -2.9);
        const peduncle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.48, 1.7, 10), topMat);
        peduncle.rotation.x = Math.PI / 2;
        peduncle.position.z = -0.75;
        tailPivot.add(peduncle);

        const upperLobe = createFinMesh(1.35, 0.6, 0.65, finMat);
        upperLobe.rotation.y = Math.PI / 2;
        upperLobe.position.set(0, 0.12, -0.2);
        tailPivot.add(upperLobe);

        const lowerLobe = createFinMesh(0.72, 0.45, 0.4, finMat);
        lowerLobe.rotation.y = Math.PI / 2;
        lowerLobe.rotation.z = Math.PI;
        lowerLobe.position.set(0, -0.05, -0.15);
        tailPivot.add(lowerLobe);

        g.add(tailPivot);
        g.userData.tailPivot = tailPivot;
        g.userData.pectPivots = pectPivotRefs;
        return g;
      }

      function createBarracuda() {
        if (cudaTemplate) {
          const g = cudaTemplate.clone();
          g.userData.tailPivot = null;
          return g;
        }
        const g = new THREE.Group();
        const silverMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.22 });
        const darkBackMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.35 });

        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 4.4, 10), silverMat);
        body.rotation.x = Math.PI / 2;
        g.add(body);

        const back = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.14, 4.3, 8), darkBackMat);
        back.rotation.x = Math.PI / 2;
        back.position.y = 0.06;
        g.add(back);

        const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.21, 1.35, 8), silverMat);
        jaw.rotation.x = Math.PI / 2;
        jaw.position.z = 2.8;
        g.add(jaw);

        for (let b = -1.4; b <= 1.2; b += 0.45) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.08), darkBackMat);
          bar.position.set(0, 0.08, b);
          g.add(bar);
        }

        const tailPivot = new THREE.Group();
        tailPivot.position.z = -2.2;
        const fork = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.95, 4), darkBackMat);
        fork.rotation.x = Math.PI / 2;
        fork.scale.set(0.2, 1.0, 1.0);
        fork.position.z = -0.42;
        tailPivot.add(fork);
        g.add(tailPivot);
        g.userData.tailPivot = tailPivot;
        return g;
      }

      function createSpinyLobster() {
        const g = new THREE.Group();
        const shellMat = new THREE.MeshStandardMaterial({ map: textures.lobsterTex, color: 0xc06a34, roughness: 0.48, metalness: 0.12 });
        const creamMat = new THREE.MeshStandardMaterial({ color: 0xe8d494, roughness: 0.4 });
        const spineMat = new THREE.MeshStandardMaterial({ color: 0xf0e3b8, roughness: 0.35 });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x1c120c, roughness: 0.6 });

        const carapace = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.27, 0.95, 10), shellMat);
        carapace.rotation.x = Math.PI / 2;
        g.add(carapace);
        const rostrum = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.3, 6), shellMat);
        rostrum.rotation.x = Math.PI / 2;
        rostrum.position.set(0, 0.1, 0.62);
        g.add(rostrum);

        for (const side of [-1, 1]) {
          const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.14, 5), shellMat);
          stalk.rotation.z = side * 0.5;
          stalk.position.set(side * 0.13, 0.16, 0.42);
          g.add(stalk);
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), darkMat);
          eye.position.set(side * 0.155, 0.23, 0.42);
          g.add(eye);
        }

        for (let sp = 0; sp < 5; sp++) {
          for (const side of [-1, 1]) {
            const spine = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.1, 4), spineMat);
            spine.position.set(side * (0.24 - sp * 0.008), 0.16, 0.3 - sp * 0.13);
            spine.rotation.z = side * 0.7;
            g.add(spine);
          }
        }

        const legs = [];
        for (let li = 0; li < 5; li++) {
          for (const side of [-1, 1]) {
            const hip = new THREE.Group();
            hip.position.set(side * 0.2, -0.06, 0.32 - li * 0.17);
            const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.3, 5), shellMat);
            upper.rotation.z = side * 1.35;
            upper.rotation.y = side * 0.3;
            upper.position.set(side * 0.12, -0.1, 0);
            hip.add(upper);
            const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.3, 5), shellMat);
            lower.position.set(side * 0.21, -0.21, 0);
            lower.rotation.z = side * 0.25;
            hip.add(lower);
            const joint = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), creamMat);
            joint.position.set(side * 0.21, -0.2, 0);
            hip.add(joint);
            g.add(hip);
            legs.push(hip);
          }
        }

        const antL = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 1.9, 5), shellMat);
        antL.rotation.x = Math.PI / 2 - 0.25;
        antL.rotation.z = 0.28;
        antL.position.set(0.26, 0.2, 1.15);
        g.add(antL);

        const antR = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 1.9, 5), shellMat);
        antR.rotation.x = Math.PI / 2 - 0.25;
        antR.rotation.z = -0.28;
        antR.position.set(-0.26, 0.2, 1.15);
        g.add(antR);

        for (const side of [-1, 1]) {
          const antl = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.55, 4), shellMat);
          antl.rotation.x = Math.PI / 2 - 0.5;
          antl.rotation.z = side * 0.45;
          antl.position.set(side * 0.1, 0.14, 0.62);
          g.add(antl);
        }

        const tailPivot = new THREE.Group();
        tailPivot.position.set(0, -0.05, -0.5);
        for (let seg = 0; seg < 5; seg++) {
          const s = new THREE.Mesh(new THREE.CylinderGeometry(0.155 - seg * 0.012, 0.19 - seg * 0.014, 0.15, 8), shellMat);
          s.rotation.x = Math.PI / 2 - 0.1;
          s.position.set(0, -0.02, -0.06 - seg * 0.15);
          tailPivot.add(s);
          for (const side of [-1, 1]) {
            const spot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 5, 5), creamMat);
            spot.position.set(side * (0.14 - seg * 0.01), 0.05, -0.06 - seg * 0.15);
            tailPivot.add(spot);
          }
        }
        const fanGroup = new THREE.Group();
        fanGroup.position.set(0, -0.06, -0.85);
        const telson = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.4, 6), shellMat);
        telson.rotation.x = -Math.PI / 2 - 0.5;
        fanGroup.add(telson);
        for (const side of [-1, 1]) {
          const uropod = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 6), shellMat);
          uropod.rotation.x = -Math.PI / 2 - 0.55;
          uropod.rotation.z = side * 0.5;
          uropod.position.set(side * 0.1, 0.01, 0);
          fanGroup.add(uropod);
        }
        tailPivot.add(fanGroup);
        g.add(tailPivot);

        g.userData.antL = antL;
        g.userData.antR = antR;
        g.userData.tailPivot = tailPivot;
        g.userData.legs = legs;

        g.userData.carapaceInches = Math.round((2.3 + Math.random() * 1.5) * 10) / 10;
        g.userData.berried = Math.random() < 0.18;
        g.userData.lobsterCollected = false;
        if (g.userData.berried) {
          const eggMat = new THREE.MeshStandardMaterial({ color: 0xff8c1a, roughness: 0.55 });
          for (let e = 0; e < 5; e++) {
            const egg = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), eggMat);
            egg.position.set((e % 2 === 0 ? 0.09 : -0.09), -0.02, -0.12 - e * 0.13);
            egg.scale.set(1, 0.75, 1.4);
            tailPivot.add(egg);
          }
        }
        return registerWildlife(g, 'lobster');
      }

      let flounderSkinTex = null;
      function getFlounderSkinTexture() {
        if (flounderSkinTex) return flounderSkinTex;
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const x = c.getContext('2d');
        x.fillStyle = '#8a7a58';
        x.fillRect(0, 0, 256, 256);
        for (let b = 0; b < 46; b++) {
          const r = 8 + Math.random() * 26;
          x.fillStyle = Math.random() < 0.55
            ? `rgba(${60+Math.floor(Math.random()*30)},${50+Math.floor(Math.random()*25)},${32+Math.floor(Math.random()*18)},${0.35+Math.random()*0.3})`
            : `rgba(${190+Math.floor(Math.random()*40)},${175+Math.floor(Math.random()*30)},${140+Math.floor(Math.random()*30)},${0.25+Math.random()*0.3})`;
          x.beginPath();
          x.ellipse(Math.random()*256, Math.random()*256, r, r*(0.5+Math.random()*0.6), Math.random()*Math.PI, 0, Math.PI*2);
          x.fill();
        }
        for (let s = 0; s < 9; s++) {
          const sx = Math.random()*256, sy = Math.random()*256, r = 5 + Math.random()*7;
          x.fillStyle = 'rgba(40,32,22,0.85)';
          x.beginPath(); x.ellipse(sx, sy, r, r*0.8, 0, 0, Math.PI*2); x.fill();
          x.fillStyle = 'rgba(225,215,185,0.9)';
          x.beginPath(); x.ellipse(sx, sy, r*0.45, r*0.38, 0, 0, Math.PI*2); x.fill();
        }
        for (let p = 0; p < 900; p++) {
          x.fillStyle = Math.random() < 0.5 ? 'rgba(35,28,20,0.25)' : 'rgba(215,200,170,0.2)';
          x.fillRect(Math.random()*256, Math.random()*256, 2, 2);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        flounderSkinTex = tex;
        return tex;
      }
      function createFlounder() {
        const g = new THREE.Group();
        const camoMat = new THREE.MeshStandardMaterial({
          map: getFlounderSkinTexture(), roughness: 0.88, metalness: 0.03
        });
        const finMat = new THREE.MeshStandardMaterial({
          map: getFlounderSkinTexture(), color: 0xcbbfa4, roughness: 0.8,
          side: THREE.DoubleSide, transparent: true, opacity: 0.88
        });

        const bodyGeo = new THREE.SphereGeometry(0.5, 18, 12);
        const bodyPos = bodyGeo.attributes.position;
        for (let vi = 0; vi < bodyPos.count; vi++) {
          const px = bodyPos.getX(vi), pz = bodyPos.getZ(vi);
          const taper = 1 - Math.pow(Math.abs(pz) / 0.5, 2.2) * 0.55;
          const nosePinch = pz > 0 ? 1 - pz * 0.22 : 1;
          bodyPos.setX(vi, px * 0.9 * taper * nosePinch);
          bodyPos.setY(vi, bodyPos.getY(vi) * 0.085 * (bodyPos.getY(vi) > 0 ? 1.15 : 0.9));
        }
        bodyGeo.computeVertexNormals();
        const body = new THREE.Mesh(bodyGeo, camoMat);
        body.scale.set(1, 1, 1.15);
        g.add(body);

        const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xd9cfb8 });
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0c0f14 });
        for (const [ex, ez] of [[0.13, 0.42], [0.155, 0.30]]) {
          const socket = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), eyeWhiteMat);
          socket.position.set(ex, 0.052, ez);
          g.add(socket);
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeMat);
          eye.position.set(ex, 0.062, ez);
          g.add(eye);
        }
        const mouth = new THREE.Mesh(
          new THREE.BoxGeometry(0.035, 0.012, 0.16),
          new THREE.MeshBasicMaterial({ color: 0x2a2016 })
        );
        mouth.position.set(0.16, -0.008, 0.47);
        g.add(mouth);

        const finSegs = [];
        const mkFin = (side) => {
          for (let s = 0; s < 7; s++) {
            const fz = -0.52 + s * 0.145;
            const seg = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.13, 1, 1), finMat);
            seg.rotation.x = -Math.PI / 2;
            seg.rotation.z = side * 0.25;
            seg.position.set(side * (0.30 - Math.abs(fz) * 0.28), 0.012, fz);
            g.add(seg);
            finSegs.push(seg);
          }
        };
        mkFin(1); mkFin(-1);

        const tailFin = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.2, 3, 2), finMat);
        tailFin.rotation.x = -Math.PI / 2;
        tailFin.position.set(-0.02, 0.008, -0.62);
        g.add(tailFin);

        const pect = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.22, 3, 2), finMat);
        pect.rotation.x = -Math.PI / 2;
        pect.rotation.z = 0.2;
        pect.position.set(0.05, 0.03, 0.16);
        g.add(pect);

        g.userData.pect = pect;
        g.userData.tailFin = tailFin;
        g.userData.finSegs = finSegs;
        g.userData.fleeT = 0;
        g.userData.fleeVec = new THREE.Vector3();
        return g;
      }

      function createSeaTurtle() {
        const g = new THREE.Group();
        const shellMat = new THREE.MeshStandardMaterial({ color: 0x3f4e38, roughness: 0.55 });
        const skinMat = new THREE.MeshStandardMaterial({ color: 0x6b7c59, roughness: 0.65 });

        const shell = new THREE.Mesh(new THREE.SphereGeometry(1.35, 16, 12), shellMat);
        shell.scale.set(1.05, 0.42, 1.35);
        g.add(shell);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), skinMat);
        head.scale.set(0.85, 0.8, 1.3);
        head.position.set(0, -0.05, 1.95);
        g.add(head);

        const flipL = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.48), skinMat);
        flipL.position.set(1.35, -0.1, 0.65);
        flipL.rotation.y = -0.35;
        g.add(flipL);

        const flipR = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.48), skinMat);
        flipR.position.set(-1.35, -0.1, 0.65);
        flipR.rotation.y = 0.35;
        g.add(flipR);

        g.userData.flipL = flipL;
        g.userData.flipR = flipR;
        return g;
      }

      function createEagleRay() {
        if (stingrayTemplate) {
          const g = stingrayTemplate.clone();
          g.userData.isModel = true;
          return g;
        }
        const g = new THREE.Group();
        const wingMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, side: THREE.DoubleSide });
        const spotMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });

        const wingGeo = new THREE.PlaneGeometry(5.6, 2.8, 12, 6);
        wingGeo.rotateX(-Math.PI / 2);
        const wing = new THREE.Mesh(wingGeo, wingMat);
        g.add(wing);

        for (let s = 0; s < 14; s++) {
          const dot = new THREE.Mesh(new THREE.CircleGeometry(0.09, 6), spotMat);
          dot.rotation.x = -Math.PI / 2;
          dot.position.set((Math.random() - 0.5) * 3.8, 0.03, (Math.random() - 0.5) * 1.6);
          g.add(dot);
        }

        const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.06, 4.2, 6), wingMat);
        tail.rotation.x = Math.PI / 2;
        tail.position.z = -2.8;
        g.add(tail);

        g.userData.wingGeo = wingGeo;
        return g;
      }

      function createFishSchool(count, colorHex, centerPos, radius) {
        const schoolGroup = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.6, roughness: 0.25 });
        const finMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, side: THREE.DoubleSide });

        const members = [];
        for (let i = 0; i < count; i++) {
          let fish, tail = null;
          if (yellowtailTemplate) {
            fish = yellowtailTemplate.clone();
          } else {
            fish = new THREE.Group();
            const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), bodyMat);
            body.scale.set(0.38, 0.85, 2.3);
            fish.add(body);

            tail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.45, 3), finMat);
            tail.rotation.x = Math.PI / 2;
            tail.scale.set(0.2, 1.0, 1.0);
            tail.position.z = -0.62;
            fish.add(tail);
          }

          const offset = new THREE.Vector3(
            (Math.random() - 0.5) * 9,
            (Math.random() - 0.5) * 4.5,
            (Math.random() - 0.5) * 9
          );
          fish.position.copy(offset);
          fish.userData = { offset, tail, phase: Math.random() * Math.PI * 2 };
          schoolGroup.add(fish);
          members.push(fish);
        }
        worldGroup.add(schoolGroup);
        return {
          group: schoolGroup,
          members,
          center: centerPos.clone(),
          radius,
          angle: Math.random() * Math.PI * 2,
          // Angular speed derived from a realistic cruising speed (~1.6-2.4 ft/s)
          // instead of a raw rad/s, so big-radius schools don't blast around at 4+ kt.
          speed: (1.6 + Math.random() * 0.8) / Math.max(6, radius)
        };
      }

      function createBaitFishSchool(count, centerPos, radius) {
        const schoolGroup = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.18 });
        const members = [];
        for (let i = 0; i < count; i++) {
          const fish = baitTemplate
            ? baitTemplate.clone()
            : new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.52, 5), bodyMat);
          if (!baitTemplate) fish.rotation.x = Math.PI / 2;
          const r = Math.pow(Math.random(), 0.6) * 7.5;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const offset = new THREE.Vector3(
            r * Math.sin(phi) * Math.cos(theta),
            r * Math.cos(phi) * 0.65,
            r * Math.sin(phi) * Math.sin(theta)
          );
          fish.position.copy(offset);
          fish.userData = { offset, phase: Math.random() * Math.PI * 2 };
          schoolGroup.add(fish);
          members.push(fish);
        }
        worldGroup.add(schoolGroup);
        return {
          group: schoolGroup,
          members,
          center: centerPos.clone(),
          radius,
          angle: Math.random() * Math.PI * 2,
          // Baitfish mill at ~2-3 ft/s sustained (they sprint much faster only in bursts)
          speed: (2.0 + Math.random() * 1.0) / Math.max(6, radius)
        };
      }

      function createCoralFormation(type, size) {
        const g = new THREE.Group();
        if (type === 'sponge') {
          // Encrusting / boring sponge colonies: low lumpy mounds, orange-tan or slate
          const spongeHue = Math.random();
          const mat = new THREE.MeshStandardMaterial({
            color: spongeHue < 0.5 ? 0xc07a3a : (spongeHue < 0.8 ? 0x9aa7a0 : 0x8a6f52),
            roughness: 0.92
          });
          const mounds = 2 + Math.floor(Math.random() * 3);
          for (let m = 0; m < mounds; m++) {
            const mound = new THREE.Mesh(new THREE.SphereGeometry(size * (0.45 + Math.random() * 0.4), 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mat);
            mound.position.set((Math.random() - 0.5) * size * 0.7, 0, (Math.random() - 0.5) * size * 0.7);
            mound.scale.y = 0.5 + Math.random() * 0.3;
            g.add(mound);
          }
        } else if (type === 'seawhip') {
          // Sea whips: slender purple/violet unbranched rods from a common holdfast
          const mat = new THREE.MeshStandardMaterial({ color: 0x7b5fae, roughness: 0.7 });
          const whips = 4 + Math.floor(Math.random() * 5);
          for (let b = 0; b < whips; b++) {
            const h = size * (1.1 + Math.random() * 0.9);
            const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.16, h, 5), mat);
            arm.position.set((Math.random() - 0.5) * size * 0.8, h * 0.45, (Math.random() - 0.5) * size * 0.8);
            arm.rotation.set((Math.random() - 0.5) * 0.55, Math.random() * Math.PI, (Math.random() - 0.5) * 0.55);
            g.add(arm);
          }
        } else if (type === 'searod') {
          // Sea rods: tan/gold branching octocorals
          const mat = new THREE.MeshStandardMaterial({ color: 0xb99a5c, roughness: 0.75 });
          const colonies = 3 + Math.floor(Math.random() * 3);
          for (let s = 0; s < colonies; s++) {
            const h = size * (0.9 + Math.random() * 0.9);
            const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, h, 6), mat);
            base.position.set((Math.random() - 0.5) * size * 0.9, h * 0.45, (Math.random() - 0.5) * size * 0.9);
            g.add(base);
            const twigs = 2 + Math.floor(Math.random() * 3);
            for (let t2 = 0; t2 < twigs; t2++) {
              const th = h * (0.35 + Math.random() * 0.3);
              const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, th, 5), mat);
              twig.position.set(base.position.x + (Math.random() - 0.5) * 0.4, h * 0.75 + th * 0.2, base.position.z + (Math.random() - 0.5) * 0.4);
              twig.rotation.set((Math.random() - 0.5) * 0.6, 0, (Math.random() - 0.5) * 0.6);
              g.add(twig);
            }
          }
        } else {
          // Algae tuft: olive-green blades (Sargassum / macroalgae) clinging to hardbottom
          const mat = new THREE.MeshStandardMaterial({ color: 0x5f6f34, roughness: 0.85, side: THREE.DoubleSide });
          const blades = 8 + Math.floor(Math.random() * 7);
          for (let t = 0; t < blades; t++) {
            const bh = size * (0.8 + Math.random() * 1.1);
            const blade = new THREE.Mesh(new THREE.ConeGeometry(0.1, bh, 4), mat);
            blade.position.set((Math.random() - 0.5) * size * 0.85, bh * 0.42, (Math.random() - 0.5) * size * 0.85);
            blade.rotation.set((Math.random() - 0.5) * 0.5, Math.random() * Math.PI, (Math.random() - 0.5) * 0.5);
            blade.scale.z = 0.35;
            g.add(blade);
          }
        }
        return g;
      }

      // =========================================================================
      // =========================================================================
      function buildUnderwaterWorld() {
        wildlifeSlots.forEach(slots => slots.forEach(releaseWildlifeMixer));
        scene.remove(worldGroup);
        worldGroup.traverse((obj) => {
          if (obj.geometry && !obj.geometry.userData.sharedWildlife) obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) obj.material.forEach(m => { if (!m.userData.sharedWildlife) m.dispose(); });
            else if (!obj.material.userData.sharedWildlife) obj.material.dispose();
          }
        });

        worldGroup = new THREE.Group();
        scene.add(worldGroup);
        teethObjects = [];
        kelpMeshes = [];
        seagrassWind = [];
        sharks = [];
        barracudas = [];
        lobsters = [];
        reefResidents = [];
        wildlifeSlots.clear();
        hidingFish = [];
        flounders = [];
        seaTurtles = [];
        eagleRays = [];
        fishSchools = [];
        baitSchools = [];
        rockColliders = [];
        overheadColliders = [];
        reelReset();
        bubbleParticles = [];
        siltParticles = [];
        sparkleParticles = [];
        hiddenDebris = [];
        terrainSeed = Math.random() * 100;
        const habitat = siteHabitat();
        // Preserve each site's terrain family while varying individual outcrops.
        if (habitat.mode === 'ridge') {
          terrainMode = 'ridge';
          ledgePatches = [];
        } else {
          terrainMode = 'patches';
          ledgePatches = [];
          const nP = habitat.patches;   // 3-5 big patches across the site
          for (let p = 0; p < nP; p++) {
            ledgePatches.push({
              x: p === 0 ? 0 : (Math.random() - 0.5) * 280,
              z: p === 0 ? 0 : (Math.random() - 0.5) * 280,
              rx: 26 + Math.random() * 44,
              rz: 16 + Math.random() * 30,
              rot: Math.random() * Math.PI,
              h: 2.2 + Math.random() * 1.5,
              seed: Math.random() * 10
            });
          }
        }

        const surfGeo = new THREE.PlaneGeometry(640, 640, 32, 32);
        surfGeo.rotateX(Math.PI / 2);
        const surfMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide
        });
        waterSurfaceMesh = new THREE.Mesh(surfGeo, surfMat);
        waterSurfaceMesh.position.y = 0;
        worldGroup.add(waterSurfaceMesh);

        boatGroup = new THREE.Group();
        const hullMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });
        const keelMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45 });
        const stripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
        const deckMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 });

        const hull = new THREE.Mesh(new THREE.BoxGeometry(11.5, 4.4, 28), hullMat);
        hull.position.set(0, 0.7, 4);
        boatGroup.add(hull);

        const deck = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.4, 26.5), deckMat);
        deck.position.set(0, 2.9, 4);
        boatGroup.add(deck);

        const cabin = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.8, 9.5), hullMat);
        cabin.position.set(0, 4.8, -1.5);
        boatGroup.add(cabin);

        const bowShape = new THREE.Shape();
        bowShape.moveTo(0, 20.6);
        bowShape.quadraticCurveTo(4.4, 18.0, 5.68, 9.6);
        bowShape.quadraticCurveTo(0.0, 8.8, -5.68, 9.6);
        bowShape.quadraticCurveTo(-4.4, 18.0, 0, 20.6);
        const bowGeo = new THREE.ExtrudeGeometry(bowShape, { depth: 4.4, bevelEnabled: false });
        bowGeo.rotateX(-Math.PI / 2);
        const bow = new THREE.Mesh(bowGeo, hullMat);
        bow.position.set(0, -1.5, 0);
        boatGroup.add(bow);

        const bowDeckGeo = new THREE.ShapeGeometry(bowShape);
        bowDeckGeo.rotateX(-Math.PI / 2);
        const bowDeck = new THREE.Mesh(bowDeckGeo, deckMat);
        bowDeck.position.set(0, 2.92, 0);
        boatGroup.add(bowDeck);

        const bowRailGeo = new THREE.ExtrudeGeometry(bowShape, { depth: 0.55, bevelEnabled: false });
        bowRailGeo.rotateX(-Math.PI / 2);
        const bowRail = new THREE.Mesh(bowRailGeo, stripeMat);
        bowRail.scale.set(1.035, 1, 1.012);
        bowRail.position.set(0, -0.62, 0.18);
        boatGroup.add(bowRail);

        const keel = new THREE.Mesh(new THREE.BoxGeometry(11.0, 1.7, 26), keelMat);
        keel.position.set(0, -1.8, 4);
        boatGroup.add(keel);

        const stripe = new THREE.Mesh(new THREE.BoxGeometry(11.7, 0.55, 28.2), stripeMat);
        stripe.position.set(0, -0.35, 4);
        boatGroup.add(stripe);

        const swimPlat = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.45, 2.4), hullMat);
        swimPlat.position.set(0, 0.1, 18.8);
        boatGroup.add(swimPlat);

        const ladderMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
        for (const side of [-1.25, 1.25]) {
          const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 6.4, 8), ladderMat);
          rail.position.set(side, -3.1, 19.8);
          boatGroup.add(rail);
        }
        for (let r = 0; r < 4; r++) {
          const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.5, 8), ladderMat);
          rung.rotation.z = Math.PI / 2;
          rung.position.set(0, -1.6 - r * 1.35, 19.8);
          boatGroup.add(rung);
        }
        worldGroup.add(boatGroup);

        const approxAnchorPos = getAnchorLinePointAtY(-game.bottomDepth);
        const floorGeo = new THREE.PlaneGeometry(FLOOR_SIZE, FLOOR_SIZE, FLOOR_SEGS, FLOOR_SEGS);
        floorGeo.rotateX(-Math.PI / 2);
        const posAttr = floorGeo.attributes.position;
        floorHeights = new Float32Array(posAttr.count);
        const colors = [];
        const riverbedGravel = new THREE.Color(0x7c7156);
        const horizonColor = new THREE.Color(game.visProfile.bottomTint);

        for (let i = 0; i < posAttr.count; i++) {
          const x = posAttr.getX(i);
          const z = posAttr.getZ(i);
          const y = getSeabedY(x, z);
          posAttr.setY(i, y);
          floorHeights[i] = y;

          const gravelC = floorColorAt(x, z);
          const distFromCenter = Math.hypot(x - approxAnchorPos.x, z - approxAnchorPos.z);
          const edgeBlend = Math.max(0, Math.min(1, (distFromCenter - 170) / 135));
          const finalC = gravelC.lerp(horizonColor, edgeBlend * 0.85);
          colors.push(finalC.r, finalC.g, finalC.b);
        }
        floorGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        floorGeo.computeVertexNormals();

        floorMesh = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({
          map: textures.sandTex,
          bumpMap: textures.sandBump,
          bumpScale: 0.14,
          vertexColors: true,
          roughness: 0.93,
          metalness: 0.03
        }));
        worldGroup.add(floorMesh);

        const stripN = 140, stripW = 12, stripHalf = 21;
        const sVerts = [], sUvs = [], sIdx = [];
        for (let i = 0; i <= stripN; i++) {
          const x = -FLOOR_SIZE / 2 + (i / stripN) * FLOOR_SIZE;
          const zc = 12 + Math.sin(x * 0.038 + terrainSeed) * 18 / 0.85;
          for (let j = 0; j <= stripW; j++) {
            const la = -stripHalf + (j / stripW) * stripHalf * 2;
            const z = zc + la / 0.85;
            sVerts.push(x, getSeabedY(x, z) + 0.06, z);
            sUvs.push(x * 0.11, la * 0.16);
          }
        }
        for (let i = 0; i < stripN; i++) {
          for (let j = 0; j < stripW; j++) {
            const a = i * (stripW + 1) + j;
            const b = a + 1;
            const cIdx = a + stripW + 1;
            const d = cIdx + 1;
            sIdx.push(a, b, cIdx, b, d, cIdx);
          }
        }
        const stripGeo = new THREE.BufferGeometry();
        stripGeo.setAttribute('position', new THREE.Float32BufferAttribute(sVerts, 3));
        stripGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sUvs, 2));
        stripGeo.setIndex(sIdx);
        stripGeo.computeVertexNormals();
        const stripMesh = new THREE.Mesh(stripGeo, new THREE.MeshStandardMaterial({
          map: textures.gravelTex,
          bumpMap: textures.gravelTex,
          bumpScale: 0.1,
          color: 0xa89b7d,
          roughness: 0.96,
          metalness: 0.03
        }));
        stripMesh.renderOrder = 1;
        if (habitat.mode === 'ridge') worldGroup.add(stripMesh);
        else { stripGeo.dispose(); stripMesh.material.dispose(); }

        const caustGeo = floorGeo.clone();
        const caustMesh = new THREE.Mesh(caustGeo, new THREE.MeshBasicMaterial({
          map: textures.causticsTex,
          transparent: true,
          opacity: Math.max(0.03, (game.visProfile.bottomVisFt / 85) * 0.16),
          blending: THREE.AdditiveBlending,
          depthWrite: false
        }));
        caustMesh.position.y = 0.05;
        caustMesh.userData.baseOpacity = caustMesh.material.opacity;
        worldGroup.add(caustMesh);
        causticsMesh = caustMesh;

        const linePoints = [];
        const steps = 32;
        const anchorBasePos = getAnchorLinePointAtY(-game.bottomDepth);
        const seabedAtAnchor = getRenderedFloorY(anchorBasePos.x, anchorBasePos.z);

        for (let i = 0; i <= steps; i++) {
          const y = -1.5 + (i / steps) * (seabedAtAnchor + 1.5);
          linePoints.push(getAnchorLinePointAtY(y));
        }
        const curve = new THREE.CatmullRomCurve3(linePoints);
        const ropeGeo = new THREE.TubeGeometry(curve, 44, 0.065, 6, false);
        const ropeMat = new THREE.MeshStandardMaterial({
          map: textures.ropeTex,
          color: 0xfef08a,
          roughness: 0.72
        });
        worldGroup.add(new THREE.Mesh(ropeGeo, ropeMat));

        ropeHitProxy = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 44, 0.55, 8, false),
          new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
        );
        ropeHitProxy.visible = false;
        worldGroup.add(ropeHitProxy);

        const stopPos = getAnchorLinePointAtY(-15);
        const buoyGroup = new THREE.Group();
        buoyGroup.position.copy(stopPos);
        const buoyBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, 0.85, 12),
          new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x9a3412, emissiveIntensity: 0.45, roughness: 0.35 })
        );
        buoyGroup.add(buoyBody);
        const buoyBand = new THREE.Mesh(
          new THREE.CylinderGeometry(0.33, 0.33, 0.24, 12),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        buoyGroup.add(buoyBand);
        safetyBuoyMesh = buoyGroup;
        worldGroup.add(buoyGroup);

        const o2Pos = getAnchorLinePointAtY(-10);
        o2StationPos = game.hasO2Rig ? o2Pos.clone() : null;
        const o2Group = new THREE.Group();
        o2Group.position.copy(o2Pos);
        const o2Tether = new THREE.Mesh(
          new THREE.CylinderGeometry(0.028, 0.028, 1.0, 6),
          new THREE.MeshStandardMaterial({ color: 0x8b95a3, roughness: 0.45, metalness: 0.7 })
        );
        o2Tether.position.y = 0.5;
        o2Group.add(o2Tether);
        const o2SteelMat = new THREE.MeshStandardMaterial({ color: 0xc9d1d9, metalness: 0.85, roughness: 0.2 });
        const o2Tank = new THREE.Mesh(
          new THREE.CylinderGeometry(0.185, 0.185, 1.05, 16),
          o2SteelMat
        );
        o2Tank.position.set(0.55, -0.2, 0);
        o2Tank.rotation.z = 0.18;
        o2Group.add(o2Tank);
        const o2Shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 8), o2SteelMat);
        o2Shoulder.scale.set(1, 0.45, 1);
        o2Shoulder.position.y = 0.525;
        o2Tank.add(o2Shoulder);
        const o2Band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.189, 0.189, 0.14, 16),
          new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.4, metalness: 0.15 })
        );
        o2Band.position.y = 0.32;
        o2Tank.add(o2Band);
        const o2Valve = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.075, 0.14, 10),
          new THREE.MeshStandardMaterial({ color: 0xa8b0ba, metalness: 0.9, roughness: 0.18 })
        );
        o2Valve.position.set(0.585, 0.56, 0);
        o2Valve.rotation.z = 0.18;
        o2Group.add(o2Valve);
        const o2Knob = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.035, 0.07, 8),
          new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45 })
        );
        o2Knob.position.set(0.585, 0.66, 0);
        o2Group.add(o2Knob);
        const o2FirstStage = new THREE.Mesh(
          new THREE.CylinderGeometry(0.085, 0.085, 0.12, 10),
          new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.9, roughness: 0.25 })
        );
        o2FirstStage.rotation.z = Math.PI / 2;
        o2FirstStage.position.set(0.68, 0.5, 0);
        o2Group.add(o2FirstStage);
        const o2HoseCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.72, 0.46, 0),
          new THREE.Vector3(0.35, 0.15, 0.12),
          new THREE.Vector3(-0.1, -0.3, 0.08),
          new THREE.Vector3(-0.42, -0.5, 0)
        ]);
        const o2Hose = new THREE.Mesh(
          new THREE.TubeGeometry(o2HoseCurve, 22, 0.03, 8, false),
          new THREE.MeshStandardMaterial({ color: 0x14181c, roughness: 0.75 })
        );
        o2Group.add(o2Hose);
        const o2RegGroup = new THREE.Group();
        o2RegGroup.position.set(-0.42, -0.58, 0);
        const o2RegBody = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshStandardMaterial({ color: 0x1c2127, roughness: 0.5 }));
        o2RegBody.scale.set(1, 1.25, 0.7);
        o2RegGroup.add(o2RegBody);
        const o2Purge = new THREE.Mesh(
          new THREE.CircleGeometry(0.075, 12),
          new THREE.MeshStandardMaterial({ color: 0x2b3440, roughness: 0.35, metalness: 0.4 })
        );
        o2Purge.position.set(0, -0.09, 0.075);
        o2RegGroup.add(o2Purge);
        const o2Mouth = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.045, 0.14, 8),
          new THREE.MeshStandardMaterial({ color: 0x0e1114, roughness: 0.6 })
        );
        o2Mouth.position.set(0, 0.17, 0);
        o2Mouth.rotation.z = 0.5;
        o2RegGroup.add(o2Mouth);
        o2Group.add(o2RegGroup);
        o2HaloRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.2, 0.014, 6, 24),
          new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.5 })
        );
        o2HaloRing.position.set(-0.42, -0.58, 0.05);
        o2HaloRing.visible = false;
        o2Group.add(o2HaloRing);
        const o2Tag = new THREE.Mesh(
          new THREE.PlaneGeometry(0.5, 0.3),
          new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide })
        );
        o2Tag.position.set(0, -0.75, 0);
        o2Group.add(o2Tag);
        if (game.hasO2Rig) worldGroup.add(o2Group);

        const anchorPos = getAnchorLinePointAtY(seabedAtAnchor);
        const anchorFloorY = getRenderedFloorY(anchorPos.x, anchorPos.z);
        reelAnchorPos = new THREE.Vector3(anchorPos.x, anchorFloorY + 0.4, anchorPos.z);
        const anchorGroup = new THREE.Group();
        // Real ledge anchor: ~2 ft across the stock/flukes (halved model).
        anchorGroup.scale.setScalar(0.5);
        anchorGroup.position.set(anchorPos.x, anchorFloorY + 0.15, anchorPos.z);
        const ironMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.45 });
        const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 5.2, 8), ironMat);
        shank.rotation.z = 0.75;
        anchorGroup.add(shank);
        const stock = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.2, 8), ironMat);
        stock.rotation.x = Math.PI / 2;
        stock.position.set(1.4, 1.4, 0);
        anchorGroup.add(stock);
        for (const side of [-0.75, 0.75]) {
          const fluke = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.3, 3), ironMat);
          fluke.position.set(-1.5, -0.75, side);
          fluke.rotation.z = -1.15;
          anchorGroup.add(fluke);
        }
        worldGroup.add(anchorGroup);

        const rockMat = new THREE.MeshStandardMaterial({ map: textures.rockTex, roughness: 0.88, metalness: 0.06 });
        /* NC hardbottom geology: Oligocene moldic sandy limestone — karstic scarps,
           solution holes, storm-broken angular boulders, tilted slab ledges.
           Rock archetypes below mirror that: boulder / spire / ledge / hole. */
        const rockMatFlat = rockMat.clone();
        rockMatFlat.flatShading = true;
        // Temperate NC hardbottom life: sea whips, sea rods, encrusting sponges, algae tufts.
        // No tropical brain/staghorn coral this far north — the "live rock" here is octocorals.
        const coralTypes = ['sponge', 'seawhip', 'searod', 'algae'];
        const upVec = new THREE.Vector3(0, 1, 0);

        // Deterministic per-vertex jitter: displaces along the normal by a position hash
        function jitterRockGeo(geo, mag, seed) {
          const pos = geo.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
            const h1 = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + seed) * 43758.5453;
            const h2 = Math.sin(x * 93.989 + y * 67.345 + z * 11.135 + seed * 1.7) * 24634.6345;
            const d1 = ((h1 - Math.floor(h1)) * 2 - 1) * mag;
            const d2 = ((h2 - Math.floor(h2)) * 2 - 1) * mag * 0.7;
            const len = Math.hypot(x, y, z) || 1;
            pos.setXYZ(i, x + (x / len) * d1, y + (y / len) * d2, z + (z / len) * d1);
          }
          geo.computeVertexNormals();
          return geo;
        }

        // Irregular flat slab: a low-poly disc whose rim vertices are hashed into a
        // lumpy organic outline — no right angles, no straight edges, no perfect box.
        function makeIrregularSlabGeo(w, d, h, seed) {
          const sides = 6 + Math.floor(Math.random() * 3);
          const geo = new THREE.CylinderGeometry(1, 0.86, h, sides, 1);
          const pos = geo.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i), z = pos.getZ(i);
            if (Math.hypot(x, z) < 0.001) continue;   // cap centers stay put
            const ang = Math.atan2(z, x);
            const key = Math.round(ang * 997);        // shared seam verts hash the same
            const h1 = Math.sin(key * 12.9898 + seed) * 43758.5453;
            const h2 = Math.sin(key * 93.989 + seed * 1.7) * 24634.6345;
            const rr = 0.78 + (h1 - Math.floor(h1)) * 0.45;                        // rim radius 0.78-1.23
            const aOff = ((h2 - Math.floor(h2)) - 0.5) * (Math.PI * 2 / sides) * 0.42;  // rim angle wobble
            const na = ang + aOff;
            pos.setXYZ(i, Math.cos(na) * rr, pos.getY(i), Math.sin(na) * rr);
          }
          geo.scale(w, 1, d);
          geo.computeVertexNormals();
          return geo;
        }

        // Tilted limestone slab: one edge buried, one propped on a boulder —
        // leaves an undercut you can look (and duck) under, like a hardbottom ledge lip.
        function createLedgeSlab(rx, ry, rz, radius, mat) {
          const grp = new THREE.Group();
          const yaw = Math.random() * Math.PI * 2;
          const slabW = radius * (1.7 + Math.random() * 0.8);
          const slabH = 0.5 + Math.random() * 0.55;
          const slabD = radius * (1.2 + Math.random() * 0.6);
          const tilt = 0.16 + Math.random() * 0.16;
          const slabGeo = makeIrregularSlabGeo(slabW / 2, slabD / 2, slabH, rx * 0.37 + rz * 0.11);
          const slab = new THREE.Mesh(slabGeo, mat);
          const lift = 1.15 + Math.random() * 1.25;   // undercut gap in ft
          slab.position.set(0, lift + slabH * 0.5, 0);
          slab.rotation.set(tilt, 0, tilt * 0.6);
          grp.add(slab);
          // Prop boulder under the high edge
          const propGeo = jitterRockGeo(new THREE.IcosahedronGeometry(radius * 0.45, 1), radius * 0.09, rx * 0.77 + rz * 0.53);
          const prop = new THREE.Mesh(propGeo, mat);
          const px = Math.cos(yaw) * slabW * 0.34, pz = Math.sin(yaw) * slabW * 0.34;
          prop.position.set(px, lift * 0.42, pz);
          prop.scale.set(1.15, (lift + 0.3) / (radius * 0.9), 1.0);
          grp.add(prop);
          grp.position.set(rx, ry - 0.1, rz);
          grp.rotation.y = yaw;
          // ceilY = absolute height of the slab's underside (group sits at ry - 0.1)
          const ceilY = (ry - 0.1) + lift + Math.sin(tilt) * slabW * 0.4;
          return { group: grp, propOffset: { x: px, z: pz }, lift, yaw, halfW: slabW / 2, halfD: slabD / 2, ceilY, slabH };
        }

        // Small fish sheltering under a ledge slab / inside a solution hole.
        // They hover in the shade and dart away when the diver gets close.
        function spawnHidingFish(homePos, scale, ceilY) {
          const fish = baitTemplate
            ? baitTemplate.clone()
            : new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.52, 5), new THREE.MeshStandardMaterial({ color: 0xd9c9a3, metalness: 0.7, roughness: 0.25 }));
          if (!baitTemplate) fish.rotation.x = Math.PI / 2;
          else fish.scale.setScalar(scale);   // small ledge-dweller: must fit the physical gap
          fish.position.copy(homePos);
          fish.rotation.y = Math.random() * Math.PI * 2;
          worldGroup.add(fish);
          hidingFish.push({
            m: fish, home: homePos.clone(),
            fleeT: 0, fleeVec: new THREE.Vector3(1, 0, 0),
            phase: Math.random() * Math.PI * 2,
            ceilY: ceilY   // slab underside (absolute Y) so hover never pokes through it
          });
        }

        // Solution-hole rock: karst-hollowed limestone ring you can see through
        function createSolutionHoleRock(radius, mat, seed) {
          const ringGeo = jitterRockGeo(
            new THREE.TorusGeometry(radius * 0.82, radius * 0.44, 6, 9),
            radius * 0.13, seed
          );
          const ring = new THREE.Mesh(ringGeo, mat);
          ring.scale.set(1.0, 0.55 + Math.random() * 0.2, 0.8 + Math.random() * 0.3);
          ring.rotation.x = Math.PI / 2 - (0.25 + Math.random() * 0.5);
          ring.rotation.z = Math.random() * Math.PI * 2;
          return ring;
        }

        /* Onslow Bay hardbottom is LOW-RELIEF: flat limestone pavement with thin
           patchy sand, karstic scarps a few feet high, and fields of small rubble
           blocks clustered around the scarp edges (UNCW 23-Mile sidescan study;
           USACE Onslow Bay geologic framework; Riggs et al. hardbottom papers).
           No scattered giant monoliths — the seafloor reads as broken pavement
           outcrops, so rocks spawn as small clustered blocks with the occasional
           modest feature (slab / solution hole / low spire) per outcrop. */
        function addRubbleBlock(bx, bz, seed) {
          const by = getRenderedFloorY(bx, bz);
          const br = (0.5 + Math.random() * 1.1) * habitat.scale;                  // rubble: 0.5-1.6 ft
          const bh = br * (0.5 + Math.random() * 0.6);           // low relief: ≤ ~1.3 ft
          const geo = jitterRockGeo(new THREE.IcosahedronGeometry(br, 1), br * 0.26, seed);
          geo.scale(0.9 + Math.random() * 0.4, bh / br, 0.8 + Math.random() * 0.4);
          const blk = new THREE.Mesh(geo, rockMatFlat);
          blk.position.set(bx, by + bh * 0.08, bz);
          blk.rotation.set(Math.random() * 0.35, Math.random() * Math.PI, Math.random()  * 0.35);
          worldGroup.add(blk);
          // Only meaningful obstacles get colliders; ankle-height rubble is brushed over
          if (br >= 0.85 && bh >= 0.55) {
            rockColliders.push({ x: bx, y: by, z: bz, radius: br * 0.9, height: bh });
          }
        }

        function addPavementStep(px, pz, seed) {
          const py = getRenderedFloorY(px, pz);
          const sw = 2.2 + Math.random() * 3.4;
          const sd = 1.6 + Math.random() * 2.4;
          const sh = 0.35 + Math.random() * 0.5;                  // exposed pavement lip
          const geo = makeIrregularSlabGeo(sw / 2, sd / 2, sh, seed);
          const step = new THREE.Mesh(geo, rockMatFlat);
          step.position.set(px, py + sh * 0.4, pz);
          step.rotation.set(Math.random() * 0.1, Math.random() * Math.PI, Math.random() * 0.08);
          worldGroup.add(step);
          rockColliders.push({ x: px, y: py, z: pz, radius: Math.max(sw, sd) * 0.4, height: sh * 1.3 });
        }

        for (let c = 0; c < habitat.clusters; c++) {
          const angle = Math.random() * Math.PI * 2;
          // Hardbottom relief is thickest around the ledge the anchor caught:
          // plenty of outcrops near the line, thinning out toward the edges.
          const dist = 8 + 47 * Math.pow(Math.random(), 2.0);
          const cx = anchorPos.x + Math.cos(angle) * dist;
          const cz = anchorPos.z + Math.sin(angle) * dist;
          const spread = 4 + Math.random() * 7;                  // outcrop footprint

          // The rubble band around the outcrop heart
          const nBlocks = 4 + Math.floor(Math.random() * 6);
          for (let b = 0; b < nBlocks; b++) {
            const ba = Math.random() * Math.PI * 2;
            const bd = Math.pow(Math.random(), 0.7) * spread;
            addRubbleBlock(cx + Math.cos(ba) * bd, cz + Math.sin(ba) * bd, cx * 0.31 + cz * 0.17 + b * 3.7);
          }
          // A broken pavement step at roughly half the outcrops
          if (Math.random() < 0.5) addPavementStep(cx + (Math.random() - 0.5) * spread, cz + (Math.random() - 0.5) * spread, cx * 0.77 + cz * 0.53);

          // Live-bottom life rides on the outcrop, not as giant separate stands
          const nFlora = 1 + (Math.random() < 0.6 ? 1 : 0);
          for (let f = 0; f < nFlora; f++) {
            const fa = Math.random() * Math.PI * 2;
            const fd = Math.random() * spread * 0.8;
            const fx = cx + Math.cos(fa) * fd;
            const fz = cz + Math.sin(fa) * fd;
            const fy = getRenderedFloorY(fx, fz);
            const fType = coralTypes[Math.floor(Math.random() * coralTypes.length)];
            const flora = createCoralFormation(fType, 0.7 + Math.random() * 0.9);
            flora.position.set(fx, fy - 0.3, fz);
            worldGroup.add(flora);
            if (fType === 'sponge') {
              rockColliders.push({ x: fx, y: fy, z: fz, radius: 0.55, height: 0.8, isCoral: true });
            }

          }

          // One modest feature at ~1 in 4 outcrops — capped small, no monoliths
          if (Math.random() < habitat.feature) {
            const fr = (1.7 + Math.random() * 0.9) * habitat.scale; // site-specific outcrop size
            const fx = cx + (Math.random() - 0.5) * spread * 1.2;
            const fz = cz + (Math.random() - 0.5) * spread * 1.2;
            const fy = getRenderedFloorY(fx, fz);
            const seed = fx * 0.31 + fz * 0.17 + c * 3.7;
            const featRoll = Math.random();
            if (featRoll < 0.34) {
              // Undercut ledge slab (the scarp lip) — residents only if the gap fits
              const slab = createLedgeSlab(fx, fy, fz, fr, rockMatFlat);
              worldGroup.add(slab.group);
              overheadColliders.push({ x: fx, z: fz, yaw: slab.yaw, halfW: slab.halfW, halfD: slab.halfD, ceilY: slab.ceilY, topY: slab.ceilY + slab.slabH * 1.25 + 0.3 });
              // Under ledges: SMALL FISH ONLY (lobsters stay on open floor/wreck).
              // Resident only if the physical gap actually fits the fish.
              if (Math.random() < 0.55 && slab.lift >= 1.5) {
                spawnHidingFish(new THREE.Vector3(
                  fx + (Math.random() - 0.5) * fr * 0.9,
                  fy + Math.min(slab.lift * 0.42, slab.lift - 0.35) + 0.1,
                  fz + (Math.random() - 0.5) * fr * 0.7
                ), 0.5 + Math.random() * 0.15, slab.ceilY);
              }
              rockColliders.push({
                x: fx + slab.propOffset.x, y: fy, z: fz + slab.propOffset.z,
                radius: fr * 0.55, height: slab.lift + 0.6
              });
            } else if (featRoll < 0.6) {
              // Solution-hole ring
              const holeRock = createSolutionHoleRock(fr, rockMatFlat, seed);
              holeRock.position.set(fx, fy + fr * 0.18, fz);
              worldGroup.add(holeRock);
              if (Math.random() < 0.30 && fr >= 2.2) {
                spawnHidingFish(new THREE.Vector3(fx, fy + fr * 0.18, fz), 0.45);
              }
              rockColliders.push({ x: fx, y: fy, z: fz, radius: fr * 0.78, height: fr * 0.8 });
            } else if (featRoll < 0.8) {
              // Low weathered scarp block
              const fbH = fr * (0.8 + Math.random() * 0.5);
              const geo = jitterRockGeo(new THREE.IcosahedronGeometry(fr, 1), fr * 0.22, seed);
              geo.scale(0.9 + Math.random() * 0.3, fbH / fr, 0.85 + Math.random() * 0.25);
              const blk = new THREE.Mesh(geo, rockMatFlat);
              blk.position.set(fx, fy + fbH * 0.08, fz);
              blk.rotation.set(Math.random() * 0.25, Math.random() * Math.PI, Math.random() * 0.25);
              worldGroup.add(blk);
              rockColliders.push({ x: fx, y: fy, z: fz, radius: fr * 0.92, height: fbH * 1.05 });
            } else {
              // Squat karst knob (no tall spires on this low-relief shelf)
              const geo = jitterRockGeo(new THREE.IcosahedronGeometry(fr * 0.85, 1), fr * 0.2, seed);
              geo.scale(1.1, 0.6, 0.9);
              const knob = new THREE.Mesh(geo, rockMatFlat);
              knob.position.set(fx, fy + fr * 0.18, fz);
              knob.rotation.y = Math.random() * Math.PI * 2;
              worldGroup.add(knob);
              rockColliders.push({ x: fx, y: fy, z: fz, radius: fr * 0.85, height: fr * 0.7 });
            }
          }

          // Residents: 1-3 fish finning circles above the outcrop, holding in
          // the lift the same way small reef fish do over live-bottom relief.
          if (Math.random() < 0.7) {
            const nF = 1 + Math.floor(Math.random() * 3);
            const ocY = getRenderedFloorY(cx, cz);
            baitSchools.push(createBaitFishSchool(nF, new THREE.Vector3(cx, ocY + 5.5 + Math.random() * 2.5, cz), 2.5 + Math.random() * spread * 0.5));
          }
        }


        game.hasShipwreck = habitat.wreck !== null; // persistent site landmark
        let wreckCenter = null;
        if (game.hasShipwreck) {
          const wAng = Math.random() * Math.PI * 2;
          const wDist = 34 + Math.random() * 34;
          const wx = anchorPos.x + Math.cos(wAng) * wDist;
          const wz = anchorPos.z + Math.sin(wAng) * wDist;
          const wy = getRenderedFloorY(wx, wz);
          wreckCenter = new THREE.Vector3(wx, wy + 7, wz);

          const wreckGroup = new THREE.Group();
          wreckGroup.position.set(wx, wy + 1.1, wz);
          wreckGroup.rotation.set(0.08, Math.random() * Math.PI * 2, 0.28); // Listing on its side

          const rustMat = new THREE.MeshStandardMaterial({ map: textures.rockTex, color: 0x5c3a28, roughness: 0.85, metalness: 0.35 });
          // Two looks: an intact listing hull, or a rusted-out broken wreck where
          // decades of storms have torn the midship open and collapsed the deck.
          const isPartial = habitat.wreck === 'broken';
          const segOffsets = [];   // local Z offsets used for colliders + deck residents
          if (!isPartial) {
            const hullShell = new THREE.Mesh(jitterRockGeo(new THREE.BoxGeometry(8.5, 5.2, 26), 0.35, 11), rustMat);
            wreckGroup.add(hullShell);
            const wheelhouse = new THREE.Mesh(jitterRockGeo(new THREE.BoxGeometry(5.4, 4.2, 6.2), 0.3, 22), rustMat);
            wheelhouse.position.set(0, 4.2, -4.5);
            wreckGroup.add(wheelhouse);
            const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, 13, 8), rustMat);
            mast.position.set(0, 7.5, 3.5);
            mast.rotation.x = 0.25;
            wreckGroup.add(mast);
            segOffsets.push(-8, 0, 8);
          } else {
            // Bow section, then a torn-open gap, then the canted stern section
            const bow = new THREE.Mesh(jitterRockGeo(new THREE.BoxGeometry(8.5, 5.0, 9), 0.3, 33), rustMat);
            bow.position.set(0, 0.3, -8);
            bow.rotation.x = 0.1;
            wreckGroup.add(bow);
            const stern = new THREE.Mesh(jitterRockGeo(new THREE.BoxGeometry(7.8, 4.2, 7.5), 0.3, 44), rustMat);
            stern.position.set(0.6, -0.2, 9.5);
            stern.rotation.set(-0.14, 0.1, 0.34);
            wreckGroup.add(stern);
            // Rusted ribs poking from the missing midship
            for (let rr = -2; rr <= 2; rr++) {
              const rib = new THREE.Mesh(jitterRockGeo(new THREE.BoxGeometry(0.5, 2.2 + Math.random() * 1.2, 0.4), 0.06, 55), rustMat);
              rib.position.set((Math.random() - 0.5) * 3, -0.8, rr * 2.1 + 1);
              rib.rotation.z = (Math.random() - 0.5) * 0.5;
              wreckGroup.add(rib);
            }
            // Collapsed wheelhouse slab + fallen mast half-buried alongside
            const deckSlab = new THREE.Mesh(makeIrregularSlabGeo(5.2, 6.4, 1.1, 66), rustMat);
            deckSlab.position.set(-0.4, -1.3, -3.5);
            deckSlab.rotation.set(0.2, 0.3, 0.12);
            wreckGroup.add(deckSlab);
            const fallenMast = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 12, 8), rustMat);
            fallenMast.position.set(6.5, -2.6, 2);
            fallenMast.rotation.set(Math.PI / 2 - 0.12, 0.6, 0);
            wreckGroup.add(fallenMast);
            // Scattered hull plates sinking into the sand
            for (let pl = 0; pl < 4; pl++) {
              const plate = new THREE.Mesh(makeIrregularSlabGeo(3 + Math.random() * 3, 2 + Math.random() * 2.5, 0.35, 77), rustMat);
              const pa = Math.random() * Math.PI * 2;
              const pd = 9 + Math.random() * 7;
              plate.position.set(Math.cos(pa) * pd, -2.4 + Math.random() * 0.5, Math.sin(pa) * pd);
              plate.rotation.set((Math.random() - 0.5) * 0.6, Math.random() * Math.PI, (Math.random() - 0.5) * 0.6);
              wreckGroup.add(plate);
            }
            segOffsets.push(-8, 9.5);
          }

          // Settle onto the seabed: the listing rotation can leave the raised
          // end of the hull hanging in open water. Sample the highest floor
          // point under the footprint and drop the group until its lowest
          // geometry point is buried in the sand, like a real settled wreck.
          wreckGroup.updateMatrixWorld(true);
          const wreckBox = new THREE.Box3().setFromObject(wreckGroup);
          const wRotY = wreckGroup.rotation.y;
          let floorTop = -Infinity;
          for (let wfx = -2; wfx <= 2; wfx++) {
            for (let wfz = -2; wfz <= 2; wfz++) {
              const wpx = wx + Math.sin(wRotY) * (wfz * 8) + Math.cos(wRotY) * (wfx * 3.2);
              const wpz = wz + Math.cos(wRotY) * (wfz * 8) - Math.sin(wRotY) * (wfx * 3.2);
              floorTop = Math.max(floorTop, getRenderedFloorY(wpx, wpz));
            }
          }
          wreckGroup.position.y += floorTop - 2.0 - wreckBox.min.y;
          wreckGroup.updateMatrixWorld(true);

          worldGroup.add(wreckGroup);

          for (const offset of segOffsets) {
            const ox = wx + Math.sin(wreckGroup.rotation.y) * offset;
            const oz = wz + Math.cos(wreckGroup.rotation.y) * offset;
            const segR = isPartial ? 4.8 : 5.2;
            const segH = isPartial ? 5.4 : 6.2;
            rockColliders.push({ x: ox, y: getRenderedFloorY(ox, oz), z: oz, radius: segR, height: segH, isWreck: true });
          }

          fishSchools.push(createFishSchool(18, 0xfbbf24, wreckCenter, 12));
          fishSchools.push(createFishSchool(16, 0x38bdf8, wreckCenter.clone().add(new THREE.Vector3(6, -3, 8)), 10));
          fishSchools.push(createFishSchool(14, 0xf472b6, wreckCenter.clone().add(new THREE.Vector3(-8, 2, -6)), 9));
          baitSchools.push(createBaitFishSchool(80, wreckCenter.clone().add(new THREE.Vector3(0, -4, 0)), 16));
          baitSchools.push(createBaitFishSchool(60, wreckCenter.clone().add(new THREE.Vector3(2, 8, -4)), 12));

          const wrSharks = 1 + (Math.random() < 0.55 ? 1 : 0);
          for (let ws = 0; ws < wrSharks; ws++) {
            const wShark = createShark();
            wShark.scale.setScalar(0.85 + Math.random() * 0.35);
            wShark.userData = {
              radius: 14 + ws * 5,
              y: wreckCenter.y + 1 + ws * 4,
              angle: Math.random() * Math.PI * 2,
              speed: 0.11 + Math.random() * 0.05,
              centerX: wx,
              centerZ: wz
            };
            worldGroup.add(wShark);
            sharks.push(wShark);
          }

          for (let wb = 0; wb < 2; wb++) {
            const wcuda = createBarracuda();
            wcuda.userData = {
              tailPivot: wcuda.userData.tailPivot,
              radius: 7 + Math.random() * 4,
              y: wreckCenter.y - 2 - wb * 2,
              angle: Math.random() * Math.PI * 2,
              speed: 0.14 * (wb % 2 === 0 ? 1 : -1),
              centerX: wx,
              centerZ: wz
            };
            worldGroup.add(wcuda);
            barracudas.push(wcuda);
          }
        }

        const stoneGeo = new THREE.DodecahedronGeometry(0.32, 0);
        // Same live-rock skin as the outcrops — no bare untextured "crystal" stones.
        const stoneMat = new THREE.MeshStandardMaterial({ map: textures.rockTex, roughness: 0.88, metalness: 0.06 });
        // Broken shell hash: sharp polygonal fragments in several shapes and
        // sizes — wedge prisms, quad and five-sided plates, a snapped valve —
        // so the non-tooth litter stops reading as one repeated triangle.
        // Flat, rounded rubble chunks only — nothing pointy that could read
        // as a tooth at a glance.
        const shardGeos = [];
        const shChunk = new THREE.DodecahedronGeometry(0.17);
        shChunk.scale(1.0, 0.4, 0.85);
        shardGeos.push(shChunk);
        const shPlate = new THREE.CylinderGeometry(0.2, 0.23, 0.05, 6);
        shardGeos.push(shPlate);
        const shSlab = makeIrregularSlabGeo(0.42, 0.32, 0.05, 88);
        shardGeos.push(shSlab);
        const shDisc = new THREE.SphereGeometry(0.16, 7, 5);
        shDisc.scale(1.15, 0.35, 1.0);
        shardGeos.push(shDisc);
        const shardMat = new THREE.MeshStandardMaterial({ color: 0x1f242d, roughness: 0.45 });
        // Shell litter on NC hardbottom: storm-tumbled bivalves, whelks and
        // slipper shells, most of them dark and algae-filmed, in mixed shapes
        // instead of a field of identical pale triangles.
        const shellGeos = [];
        const fanGeo = new THREE.CircleGeometry(0.28, 10, 0.35, Math.PI * 1.7);   // scallop fan, hinge notch open
        fanGeo.rotateX(-Math.PI / 2);
        shellGeos.push(fanGeo);
        const cockleGeo = new THREE.CircleGeometry(0.26, 12);                    // elongated round valve
        cockleGeo.rotateX(-Math.PI / 2);
        cockleGeo.scale(1.25, 1.0, 0.95);
        shellGeos.push(cockleGeo);
        const whelkGeo = new THREE.SphereGeometry(0.16, 8, 6);                  // squat rounded whelk
        whelkGeo.scale(1.35, 0.55, 0.9);
        shellGeos.push(whelkGeo);
        const slipperGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.3, 7, 1, true, 0, Math.PI);  // half-pipe fragment
        shellGeos.push(slipperGeo);
        const shellMat = new THREE.MeshStandardMaterial({ color: 0x6b6156, roughness: 0.62, side: THREE.DoubleSide });
        const shellTints = [new THREE.Color(0x4a4238), new THREE.Color(0x39322c), new THREE.Color(0x5c5147), new THREE.Color(0x71635a)];

        const stones = new THREE.InstancedMesh(stoneGeo, stoneMat, 30);
        const shardsPerGeo = Math.ceil(14 / shardGeos.length);
        const shards = [];
        for (const sgv of shardGeos) shards.push(new THREE.InstancedMesh(sgv, shardMat, shardsPerGeo));
        const shardCounts = new Array(shardGeos.length).fill(0);
        const shellsPerGeo = Math.ceil(170 / shellGeos.length);
        const shells = [];
        for (const sg of shellGeos) shells.push(new THREE.InstancedMesh(sg, shellMat, shellsPerGeo));
        const shellCounts = new Array(shellGeos.length).fill(0);
        const dummy = new THREE.Object3D();
        const slopeQuat = new THREE.Quaternion();
        const spinQuat = new THREE.Quaternion();
        let hiddenShardTeeth = 0;

        const stoneColor = new THREE.Color();
        for (let i = 0; i < 30; i++) {
          const sx = anchorPos.x + (Math.random() - 0.5) * 110;
          const sz = anchorPos.z + (Math.random() - 0.5) * 280;
          const sScale = 0.6 + Math.random() * 1.4;
          dummy.position.set(sx, getRenderedFloorY(sx, sz) + 0.04 * sScale, sz);
          dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
          dummy.scale.setScalar(sScale);
          dummy.updateMatrix();
          stones.setMatrixAt(i, dummy.matrix);
          // Mostly plain limestone; the occasional stone is filmed over with
          // encrusting coral-pink / orange sponge.
          if (Math.random() < 0.2) {
            stoneColor.setHex(Math.random() < 0.5 ? 0xd98a9a : 0xd98f5c);
            stones.setColorAt(i, stoneColor);
          }
        }
        if (stones.instanceColor) stones.instanceColor.needsUpdate = true;
        // Nudge a tooth spawn spot out from under any solid (rock, ledge slab,
        // sponge, wreck segment): buried finds sit ON the open sand, where a
        // diver can actually blow and grab them.
        function toothSpotClearOfSolids(x, z, pad) {
          if (!rockColliders) return { x, z };
          // Multiple passes: a push out of one solid can land the spot inside a
          // neighboring one, so iterate until the location settles clear.
          for (let pass = 0; pass < 4; pass++) {
          for (let i = 0; i < rockColliders.length; i++) {
            const rc = rockColliders[i];
            if (rc.isCoral) continue;                    // soft sponges: teeth can rest at the base
            const dx = x - rc.x;
            const dz = z - rc.z;
            const d = Math.hypot(dx, dz);
            const need = rc.radius + pad;
            if (d < need) {
              const dUse = d < 0.001 ? 1 : d;
              x = rc.x + (dx / dUse) * need;
              z = rc.z + (dz / dUse) * need;
            }
          }
          // Ledge slabs are wider than their push collider: check the actual
          // rotated footprint so no find ends up tucked under a stone.
          if (overheadColliders) {
            for (let i = 0; i < overheadColliders.length; i++) {
              const oc = overheadColliders[i];
              const ca = Math.cos(-oc.yaw), sa = Math.sin(-oc.yaw);
              const dx = x - oc.x, dz = z - oc.z;
              const lx = dx * ca - dz * sa;
              const lz = dx * sa + dz * ca;
              const nw = oc.halfW + pad, nd = oc.halfD + pad;
              if (Math.abs(lx) < nw && Math.abs(lz) < nd) {
                // Push out through the nearest side of the rotated box
                const pushW = nw - Math.abs(lx);
                const pushD = nd - Math.abs(lz);
                let plx = lx, plz = lz;
                if (pushW < pushD) plx = Math.sign(lx || 1) * nw;
                else plz = Math.sign(lz || 1) * nd;
                const ca2 = Math.cos(oc.yaw), sa2 = Math.sin(oc.yaw);
                x = oc.x + plx * ca2 - plz * sa2;
                z = oc.z + plx * sa2 + plz * ca2;
              }
            }
          }
          }
          return { x, z };
        }

        let shardCount = 0;
        for (let i = 0; i < 14; i++) {
          let sx = anchorPos.x + (Math.random() - 0.5) * 95;
          let sz = anchorPos.z + (Math.random() - 0.5) * 240;
          const sxz = toothSpotClearOfSolids(sx, sz, 1.1);
          sx = sxz.x; sz = sxz.z;
          if (Math.random() < 0.45) {
            // A real find, dusted with sand: PARTIALLY BURIED but plainly a
            // tooth in the sand — no rubble disguise to blow off first. Placed
            // on the same rings as the main finds (85% within 40 ft of the
            // anchor, 15% out to 75 ft, 80% hugging outcrop rubble).
            const nearAnchor = Math.random() < 0.85;
            const rIn = nearAnchor ? 6 : 40;
            const rOut = nearAnchor ? 40 : 75;
            let sx2, sz2;
            if (Math.random() < 0.8 && rockColliders.length > 0) {
              let rc = null;
              for (let tr = 0; tr < 18 && !rc; tr++) {
                const cand = rockColliders[Math.floor(Math.random() * rockColliders.length)];
                const drc = Math.hypot(cand.x - anchorPos.x, cand.z - anchorPos.z);
                if (drc <= rOut + 4 && drc >= rIn - 4) rc = cand;
              }
              if (rc) {
                const sa = Math.random() * Math.PI * 2;
                const sd = rc.radius + 0.45 + Math.random() * 1.7;
                sx2 = rc.x + Math.cos(sa) * sd;
                sz2 = rc.z + Math.sin(sa) * sd;
              }
            }
            if (sx2 === undefined) {
              const ringR = rIn + Math.sqrt(Math.random()) * (rOut - rIn);
              const ringA = Math.random() * Math.PI * 2;
              sx2 = anchorPos.x + Math.cos(ringA) * ringR;
              sz2 = anchorPos.z + Math.sin(ringA) * ringR;
            }
            const sxz2 = toothSpotClearOfSolids(sx2, sz2, 1.1);
            sx = sxz2.x; sz = sxz2.z;
            const dAnchor2 = Math.hypot(sx - anchorPos.x, sz - anchorPos.z);
            if (dAnchor2 > rOut + 6) {
              const kRing2 = rOut / dAnchor2;
              sx = anchorPos.x + (sx - anchorPos.x) * kRing2;
              sz = anchorPos.z + (sz - anchorPos.z) * kRing2;
            }
            let sizeInches = Math.round(rollToothInches() * 10) / 10;
            const isBroken = Math.random() < 0.45;   // scattered finds skew to partial teeth
            const cr = Math.random();
            let toothColorHex, toothColorName;
            if (cr < 0.50)      { toothColorHex = 0x0d1014; toothColorName = 'Black'; }
            else if (cr < 0.80) { toothColorHex = 0x39424e; toothColorName = 'Slate'; }
            else                { toothColorHex = 0x6b5f4a; toothColorName = 'Tan'; }
            const hy = getRenderedFloorY(sx, sz);
            const toothMesh = createMegalodonTooth(sizeInches, isBroken, toothColorHex);
            toothMesh.position.set(sx, hy + 0.02, sz);
            toothMesh.quaternion.setFromUnitVectors(upVec, getRenderedFloorNormal(sx, sz));
            tintSandMoundToFloor(toothMesh, sx, sz);
            if (toothMesh.userData.toothModel) {
              toothMesh.userData.toothModel.rotation.set(
                Math.PI * 0.42 + (Math.random() - 0.5) * 0.25,
                Math.random() * Math.PI * 2,
                (Math.random() - 0.5) * 0.45
              );
            }
            // Lightly dusted: 15-45% covered, blade plainly showing.
            const buriedPct = 0.15 + Math.random() * 0.30;
            if (toothMesh.userData.sandMound) {
              toothMesh.userData.sandMound.scale.setScalar(Math.max(0.01, buriedPct * 1.7));
              toothMesh.userData.sandMound.visible = buriedPct > 0.08;
            }
            if (toothMesh.userData.toothModel) toothMesh.userData.toothModel.visible = true;
            toothMesh.userData.id = 'shard-' + i;
            toothMesh.userData.sizeInches = sizeInches;
            toothMesh.userData.isBroken = isBroken;
            toothMesh.userData.colorName = toothColorName;
            toothMesh.userData.buriedPct = buriedPct;
            toothMesh.userData.collected = false;
            toothMesh.visible = true;   // visible from the start — just sandy
            worldGroup.add(toothMesh);
            teethObjects.push(toothMesh);
            hiddenShardTeeth++;
          } else {
            const n = getRenderedFloorNormal(sx, sz);
            slopeQuat.setFromUnitVectors(upVec, n);
            spinQuat.setFromAxisAngle(upVec, Math.random() * Math.PI * 2);
            dummy.position.set(sx, getRenderedFloorY(sx, sz) + 0.03, sz);
            dummy.quaternion.copy(slopeQuat).multiply(spinQuat);
            dummy.scale.setScalar(0.7 + Math.random() * 1.1);
            dummy.updateMatrix();
            shards[shardCount % shardGeos.length].setMatrixAt(shardCounts[shardCount % shardGeos.length]++, dummy.matrix);
            shardCount++;
          }
        }
        for (let sgi = 0; sgi < shards.length; sgi++) shards[sgi].count = shardCounts[sgi];
        for (let i = 0; i < 170; i++) {
          const sx = anchorPos.x + (Math.random() - 0.5) * 105;
          const sz = anchorPos.z + (Math.random() - 0.5) * 260;
          const n = getRenderedFloorNormal(sx, sz);
          slopeQuat.setFromUnitVectors(upVec, n);
          spinQuat.setFromAxisAngle(upVec, Math.random() * Math.PI * 2);
          dummy.position.set(sx, getRenderedFloorY(sx, sz) + 0.025, sz);
          dummy.quaternion.copy(slopeQuat).multiply(spinQuat);
          dummy.scale.setScalar(0.6 + Math.random() * 1.3);
          dummy.updateMatrix();
          const gi = i % shellGeos.length;
          shells[gi].setMatrixAt(shellCounts[gi]++, dummy.matrix);
        }
        for (let gi = 0; gi < shells.length; gi++) {
          shells[gi].count = shellCounts[gi];
          // Mostly dark filmed-over valves, a few lighter ones.
          const st = new THREE.Color();
          for (let j = 0; j < shellCounts[gi]; j++) {
            st.copy(Math.random() < 0.85
              ? shellTints[Math.floor(Math.random() * shellTints.length)]
              : new THREE.Color(0x9c9284));
            shells[gi].setColorAt(j, st);
          }
          if (shells[gi].instanceColor) shells[gi].instanceColor.needsUpdate = true;
        }
        worldGroup.add(stones, ...shards, ...shells);

        for (let i = 0; i < 75; i++) {
          const hx = anchorPos.x + (Math.random() - 0.5) * 80;
          const hz = anchorPos.z + (Math.random() - 0.5) * 180;
          const hy = getRenderedFloorY(hx, hz);
          const isShell = Math.random() < 0.55;
          const item = new THREE.Mesh(isShell ? shellGeos[Math.floor(Math.random() * shellGeos.length)] : stoneGeo, isShell ? shellMat : stoneMat);
          item.position.set(hx, hy - 0.30, hz);
          if (isShell) {
            const n = getRenderedFloorNormal(hx, hz);
            item.quaternion.setFromUnitVectors(upVec, n);
          } else {
            item.rotation.set(Math.random() * 2, Math.random() * 2, 0);
          }
          item.userData = { targetY: hy + (isShell ? 0.025 : 0.06), revealed: false };
          worldGroup.add(item);
          hiddenDebris.push(item);
        }

        // Short macroalgae on all sites; stylized seagrass beds on selected sites.
        // Instancing keeps dense beds to one draw call per patch.
        for (let patch = 0; patch < habitat.grassPatches; patch++) {
          const angle = patch * Math.PI * 2 / habitat.grassPatches + 0.45;
          const distance = 20 + (patch % 2) * 18;
          const centerX = anchorPos.x + Math.cos(angle) * distance;
          const centerZ = anchorPos.z + Math.sin(angle) * distance;
          const radiusX = 8 + Math.random() * 4;
          const radiusZ = 5 + Math.random() * 3;
          const bladeGeo = new THREE.PlaneGeometry(0.16, 1, 1, 4);
          const points = bladeGeo.attributes.position;
          for (let i = 0; i < points.count; i++) {
            const height = points.getY(i) + 0.5;
            points.setXYZ(i, points.getX(i) * (1 - height * 0.9), height, height * height * 0.15);
          }
          points.needsUpdate = true;
          bladeGeo.computeVertexNormals();
          const grassMat = new THREE.MeshStandardMaterial({ color: 0x658441, roughness: 0.9, side: THREE.DoubleSide });
          const wind = { value: 0 };
          seagrassWind.push(wind);
          grassMat.onBeforeCompile = (shader) => {
            shader.uniforms.grassTime = wind;
            shader.vertexShader = 'uniform float grassTime;\n' + shader.vertexShader;
            shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
              #include <begin_vertex>
              float grassPhase = instanceMatrix[3].x * 0.19 + instanceMatrix[3].z * 0.23;
              transformed.x += sin(grassTime * 1.5 + grassPhase) * position.y * position.y * 0.22;
              transformed.z += cos(grassTime * 1.1 + grassPhase) * position.y * position.y * 0.14;
            `);
          };
          const bed = new THREE.InstancedMesh(bladeGeo, grassMat, 900);
          const bladePose = new THREE.Object3D();
          let count = 0;
          for (let i = 0; i < 900; i++) {
            const theta = Math.random() * Math.PI * 2;
            const radius = Math.sqrt(Math.random());
            const x = centerX + Math.cos(theta) * radius * radiusX;
            const z = centerZ + Math.sin(theta) * radius * radiusZ;
            if (Math.hypot(x - anchorPos.x, z - anchorPos.z) < 10) continue;
            if (rockColliders.some(rock => Math.hypot(x - rock.x, z - rock.z) < rock.radius + 0.3)) continue;
            bladePose.position.set(x, getRenderedFloorY(x, z) - 0.04, z);
            bladePose.rotation.set(0, Math.random() * Math.PI * 2, 0);
            bladePose.scale.set(0.7 + Math.random() * 0.8, 0.8 + Math.random() * 1.3, 1);
            bladePose.updateMatrix();
            bed.setMatrixAt(count, bladePose.matrix);
            bed.setColorAt(count++, new THREE.Color().setHSL(0.19 + Math.random() * 0.06, 0.28 + Math.random() * 0.2, 0.22 + Math.random() * 0.12));
          }
          bed.count = count;
          bed.instanceMatrix.needsUpdate = true;
          if (bed.instanceColor) bed.instanceColor.needsUpdate = true;
          // Matrices hold world positions; avoid the origin-only bounds in older Three.js.
          bed.frustumCulled = false;
          worldGroup.add(bed);
        }

        const algaeMats = [
          new THREE.MeshStandardMaterial({ color: 0x5c6631, roughness: 0.85, side: THREE.DoubleSide }),
          new THREE.MeshStandardMaterial({ color: 0x6b6a2f, roughness: 0.85, side: THREE.DoubleSide }),
          new THREE.MeshStandardMaterial({ color: 0x4d5a26, roughness: 0.85, side: THREE.DoubleSide })
        ];
        for (let i = 0; i < 50; i++) {
          const angle = Math.random() * Math.PI * 2;
          const dist = 8 + Math.random() * 50;
          const kx = anchorPos.x + Math.cos(angle) * dist;
          const kz = anchorPos.z + Math.sin(angle) * dist;
          const ky = getRenderedFloorY(kx, kz);
          const blades = 3 + Math.floor(Math.random() * 3);
          for (let b = 0; b < blades; b++) {
            const height = 0.5 + Math.random() * 1.6;                  // ≤ ~2 ft tufts
            const bladeGeo = new THREE.PlaneGeometry(0.3 + Math.random() * 0.25, height, 1, 3);
            bladeGeo.translate(0, height / 2, 0);
            const blade = new THREE.Mesh(bladeGeo, algaeMats[Math.floor(Math.random() * algaeMats.length)]);
            const bx = kx + (Math.random() - 0.5) * 1.4;
            const bz = kz + (Math.random() - 0.5) * 1.4;
            blade.position.set(bx, ky - 0.15, bz);
            blade.rotation.y = Math.random() * Math.PI;
            blade.userData = { phase: Math.random() * Math.PI * 2 };
            worldGroup.add(blade);
            kelpMeshes.push(blade);
          }
        }

        for (let s = 0; s < 2; s++) {
          const shark = createShark();
          shark.userData = {
            radius: 32 + s * 16,
            y: -game.bottomDepth + 15 + s * 10,
            angle: s * Math.PI,
            speed: 0.09 + s * 0.03,
            centerX: anchorPos.x,
            centerZ: anchorPos.z
          };
          worldGroup.add(shark);
          sharks.push(shark);
        }

        const greatWhite = createImportedFish('great-white');
        const whiteLine = getAnchorLinePointAtY(-game.bottomDepth * 0.5);
        greatWhite.userData = {
          radius: 54, y: whiteLine.y, angle: Math.PI * 0.35,
          speed: 3.2 / 54, centerX: whiteLine.x, centerZ: whiteLine.z,
          encounter: GreatWhitePass.create()
        };
        greatWhite.position.set(whiteLine.x + Math.cos(greatWhite.userData.angle) * 54,
          whiteLine.y, whiteLine.z + Math.sin(greatWhite.userData.angle) * 54);
        worldGroup.add(greatWhite);
        sharks.push(greatWhite);

        ReefTerritory.homes(rockColliders, anchorPos.x, anchorPos.z).forEach(home => {
          const fish = createImportedFish(home.species);
          fish.userData = ReefTerritory.create(home.species, home.x, home.z, Math.random, home.cover);
          fish.position.set(home.x, getRenderedFloorY(home.x, home.z) + 1.3, home.z);
          fish.rotation.y = Math.random() * Math.PI * 2;
          worldGroup.add(fish);
          reefResidents.push(fish);
        });

        for (let b = 0; b < 5; b++) {
          const cuda = createBarracuda();
          cuda.userData = {
            tailPivot: cuda.userData.tailPivot,
            radius: 10 + Math.random() * 16,
            y: -4 - Math.random() * 12,
            angle: (b / 5) * Math.PI * 2,
            speed: (0.18 + Math.random() * 0.12) * (b % 2 === 0 ? 1 : -1),
            centerX: 0,
            centerZ: 5
          };
          worldGroup.add(cuda);
          barracudas.push(cuda);
        }

        const tur1 = createSeaTurtle();
        tur1.userData = { radius: 28, y: -game.bottomDepth + 24, angle: 1.2, speed: 0.12, centerX: anchorPos.x, centerZ: anchorPos.z };
        worldGroup.add(tur1);
        seaTurtles.push(tur1);
        if (Math.random() < 0.4) {
          const tur2 = createSeaTurtle();
          tur2.scale.setScalar(1.3);
          tur2.traverse((o) => {
            if (o.material && o.material.color && o.geometry && o.geometry.type === 'SphereGeometry') {
              o.material = o.material.clone();
              o.material.color.setHex(0x6b4a2c);
            }
          });
          tur2.userData = { radius: 42, y: -game.bottomDepth + 30, angle: 4.4, speed: 0.09, centerX: anchorPos.x, centerZ: anchorPos.z };
          worldGroup.add(tur2);
          seaTurtles.push(tur2);
        }

        // Southern stingrays live on the sand: they rest on the seabed,
        // occasionally glide a circuit through the site, and bolt with a puff
        // of silt when the diver crowds one.
        const srCount = 2 + (Math.random() < 0.45 ? 1 : 0);
        for (let sr = 0; sr < srCount; sr++) {
          const srRay = createEagleRay();
          const isModel = !!srRay.userData.isModel;
          const wingGeo = srRay.userData.wingGeo || null;
          const srAng = Math.random() * Math.PI * 2;
          const srDist = 12 + Math.random() * 30;
          const srX = anchorPos.x + Math.cos(srAng) * srDist;
          const srZ = anchorPos.z + Math.sin(srAng) * srDist;
          srRay.userData = {
            isModel, wingGeo,
            state: 'rest',
            seed: Math.random() * 10,
            heading: Math.random() * Math.PI * 2,
            nextCruise: 12 + Math.random() * 55,
            cruiseT: 0, cruiseAng: 0, cruiseDir: 1, cruiseR: 12, cruiseCx: 0, cruiseCz: 0, cruiseBaseY: 0,
            fleeT: 0, fleeVec: null,
            landX: 0, landZ: 0
          };
          srRay.scale.setScalar(0.75 + Math.random() * 0.35);
          srRay.position.set(srX, getRenderedFloorY(srX, srZ) + 0.16, srZ);
          srRay.rotation.y = srRay.userData.heading;
          worldGroup.add(srRay);
          eagleRays.push(srRay);
        }

        const flCount = 3 + Math.floor(Math.random() * 3);
        for (let f2 = 0; f2 < flCount; f2++) {
          const a2 = Math.random() * Math.PI * 2;
          const dd = 16 + Math.random() * 100;
          const fx = anchorPos.x + Math.cos(a2) * dd;
          const fz = anchorPos.z + Math.sin(a2) * dd;
          const fl = createFlounder();
          fl.position.set(fx, getRenderedFloorY(fx, fz) + 0.09, fz);
          fl.rotation.y = Math.random() * Math.PI * 2;
          fl.scale.setScalar(0.7 + Math.random() * 0.6);
          worldGroup.add(fl);
          flounders.push(fl);
        }

        fishSchools.push(createFishSchool(14, 0x38bdf8, new THREE.Vector3(anchorPos.x + 12, -game.bottomDepth + 10, anchorPos.z - 10), 16));
        fishSchools.push(createFishSchool(12, 0xfbbf24, new THREE.Vector3(anchorPos.x - 16, -game.bottomDepth + 16, anchorPos.z + 14), 22));
        baitSchools.push(createBaitFishSchool(65, new THREE.Vector3(anchorPos.x + 8, -game.bottomDepth * 0.55, anchorPos.z - 12), 28));
        baitSchools.push(createBaitFishSchool(65, new THREE.Vector3(anchorPos.x - 18, -game.bottomDepth + 18, anchorPos.z + 18), 32));

        // 12 outcrop finds + the hidden shard-disguised finds above = real total.
        // (Was spawning 12 + shard finds AGAIN on top of them — 24 actual vs 18 shown.)
        const mainTeeth = 12;
        game.teethTotal = mainTeeth + hiddenShardTeeth;
        // Buried share of finds scales with the expedition tier.
        const buryFrac = ({ beginner: 0.10, intermediate: 0.30, advanced: 0.50 })[game.difficulty] || 0.30;
        // Surface finds are lightly dusted; buried finds (buryFrac of them)
        // show only a mound and a tip cue until fanned free. Buried
        // companions spawn after the loop around the remaining surface finds.
        for (let i = 0; i < mainTeeth; i++) {
          let tx, tz;
          // Real divers stay close to the anchor line: 85% of finds sit
          // within 40 ft of it, the rest out to 75 ft.
          const nearAnchor = Math.random() < 0.85;
          const rIn = nearAnchor ? 6 : 40;
          const rOut = nearAnchor ? 40 : 75;
          const ringR = rIn + Math.sqrt(Math.random()) * (rOut - rIn);
          const ringA = Math.random() * Math.PI * 2;
          tx = anchorPos.x + Math.cos(ringA) * ringR;
          tz = anchorPos.z + Math.sin(ringA) * ringR;
          // Every main find lies at least ~2/3 exposed, beside an outcrop/rock
          // where current and feeding fish sweep the sand clear.
          const plainSight = Math.random() >= buryFrac;   // 10/30/50% buried by tier
          if (plainSight) {
            // 80% of the exposed finds cluster tight against outcrop rubble
            // inside the ring; the rest lie on open sand between outcrops.
            if (Math.random() < 0.8 && rockColliders.length > 0) {
              let rc = null;
              for (let tr = 0; tr < 18 && !rc; tr++) {
                const cand = rockColliders[Math.floor(Math.random() * rockColliders.length)];
                const drc = Math.hypot(cand.x - anchorPos.x, cand.z - anchorPos.z);
                if (drc <= rOut + 4 && drc >= rIn - 4) rc = cand;
              }
              if (rc) {
                const sa = Math.random() * Math.PI * 2;
                const sd = rc.radius + 0.45 + Math.random() * 1.7;
                tx = rc.x + Math.cos(sa) * sd;
                tz = rc.z + Math.sin(sa) * sd;
              }
            }
          }
          const txz = toothSpotClearOfSolids(tx, tz, 1.1);   // never tucked under a stone
          tx = txz.x; tz = txz.z;
          // Ring compliance: solids-clearing can nudge a spot outward, so pull
          // anything that drifted past its ring back onto the ring edge.
          const dAnchor = Math.hypot(tx - anchorPos.x, tz - anchorPos.z);
          if (dAnchor > rOut + 6) {
            const kRing = rOut / dAnchor;
            tx = anchorPos.x + (tx - anchorPos.x) * kRing;
            tz = anchorPos.z + (tz - anchorPos.z) * kRing;
          }
          const ty = getRenderedFloorY(tx, tz);
          const floorNorm = getRenderedFloorNormal(tx, tz);

          let fossilSp = null;
          if (Math.random() < 0.15) fossilSp = pickFossilVariant();

          let sizeInches;
          if (fossilSp) {
            sizeInches = fossilSp.size[0] + Math.random() * (fossilSp.size[1] - fossilSp.size[0]);
          } else {
            sizeInches = rollToothInches();
          }
          sizeInches = Math.round(sizeInches * 10) / 10;

          const isBroken = fossilSp ? (fossilSp.kind === 'tooth' && Math.random() < 0.30) : (Math.random() < 0.30);
          const buriedPct = plainSight ? Math.random() * 0.35 : 0.62 + Math.random() * 0.38;   // dusted vs fully buried

          const cr = Math.random();
          let toothColorHex, toothColorName;
          if (cr < 0.50)      { toothColorHex = 0x0d1014; toothColorName = 'Black'; }
          else if (cr < 0.80) { toothColorHex = 0x39424e; toothColorName = 'Slate'; }
          else                { toothColorHex = 0x6b5f4a; toothColorName = 'Tan'; }

          const toothMesh = fossilSp
            ? createAlternateFossil(fossilSp, sizeInches, isBroken, toothColorHex)
            : createMegalodonTooth(sizeInches, isBroken, toothColorHex);
          toothMesh.position.set(tx, ty + 0.02, tz);
          toothMesh.quaternion.setFromUnitVectors(upVec, floorNorm);
          tintSandMoundToFloor(toothMesh, tx, tz);

          if (toothMesh.userData.toothModel) {
            toothMesh.userData.toothModel.rotation.set(
              Math.PI * 0.42 + (Math.random() - 0.5) * 0.25,
              Math.random() * Math.PI * 2,
              (Math.random() - 0.5) * 0.45
            );
          }
          if (toothMesh.userData.sandMound) {
            toothMesh.userData.sandMound.visible = buriedPct > 0.12;
            toothMesh.userData.sandMound.scale.setScalar(buriedPct * 1.7);   // readable bump, shrinks with blowing
            // Disturbed sand reads slightly darker than the surrounding floor
            toothMesh.userData.sandMound.material.color.multiplyScalar(0.82);
          }
          // The mound must stay visible for buried finds; only the tooth model
          // itself stays hidden until blown free.
          toothMesh.visible = true;
          if (toothMesh.userData.toothModel) toothMesh.userData.toothModel.visible = plainSight;
          if (!plainSight) {
            // Detectable cue: one corner/tip of the find pokes through the sand,
            // the way partially exposed teeth actually look on a hardbottom.
            const bScale = sizeInches * 0.1;
            const tipMat = new THREE.MeshStandardMaterial({ color: 0x23282e, roughness: 0.28, metalness: 0.3 });
            const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075 * bScale + 0.03, 0.22 * bScale + 0.08, 5), tipMat);
            const ta = Math.random() * Math.PI * 2;
            const td = (0.35 + Math.random() * 0.5) * bScale;
            tip.position.set(Math.cos(ta) * td, 0.1, Math.sin(ta) * td);
            tip.rotation.set(0.9 + (Math.random() - 0.5) * 0.3, ta, (Math.random() - 0.5) * 0.5);
            toothMesh.add(tip);
            toothMesh.userData.exposedTip = tip;
          }

          toothMesh.userData.id = i;
          toothMesh.userData.sizeInches = sizeInches;
          toothMesh.userData.isBroken = isBroken;
          toothMesh.userData.colorName = toothColorName;
          toothMesh.userData.buriedPct = buriedPct;
          toothMesh.userData.collected = false;
          if (fossilSp) {
            toothMesh.userData.fossilType = fossilSp.id;
            toothMesh.userData.fossilKind = fossilSp.kind;
            toothMesh.userData.findLabel = fossilSp.label;
            toothMesh.userData.fossilValue = Math.round(fossilSp.value * (fossilSp.kind === 'tooth' ? TOOTH_VALUE_SCALE : 1) * (0.7 + Math.random() * 0.6));
          }

          worldGroup.add(toothMesh);
          teethObjects.push(toothMesh);
        }

        // Buried satellites: the same tier rate of surface finds get one (or
        // sometimes two) fully buried teeth within 1.5 ft, so fanning the sand
        // around a find you just picked up always pays off.
        let buriedSats = 0;
        for (const ex of teethObjects) {
          if (ex.userData.collected || ex.userData.buriedPct > 0.35) continue;
          if (Math.random() >= buryFrac) continue;
          const nSats = Math.random() < 0.25 ? 2 : 1;    // "one or more"
          for (let si = 0; si < nSats; si++) {
            const satAng = Math.random() * Math.PI * 2;
            const satDist = 0.35 + Math.random() * 1.15;   // ≤ 1.5 ft from the find
            let bx = ex.position.x + Math.cos(satAng) * satDist;
            let bz = ex.position.z + Math.sin(satAng) * satDist;
            const bclr0 = toothSpotClearOfSolids(bx, bz, 0.8);
            bx = bclr0.x; bz = bclr0.z;
            const by = getRenderedFloorY(bx, bz);
            let sizeInches = Math.round(rollToothInches() * 10) / 10;
            const isBroken = Math.random() < 0.30;
            const cr = Math.random();
            let toothColorHex, toothColorName;
            if (cr < 0.50)      { toothColorHex = 0x0d1014; toothColorName = 'Black'; }
            else if (cr < 0.80) { toothColorHex = 0x39424e; toothColorName = 'Slate'; }
            else                { toothColorHex = 0x6b5f4a; toothColorName = 'Tan'; }
            const toothMesh = createMegalodonTooth(sizeInches, isBroken, toothColorHex);
            toothMesh.position.set(bx, by + 0.02, bz);
            toothMesh.quaternion.setFromUnitVectors(upVec, getRenderedFloorNormal(bx, bz));
            tintSandMoundToFloor(toothMesh, bx, bz);
            if (toothMesh.userData.toothModel) {
              toothMesh.userData.toothModel.rotation.set(
                Math.PI * 0.42 + (Math.random() - 0.5) * 0.25,
                Math.random() * Math.PI * 2,
                (Math.random() - 0.5) * 0.45
              );
            }
            const buriedPct = 0.62 + Math.random() * 0.38;   // fully buried
            if (toothMesh.userData.sandMound) {
              toothMesh.userData.sandMound.visible = true;
              toothMesh.userData.sandMound.scale.setScalar(0.55 + buriedPct * 0.75);
              toothMesh.userData.sandMound.material.color.multiplyScalar(0.82);
            }
            toothMesh.visible = true;
            if (toothMesh.userData.toothModel) toothMesh.userData.toothModel.visible = false;   // hidden until blown free
            // Cue: a dark enamel tip pokes through the sand next to the find.
            const bScale = sizeInches * 0.1;
            const tipMat = new THREE.MeshStandardMaterial({ color: 0x23282e, roughness: 0.28, metalness: 0.3 });
            const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075 * bScale + 0.03, 0.22 * bScale + 0.08, 5), tipMat);
            const ta = Math.random() * Math.PI * 2;
            const td = (0.35 + Math.random() * 0.5) * bScale;
            tip.position.set(Math.cos(ta) * td, 0.1, Math.sin(ta) * td);
            tip.rotation.set(0.9 + (Math.random() - 0.5) * 0.3, ta, (Math.random() - 0.5) * 0.5);
            toothMesh.add(tip);
            toothMesh.userData.exposedTip = tip;
            toothMesh.userData.id = 'sat-' + buriedSats;
            toothMesh.userData.sizeInches = sizeInches;
            toothMesh.userData.isBroken = isBroken;
            toothMesh.userData.colorName = toothColorName;
            toothMesh.userData.buriedPct = buriedPct;
            toothMesh.userData.collected = false;
            worldGroup.add(toothMesh);
            teethObjects.push(toothMesh);
            buriedSats++;
          }
        }
        game.teethTotal += buriedSats;

        /* Marine snow: one GPU point cloud — thousands of motes cost almost
           nothing (points rasterize on the GPU; only the CPU drift loop scales
           with count, a few thousand float ops/frame at 2500 particles).
           Density up ~3x, with per-particle size, shape-kind, tint and alpha
           so the water reads "full" instead of a uniform speck field. */
        const snowCount = IS_TOUCH_DEVICE ? 1080 : 2880;   // +20% density per user request
        const snowPositions = new Float32Array(snowCount * 3);
        const snowSizes = new Float32Array(snowCount);
        const snowAlphas = new Float32Array(snowCount);
        const snowKinds = new Float32Array(snowCount);
        const snowTints = new Float32Array(snowCount);
        for (let i = 0; i < snowCount; i++) {
          snowPositions[i * 3]     = (Math.random() - 0.5) * 85;
          snowPositions[i * 3 + 1] = (Math.random() - 0.5) * 65;
          snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 85;
          const r = Math.random();
          if (r < 0.62)      snowSizes[i] = 0.05 + Math.random() * 0.10;   // fine silt specks (majority)
          else if (r < 0.90) snowSizes[i] = 0.14 + Math.random() * 0.22;   // ordinary organic motes
          else if (r < 0.985) snowSizes[i] = 0.34 + Math.random() * 0.45;  // visible "snow" flocs
          else                snowSizes[i] = 0.75 + Math.random() * 0.75;   // rare big drifting flecks
          snowSizes[i] *= 0.8;                                             // keep every mote 20% smaller
          snowAlphas[i] = 0.08 + Math.random() * Math.random() * 0.55;     // mostly faint, a few clear
          const k = Math.random();
          snowKinds[i] = k < 0.45 ? 0.0 : k < 0.73 ? 1.0 : 2.0; // speck / streak / floc clump, with no hollow rings
          snowTints[i] = Math.random();                                     // warm detritus ↔ cool water tint
        }
        const snowGeo = new THREE.BufferGeometry();
        snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
        snowGeo.setAttribute('psize', new THREE.BufferAttribute(snowSizes, 1));
        snowGeo.setAttribute('palpha', new THREE.BufferAttribute(snowAlphas, 1));
        snowGeo.setAttribute('pkind', new THREE.BufferAttribute(snowKinds, 1));
        snowGeo.setAttribute('ptint', new THREE.BufferAttribute(snowTints, 1));
        marineSnow = new THREE.Points(snowGeo, new THREE.ShaderMaterial({
          transparent: true, depthWrite: false,
          uniforms: { pr: { value: window.devicePixelRatio || 1 } },
          vertexShader: [
            'attribute float psize; attribute float palpha; attribute float pkind; attribute float ptint;',
            'uniform float pr;',
            'varying float vS; varying float vA; varying float vK; varying float vT;',
            'void main(){',
            '  vec4 mv = modelViewMatrix * vec4(position,1.0);',
            '  gl_PointSize = psize * pr * (280.0 / max(1.0, -mv.z));',
            '  vS = psize * 61.7; vA = palpha; vK = pkind; vT = ptint;',
            '  gl_Position = projectionMatrix * mv;',
            '}'
          ].join('\n'),
          fragmentShader: [
            'varying float vS; varying float vA; varying float vK; varying float vT;',
            'void main(){',
            '  float a = fract(vS) * 6.2832;',
            '  vec2 p = gl_PointCoord - 0.5;',
            '  p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;',
            '  float al = 0.0;',
            '  if (vK < 0.5) {',
            '    float d = length(p) * 2.0;',
            '    al = smoothstep(0.9, 0.15, d);',                       // round soft speck
            '  } else if (vK < 1.5) {',
            '    p.y *= 0.4;',
            '    float d = length(p) * 2.0;',
            '    al = smoothstep(0.85, 0.1, d);',                       // elongated drifting streak
            '  } else {',
            '    float d1 = length(p - vec2(0.16 * fract(vS * 7.3), 0.12 * fract(vS * 5.1))) * 2.0;',
            '    float d2 = length(p + vec2(0.14 * fract(vS * 4.7), 0.17 * fract(vS * 8.9))) * 2.0;',
            '    al = max(smoothstep(1.05, 0.25, d1), smoothstep(1.0, 0.3, d2)) * 0.9;',   // irregular clumped floc
            '  }',
            '  al *= vA;',
            '  if (al < 0.01) discard;',
            '  vec3 col = mix(vec3(0.81, 0.92, 1.0), vec3(0.87, 0.82, 0.7), vT * 0.55);',
            '  gl_FragColor = vec4(col, al);',
            '}'
          ].join('\n')
        }));
        worldGroup.add(marineSnow);

        godRays = [];
        const rayMat = new THREE.MeshBasicMaterial({
          color: 0xbfeaff,
          transparent: true,
          opacity: 0.05,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide
        });
        for (let i = 0; i < 8; i++) {
          const rayGeo = new THREE.CylinderGeometry(0.7, 3.4, 55, 6, 1, true);
          const ray = new THREE.Mesh(rayGeo, rayMat.clone());
          ray.position.set(anchorPos.x + (Math.random() - 0.5) * 110, -24, anchorPos.z + (Math.random() - 0.5) * 110);
          ray.rotation.z = (Math.random() - 0.5) * 0.22;
          ray.rotation.x = (Math.random() - 0.5) * 0.22;
          ray.userData.baseTiltZ = ray.rotation.z;
          ray.userData.baseTiltX = ray.rotation.x;
          ray.userData.phase = Math.random() * Math.PI * 2;
          ray.userData.spin = (Math.random() - 0.5) * 0.06;
          worldGroup.add(ray);
          godRays.push(ray);
        }
        spawnDiveLobsters(anchorPos);
        initializeSandSilt();
      }

      // =========================================================================
      // =========================================================================
      function spawnBubbles(count, originOffset, speedBase = 3.2, sizeScale = 1) {
        const bubbleGeo = new THREE.SphereGeometry(0.1 * sizeScale, 8, 8);
        const bubbleMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.65 });
        for (let i = 0; i < count; i++) {
          const b = new THREE.Mesh(bubbleGeo, bubbleMat);
          b.position.copy(player.pos).add(originOffset).add(
            new THREE.Vector3((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.7)
          );
          b.userData = { life: 3.2 + Math.random() * 1.8, riseSpeed: speedBase + Math.random() * 1.8 };
          worldGroup.add(b);
          bubbleParticles.push(b);
        }
      }

      function spawnExhaleBubbles() {
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        spawnBubbles(6, forward.multiplyScalar(1.1).add(new THREE.Vector3(0, 0.25, 0)), 3.3);
      }

      function spawnCcrVentBubbles() {
        const shoulder = new THREE.Vector3(0.45, 0.35, -0.20).applyQuaternion(camera.quaternion);
        spawnBubbles(1, shoulder, 1.7, 0.45);
      }

      function spawnBcdVentBubbles() {
        const leftShoulder = new THREE.Vector3(-0.55, 0.15, -0.35).applyQuaternion(camera.quaternion);
        spawnBubbles(7, leftShoulder, 4.1);
      }

      function spawnToothSparkles(origin) {
        const spGeo = new THREE.PlaneGeometry(0.16, 0.16);
        const spMat = new THREE.MeshBasicMaterial({
          color: 0xfcd34d, transparent: true, opacity: 0.9,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        });
        for (let i = 0; i < 12; i++) {
          const s = new THREE.Mesh(spGeo, spMat.clone());
          s.position.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.15 + Math.random() * 0.4, (Math.random() - 0.5) * 0.5));
          s.userData = {
            life: 0.9 + Math.random() * 0.6,
            vel: new THREE.Vector3((Math.random() - 0.5) * 2.8, 1.1 + Math.random() * 1.9, (Math.random() - 0.5) * 2.8),
            spin: (Math.random() - 0.5) * 6
          };
          worldGroup.add(s);
          sparkleParticles.push(s);
        }
      }

      // BEGIN SAND SILT
      const SiltEmission = Object.freeze({
        interval: 1 / 12,
        capacity: 96,
        create() { return { credit: this.interval }; },
        take(state, dt) {
          state.credit = Math.min(this.interval * 2, state.credit + dt);
          if (state.credit + 1e-9 < this.interval) return false;
          state.credit = Math.max(0, state.credit - this.interval);
          return true;
        }
      });
      function initializeSandSilt() {
        siltFree = [];
        siltBudget = SiltEmission.create();
        const geometry = new THREE.SphereGeometry(0.2, 6, 6);
        for (let i = 0; i < SiltEmission.capacity; i++) {
          const material = new THREE.MeshBasicMaterial({ color: 0xb8aa8e,
            transparent: true, opacity: 0.24, depthWrite: false });
          const particle = new THREE.Mesh(geometry, material);
          particle.visible = false;
          particle.userData = { life: 0, vel: new THREE.Vector3() };
          worldGroup.add(particle);
          siltFree.push(particle);
        }
      }
      function spawnSandSiltPlume(origin, holdT = 0, dt = 1 / 60) {
        // Fixed-rate, bounded emission; reuse resources prepared with the world.
        if (!siltBudget || !SiltEmission.take(siltBudget, dt) || !siltFree.length) return;
        const groundC = floorColorAt(origin.x, origin.z);
        const holdBoost = Math.min(2.4, holdT * 0.45);
        for (let i = 0; i < 4 && siltFree.length; i++) {
          const p = siltFree.pop();
          p.material.color.copy(groundC).offsetHSL(0, 0, (Math.random() - 0.5) * 0.06).multiplyScalar(0.92);
          p.position.set(origin.x + (Math.random() - 0.5) * 0.9,
            origin.y + 0.15 + Math.random() * 0.35, origin.z + (Math.random() - 0.5) * 0.9);
          p.scale.setScalar(1);
          p.visible = true;
          p.userData.life = 1.1 + Math.random() * 0.7 + holdBoost;
          p.userData.vel.set((Math.random() - 0.5) * 1.4, 0.5 + Math.random() * 0.7, (Math.random() - 0.5) * 1.4);
          siltParticles.push(p);
        }
      }
      function releaseSandSilt(particle) {
        particle.visible = false;
        particle.userData.life = 0;
        siltFree.push(particle);
      }
      // END SAND SILT

      const elBriefDepth = document.getElementById('brief-depth');
      const elBriefCurrent = document.getElementById('brief-current');
      const elBriefCurrentDir = document.getElementById('brief-current-dir');
      const elBriefCurrentDesc = document.getElementById('brief-current-desc');
      const elBriefVisRange = document.getElementById('brief-vis-range');
      const elBriefVisDesc = document.getElementById('brief-vis-desc');
      const elBriefNdl = document.getElementById('brief-ndl');
      const elBriefModStatus = document.getElementById('brief-mod-status');
      const elBriefModWarning = document.getElementById('brief-mod-warning');
      const elBriefTempBottom = document.getElementById('brief-temp-bottom');
      const elBriefTempSurface = document.getElementById('brief-temp-surface');
      const elBriefSuitName = document.getElementById('brief-suit-name');
      const elBriefSuitDesc = document.getElementById('brief-suit-desc');
      const elBriefLead = document.getElementById('brief-lead');
      const elBriefLeadRec = document.getElementById('brief-lead-rec');
      const elBriefLeadDesc = document.getElementById('brief-lead-desc');

      const inputBriefDepth = document.getElementById('input-brief-depth');
      const inputBriefCurrent = document.getElementById('input-brief-current');
      const selectBriefDir = document.getElementById('select-brief-dir');
      const selectBriefVis = document.getElementById('select-brief-vis');

      VIS_PROFILES.forEach((vp) => {
        const opt = document.createElement('option');
        opt.value = vp.id;
        opt.textContent = `${vp.name} (${vp.rangeLabel})`;
        selectBriefVis.appendChild(opt);
      });

      function syncCurrentVector() {
        const rad = (game.currentDirDeg * Math.PI) / 180;
        game.currentVec.set(Math.sin(rad), 0, -Math.cos(rad)).normalize();
      }

      function currentDifficulty() { return DIFFICULTIES[game.difficulty] || DIFFICULTIES.intermediate; }

      function applyDifficultySliders() {
        // Full ranges at every level — pushing past your level's limits
        // bumps the difficulty tab instead of clamping the slider.
        inputBriefDepth.min = 75; inputBriefDepth.max = 125;
        Economy.refreshDepthLimit();
        inputBriefCurrent.min = 0; inputBriefCurrent.max = 2.0;
      }

      function updateBriefingOptionsForLevel() {
        // Every visible option is changeable at any level; only the expedition
        // gear block stays gated to advanced.
        const set = (id, show) => {
          const el = document.getElementById(id);
          if (el) el.classList.toggle('hidden', !show);
        };
        set('brief-optgear-block', game.difficulty === 'advanced');
      }

      // If the player pushes depth/current past their level's limits, bump
      // them up to the first level that accommodates the new conditions.
      function bumpDifficultyFor(depthVal, ktVal) {
        const order = ['beginner', 'intermediate', 'advanced'];
        const prevKey = game.difficulty;
        let needIdx = -1;
        for (let i = 0; i < order.length; i++) {
          if (!Economy.ownsTier(order[i])) continue;
          const d = DIFFICULTIES[order[i]];
          const okDepth = depthVal == null || depthVal <= d.depthMax;
          const okKt = ktVal == null || ktVal <= d.ktMax + 1e-9;
          if (okDepth && okKt) { needIdx = i; break; }
        }
        if (needIdx < 0) {
          showToast('CONDITIONS EXCEED YOUR UNLOCKED TIERS — UPGRADE IN THE DIVE SHOP', 'amber');
          return;
        }
        if (needIdx > order.indexOf(prevKey)) {
          game.difficulty = order[needIdx];
          try { localStorage.setItem('megledge-difficulty', game.difficulty); } catch (e) {}
          applyDifficultySliders();
          renderDifficultyCards();
          showToast(`LEVEL BUMPED TO ${DIFFICULTIES[order[needIdx]].name} — CONDITIONS EXCEED ${DIFFICULTIES[prevKey].name} LIMITS`, 'amber');
        }
      }

      function renderDifficultyCards() {
        const row = document.getElementById('difficulty-row');
        if (!row) return;
        row.innerHTML = '';
        Object.values(DIFFICULTIES).forEach((d) => {
          const tab = document.createElement('button');
          tab.type = 'button';
          const active = game.difficulty === d.key;
          const unlocked = Economy.ownsTier(d.key);
          tab.className = `flex-1 text-center px-3 py-1.5 rounded-lg font-mono-tech text-[11px] font-bold tracking-wider transition border ${active
            ? `bg-slate-800 text-white border-cyan-400/60 ${d.cls}`
            : unlocked ? `bg-slate-900/50 text-slate-400 border-transparent hover:bg-slate-800/70 hover:text-slate-200 cursor-pointer`
            : `bg-slate-900/50 text-slate-600 border-transparent opacity-50 cursor-not-allowed`}`;
          tab.title = unlocked ? d.name + ' Expedition' : Economy.tierLockReason(d.key);
          tab.setAttribute('aria-disabled', String(!unlocked));
          tab.innerHTML = `${d.name}${unlocked ? '' : ' 🔒'}<span class="ml-1.5 font-normal text-slate-500">${d.depthMin}–${d.depthMax}'</span>`;
          tab.addEventListener('click', () => {
            if (!Economy.ownsTier(d.key)) { showToast(Economy.tierLockReason(d.key), 'amber'); return; }
            if (game.difficulty === d.key) return;
            game.difficulty = d.key;
            try { localStorage.setItem('megledge-difficulty', d.key); } catch (e) {}
            applyDifficultySliders();
            rollDiveSite();   // re-roll conditions appropriate to the new level
            renderDifficultyCards();
          });
          row.appendChild(tab);
        });
        const d = currentDifficulty();
        const descEl = document.getElementById('difficulty-desc');
        if (descEl) descEl.textContent = d.desc;
        updateBriefingOptionsForLevel();
      }

      function rollDiveSite(selectedSiteIndex) {
        // Revalidate saved selections before generating any environment.
        Economy.applyOwnership();
        applyDifficultySliders();
        renderDifficultyCards();
        game.site = Number.isInteger(selectedSiteIndex) && Economy.ownsSite(selectedSiteIndex)
          ? DIVE_SITES[selectedSiteIndex] : Economy.pickSite();
        Economy.refreshSites();
        const siteNameEl = document.getElementById('brief-site-name');
        if (siteNameEl) siteNameEl.textContent = `${game.site.name} • ${game.site.note}`;
        const d = currentDifficulty();
        game.bottomDepth = Math.round(d.depthMin + Math.random() * (d.depthMax - d.depthMin));
        game.bottomDepth = Math.min(game.bottomDepth, Economy.maxDepthFt());
        let rollKnots = d.ktMin + Math.pow(Math.random(), 2) * (d.ktMax - d.ktMin);
        if (Math.random() < d.surgeChance) rollKnots += 0.4 + Math.random() * 0.6;
        rollKnots = Math.min(d.ktMax, rollKnots);
        game.currentKnots = Math.round(rollKnots * 10) / 10;
        const dirs = [0, 45, 90, 135, 180, 225, 270, 315];
        game.currentDirDeg = dirs[Math.floor(Math.random() * dirs.length)];
        syncCurrentVector();
        const visPool = VIS_PROFILES.filter(v => d.visIds.includes(v.id));
        game.visProfile = visPool[Math.floor(Math.random() * visPool.length)];

        game.surfaceTempF = Math.round(66 + Math.random() * 14);          // 66–80°F surface
        game.bottomTempF = Math.max(58, game.surfaceTempF - Math.round(6 + Math.random() * 9)); // 6–15°F drop
        // Surface weather: sky, swells & air temp (swell tracks the current)
        const sunRoll = Math.random();
        const wxSun = sunRoll < 0.55 ? { icon: '☀️', sun: 'SUNNY' } : sunRoll < 0.85 ? { icon: '⛅', sun: 'PARTLY CLOUDY' } : { icon: '☁️', sun: 'OVERCAST' };
        const swellFt = Math.round((1 + Math.random() * 2.5 + game.currentKnots * 1.3) * 2) / 2;   // 1–6.5 ft
        const swellSec = 4 + Math.floor(Math.random() * 6);                                        // 4–9 s period
        const airTempF = Math.round(game.surfaceTempF + (Math.random() * 10 - 4));                  // water ±4..+6
        game.wx = {
          ...wxSun, swellFt, swellSec, airTempF,
          desc: swellFt < 2.5 ? 'Calm seas — easy giant stride & ladder exit.'
            : swellFt < 4.5 ? 'Moderate chop — time your entry off the swells.'
            : 'Rough seas — heavy surge near the surface; mind the ladder.'
        };
        game.suitManual = false;
        game.suit = recommendSuit(game.bottomTempF);
        game.leadWeightLbs = recommendedLeadLbs();                          // default trim for this suit + tank

        inputBriefDepth.value = game.bottomDepth;
        inputBriefCurrent.value = game.currentKnots;
        selectBriefDir.value = String(game.currentDirDeg);
        selectBriefVis.value = game.visProfile.id;
        updateBriefingUI();
      }

      inputBriefDepth.addEventListener('input', () => {
        game.bottomDepth = parseInt(inputBriefDepth.value, 10) || 95;
        if (game.bottomDepth > Economy.maxDepthFt()) {
          game.bottomDepth = Economy.maxDepthFt();
          inputBriefDepth.value = String(game.bottomDepth);
          showToast('DEEP DIVER CERT required below 100 ft — available in the dive shop', 'amber');
        }
        bumpDifficultyFor(game.bottomDepth, null);
        updateBriefingUI();
      });

      inputBriefCurrent.addEventListener('input', () => {
        game.currentKnots = Math.min(2.0, Math.max(0, parseFloat(inputBriefCurrent.value) || 0));
        bumpDifficultyFor(null, game.currentKnots);
        updateBriefingUI();
      });

      selectBriefDir.addEventListener('change', () => {
        game.currentDirDeg = parseInt(selectBriefDir.value, 10) || 0;
        syncCurrentVector();
        updateBriefingUI();
      });

      selectBriefVis.addEventListener('change', () => {
        const found = VIS_PROFILES.find(v => v.id === selectBriefVis.value);
        if (found) game.visProfile = found;
        updateBriefingUI();
      });

      const inputBriefLead = document.getElementById('input-brief-lead');
      inputBriefLead.addEventListener('input', () => {
        game.leadManual = true;
        game.leadWeightLbs = Math.round(parseFloat(inputBriefLead.value) || 0);
        updateBriefingUI();
      });

      // Wetsuit thickness selector: AUTO or explicit mil thickness.
      // Choice changes suit lift (lead needed), buoyancy and in-dive thermal comfort.
      document.getElementById('suit-btn-auto').addEventListener('click', () => {
        game.suitManual = false;
        game.suit = recommendSuit(game.bottomTempF);
        if (!game.leadManual) game.leadWeightLbs = recommendedLeadLbs();
        updateBriefingUI();
      });
      document.querySelectorAll('.suit-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          game.suitManual = true;
          game.suit = suitByMil(Number(btn.dataset.suit));
          if (!game.leadManual) game.leadWeightLbs = recommendedLeadLbs();
          updateBriefingUI();
        });
      });

      const inputBriefTank = document.getElementById('input-brief-tank');
      const inputBriefMix = document.getElementById('input-brief-mix');
      const TANK_BLURBS = {
        AL80: 'Charter standard — light, swings buoyant as it empties.',
        HP100: 'Ideal ledge tank — stays negative empty, less lead.',
        HP120: 'Max bottom gas — sinks even when empty.'
      };

      function renderGearSelectors() {
        const ccrOn = Economy.rebreatherActive();
        const options = ccrOn ? CCR_TANKS : TANKS;
        const tank = game.selectedTank;
        inputBriefTank.max = String(options.length - 1);
        inputBriefTank.value = Math.max(0, options.findIndex(t => t.id === tank.id));
        document.getElementById('tank-snap-label').textContent = tank.label;
        document.getElementById('tank-snap-spec').textContent = `${tank.cuft} cu ft @ ${tank.maxPsi} psi`;
        document.getElementById('brief-tank-heading').textContent = ccrOn ? 'CCR Diluent Cylinder' : 'Primary Cylinder';
        document.getElementById('brief-mix-heading').textContent = ccrOn ? 'Diluent + Bailout Gas' : 'Breathing Gas';
        document.getElementById('brief-turn-tile').classList.toggle('hidden', ccrOn);
        document.getElementById('tank-blurb').textContent = ccrOn
          ? (tank.id === 'DIL3L' ? '3 L diluent included with the CCR. Metered for loop volume; watch DIL PSI.' : 'Compact 2 L diluent option. Metered for loop volume; watch DIL PSI.')
          : (TANK_BLURBS[tank.id] || '');
        const bodyH = 30 + tank.cuft * 0.42;
        const fill = tank.id === 'AL80' ? '#a3aeb8' : (ccrOn ? '#7b8fa3' : '#5a6f81');
        const bodyEl = document.getElementById('tank-body');
        bodyEl.setAttribute('height', bodyH);
        bodyEl.setAttribute('fill', fill);
        document.getElementById('tank-shoulder').setAttribute('fill', fill);
        document.getElementById('tank-sheen').setAttribute('height', bodyH);
        document.getElementById('tank-boot').setAttribute('y', 26 + bodyH);
        document.querySelectorAll('#tank-pick-row [data-tank]').forEach((btn, idx) => {
          const option = options[idx];
          btn.classList.toggle('hidden', !option);
          if (!option) return;
          const owned = Economy.ownsTank(option.id);
          btn.classList.toggle('opacity-40', !owned);
          btn.title = owned ? option.name : option.name + ' — buy it in the dive shop';
          btn.querySelector('.slot-name').textContent = option.short;
          btn.querySelector('.slot-sub').textContent = option.slotSpec;
        });

        const mix = game.selectedMix;
        inputBriefMix.value = GAS_MIXES.findIndex(m => m.id === mix.id);
        const exceedsMod = game.bottomDepth > mix.mod;
        document.getElementById('mix-snap-label').textContent = mix.name;
        const modEl = document.getElementById('mix-snap-mod');
        modEl.textContent = `MOD ${mix.mod} ft`;
        modEl.className = `font-mono-tech text-[10px] px-1.5 py-0.5 rounded font-bold ${exceedsMod ? 'bg-red-950 text-red-300 border border-red-500/60' : 'bg-slate-800 text-cyan-300'}`;
        document.getElementById('mix-blurb').textContent = ccrOn
          ? 'Diluent and bailout mix. The loop holds PPO2 separately; bailout still uses this fixed mix.'
          : mix.desc;

        renderLoadoutSlots();
        const bailout = activeBailoutTank();
        document.querySelectorAll('#ccr-bailout-row [data-bailout]').forEach(btn => {
          btn.classList.toggle('slot-on', btn.dataset.bailout === bailout.id);
        });
        document.getElementById('ccr-bailout-spec').textContent = `${bailout.cuft} cu ft @ ${bailout.maxPsi} psi`;

        const ponyCard = document.getElementById('opt-pony-card');
        const ponyBadge = document.getElementById('opt-pony-badge');
        ponyCard.classList.toggle('selected', game.hasPony);
        ponyBadge.textContent = game.hasPony ? 'EQUIPPED' : 'OFF';
        ponyBadge.className = `font-mono-tech text-[10px] px-1.5 py-0.5 rounded ${game.hasPony ? 'bg-cyan-950 text-cyan-300 border border-cyan-400/50' : 'bg-slate-800 text-slate-400'}`;
        document.getElementById('opt-pony-name').textContent = ccrOn ? bailout.label + ' Bailout' : 'Pony 20 Tank';
        document.getElementById('opt-pony-desc').textContent = ccrOn ? `${bailout.cuft} cu ft • independent [P]` : 'Bailout air [P]';

        const dpvCard = document.getElementById('opt-dpv-card');
        const dpvBadge = document.getElementById('opt-dpv-badge');
        dpvCard.classList.toggle('selected', game.hasDpv);
        dpvBadge.textContent = game.hasDpv ? 'EQUIPPED' : 'OFF';
        dpvBadge.className = `font-mono-tech text-[10px] px-1.5 py-0.5 rounded ${game.hasDpv ? 'bg-amber-950 text-amber-300 border border-amber-400/50' : 'bg-slate-800 text-slate-400'}`;

        const o2Card = document.getElementById('opt-o2-card');
        const o2Badge = document.getElementById('opt-o2-badge');
        if (o2Card && o2Badge) {
          o2Card.classList.toggle('selected', game.hasO2Rig);
          o2Badge.textContent = game.hasO2Rig ? 'EQUIPPED' : 'OFF';
          o2Badge.className = `font-mono-tech text-[10px] px-1.5 py-0.5 rounded ${game.hasO2Rig ? 'bg-emerald-950 text-emerald-300 border border-emerald-400/50' : 'bg-slate-800 text-slate-400'}`;
        }
        if (CCR) CCR.refreshBriefing();
      }

      document.querySelectorAll('#tank-pick-row [data-tank]').forEach(btn => {
        btn.addEventListener('click', () => {
          inputBriefTank.value = btn.dataset.tank;
          inputBriefTank.dispatchEvent(new Event('input'));
        });
      });
      document.querySelectorAll('#gas-pick-row [data-mix]').forEach(btn => {
        btn.addEventListener('click', () => {
          inputBriefMix.value = btn.dataset.mix;
          inputBriefMix.dispatchEvent(new Event('input'));
        });
      });
      function renderLoadoutSlots() {
        const options = Economy.rebreatherActive() ? CCR_TANKS : TANKS;
        document.querySelectorAll('#tank-pick-row [data-tank]').forEach(btn => {
          btn.classList.toggle('slot-on', options[Number(btn.dataset.tank)] && options[Number(btn.dataset.tank)].id === game.selectedTank.id);
        });
        document.querySelectorAll('#gas-pick-row [data-mix]').forEach(btn => {
          btn.classList.toggle('slot-on', GAS_MIXES[Number(btn.dataset.mix)] && GAS_MIXES[Number(btn.dataset.mix)].id === game.selectedMix.id);
        });
      }

      inputBriefTank.addEventListener('input', () => {
        const ccrOn = Economy.rebreatherActive();
        const options = ccrOn ? CCR_TANKS : TANKS;
        const idx = Math.min(options.length - 1, Math.max(0, parseInt(inputBriefTank.value, 10) || 0));
        const chosen = options[idx];
        if (!Economy.ownsTank(chosen.id)) {
          inputBriefTank.value = Math.max(0, options.findIndex(t => t.id === game.selectedTank.id));
          showToast(chosen.name + ' not owned — buy it in the dive shop', 'amber');
          return;
        }
        game.selectedTank = chosen;
        if (ccrOn) game.selectedCcrTank = chosen;
        else game.selectedOcTank = chosen;
        game.leadWeightLbs = recommendedLeadLbs();
        renderGearSelectors();
        updateBriefingUI();
      });

      document.querySelectorAll('#ccr-bailout-row [data-bailout]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (!Economy.ownsTank('pony')) {
            showToast('Bailout cylinder not owned — buy the Pony package in the dive shop', 'amber');
            return;
          }
          const chosen = BAILOUT_TANKS.find(t => t.id === btn.dataset.bailout);
          if (!chosen) return;
          game.selectedBailout = chosen;
          renderGearSelectors();
          updateBriefingUI();
        });
      });

      inputBriefMix.addEventListener('input', () => {
        const idx = Math.min(GAS_MIXES.length - 1, Math.max(0, parseInt(inputBriefMix.value, 10) || 0));
        if (!Economy.ownsMix(GAS_MIXES[idx].id)) {
          inputBriefMix.value = GAS_MIXES.findIndex(m => m.id === game.selectedMix.id);
          showToast(GAS_MIXES[idx].name + ' requires the Nitrox Diver cert — dive shop', 'amber');
          return;
        }
        game.selectedMix = GAS_MIXES[idx];
        renderGearSelectors();
        updateBriefingUI();
      });


      function updateBriefingUI() {
        elBriefDepth.textContent = game.bottomDepth;
        elBriefCurrent.textContent = game.currentKnots.toFixed(1);
        elBriefCurrentDir.textContent = degToCompass(game.currentDirDeg);

        if (game.currentKnots < 0.6) elBriefCurrentDesc.textContent = 'Slack / light current — easy swimming';
        else if (game.currentKnots < 1.6) elBriefCurrentDesc.textContent = 'Moderate drift — tuck behind boulders';
        else if (game.currentKnots < 2.4) elBriefCurrentDesc.textContent = 'Strong current — use DPV or hold line/rock!';
        else elBriefCurrentDesc.textContent = 'Ripping current! DPV & leeward cover essential';

        elBriefVisRange.textContent = game.visProfile.rangeLabel;
        elBriefVisDesc.textContent = game.visProfile.desc;

        // Surface weather block
        const elWxIcon = document.getElementById('brief-wx-icon');
        const elWxAir = document.getElementById('brief-wx-air');
        const elWxSwell = document.getElementById('brief-wx-swell');
        const elWxTop = document.getElementById('brief-wx-top');
        const elWxBot = document.getElementById('brief-wx-bot');
        const elWxDesc = document.getElementById('brief-wx-desc');
        if (elWxIcon) {
          elWxIcon.textContent = game.wx.icon;
          elWxIcon.title = game.wx.sun;
          elWxAir.textContent = `${game.wx.airTempF}°F`;
          elWxSwell.textContent = `${game.wx.swellFt} ft @ ${game.wx.swellSec}s`;
          elWxTop.textContent = `${game.surfaceTempF}°F`;
          elWxBot.textContent = `${game.bottomTempF}°F`;
          elWxDesc.textContent = `${game.wx.sun} · ${game.wx.desc}`;
        }

        // Suit selector state + comfort verdict against the bottom temp
        elBriefTempBottom.textContent = game.bottomTempF;
        elBriefTempSurface.textContent = game.surfaceTempF;
        elBriefSuitName.textContent = game.suit.name;
        elBriefSuitDesc.textContent = game.suit.desc;
        const verdictEl = document.getElementById('brief-suit-verdict');
        const autoBtn = document.getElementById('suit-btn-auto');
        const recommended = recommendSuit(game.bottomTempF);
        const deltaF = game.bottomTempF - game.suit.comfortF;
        if (verdictEl) {
          let verdict, cls;
          if (deltaF >= 18) { verdict = 'TOO WARM — you will cook shallow'; cls = 'text-amber-300'; }
          else if (deltaF >= 0) { verdict = '— RIGHT FOR THIS WATER'; cls = 'text-emerald-300'; }
          else if (deltaF >= -8) { verdict = '— SLIGHT CHILL, work keeps you warm'; cls = 'text-amber-300'; }
          else if (deltaF >= -16) { verdict = '— COLD: higher gas burn & shivering'; cls = 'text-orange-400'; }
          else { verdict = '— HYPOTHERMIA RISK — pick more rubber'; cls = 'text-red-400'; }
          verdictEl.textContent = verdict;
          verdictEl.className = `font-mono-tech text-[10px] font-bold ml-1 ${cls}`;
        }
        if (autoBtn) {
          autoBtn.classList.toggle('ring-2', !game.suitManual);
          autoBtn.classList.toggle('ring-amber-400', !game.suitManual);
          autoBtn.classList.toggle('slot-on', !game.suitManual);
          autoBtn.title = game.suitManual ? 'Auto-pick for the bottom temp' : `Auto: ${recommended.name} for ${game.bottomTempF}°F`;
        }
        document.querySelectorAll('.suit-btn').forEach(b => {
          const active = game.suit.mil === Number(b.dataset.suit);
          b.classList.toggle('ring-2', active);
          b.classList.toggle('ring-emerald-300', active);
          b.classList.toggle('slot-on', active);
          b.style.opacity = active ? '1' : '0.62';
        });
        elBriefLead.textContent = game.leadWeightLbs;
        inputBriefLead.value = game.leadWeightLbs;
        { // weight-belt graphic: one block per 2 lb of lead
          const belt = document.getElementById('lead-belt');
          if (belt) {
            const blocks = Math.min(15, Math.round(game.leadWeightLbs / 2));
            while (belt.children.length > blocks) belt.removeChild(belt.lastChild);
            while (belt.children.length < blocks) {
              const b = document.createElement('div');
              b.className = 'lead-block';
              belt.appendChild(b);
            }
          }
        }
        elBriefLeadRec.textContent = `DEFAULT ${recommendedLeadLbs()} lb`;
        const leadDelta = game.leadWeightLbs - recommendedLeadLbs();
        if (leadDelta <= -4) elBriefLeadDesc.textContent = 'Underweighted — expect a slow descent and a fight to stay down against the suit.';
        else if (leadDelta >= 4) elBriefLeadDesc.textContent = 'Heavy rig — BCD must carry the extra lead; vent slow on ascent or you\'ll rocket.';
        else elBriefLeadDesc.textContent = 'Trimmed neutral at the surface with a full tank — adjust if you like digging or floating.';

        const ead = computeEAD(game.bottomDepth, game.selectedMix.fO2);
        elBriefNdl.textContent = Math.round(getNDLForEAD(ead));
        document.getElementById('brief-turn').textContent = computeTurnPressure(game.bottomDepth, game.selectedTank);

        const exceedsMod = game.bottomDepth > game.selectedMix.mod;
        if (exceedsMod) {
          elBriefModStatus.textContent = `${game.selectedMix.mod} ft (EXCEEDED!)`;
          elBriefModStatus.className = 'tile-value font-mono-tech text-red-400 font-bold';
          elBriefModWarning.classList.remove('hidden');
        } else {
          elBriefModStatus.textContent = `${game.selectedMix.mod} ft (SAFE)`;
          elBriefModStatus.className = 'tile-value font-mono-tech text-emerald-300 font-bold';
          elBriefModWarning.classList.add('hidden');
        }
        renderGearSelectors();
      }

      // =========================================================================
      // =========================================================================
      const splashScreen = document.getElementById('splash-screen');
      const briefingScreen = document.getElementById('briefing-screen');
      const pauseScreen = document.getElementById('pause-screen');
      const debriefScreen = document.getElementById('debrief-screen');
      const hudRoot = document.getElementById('hud-root');
      const crosshair = document.getElementById('crosshair');

      function enterBriefingFromSplash() {
        if (game.phase !== 'splash') return;
        loadNewWildlife();
        window.MegAnalytics?.track('dive_planner_open');
        splashScreen.classList.add('hidden');
        briefingScreen.classList.remove('hidden');
        splashToothGroup.visible = false;
        game.phase = 'briefing';
      }

      function tryMobileFullscreen() {
        if (!IS_TOUCH_DEVICE) return;
        try {
          const el = document.documentElement;
          if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen().catch(() => {});
        } catch (e) {}
        try {
          if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
        } catch (e) {}
      }

      document.getElementById('btn-enter-briefing').addEventListener('click', () => { tryMobileFullscreen(); enterBriefingFromSplash(); });

      /* BCD_CONTROLS_START */
      const BcdControls = (function () {
        function createHoldState() {
          const sources = new Map();
          return Object.freeze({
            press: function (code, source) {
              if (code !== 'KeyQ' && code !== 'KeyZ') return;
              sources.set(source, code);
            },
            release: function (source) { sources.delete(source); },
            clear: function () { sources.clear(); },
            isHeld: function (code) { return Array.from(sources.values()).indexOf(code) >= 0; }
          });
        }
        function gauge(volume, netBuoyancy) {
          const capacity = 1.65; // Same maximum bladder volume as the simulation.
          const clamp = function (value, min, max) { return Math.max(min, Math.min(max, value)); };
          const safeVolume = Number.isFinite(volume) ? clamp(volume, 0, capacity) : 0;
          const safeBuoyancy = Number.isFinite(netBuoyancy) ? netBuoyancy : 0;
          const otherLift = safeBuoyancy - (safeVolume - 0.45) * 26;
          const neutralVolume = 0.45 - otherLift / 26;
          return {
            percent: Math.round(safeVolume / capacity * 100),
            neutralPercent: clamp(neutralVolume / capacity * 100, 0, 100),
            neutralReachable: neutralVolume >= 0 && neutralVolume <= capacity,
            neutral: Math.abs(safeBuoyancy) <= 2.2
          };
        }
        function layout(viewportWidth, scale, touch) {
          const sideControls = touch ? (viewportWidth <= 860 ? 112 : 144) : 0;
          const edgeInset = touch ? sideControls + 12 : 14;
          const rightInset = touch ? 248 : edgeInset; // BCD + action cluster, including gaps and edge clearance.
          const available = Math.max(1, viewportWidth - edgeInset - rightInset);
          const width = Math.min(640, available / scale);
          return { width: width, edgeInset: edgeInset, rightInset: rightInset, left: edgeInset + (available - width * scale) / 2 };
        }
        return Object.freeze({ createHoldState: createHoldState, gauge: gauge, layout: layout });
      })();
      const bcdHoldState = BcdControls.createHoldState();
      /* BCD_CONTROLS_END */

      // BEGIN TOUCH NAVIGATION
      const TouchNavigation = Object.freeze({
        readout(heading, bearing, distance, ladder = false) {
          const degrees = ((Math.round(heading) % 360) + 360) % 360;
          const cardinal = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(degrees / 45) % 8];
          const turn = ((bearing - heading + 540) % 360 + 360) % 360 - 180;
          const label = ladder ? 'LADDER' : 'LINE';
          return { heading: String(degrees).padStart(3, '0') + '° ' + cardinal,
            turn, target: label + ' · ' + Math.round(distance) + ' ft',
            cue: distance < 3 ? 'AT ' + label : Math.abs(turn) <= 12 ? 'AHEAD' : turn > 0 ? 'TURN RIGHT' : 'TURN LEFT' };
        }
      });
      // END TOUCH NAVIGATION

      function dockTouchPropulsion() {
        const dock = document.getElementById('touch-propulsion-dock');
        const original = document.getElementById('touch-right-col');
        const parent = IS_TOUCH_DEVICE ? dock : original;
        if (!parent) return;
        ['ShiftLeft', 'KeyR'].forEach(code => {
          const button = document.querySelector(`#touch-controls [data-hold="${code}"], #touch-propulsion-dock [data-hold="${code}"]`);
          if (button && button.parentNode !== parent) parent.appendChild(button);
        });
      }

      const HUD_ELEMENT_DEFS = [
        { key: 'statusRow', label: 'Status Badges', domId: 'perdix-status-row', desc: 'HDG • anchor • current • ASC/mix' },
        { key: 'compass',   label: 'Compass Ribbon', domId: 'perdix-compass-ribbon', desc: 'Digital compass strip + marker' },
        { key: 'depth',     label: 'Depth Cell', domId: 'perdix-depth-cell', desc: 'Depth • max • water temp' },
        { key: 'ndl',       label: 'NDL Cell', domId: 'perdix-ndl-cell', desc: 'No-deco limit • dive time' },
        { key: 'gas',       label: 'Gas Cell', domId: 'perdix-gas-cell', desc: 'PSI • ATR • pony' },
        { key: 'stats',     label: 'PPO2 Stack', domId: 'perdix-stats-cell', desc: 'PPO2 • CNS • narcosis • DPV' },
        { key: 'bcd',       label: 'Biometrics', domId: 'bcd-bio-row', desc: 'Effort • HR/SpO2 • BCD controls always stay visible' },
        { key: 'ctrlLegend', label: 'Control Legend', domId: 'ctrl-legend', desc: 'Bottom-right key hints' }
      ];

      function applyHudPrefs() {
        dockTouchPropulsion();
        const scaler = document.getElementById('perdix-scaler');
        const cfg = HUD_SCALES[game.hudPrefs.sizeIdx] || HUD_SCALES[0];
        const pos = game.hudPrefs.pos;
        const btn = document.getElementById('btn-hud-scale');

        // A fixed child of the scaled computer would still move/scale with it.
        // Move the single live pod outside that ancestor on touch devices.
        const inflator = document.getElementById('bcd-inflator');
        const inflatorParent = IS_TOUCH_DEVICE ? hudRoot : scaler;
        if (inflator && inflatorParent && inflator.parentNode !== inflatorParent) inflatorParent.appendChild(inflator);

        if (scaler) {
          const layout = BcdControls.layout(window.innerWidth, cfg.scale, IS_TOUCH_DEVICE);
          let anchor = 'left:50%; bottom:0.85rem;';
          let originX = 'center';
          let tx = '-50%';
          if (pos === 'bottom-left')       { anchor = `left:${layout.edgeInset}px; bottom:0.85rem;`; originX = 'left';   tx = '0'; }
          else if (pos === 'bottom-right') { anchor = `right:${layout.edgeInset}px; bottom:0.85rem;`; originX = 'right';  tx = '0'; }
          else if (pos === 'top-left')     { anchor = `left:${layout.edgeInset}px; top:0.85rem;`; originX = 'left';       tx = '0'; }
          else if (pos === 'top-right')    { anchor = `right:${layout.edgeInset}px; top:0.85rem;`; originX = 'right';     tx = '0'; }
          if (IS_TOUCH_DEVICE) {
            anchor = `left:${layout.left}px; bottom:max(0.85rem, env(safe-area-inset-bottom));`;
            originX = 'left'; tx = '0';
          }
          const originY = IS_TOUCH_DEVICE ? 'bottom' : (pos.indexOf('top') === 0 ? 'top' : 'bottom');
          const consoleWidth = layout.width;
          scaler.style.cssText = `position:fixed;${anchor}width:${consoleWidth}px;max-width:none;` +
            `transform:translateX(${tx}) scale(${cfg.scale});transform-origin:${originY} ${originX};`;
        }

        HUD_ELEMENT_DEFS.forEach((def) => {
          const el = document.getElementById(def.domId);
          if (el) el.style.display = game.hudPrefs.show[def.key] ? '' : 'none';
        });

        const grid = document.getElementById('perdix-grid');
        if (grid) {
          const visibleCells = ['depth', 'ndl', 'gas', 'stats'].filter((k) => game.hudPrefs.show[k]).length;
          grid.style.gridTemplateColumns = `repeat(${Math.max(1, visibleCells)}, minmax(0, 1fr))`;
        }

        if (btn) btn.textContent = `HUD: ${cfg.label}`;

        try { localStorage.setItem('megHudPrefs', JSON.stringify(game.hudPrefs)); } catch (e) {}
      }

      function applyHudScale() {
        applyHudPrefs();
      }

      const hudModal = document.getElementById('hud-modal');

      function renderHudModal() {
        document.querySelectorAll('#hudm-sizes [data-size]').forEach((b) => {
          b.classList.toggle('selected', parseInt(b.getAttribute('data-size'), 10) === game.hudPrefs.sizeIdx);
        });
        document.querySelectorAll('#hudm-positions [data-pos]').forEach((b) => {
          b.classList.toggle('selected', b.getAttribute('data-pos') === game.hudPrefs.pos);
        });
        document.querySelectorAll('#hudm-elements [data-el]').forEach((card) => {
          const on = !!game.hudPrefs.show[card.getAttribute('data-el')];
          card.classList.toggle('selected', on);
          const badge = card.querySelector('.hudm-badge');
          if (badge) {
            badge.textContent = on ? 'ON' : 'OFF';
            badge.className = `hudm-badge font-mono-tech text-[10px] px-1.5 py-0.5 rounded ${on ? 'bg-cyan-950 text-cyan-300 border border-cyan-400/50' : 'bg-slate-800 text-slate-400'}`;
          }
        });
      }

      function openHudModal() {
        if (game.phase === 'hudsetup') { closeHudModal(); return; }
        if (game.phase !== 'playing') return;
        releaseBcdControls();
        game.phase = 'hudsetup';
        renderEarPressure();
        player.keys = {};
        if (document.pointerLockElement === canvas && document.exitPointerLock) {
          try { document.exitPointerLock(); } catch (e) {}
        }
        crosshair.classList.add('hidden');
        renderHudModal();
        hudModal.classList.remove('hidden');
      }

      function closeHudModal() {
        if (game.phase !== 'hudsetup') return;
        hudModal.classList.add('hidden');
        crosshair.classList.remove('hidden');
        game.phase = 'playing';
        requestLock();
      }

      function startDive(isRepetitive = false) {
        loadNewWildlife();
        Economy.applyOwnership();
        if (Economy.rebreatherActive()) {
          if (!game.hasPony) {
            showToast('CCR REQUIRES AN INDEPENDENT ' + activeBailoutTank().label + ' BAILOUT — EQUIP IT FIRST', 'red');
            return;
          }
          if (CCR && !CCR.preflightComplete()) {
            CCR.refreshBriefing();
            showToast('COMPLETE ALL FOUR CCR PRE-DIVE CHECKS BEFORE SPLASHING IN', 'amber');
            const panel = document.getElementById('ccr-briefing');
            if (panel && panel.scrollIntoView) panel.scrollIntoView({ block: 'center' });
            return;
          }
        }
        if (!Economy.tryCharge(isRepetitive)) return;
        releaseBcdControls();
        game.activeDiveTier = game.difficulty;
        game.tierDiveRecorded = false;
        audio.init();
        audio.setMuted(!game.soundOn);

        if (!isRepetitive) {
          game.diveNumber = 1;
          game.residualNitrogenLoad = 0;
          game.collectedTeeth = [];
          game.lobsterBag = [];
          buildUnderwaterWorld();
        } else {
          game.diveNumber += 1;
          spawnDiveLobsters(getAnchorLinePointAtY(-game.bottomDepth));
        }

        game.usingPony = false;
        game.breathingO2 = false;
        game.turnBlown = false;
        game.psi = game.selectedTank.maxPsi;
        game.turnPsi = computeTurnPressure(game.bottomDepth, game.selectedTank);
        game.ponyPsi = briefingBailoutTank().maxPsi;
        game.ponyUsed = false;
        game.dpvBattery = 100;
        game.dpvDeadNotified = false;
        game.dpvLcdLastPct = -1;
        game.dpvLcdLastBlink = -1;
        game.maxDepth = 5;
        game.diveTimeSec = 0;
        game.realTimeSec = 0;
        game.exertion = 10;
        game.thermal = 0;
        game.thermalWarned = 0;
        game.co2Buildup = 0;
        game.sacRate = 0.55;
        game.impairment = 0;
        game.co2Blackout = 0;
        game.dcsHit = false;
        game.dcsSeverity = 0;
        game.dcsRolled = false;
        game.bloodO2 = 99;
        game.co2Buildup = 0;
        game.nitrogenLoad = game.residualNitrogenLoad;
        game.o2Toxicity = Math.max(0, game.o2Toxicity * Math.pow(0.5, (game.selectedSiMin || 60) / 30));
        game.bcdGasVol = 0.45;
        game.bcdSurfaceMoles = 0.52;
        game.netBuoyancyLbs = 0;
        game.depthHistory = [];
        game.ascentRateFpm = 0;
        game.ears = EarPressure.create();
        renderEarPressure();
        game.fastAscentViolations = 0;
        game.ndlViolated = false;
        game.ppo2Violated = false;
        game.safetyStopArmed = false;
        game.safetyStopActive = false;
        game.safetyStopDone = false;
        game.safetyStopRemaining = 180;
        game.holdingLine = false;
        game.holdingRock = null;
        game.nearLine = false;
        game.nearbyRock = null;
        game.shelteredBehindRock = false;
        game.boardedAtLadder = false;
        game.lightOn = true;
        game.lightMode = 2;
        diveLight.intensity = LIGHT_MODES[2].intensity;
        diveLight.angle = LIGHT_MODES[2].angle;
        diveLight.penumbra = LIGHT_MODES[2].penumbra;
        game.targetedTooth = null;
        game.targetedLobster = null;
        game.incidentCause = null;
        clearToothBeacons();

        diveLight.visible = true;
        dpvGroup.visible = game.hasDpv;
        handRig.visible = false;
        grabHaloMesh.visible = false;
        if (waterSurfaceMesh) {
          waterSurfaceMesh.material.color.setHex(0x38bdf8);
          waterSurfaceMesh.material.opacity = 0.42;
        }

        player.pos.set(0, -6.5, 4);
        player.camY = -6.5;
        player.vel.set(0, 0, 0);
        player.yaw = 0;
        player.pitch = -0.32;
        player.keys = {};
        camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');

        document.getElementById('hud-tank-label').textContent = game.selectedTank.id;
        document.getElementById('hud-mix-badge').textContent = game.selectedMix.badge;
        document.getElementById('hud-mod').textContent = game.selectedMix.mod;
        document.getElementById('hud-teeth-total').textContent = game.teethTotal;
        document.getElementById('hud-teeth-count').textContent = game.collectedTeeth.length;
        if (game.collectedTeeth.length > 0) {
          const largest = Math.max(...game.collectedTeeth.map(x => x.sizeInches));
          document.getElementById('hud-largest-tooth').textContent = `${largest.toFixed(1)}"`;
        } else {
          document.getElementById('hud-largest-tooth').textContent = '--';
        }
        document.getElementById('hud-light-status').textContent = 'HIGH';
        document.getElementById('hud-light-status').className = 'font-mono-tech text-[11px] font-bold text-cyan-100';
        document.getElementById('hud-current-mini').textContent = `${game.currentKnots.toFixed(1)}kt`;
        document.getElementById('hud-pony-box').classList.toggle('hidden', !game.hasPony);
        document.getElementById('hud-dpv-label').textContent = game.hasDpv ? '100%' : 'FINS';
        document.getElementById('hud-dpv-bar').style.width = game.hasDpv ? '100%' : '0%';
        document.getElementById('hud-asc-preset').textContent = `ASC:${ASCENT_PRESETS[game.ascPresetIdx].name}`;
        document.getElementById('tbtn-asc').textContent = `ASC: ${ASCENT_PRESETS[game.ascPresetIdx].name}`;
        applyHudScale();
        if (CCR) CCR.start(isRepetitive);

        if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
          document.getElementById('touch-controls').classList.remove('hidden');
          const menuPanelEl = document.getElementById('touch-utility-panel');
          if (menuPanelEl) menuPanelEl.classList.add('hidden');
        }

        briefingScreen.classList.add('hidden');
        debriefScreen.classList.add('hidden');
        pauseScreen.classList.add('hidden');
        hudRoot.classList.remove('hidden');
        crosshair.classList.remove('hidden');

        game.phase = 'playing';
        window.MegAnalytics?.track('dive_start', { tier: game.difficulty, repetitive: !!isRepetitive });
        if (game.ccrActive) {
          showToast(`CCR LOOP • SP ${game.ccr.setpoint.toFixed(1)} • SORB ${Math.round(game.ccr.scrubberMin)} MIN • [P] BAILOUT`, 'cyan');
        } else if (isRepetitive) {
          const resPct = Math.round(game.nitrogenLoad * 100);
          showToast(`DIVE #${game.diveNumber} • FRESH ${game.selectedTank.id} (${resPct}% RESIDUAL N2)`, 'cyan');
        } else {
          showToast(`${game.site.name.toUpperCase()} • TURN @ ${game.turnPsi} PSI`, 'cyan');
        }
        showTip('startline', IS_TOUCH_DEVICE
          ? 'GRAB THE ANCHOR LINE TO PULL YOURSELF DOWN — AND TO HANG ON FOR THE RIDE BACK UP WHEN DONE'
          : 'GRAB THE ANCHOR LINE TO PULL YOURSELF DOWN — AND TO HANG ON FOR THE RIDE BACK UP WHEN DONE • [R] BLOWS SAND OFF BURIED TEETH');
        requestLock();
      }

      function requestLock() {
        if ('ontouchstart' in window && navigator.maxTouchPoints > 0) return;
        if (canvas.requestPointerLock) {
          try { canvas.requestPointerLock(); } catch (e) {}
        }
      }

      function pauseDive() {
        if (game.phase !== 'playing') return;
        releaseBcdControls();
        game.phase = 'paused';
        renderEarPressure();
        player.keys = {};
        audio.setMuted(true);
        pauseScreen.classList.remove('hidden');
        crosshair.classList.add('hidden');
      }

      function resumeDive() {
        if (game.phase !== 'paused') return;
        pauseScreen.classList.add('hidden');
        crosshair.classList.remove('hidden');
        game.phase = 'playing';
        audio.setMuted(!game.soundOn);
        requestLock();
      }

      function endDive(incidentCause = null, boardedAtLadder = false) {
        window.MegAnalytics?.track('dive_end', {
          tier: game.difficulty, outcome: incidentCause ? 'incident' : 'returned',
          duration_seconds: Math.round(game.diveTimeSec), max_depth_ft: Math.round(game.maxDepth),
          fossils_collected: game.collectedTeeth.length
        });
        releaseBcdControls();
        game.phase = 'debrief';
        renderEarPressure();
        game.incidentCause = incidentCause;
        game.boardedAtLadder = boardedAtLadder;
        player.keys = {};
        audio.setMuted(true);
        dpvGroup.visible = false;
        handRig.visible = false;
        grabHaloMesh.visible = false;
        if (reelHudEl) reelHudEl.style.display = 'none';

        if (document.pointerLockElement === canvas && document.exitPointerLock) {
          document.exitPointerLock();
        }

        hudRoot.classList.add('hidden');
        crosshair.classList.add('hidden');
        pauseScreen.classList.add('hidden');
        document.getElementById('touch-controls').classList.add('hidden');
        document.getElementById('mask-vignette').classList.remove('danger-pulse');
        document.getElementById('blackout-overlay').style.opacity = '0';

        scene.background = new THREE.Color(0x0ea5e9);
        scene.fog = new THREE.FogExp2(0x38bdf8, 0.0022);
        sunLight.intensity = 1.65;
        hemiLight.intensity = 1.25;
        if (waterSurfaceMesh) {
          waterSurfaceMesh.material.color.setHex(0x0284c7);
          waterSurfaceMesh.material.opacity = 0.88;
        }

        populateDebrief();
        debriefScreen.classList.remove('hidden');
      }

      function createBoneSvg(fossilType) {
        const fill = '#cfc4a6', stroke = '#8a7f63';
        if (fossilType === 'whalerib') {
          return `<svg width="56" height="44" viewBox="0 0 56 44" fill="none"><path d="M 6,34 Q 28,8 50,32" stroke="${fill}" stroke-width="7" stroke-linecap="round"/><ellipse cx="7" cy="34" rx="6" ry="5" fill="${fill}" stroke="${stroke}" stroke-width="1"/></svg>`;
        } else if (fossilType === 'whalevert') {
          return `<svg width="48" height="48" viewBox="0 0 48 48" fill="none"><ellipse cx="24" cy="26" rx="14" ry="15" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/><ellipse cx="24" cy="26" rx="5" ry="6" fill="#6b624c"/><path d="M 14,14 Q 24,6 34,14" stroke="${fill}" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`;
        }
        return `<svg width="44" height="34" viewBox="0 0 44 34" fill="none"><ellipse cx="22" cy="18" rx="17" ry="11" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/><path d="M 7,16 Q 3,18 6,22" stroke="${fill}" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
      }

      function createToothSvg(sizeInches, isBroken, colorName = 'Slate') {
        const w = Math.round(32 + (sizeInches - 3.0) * 11);
        const h = Math.round(38 + (sizeInches - 3.0) * 13);
        const crownPath = isBroken
          ? 'M 14,32 L 50,32 L 42,14 L 34,19 L 28,11 L 21,17 Z'
          : 'M 12,32 L 52,32 L 32,4 Z';
        const rootPath = isBroken
          ? 'M 12,32 Q 16,44 26,38 Q 34,35 44,41 L 52,32 Z'
          : 'M 12,32 Q 18,48 32,39 Q 46,48 52,32 Z';
        const crownFill = colorName === 'Black' ? '#0d1014' : (colorName === 'Tan' ? '#5a4f3d' : '#1e242c');
        return `
          <svg width="${w}" height="${h}" viewBox="0 0 64 54" class="drop-shadow-md">
            <path d="${rootPath}" fill="#78634d" stroke="#443628" stroke-width="2" />
            <path d="M 13,31 L 51,31 L 49,35 L 15,35 Z" fill="#29221b" />
            <path d="${crownPath}" fill="${crownFill}" stroke="#94a3b8" stroke-width="1.5" stroke-linejoin="round" />
            <path d="M 24,29 L 31,12 L 29,29 Z" fill="rgba(226,232,240,0.18)" />
          </svg>
        `;
      }

      function populateDebrief() {
        const distFromBoat = Math.hypot(player.pos.x, player.pos.z - 4);
        const nearBoat = !game.incidentCause && distFromBoat <= 45;
        const reserveSafe = game.ccrActive
          ? (game.psi >= 500 && game.ccr.o2Psi >= 300 && game.ponyPsi >= 1500)
          : game.psi >= 500;
        const ascentSafe = game.fastAscentViolations < 1.5;
        const stopOk = !game.safetyStopArmed || game.safetyStopDone;

        let totalValue = 0;
        const galleryEl = document.getElementById('debrief-teeth-gallery');
        galleryEl.innerHTML = '';

        const sortedTeeth = [...game.collectedTeeth].sort((a, b) => b.sizeInches - a.sizeInches);
        if (sortedTeeth.length === 0) {
          galleryEl.innerHTML = '<div class="col-span-full text-slate-400 italic text-xs py-3 text-center">No fossils or Megalodon teeth recovered on this dive.</div>';
        } else {
          sortedTeeth.forEach((t) => {
            let rawVal, tier, color, iconSvg, subLine;
            if (t.fossilType) {
              rawVal = t.fossilValue;
              tier = t.findLabel;
              color = 'text-emerald-300';
              iconSvg = t.fossilKind === 'bone' ? createBoneSvg(t.fossilType) : createToothSvg(t.sizeInches, t.isBroken, t.colorName);
              subLine = t.fossilKind === 'bone' ? 'fossil whale bone' : `${t.colorName} enamel`;
            } else {
              rawVal = Math.pow(t.sizeInches, 2.75) * 9 * TOOTH_VALUE_SCALE;   // base value with the 50% tooth payout reduction
              color = 'text-cyan-300';
              if (t.isBroken) { tier = 'Broken Crown/Root'; color = 'text-slate-400'; }
              else if (t.sizeInches >= 6.0) { tier = '6"+ MONSTER!'; color = 'text-amber-300 font-bold'; }
              else if (t.sizeInches >= 5.0) { tier = 'Trophy Meg'; color = 'text-amber-400'; }
              else if (t.sizeInches < 3.8) { tier = 'Juvenile'; color = 'text-slate-300'; }
              else { tier = 'Adult Meg'; }
              iconSvg = createToothSvg(t.sizeInches, t.isBroken, t.colorName);
              subLine = `${t.colorName} enamel`;
            }
            const val = Math.round(t.isBroken && !t.fossilType ? rawVal * 0.45 : rawVal);
            totalValue += val;

            const card = document.createElement('div');
            card.className = 'bg-slate-900/85 rounded-xl p-2.5 border border-slate-800 flex flex-col items-center justify-between text-center';
            card.innerHTML = `
              <div class="h-14 flex items-center justify-center">${iconSvg}</div>
              <div class="font-mono-tech text-xs font-extrabold text-white mt-1">${t.sizeInches.toFixed(1)}"</div>
              <div class="font-mono-tech text-[10px] ${color}">${tier}</div>
              <div class="font-mono-tech text-[9px] text-slate-400">${subLine}</div>
              <div class="font-mono-tech text-xs font-bold text-emerald-300 mt-0.5">$${val.toLocaleString()}</div>
            `;
            galleryEl.appendChild(card);
          });
        }
        game.lobsterBag.forEach((carapace, li) => {
          const lobsterCard = document.createElement('div');
          lobsterCard.className = 'bg-slate-900/85 rounded-xl p-2.5 border border-slate-800 flex flex-col items-center justify-between text-center';
          lobsterCard.innerHTML = `
            <div class="h-14 flex items-center justify-center text-3xl">🦞</div>
            <div class="font-mono-tech text-xs font-extrabold text-white mt-1">${carapace.toFixed(1)}"</div>
            <div class="font-mono-tech text-[10px] text-orange-300">Spiny Lobster</div>
            <div class="font-mono-tech text-[9px] text-slate-400">legal carapace</div>
            <div class="font-mono-tech text-[10px] text-slate-300 mt-0.5">bag ${li + 1}/2</div>
          `;
          galleryEl.appendChild(lobsterCard);
        });

        const ladderBonus = (!game.incidentCause && game.boardedAtLadder) ? 10 : 0;
        totalValue = Economy.payout(totalValue, ladderBonus);

        let score = 100;
        if (game.incidentCause) score = 0;
        else {
          if (!stopOk) score -= 25;
          if (game.ndlViolated) score -= 25;
          if (game.dcsHit) score -= 30;
          if (!ascentSafe) score -= 15;
          if (!reserveSafe) score -= 15;
          if (game.ppo2Violated) score -= 20;
          if (!nearBoat) score -= 10;
          if (game.boardedAtLadder) score = Math.min(100, score + 5);
          // Bailout deployed = gas plan blown. Small ding, and never a perfect
          // grade: the pony saved the dive, but the margins were still exceeded.
          if (game.ponyUsed) score = Math.min(score - 5, 92);
        }

        let grade = 'A+';
        let gradeSub = 'MASTER DIVER';
        let gradeColor = 'oled-green';
        // v179 fix: the pony-bailout line used to sit INSIDE this chain, which
        // made the C branch an else of the pony check — every pony-free dive
        // scoring 60+ was stamped down to C "RISKY PROFILE" no matter what.
        if (game.incidentCause) { grade = 'F'; gradeSub = 'INCIDENT'; gradeColor = 'oled-red'; }
        else if (score >= 95) { grade = 'A+'; gradeSub = game.boardedAtLadder ? 'LADDER BONUS' : 'EXEMPLARY'; }
        else if (score >= 85) { grade = 'A'; gradeSub = 'SAFE DIVE'; }
        else if (score >= 75) { grade = 'B'; gradeSub = 'MINOR ERRORS'; gradeColor = 'oled-cyan'; }
        else if (score >= 60) { grade = 'C'; gradeSub = 'RISKY PROFILE'; gradeColor = 'oled-amber'; }
        else { grade = 'D'; gradeSub = 'UNSAFE DIVE'; gradeColor = 'oled-red'; }
        if (!game.incidentCause && game.ponyUsed) gradeSub = game.ccrActive ? 'CCR BAILOUT USED — DIVE ABORTED' : 'GAS MARGINS EXCEEDED — BAILOUT USED';

        const tagEl = document.getElementById('debrief-status-tag');
        const titleEl = document.getElementById('debrief-title');
        if (game.incidentCause === 'CCR_HYPOXIA') {
          tagEl.textContent = 'INCIDENT — CCR LOOP HYPOXIA (LOW PPO2)';
          tagEl.className = 'text-xs font-mono-tech tracking-widest text-red-400 uppercase';
          titleEl.textContent = 'CCR HYPOXIC BLACKOUT';
        } else if (game.incidentCause === 'GAS_DEPLETION') {
          tagEl.textContent = 'INCIDENT — COMPLETE GAS DEPLETION (DROWNING)';
          tagEl.className = 'text-xs font-mono-tech tracking-widest text-red-400 uppercase';
          titleEl.textContent = 'FATAL GAS EMERGENCY';
        } else if (game.incidentCause === 'HYPERCAPNIA_BLACKOUT') {
          tagEl.textContent = 'INCIDENT — SHALLOW-WATER / CO2 BLACKOUT';
          tagEl.className = 'text-xs font-mono-tech tracking-widest text-red-400 uppercase';
          titleEl.textContent = 'UNDERWATER BLACKOUT';
        } else if (game.incidentCause === 'CNS_O2_SEIZURE') {
          tagEl.textContent = 'INCIDENT — CNS OXYGEN TOXICITY CONVULSION';
          tagEl.className = 'text-xs font-mono-tech tracking-widest text-red-400 uppercase';
          titleEl.textContent = 'HYPEROXIC SEIZURE';
        } else if (game.incidentCause === 'NARCOSIS_BLACKOUT') {
          tagEl.textContent = 'INCIDENT — NARCOSIS BLACKOUT AT DEPTH';
          tagEl.className = 'text-xs font-mono-tech tracking-widest text-red-400 uppercase';
          titleEl.textContent = 'NARCOSIS UNCONSCIOUSNESS';
        } else if (game.incidentCause === 'DCS_UNCONSCIOUS') {
          tagEl.textContent = 'INCIDENT — DECOMPRESSION SICKNESS: UNCONSCIOUS';
          tagEl.className = 'text-xs font-mono-tech tracking-widest text-red-400 uppercase';
          titleEl.textContent = 'BENT ON ASCENT';
        } else if (game.dcsHit) {
          tagEl.textContent = 'INCIDENT — DECOMPRESSION SICKNESS: YOU GOT BENT';
          tagEl.className = 'text-xs font-mono-tech tracking-widest text-amber-400 uppercase';
          titleEl.textContent = `DIVE #${game.diveNumber} LOG & FOSSIL HAUL`;
        } else {
          tagEl.textContent = game.boardedAtLadder
            ? `DIVE #${game.diveNumber} COMPLETE — BOARDED AT STERN LADDER (+$${ladderBonus} BONUS!)`
            : (nearBoat
                ? `DIVE #${game.diveNumber} COMPLETE — SURFACED AT BOAT (${Math.round(distFromBoat)} FT OFF STERN)`
                : `SURFACED ${Math.round(distFromBoat)} FT DOWN-CURRENT OF THE BOAT`);
          tagEl.className = `text-xs font-mono-tech tracking-widest ${nearBoat ? 'text-emerald-400' : 'text-amber-400'} uppercase`;
          titleEl.textContent = `DIVE #${game.diveNumber} LOG & FOSSIL HAUL`;
        }

        const gradeEl = document.getElementById('debrief-grade');
        gradeEl.textContent = grade;
        gradeEl.className = `font-mono-tech text-3xl sm:text-4xl font-extrabold ${gradeColor}`;
        document.getElementById('debrief-grade-sub').textContent = gradeSub;

        document.getElementById('debrief-max-depth').textContent = `${Math.round(game.maxDepth)} ft`;
        document.getElementById('debrief-time').textContent = formatTime(game.diveTimeSec);
        document.getElementById('debrief-psi').textContent = game.ccrActive
          ? `DIL:${Math.round(game.psi)} • O2:${Math.round(game.ccr.o2Psi)} • BAIL:${Math.round(game.ponyPsi)}`
          : (game.hasPony ? `${Math.round(game.psi)} + P:${Math.round(game.ponyPsi)}` : `${Math.round(game.psi)} PSI`);
        document.getElementById('debrief-value').textContent = `$${totalValue.toLocaleString()}`;
        document.getElementById('debrief-teeth-count').textContent = sortedTeeth.length;

        const checks = [
          { ok: stopOk, label: '15 ft Safety Stop', detail: stopOk ? 'PASS' : 'MISSED' },
          { ok: !game.ndlViolated, label: 'No-Decompression Limit', detail: !game.ndlViolated ? 'RESPECTED' : 'EXCEEDED' },
          { ok: !game.dcsHit, label: 'Decompression Sickness', detail: !game.dcsHit ? 'NO BENDS' : 'BENT — SYMPTOMS' },
          { ok: ascentSafe, label: 'Controlled Ascent Rate', detail: ascentSafe ? 'SAFE' : 'FAST ASCENT' },
          { ok: reserveSafe, label: game.ccrActive ? 'CCR O2 / Diluent / Bailout Reserves' : 'Minimum Reserve (≥ 500 PSI)', detail: game.ccrActive ? `O2 ${Math.round(game.ccr.o2Psi)} • DIL ${Math.round(game.psi)} • BAIL ${Math.round(game.ponyPsi)}` : `${Math.round(game.psi)} PSI` },
          { ok: !game.ppo2Violated, label: game.ccrActive ? 'CCR PPO2 Window (0.50–1.60)' : 'PPO2 Safe Window (≤ 1.60)', detail: !game.ppo2Violated ? 'SAFE' : 'OUTSIDE' }
        ];
        if (game.ccrActive) {
          checks.push(
            { ok: game.ccr.scrubberMin > 0, label: 'CCR Scrubber Reserve', detail: game.ccr.scrubberMin > 0 ? `${Math.ceil(game.ccr.scrubberMin)} MIN LEFT` : 'EXHAUSTED' },
            { ok: game.ccr.o2CuFt >= 1.3, label: 'CCR O2 Reserve (≥ 10%)', detail: `${Math.round(game.ccr.o2CuFt / 13 * 100)}% LEFT` },
            { ok: !game.ponyUsed, label: 'CCR Bailout Discipline', detail: game.ponyUsed ? `BAILOUT USED (${Math.round(game.ponyPsi)} PSI LEFT)` : 'LOOP MAINTAINED' }
          );
        } else {
          checks.push(
            { ok: !game.turnBlown, label: 'Rock-Bottom Turn Pressure', detail: game.turnBlown ? 'BLOWN THROUGH' : `RESPECTED (${game.turnPsi} PSI)` },
            { ok: !game.ponyUsed, label: 'Primary Gas Discipline', detail: game.ponyUsed ? `BAILOUT USED (${Math.round(game.ponyPsi)} PSI LEFT)` : 'NO BAILOUT NEEDED' }
          );
        }
        checks.push(
          { ok: game.boardedAtLadder, label: 'Stern Ladder Boarding', detail: game.boardedAtLadder
              ? `+$${ladderBonus} BONUS`
              : (distFromBoat <= 45
                  ? `SURFACED AT BOAT — ${Math.round(distFromBoat)} FT FROM STERN`
                  : `OPEN WATER — ${Math.round(distFromBoat)} FT FROM BOAT`) }
        );
        const checkEl = document.getElementById('debrief-checklist');
        checkEl.innerHTML = '';
        checks.forEach((c) => {
          const li = document.createElement('li');
          li.className = 'flex items-center justify-between py-1 border-b border-slate-800/80';
          li.innerHTML = `
            <span class="${c.ok ? 'text-slate-200' : 'text-red-300'}">${c.ok ? '✓' : '✕'} ${c.label}</span>
            <span class="${c.ok ? 'text-emerald-400' : 'text-red-400'} font-bold">${c.detail}</span>
          `;
          checkEl.appendChild(li);
        });

        const repPanel = document.getElementById('repetitive-dive-panel');
        const incActions = document.getElementById('debrief-incident-actions');
        const remainingTeeth = teethObjects.filter(t => !t.userData.collected).length;

        if (game.incidentCause) {
          repPanel.classList.add('hidden');
          incActions.classList.remove('hidden');
        } else {
          repPanel.classList.remove('hidden');
          incActions.classList.add('hidden');

          const endN2 = Math.max(0.05, game.nitrogenLoad);
          const recSi = Math.min(180, Math.max(30, Math.ceil((20 + endN2 * 75) / 5) * 5));
          game.recommendedSiMin = recSi;
          game.selectedSiMin = recSi;

          document.getElementById('debrief-rec-si').textContent = `${recSi} min`;
          const siSlider = document.getElementById('input-debrief-si');
          siSlider.value = recSi;

          const tankSel = document.getElementById('select-debrief-tank');
          tankSel.innerHTML = '';
          // Trip loadout is locked: only the cylinder brought on this trip.
          const curTk = game.selectedTank;
          const optTk = document.createElement('option');
          optTk.value = curTk.id;
          optTk.textContent = `${curTk.name} (${curTk.maxPsi} PSI)`;
          optTk.selected = true;
          tankSel.appendChild(optTk);
          tankSel.disabled = true;

          const mixSel = document.getElementById('select-debrief-mix');
          mixSel.innerHTML = '';
          const curMx = game.selectedMix;
          const optMx = document.createElement('option');
          optMx.value = curMx.id;
          optMx.textContent = `${curMx.name} (MOD ${curMx.mod}')`;
          optMx.selected = true;
          mixSel.appendChild(optMx);
          mixSel.disabled = true;

          const swapBtn = document.getElementById('btn-swap-redive');
          swapBtn.textContent = remainingTeeth > 0
            ? `DROP BACK DOWN — SAME TRIP (${remainingTeeth} TEETH LEFT) ▼`
            : 'DROP BACK DOWN — SAME TRIP ▼';

          updateRepetitiveDivePreview();
        }
      }

      function updateRepetitiveDivePreview() {
        const siMin = parseInt(document.getElementById('input-debrief-si').value, 10) || 60;
        game.selectedSiMin = siMin;
        document.getElementById('debrief-si-val').textContent = `${siMin} min`;

        const endN2 = game.nitrogenLoad;
        const afterN2 = endN2 * Math.pow(0.5, siMin / 60.0);
        game.residualNitrogenLoad = afterN2;

        document.getElementById('debrief-n2-start').textContent = `${Math.round(endN2 * 100)}%`;
        const afterEl = document.getElementById('debrief-n2-after');
        afterEl.textContent = `${Math.round(afterN2 * 100)}%`;
        afterEl.className = afterN2 > 0.45 ? 'text-amber-300 font-bold' : 'text-emerald-300 font-bold';

        const tankId = document.getElementById('select-debrief-tank').value;
        const tankOptions = Economy.rebreatherActive() ? CCR_TANKS : TANKS;
        const foundTank = tankOptions.find(t => t.id === tankId);
        if (foundTank && !Economy.ownsTank(foundTank.id)) {
          document.getElementById('select-debrief-tank').value = game.selectedTank.id;
          showToast(foundTank.name + ' not owned — dive shop', 'amber');
        } else if (foundTank) {
          game.selectedTank = foundTank;
          if (Economy.rebreatherActive()) game.selectedCcrTank = foundTank;
          else game.selectedOcTank = foundTank;
        }
        document.getElementById('debrief-tank-info').textContent = game.hasPony
          ? `Fresh ${game.selectedTank.maxPsi} PSI • ${briefingBailoutTank().label} refilled`
          : `Fresh ${game.selectedTank.maxPsi} PSI (${game.selectedTank.cuft} cu ft)`;

        const mixId = document.getElementById('select-debrief-mix').value;
        const foundMix = GAS_MIXES.find(m => m.id === mixId);
        if (foundMix && !Economy.ownsMix(foundMix.id)) {
          document.getElementById('select-debrief-mix').value = game.selectedMix.id;
          showToast(foundMix.name + ' requires Nitrox cert — dive shop', 'amber');
        } else if (foundMix) game.selectedMix = foundMix;

        const ead = computeEAD(game.bottomDepth, game.selectedMix.fO2);
        const baseNdl = getNDLForEAD(ead);
        const repNdl = Math.max(2, Math.round((1.0 - afterN2) * baseNdl));
        const exceedsMod = game.bottomDepth > game.selectedMix.mod;

        const repNdlEl = document.getElementById('debrief-rep-ndl');
        if (exceedsMod) {
          repNdlEl.textContent = `⚠️ EXCEEDS MOD (${game.selectedMix.mod}')!`;
          repNdlEl.className = 'text-[10px] font-mono-tech text-red-400 font-bold';
        } else {
          repNdlEl.textContent = `Dive #${game.diveNumber + 1} NDL @ ${game.bottomDepth}': ${repNdl} min`;
          repNdlEl.className = `text-[10px] font-mono-tech font-bold ${repNdl <= 8 ? 'text-amber-300' : 'text-emerald-300'}`;
        }

        const warnEl = document.getElementById('debrief-si-warning');
        if (siMin < game.recommendedSiMin) {
          warnEl.textContent = `⚠️ Surface interval (${siMin}m) is shorter than recommended (${game.recommendedSiMin}m) — ${Math.round(afterN2 * 100)}% residual N2 reduces Dive #${game.diveNumber + 1} NDL to ${repNdl} min.`;
          warnEl.classList.remove('hidden');
        } else {
          warnEl.classList.add('hidden');
        }
      }

      // =========================================================================
      // =========================================================================
      let wasPointerLocked = false;
      let isMouseDragging = false;
      let lastMouseX = 0, lastMouseY = 0;

      document.addEventListener('pointerlockchange', () => {
        const locked = document.pointerLockElement === canvas;
        if (locked) {
          wasPointerLocked = true;
        } else if (wasPointerLocked && game.phase === 'playing') {
          wasPointerLocked = false;
          pauseDive();
        }
      });

      document.addEventListener('pointerlockerror', () => {
        wasPointerLocked = false;
      });

      document.addEventListener('mousemove', (e) => {
        if (game.phase !== 'playing') return;
        const sensitivity = 0.0024;
        if (document.pointerLockElement === canvas) {
          player.yaw -= e.movementX * sensitivity;
          player.pitch -= e.movementY * sensitivity;
          player.pitch = Math.max(-1.42, Math.min(1.42, player.pitch));
        } else if (isMouseDragging) {
          const dx = e.clientX - lastMouseX;
          const dy = e.clientY - lastMouseY;
          lastMouseX = e.clientX;
          lastMouseY = e.clientY;
          player.yaw -= dx * sensitivity * 1.35;
          player.pitch -= dy * sensitivity * 1.35;
          player.pitch = Math.max(-1.42, Math.min(1.42, player.pitch));
        }
      });

      window.addEventListener('wheel', (e) => {
        if (game.phase !== 'playing') return;
        const dir = e.deltaY < 0 ? 1 : -1;
        cycleAscentPreset(dir);
      }, { passive: true });

      function cycleAscentPreset(dir = 1) {
        game.ascPresetIdx = Math.max(0, Math.min(ASCENT_PRESETS.length - 1, game.ascPresetIdx + dir));
        const p = ASCENT_PRESETS[game.ascPresetIdx];
        document.getElementById('hud-asc-preset').textContent = `ASC:${p.name}`;
        document.getElementById('tbtn-asc').textContent = `ASC: ${p.name}`;
        showToast(`ASCENT SPEED: ${p.name} (~${p.fpm} FT/MIN)`, 'cyan');
      }

      // ---- Hidden tooth-reveal beacon: press ! (Shift+1) to toggle. ----
      function clearToothBeacons() {
        toothBeacons.forEach((b) => { if (b.root.parent) b.root.parent.remove(b.root); });
        toothBeacons = [];
        toothBeaconsOn = false;
      }

      function toggleToothBeacons() {
        if (toothBeaconsOn) {
          clearToothBeacons();
          showToast('TOOTH BEACONS OFF', 'slate');
          return;
        }
        const glowMat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.95 });
        const pillarMat = new THREE.MeshBasicMaterial({
          color: 0xffe066, transparent: true, opacity: 0.16,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        });
        for (const t of teethObjects) {
          if (t.userData.collected) continue;
          const root = new THREE.Group();
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), glowMat);
          root.add(orb);
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 9, 6, 1, true), pillarMat);
          pillar.position.y = 4.5;
          root.add(pillar);
          root.position.copy(t.position).add(new THREE.Vector3(0, 0.9, 0));
          worldGroup.add(root);
          toothBeacons.push({ root, tooth: t, phase: Math.random() * Math.PI * 2 });
        }
        toothBeaconsOn = toothBeacons.length > 0;
        showToast(toothBeaconsOn
          ? `TOOTH BEACONS ON — ${toothBeacons.length} FINDS MARKED`
          : 'TOOTH BEACONS — NOTHING LEFT TO MARK', 'slate');
      }

      const earPanel = document.getElementById('equalize-panel');
      const earStatus = document.getElementById('ear-status');
      const earOverlay = document.getElementById('ear-pain-overlay');
      const equalizeButton = document.getElementById('btn-equalize');
      equalizeButton.textContent = IS_TOUCH_DEVICE ? 'EQUALIZE' : 'EQUALIZE [X]';
      equalizeButton.addEventListener('click', equalizeEars);
      function renderEarPressure() {
        const active = game.phase === 'playing' && game.ears.due;
        audio.setEarPressure(active && game.soundOn, game.ears.pain, game.ears.warningSeconds);
        earPanel.hidden = !active;
        earOverlay.style.opacity = active ? (game.ears.pain * 0.85).toFixed(2) : '0';
        if (!active) return;
        const pain = game.ears.pain > 0.12;
        earPanel.dataset.pain = String(pain);
        const message = game.ears.descentFpm > 60
          ? 'DESCENDING TOO FAST — Slow down and equalize.'
          : pain ? 'EAR PAIN — Stop descending and equalize.'
          : '30 FT DESCENT — Equalize before continuing down.';
        if (earStatus.textContent !== message) earStatus.textContent = message;
      }
      function equalizeEars() {
        if (game.phase !== 'playing') return;
        const result = EarPressure.equalize(game.ears, Math.max(0, -player.pos.y));
        if (result === 'not-needed') return;
        showToast(result === 'fast' ? 'STOP DESCENDING — SLOW DOWN BEFORE EQUALIZING'
          : 'EARS EQUALIZED', result === 'cleared' ? 'cyan' : 'red');
        renderEarPressure();
      }

      window.addEventListener('keydown', (e) => {
        const code = e.code;
        if (e.key === '!' && game.phase === 'playing') {
          toggleToothBeacons();
          return;
        }
        player.keys[code] = true;
        if (game.phase === 'splash') {
          if (code === 'Enter' || code === 'Space') {
            e.preventDefault();
            enterBriefingFromSplash();
          }
          return;
        }
        if (code === 'Escape') {
          if (game.phase === 'playing') pauseDive();
          else if (game.phase === 'paused') resumeDive();
          else if (game.phase === 'hudsetup') closeHudModal();
          return;
        }
        if (game.phase !== 'playing') return;

        if (code === 'KeyX' && !e.repeat) { e.preventDefault(); equalizeEars(); }
        if (code === 'KeyF') toggleDiveLight();
        if (code === 'KeyL') toggleReelLine();
        if (code === 'KeyE') tryCollectTargetedTooth();
        if (code === 'KeyP') switchToPony();
        if (code === 'KeyT' && CCR) CCR.cycleSetpoint();
        if (code === 'KeyV') openHudModal();
        if (code === 'KeyM') {
          game.soundOn = !game.soundOn;
          try { localStorage.setItem('megledge-sound', game.soundOn ? 'on' : 'off'); } catch (err) {}
          audio.setMuted(!game.soundOn);
          showToast(game.soundOn ? 'SOUND ON' : 'SOUND OFF', 'cyan');
        }
        if (code === 'BracketRight' || code === 'Equal') cycleAscentPreset(1);
        if (code === 'BracketLeft' || code === 'Minus') cycleAscentPreset(-1);
      });

      window.addEventListener('keyup', (e) => {
        player.keys[e.code] = false;
      });

      window.addEventListener('mousedown', (e) => {
        if (game.phase !== 'playing') return;
        if (e.target.closest('button') || e.target.closest('#touch-controls')) return;
        if (document.pointerLockElement !== canvas) {
          isMouseDragging = true;
          lastMouseX = e.clientX;
          lastMouseY = e.clientY;
          requestLock();
          if (e.button === 0 && game.targetedTooth) tryCollectTargetedTooth();
          return;
        }
        if (e.button === 0) {
          if (game.targetedTooth || game.targetedLobster) {
            tryCollectTargetedTooth();
          } else {
            const depthNow = -player.pos.y;
            const nearO2 = o2StationPos && depthNow >= 7 && depthNow <= 13.5 &&
              Math.hypot(player.pos.x - o2StationPos.x, player.pos.z - o2StationPos.z) < 2.4;
            if (game.breathingO2 || game.holdingLine || game.holdingRock || nearO2 || game.aimingAtLine || game.aimingAtRock) {
              toggleGrabAnchorOrRock();
            } else if (game.nearLine && lineRayHit(0, 0)) {
              game.aimingAtLine = true;
              toggleGrabAnchorOrRock();
            } else {
              probeNotTooth(0, 0);
            }
          }
        }
      });

      window.addEventListener('mouseup', () => {
        isMouseDragging = false;
      });

      let lookTouchId = null;
      let lastTouchX = 0, lastTouchY = 0;
      let lookStartT = 0, lookStartX = 0, lookStartY = 0;

      const _tapV = new THREE.Vector3();
      function tapProject(pos) {
        _tapV.copy(pos).project(camera);
        return {
          x: (_tapV.x * 0.5 + 0.5) * window.innerWidth,
          y: (-_tapV.y * 0.5 + 0.5) * window.innerHeight,
          behind: _tapV.z > 1
        };
      }

      function tapInteract(cx, cy) {
        if (game.phase !== 'playing') return;
        let lob = null, lobD = 60;
        for (const l of lobsters) {
          if (l.userData.lobsterCollected) continue;
          if (player.pos.distanceTo(l.position) > 4.4) continue;
          const p = tapProject(l.position);
          if (p.behind) continue;
          const d = Math.hypot(p.x - cx, p.y - cy);
          if (d < lobD) { lob = l; lobD = d; }
        }
        if (lob) {
          game.targetedLobster = lob;
          game.targetedTooth = null;
          tryCollectTargetedTooth();
          return;
        }
        // Click anywhere within ~16" of the tooth (world-space ray distance,
        // not a fussy pixel-exact hit) while at arm's reach.
        let tBest = null, tBestD = 2.0;   // generous grab radius around the find (ft)
        let buriedNear = null;              // still-sandy find under the click — don't call it a rock
        const pickNdc = new THREE.Vector3((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1, 0.5);
        pickNdc.unproject(camera);
        const pickRay = new THREE.Ray(camera.position.clone(), pickNdc.sub(camera.position).normalize());
        for (const t of teethObjects) {
          if (t.userData.collected) continue;
          if (player.pos.distanceTo(t.position) > 4.5) continue;   // generous arm's reach
          const d = pickRay.distanceToPoint(t.position);
          if (t.userData.decoyShard && t.userData.decoyShard.visible) {
            // Disguised as rubble while buried — still worth encouraging the dig
            if (d < 2.0 && t.userData.buriedPct > 0.05) buriedNear = t;
            continue;
          }
          if (d < tBestD) { tBest = t; tBestD = d; }
        }
        if (tBest) {
          game.targetedTooth = tBest;
          game.targetedLobster = null;
          tryCollectTargetedTooth();
          return;
        }
        if (buriedNear) {
          // Something tooth-shaped is under this sand — it just isn't uncovered yet
          showToast(`SOMETHING PROMISING UNDER THE SAND — KEEP BLOWING ${IS_TOUCH_DEVICE ? '[BLOW BUTTON]' : '[R]'}`, 'cyan');
          return;
        }
        const depthNow = -player.pos.y;
        const nearO2 = o2StationPos && depthNow >= 7 && depthNow <= 13.5 &&
          Math.hypot(player.pos.x - o2StationPos.x, player.pos.z - o2StationPos.z) < 2.4;
        if (game.breathingO2 || game.holdingLine || game.holdingRock || nearO2 || game.aimingAtLine || game.aimingAtRock) {
          toggleGrabAnchorOrRock();
          return;
        }
        if (game.nearLine && lineRayHit((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1)) {
          game.aimingAtLine = true;
          toggleGrabAnchorOrRock();
          return;
        }
        probeNotTooth((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
      }

      canvas.addEventListener('touchstart', (e) => {
        if (game.phase !== 'playing') return;
        for (const t of e.changedTouches) {
          if (lookTouchId === null) {
            lookTouchId = t.identifier;
            lastTouchX = t.clientX;
            lastTouchY = t.clientY;
            lookStartT = performance.now();
            lookStartX = t.clientX;
            lookStartY = t.clientY;
          }
        }
      }, { passive: true });

      canvas.addEventListener('touchmove', (e) => {
        if (game.phase !== 'playing') return;
        for (const t of e.changedTouches) {
          if (t.identifier === lookTouchId) {
            const dx = t.clientX - lastTouchX;
            const dy = t.clientY - lastTouchY;
            lastTouchX = t.clientX;
            lastTouchY = t.clientY;
            const lookS = 0.00315 * (game.touchSens || 1);
            player.yaw -= dx * lookS;
            player.pitch -= dy * lookS;
            player.pitch = Math.max(-1.42, Math.min(1.42, player.pitch));
          }
        }
      }, { passive: true });

      canvas.addEventListener('touchend', (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === lookTouchId) {
            const quick = performance.now() - lookStartT < 350;
            const still = Math.hypot(t.clientX - lookStartX, t.clientY - lookStartY) < 12;
            if (quick && still) tapInteract(t.clientX, t.clientY);
            lookTouchId = null;
          }
        }
      }, { passive: true });

      canvas.addEventListener('touchcancel', (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === lookTouchId) lookTouchId = null;
        }
      }, { passive: true });

      const stickZone = document.getElementById('touch-stick-zone');
      const stickKnob = document.getElementById('touch-stick-knob');
      let stickTouchId = null;
      let stickVec = { x: 0, y: 0 };

      stickZone.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const t = e.changedTouches[0];
        stickTouchId = t.identifier;
        updateStick(t.clientX, t.clientY);
      }, { passive: false });

      stickZone.addEventListener('touchmove', (e) => {
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (t.identifier === stickTouchId) updateStick(t.clientX, t.clientY);
        }
      }, { passive: false });

      stickZone.addEventListener('touchend', (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === stickTouchId) {
            stickTouchId = null;
            stickVec = { x: 0, y: 0 };
            stickKnob.style.transform = 'translate(0px, 0px)';
          }
        }
      });

      stickZone.addEventListener('touchcancel', (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === stickTouchId) {
            stickTouchId = null;
            stickVec = { x: 0, y: 0 };
            stickKnob.style.transform = 'translate(0px, 0px)';
          }
        }
      });

      function updateStick(cx, cy) {
        const rect = stickZone.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const maxR = rect.width * 0.36;
        let dx = cx - centerX;
        let dy = cy - centerY;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) {
          dx = (dx / dist) * maxR;
          dy = (dy / dist) * maxR;
        }
        stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
        /* Expo curve: forward slow, reverse/side at half for ledge work */
        const rawX = dx / maxR, rawY = dy / maxR;
        /* Fins drive forward; reverse is a slow back-scull and strafing a
           small fin flick. Forward keeps a soft curve for controlled cruising. */
        stickVec.x = 0.18 * Math.sign(rawX) * Math.pow(Math.abs(rawX), 1.7);
        stickVec.y = (rawY < 0 ? 0.32 : 0.16) * Math.sign(rawY) * Math.pow(Math.abs(rawY), (rawY < 0 ? 1.9 : 1.7));
      }

      const touchMenuPanel = document.getElementById('touch-utility-panel');
      document.getElementById('tbtn-menu').addEventListener('click', () => {
        touchMenuPanel.classList.toggle('hidden');
      });

      const tbtnAction = document.getElementById('tbtn-action');
      function fireContextAction() {
        if (game.targetedTooth || game.targetedLobster) {
          tryCollectTargetedTooth();
          return;
        }
        const depthNow = -player.pos.y;
        const nearO2 = o2StationPos && depthNow >= 7 && depthNow <= 13.5 &&
          Math.hypot(player.pos.x - o2StationPos.x, player.pos.z - o2StationPos.z) < 2.4;
        if (game.breathingO2 || game.holdingLine || game.holdingRock || nearO2 || game.aimingAtLine || game.aimingAtRock) {
          toggleGrabAnchorOrRock();
          return;
        }
        if (game.nearLine && lineRayHit(0, 0)) {
          game.aimingAtLine = true;
          toggleGrabAnchorOrRock();
        }
      }
      tbtnAction.addEventListener('touchstart', (e) => { e.preventDefault(); fireContextAction(); }, { passive: false });
      tbtnAction.addEventListener('mousedown', (e) => { e.preventDefault(); fireContextAction(); });

      function updateTouchActionButton() {
        if (!IS_TOUCH_DEVICE || !tbtnAction) return;
        let label = '—', cls = 'touch-btn w-[7.6rem] h-12 rounded-2xl font-mono-tech text-sm font-extrabold text-slate-500 flex items-center justify-center';
        if (game.targetedTooth || game.targetedLobster) {
          label = '⛏ COLLECT';
          cls = 'touch-btn w-[7.6rem] h-12 rounded-2xl font-mono-tech text-sm font-extrabold text-cyan-100 border border-cyan-400/60 bg-cyan-950/20 flex items-center justify-center';
        } else if (game.holdingLine || game.holdingRock || game.breathingO2) {
          label = '✋ RELEASE';
          cls = 'touch-btn w-[7.6rem] h-12 rounded-2xl font-mono-tech text-sm font-extrabold text-amber-200 border border-amber-400/60 bg-amber-950/20 flex items-center justify-center';
        } else if (game.aimingAtLine || game.aimingAtRock) {
          label = '⭕ GRAB';
          cls = 'touch-btn w-[7.6rem] h-12 rounded-2xl font-mono-tech text-sm font-extrabold text-emerald-200 border border-emerald-400/60 bg-emerald-950/20 flex items-center justify-center';
        }
        tbtnAction.textContent = label;
        tbtnAction.className = cls;
        tbtnAction.hidden = label === '—';
      }

      // Dedicated pointer holds stay independent of Q/Z keyboard state and other fingers.
      function releaseBcdControls() {
        bcdHoldState.clear();
        player.keys.KeyQ = false;
        player.keys.KeyZ = false;
        document.querySelectorAll('[data-bcd-hold]').forEach(function (button) { button.classList.remove('is-held'); });
      }
      document.querySelectorAll('[data-bcd-hold]').forEach(function (button) {
        const code = button.dataset.bcdHold;
        button.addEventListener('pointerdown', function (event) {
          if (game.phase !== 'playing' || event.button !== 0) return;
          event.preventDefault(); event.stopPropagation();
          bcdHoldState.press(code, 'pointer:' + event.pointerId);
          button.setPointerCapture(event.pointerId);
          button.classList.add('is-held');
        });
        const releasePointer = function (event) {
          bcdHoldState.release('pointer:' + event.pointerId);
          button.classList.toggle('is-held', game.phase === 'playing' && (bcdHoldState.isHeld(code) || !!player.keys[code]));
        };
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (type) { button.addEventListener(type, releasePointer); });
        button.addEventListener('keydown', function (event) {
          if (event.code !== 'Space' && event.code !== 'Enter') return;
          event.preventDefault(); event.stopPropagation();
          if (game.phase === 'playing') bcdHoldState.press(code, 'button:' + code + ':' + event.code);
        });
        button.addEventListener('keyup', function (event) {
          if (event.code !== 'Space' && event.code !== 'Enter') return;
          event.preventDefault(); event.stopPropagation();
          bcdHoldState.release('button:' + code + ':' + event.code);
        });
        button.addEventListener('blur', function () {
          bcdHoldState.release('button:' + code + ':Space');
          bcdHoldState.release('button:' + code + ':Enter');
        });
        button.addEventListener('contextmenu', function (event) { event.preventDefault(); });
      });
      window.addEventListener('blur', releaseBcdControls);
      document.addEventListener('visibilitychange', function () { if (document.hidden) releaseBcdControls(); });

      document.querySelectorAll('[data-hold]').forEach((btn) => {
        const code = btn.getAttribute('data-hold');
        const setHold = (active) => {
          player.keys[code] = active;
          btn.classList.toggle('active', active);
        };
        btn.addEventListener('touchstart', (e) => { e.preventDefault(); setHold(true); }, { passive: false });
        btn.addEventListener('touchend', (e) => { e.preventDefault(); setHold(false); }, { passive: false });
        btn.addEventListener('touchcancel', () => setHold(false));
        btn.addEventListener('mousedown', () => setHold(true));
        btn.addEventListener('mouseup', () => setHold(false));
        btn.addEventListener('mouseleave', () => setHold(false));
      });

      const TOUCH_SENS_STEPS = [0.5, 0.75, 1, 1.5, 2];
      try {
        const sv = parseFloat(localStorage.getItem('megledge-touch-sens'));
        game.touchSens = TOUCH_SENS_STEPS.includes(sv) ? sv : 1;
      } catch (err) { game.touchSens = 1; }
      const sensLabel = document.getElementById('tbtn-sens-val');
      if (sensLabel) sensLabel.textContent = `${game.touchSens}x`;

      function toggleSoundSetting() {
        game.soundOn = !game.soundOn;
        try { localStorage.setItem('megledge-sound', game.soundOn ? 'on' : 'off'); } catch (err) {}
        audio.setMuted(!game.soundOn);
        const sb = document.getElementById('tbtn-snd');
        if (sb) sb.firstElementChild.textContent = game.soundOn ? '🔊' : '🔇';
        showToast(game.soundOn ? 'SOUND ON' : 'SOUND OFF', 'cyan');
      }

      document.getElementById('tbtn-light').addEventListener('click', toggleDiveLight);
      document.getElementById('tbtn-pony').addEventListener('click', switchToPony);
      document.getElementById('tbtn-hud').addEventListener('click', openHudModal);
      document.getElementById('tbtn-snd').addEventListener('click', toggleSoundSetting);
      document.getElementById('tbtn-sens').addEventListener('click', () => {
        const idx = TOUCH_SENS_STEPS.indexOf(game.touchSens);
        game.touchSens = TOUCH_SENS_STEPS[(idx + 1) % TOUCH_SENS_STEPS.length];
        try { localStorage.setItem('megledge-touch-sens', String(game.touchSens)); } catch (err) {}
        sensLabel.textContent = `${game.touchSens}x`;
        showToast(`TOUCH LOOK SENSITIVITY: ${game.touchSens}x`, 'cyan');
      });
      document.getElementById('tbtn-pause').addEventListener('click', () => {
        if (touchMenuPanel) touchMenuPanel.classList.add('hidden');
        if (game.phase === 'playing') pauseDive();
      });
      if (!game.soundOn) {
        const sb = document.getElementById('tbtn-snd');
        if (sb) sb.firstElementChild.textContent = '🔇';
      }

      document.getElementById('tbtn-asc').addEventListener('click', () => {
        game.ascPresetIdx = (game.ascPresetIdx + 1) % ASCENT_PRESETS.length;
        cycleAscentPreset(0);
      });
      document.getElementById('btn-hud-scale').addEventListener('click', openHudModal);

      const hudmElsWrap = document.getElementById('hudm-elements');
      HUD_ELEMENT_DEFS.forEach((def) => {
        const card = document.createElement('div');
        card.setAttribute('data-el', def.key);
        card.className = 'gear-card rounded-xl p-2.5 border border-slate-700/80 bg-slate-900/70 cursor-pointer';
        card.innerHTML = `
          <div class="flex items-center justify-between gap-1">
            <strong class="text-[11px] text-white">${def.label}</strong>
            <span class="hudm-badge font-mono-tech text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">OFF</span>
          </div>
          <div class="text-[10px] text-slate-400 mt-1 leading-snug">${def.desc}</div>
        `;
        card.addEventListener('click', () => {
          game.hudPrefs.show[def.key] = !game.hudPrefs.show[def.key];
          applyHudPrefs();
          renderHudModal();
        });
        hudmElsWrap.appendChild(card);
      });

      document.querySelectorAll('#hudm-sizes [data-size]').forEach((b) => {
        b.addEventListener('click', () => {
          game.hudPrefs.sizeIdx = parseInt(b.getAttribute('data-size'), 10) || 0;
          applyHudPrefs();
          renderHudModal();
        });
      });
      document.querySelectorAll('#hudm-positions [data-pos]').forEach((b) => {
        b.addEventListener('click', () => {
          game.hudPrefs.pos = b.getAttribute('data-pos');
          applyHudPrefs();
          renderHudModal();
        });
      });
      document.getElementById('btn-hudm-close').addEventListener('click', closeHudModal);
      document.getElementById('btn-hudm-resume').addEventListener('click', closeHudModal);
      document.getElementById('btn-toggle-touch').addEventListener('click', () => {
        document.getElementById('touch-controls').classList.toggle('hidden');
      });

      document.getElementById('opt-pony-card').addEventListener('click', () => { game.hasPony = !game.hasPony; renderGearSelectors(); });
      document.getElementById('opt-dpv-card').addEventListener('click', () => { if (!Economy.ownsTank('dpv')) { showToast('DPV not owned — buy it in the dive shop', 'amber'); return; } game.hasDpv = !game.hasDpv; renderGearSelectors(); });
      document.getElementById('opt-o2-card').addEventListener('click', () => { game.hasO2Rig = !game.hasO2Rig; renderGearSelectors(); });
      document.getElementById('select-dive-site').addEventListener('change', (event) => {
        rollDiveSite(Number(event.target.value));
      });
      document.getElementById('btn-reroll').addEventListener('click', () => rollDiveSite());
      document.getElementById('btn-splash-in').addEventListener('click', () => { tryMobileFullscreen(); startDive(false); });

      /* iOS suspends AudioContexts on background/lock; never wakes alone. */
      let audioUnlockedOnce = false;
      const keepAudioAwake = () => {
        if (!game.soundOn) return;
        if (!audio.ctx) { audio.init(); audio.setMuted(false); }
        if (audio.ctx && audio.ctx.state !== 'running') {
          const p = audio.ctx.resume();
          if (p && p.catch) p.catch(() => {});
        }
        if (audio.ctx && audio.ctx.state === 'running' && !audioUnlockedOnce) {
          audioUnlockedOnce = true;
          try {
            const ub = audio.ctx.createBuffer(1, 1, audio.ctx.sampleRate);
            const us = audio.ctx.createBufferSource();
            us.buffer = ub;
            us.connect(audio.ctx.destination);
            us.start(0);
          } catch (err) {}
          if (typeof IS_TOUCH_DEVICE !== 'undefined' && IS_TOUCH_DEVICE) showToast('AUDIO ARMED — RINGER ON, VOLUME UP', 'cyan');
        }
      };
      document.addEventListener('touchend', keepAudioAwake, { passive: true });
      document.addEventListener('touchstart', keepAudioAwake, { passive: true });
      document.addEventListener('click', keepAudioAwake);

      const aboutModal = document.getElementById('about-modal');
      document.getElementById('btn-about').addEventListener('click', () => {
          const b = document.getElementById('about-build');
          if (b) b.textContent = game.buildTag;
          aboutModal.classList.remove('hidden');
        });
      const splashVersion = game.buildTag.match(/^v(\d+)/);
      document.getElementById('splash-build-version').textContent = splashVersion
        ? `v${(Number(splashVersion[1]) / 100).toFixed(2)}`
        : game.buildTag.split(' · ')[0];
      document.getElementById('btn-about-close').addEventListener('click', () => aboutModal.classList.add('hidden'));
      aboutModal.addEventListener('click', (e) => { if (e.target === aboutModal) aboutModal.classList.add('hidden'); });
      document.getElementById('ctrl-legend').addEventListener('click', () => {
        if (game.phase !== 'playing') return;
        pauseDive();
        if (document.pointerLockElement) document.exitPointerLock();
      });
      document.getElementById('btn-resume').addEventListener('click', resumeDive);
      document.getElementById('btn-abort').addEventListener('click', () => {
        pauseScreen.classList.add('hidden');
        hudRoot.classList.add('hidden');
        game.phase = 'briefing';
        rollDiveSite();
        briefingScreen.classList.remove('hidden');
      });
      const resetToNewBriefing = () => {
        debriefScreen.classList.add('hidden');
        game.phase = 'briefing';
        game.diveNumber = 1;
        game.residualNitrogenLoad = 0;
        rollDiveSite();
        briefingScreen.classList.remove('hidden');
      };
      document.getElementById('btn-next-dive').addEventListener('click', resetToNewBriefing);

      document.getElementById('btn-incident-new-dive').addEventListener('click', resetToNewBriefing);

      document.getElementById('input-debrief-si').addEventListener('input', updateRepetitiveDivePreview);
      document.getElementById('select-debrief-tank').addEventListener('change', updateRepetitiveDivePreview);
      document.getElementById('select-debrief-mix').addEventListener('change', updateRepetitiveDivePreview);
      document.getElementById('btn-swap-redive').addEventListener('click', () => {
        updateRepetitiveDivePreview();
        startDive(true);
      });

      function toggleDiveLight() {
        game.lightMode = (game.lightMode + 1) % LIGHT_MODES.length;
        const mode = LIGHT_MODES[game.lightMode];
        game.lightOn = game.lightMode !== LIGHT_MODE_OFF_IDX;
        diveLight.visible = game.lightOn;
        diveLight.intensity = mode.intensity;
        diveLight.angle = mode.angle;
        diveLight.penumbra = mode.penumbra;
        canBtnBlinkT = 0.85; // green blink confirms the mode change
        document.getElementById('hud-light-status').textContent = mode.name;
        document.getElementById('hud-light-status').className = `font-mono-tech text-[11px] font-bold ${mode.cls}`;
        showToast(`DIVE LIGHT: ${mode.name}`, 'cyan');
      }

      function switchToPony() {
        const bailout = diveBailoutTank();
        if (!game.hasPony) {
          showToast('NO BAILOUT TANK EQUIPPED ON THIS DIVE', 'amber');
          return;
        }
        if (game.usingPony) {
          showToast(game.ccrActive ? 'ALREADY ON OPEN-CIRCUIT BAILOUT — ABORT THE DIVE' : `ALREADY BREATHING ${bailout.label} BAILOUT`, 'cyan');
          return;
        }
        game.usingPony = true;
        game.ponyUsed = true;
        if (game.ccrActive) {
          game.ccr.bailout = true;
          game.breathingO2 = false;
          game.exertion = Math.max(game.exertion, 65);
          document.getElementById('hud-tank-label').textContent = 'BAILOUT ' + bailout.label;
          showGasSwitch('CCR LOOP', 'OPEN-CIRCUIT BAILOUT — ABORT DIVE');
          showToast('CCR BAILOUT — OPEN-CIRCUIT GAS ON • END THE DIVE', 'red');
          spawnExhaleBubbles();
          if (CCR) CCR.updateHud();
          return;
        }
        document.getElementById('hud-tank-label').textContent = bailout.label;
        showToast(`SWITCHED TO ${bailout.label} BAILOUT REGULATOR!`, 'cyan');
      }

      let gasSwitchTimeout = null;
      function showGasSwitch(fromLabel, toLabel) {
        const el = document.getElementById('gas-switch-popup');
        if (!el) return;
        document.getElementById('gas-switch-from').textContent = fromLabel;
        document.getElementById('gas-switch-to').textContent = toLabel;
        el.classList.remove('hidden');
        if (gasSwitchTimeout) clearTimeout(gasSwitchTimeout);
        gasSwitchTimeout = setTimeout(() => el.classList.add('hidden'), 3000);
      }
      function currentGasLabel() {
        if (game.usingPony) return diveBailoutTank().label + ' BAILOUT GAS';
        if (game.ccrActive) return `CCR LOOP — SP ${game.ccr.setpoint.toFixed(1)}`;
        return `${game.selectedMix.name} — ${Math.round(game.psi)} PSI`;
      }

      function toggleGrabAnchorOrRock() {
        const tbtnGrab = document.getElementById('tbtn-grab');
        const depthNow = -player.pos.y;
        const nearO2 = o2StationPos && depthNow >= 7 && depthNow <= 13.5 &&
          Math.hypot(player.pos.x - o2StationPos.x, player.pos.z - o2StationPos.z) < 2.4;
        if (nearO2 && game.ccrActive && !game.usingPony) {
          showToast('ON CCR — PRESS [P] TO BAIL OUT BEFORE USING THE O2 RIG', 'amber');
          return;
        }
        if (nearO2) {
          if (game.breathingO2) {
            game.breathingO2 = false;
            showToast('RELEASED O2 REG — BACK ON PRIMARY REGULATOR', 'cyan');
            showGasSwitch('PURE O2 (100%)', currentGasLabel());
          } else {
            if (game.holdingLine || game.holdingRock) {
              game.holdingLine = false;
              game.holdingRock = null;
              handRig.visible = false;
              if (tbtnGrab) tbtnGrab.classList.remove('hold-active');
              showToast('RELEASED HOLD — GRABBED O2 REG — STOP CREDITS 2.5×', 'emerald');
            } else {
              showToast('GRABBED O2 REG — ANCHORED ON RIG — STOP CREDITS 2.5×', 'emerald');
            }
            game.breathingO2 = true;
            showGasSwitch(currentGasLabel(), 'PURE O2 (100%) — DECO CREDIT 2.5×');
          }
          return;
        }
        if (game.breathingO2) {
          game.breathingO2 = false;
          showToast('RELEASED O2 REG — BACK ON PRIMARY REGULATOR', 'cyan');
        }
        if (game.holdingLine || game.holdingRock) {
          game.holdingLine = false;
          game.holdingRock = null;
          handRig.visible = false;
          if (tbtnGrab) tbtnGrab.classList.remove('hold-active');
          showToast('RELEASED HOLD', 'cyan');
          return;
        }
        if (game.aimingAtLine) {
          game.holdingLine = true;
          player.vel.set(0, 0, 0);
          if (tbtnGrab) tbtnGrab.classList.add('hold-active');
          const anchorPt = getAnchorLinePointAtY(player.pos.y);
          const toLineX = anchorPt.x - player.pos.x;
          const toLineZ = anchorPt.z - player.pos.z;
          const dist = Math.hypot(toLineX, toLineZ);
          if (dist > 0.1) {
            player.pos.x = anchorPt.x - (toLineX / dist) * 1.55;
            player.pos.z = anchorPt.z - (toLineZ / dist) * 1.55;
            player.yaw = Math.atan2(-toLineX, -toLineZ);
          }
          showToast('GRIPPING ANCHOR LINE — DRIFT LOCKED', 'emerald');
        } else if (game.nearLine) {
          showToast('CLICK/TAP ANYWHERE ON THE ROPE TO GRAB IT', 'amber');
        } else if (game.aimingAtRock) {
          game.holdingRock = game.nearbyRock;
          player.vel.set(0, 0, 0);
          if (tbtnGrab) tbtnGrab.classList.add('hold-active');
          showToast('ANCHORED TO BOULDER — HOLDING POSITION', 'emerald');
        } else if (game.nearbyRock) {
          showToast('AIM AT THE ROCK ⭕ MARKER TO GRAB IT', 'amber');
        } else {
          showToast('SWIM CLOSER TO ANCHOR LINE OR BOULDER', 'amber');
        }
      }

      function cnsImpairment(cns) {
        return Math.min(1, Math.max(0, (cns - 80) / 20));
      }

      let toastTimeout = null;
      function showToast(msg, color = 'amber') {
        const el = document.getElementById('hud-toast');
        el.textContent = msg;
        const styles = {
          amber: 'bg-amber-950/90 border-amber-400/80 text-amber-200',
          emerald: 'bg-emerald-950/90 border-emerald-400/80 text-emerald-200',
          cyan: 'bg-cyan-950/90 border-cyan-400/80 text-cyan-200',
          red: 'bg-red-950/90 border-red-400/80 text-red-200'
        };
        el.className = `px-3.5 py-1 rounded-lg border font-mono-tech text-xs font-bold shadow-xl ${styles[color] || styles.amber}`;
        el.classList.remove('hidden');
        if (toastTimeout) clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => el.classList.add('hidden'), 2400);
      }

      // One-time pop-up tips for first-time players (persisted per tip id).
      const TIP_STYLE = 'bg-sky-950/90 border-sky-400/80 text-sky-100';
      function tipSeen(id) {
        try { return localStorage.getItem('megledge-tip-' + id) === '1'; } catch (e) { return false; }
      }
      function showTip(id, msg) {
        if (tipSeen(id)) return;
        try { localStorage.setItem('megledge-tip-' + id, '1'); } catch (e) {}
        const el = document.getElementById('hud-toast');
        el.textContent = '💡 TIP: ' + msg;
        el.className = `px-3.5 py-1 rounded-lg border font-mono-tech text-xs font-bold shadow-xl ${TIP_STYLE}`;
        el.classList.remove('hidden');
        if (toastTimeout) clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => el.classList.add('hidden'), 5500);
      }

      let blowVisitors = [];
      function triggerBlowAttraction(pos) {
        try {
          if (!fishSchools.length) return;
          const sc = fishSchools.slice().sort((a, b) => a.center.distanceToSquared(pos) - b.center.distanceToSquared(pos))[0];
          if (!sc || sc.members.length < 5) return;
          const n = 1 + (Math.random() < 0.5 ? 1 : 0);
          for (let i = 0; i < n; i++) {
            const idx = Math.floor(Math.random() * sc.members.length);
            const m = sc.members.splice(idx, 1)[0];
            worldGroup.attach(m); // detach to world space so it can leave the school
            const hoverAng = Math.random() * Math.PI * 2;
            const hoverDist = 2.0 + Math.random() * 1.2;
            const hover = new THREE.Vector3(
              pos.x + Math.cos(hoverAng) * hoverDist,
              pos.y + 0.4 + Math.random() * 0.8,
              pos.z + Math.sin(hoverAng) * hoverDist
            );
            const hf = getRenderedFloorY(hover.x, hover.z);
            if (hover.y < hf + 0.8) hover.y = hf + 0.8;
            blowVisitors.push({
              m, school: sc, plume: pos.clone(), hover,
              phase: 'arrive',
              arriveBy: game.realTimeSec + 5,
              giveUpAt: 0, // set when hovering starts; lose interest if it takes too long
              leaveUntil: 0,
              leaveDir: null,
              bobPhase: Math.random() * Math.PI * 2
            });
          }
        } catch (e) { /* attraction is flavor; never let it break the dive loop */ }
      }

      const _pushDir = new THREE.Vector3();
      const _invQuat = new THREE.Quaternion();
      function keepSchoolMemberClear(m, gx, gy, gz, clearH, group) {
        let pushed = 0, pushX = 0, pushZ = 0;
        const wy = gy + m.position.y;
        const fy = getRenderedFloorY(gx + m.position.x, gz + m.position.z);
        if (wy < fy + clearH) m.position.y += ((fy + clearH) - wy) * 0.5;
        if (rockColliders) {
          for (let ri = 0; ri < rockColliders.length; ri++) {
            const rc = rockColliders[ri];
            const dx = gx + m.position.x - rc.x;
            const dz = gz + m.position.z - rc.z;
            const clear = rc.radius + 0.35;
            const dSq = dx * dx + dz * dz;
            if (dSq < clear * clear && gy + m.position.y < rc.y + rc.height + 0.35) {
              const d = Math.sqrt(dSq) || 0.001;
              const push = (clear - d) * 0.5;
              m.position.x += (dx / d) * push;
              m.position.z += (dz / d) * push;
              pushed += push * 2;
              pushX += (dx / d) * push;
              pushZ += (dz / d) * push;
            }
          }
        }
        if (group && pushed > 0.05) {
          _pushDir.set(pushX / pushed, 0, pushZ / pushed);
          _invQuat.copy(group.quaternion).invert();
          _pushDir.applyQuaternion(_invQuat);
          const targetYaw = Math.atan2(_pushDir.x, _pushDir.z);
          m.rotation.y += (targetYaw - m.rotation.y) * 0.18;
        } else if (m.rotation.y !== 0) {
          m.rotation.y *= 0.94; // relax back to formation heading once clear
        }
      }

      function startleLobsterAway(lob) {
        lob.userData.startleT = 0.75;
        const away = new THREE.Vector3(lob.position.x - player.pos.x, 0, lob.position.z - player.pos.z);
        lob.userData.fleeVec = away.lengthSq() > 0.0001 ? away.normalize() : new THREE.Vector3(1, 0, 0);
      }
      function tryLobsterGrab() {
        const lob = game.targetedLobster;
        if (!lob || lob.userData.lobsterCollected) return;
        if (player.pos.distanceTo(lob.position) > 4.8) { showToast('LOBSTER JETTED OUT OF REACH', 'amber'); return; }
        const carapace = lob.userData.carapaceInches;
        if (lob.userData.berried) {
          showToast(`RETURNED — EGG-BEARING FEMALE, NC REGS REQUIRE IMMEDIATE RELEASE`, 'amber');
          startleLobsterAway(lob);
          return;
        }
        if (carapace < 3.0) {
          showToast(`RETURNED — ${carapace.toFixed(1)}" CARAPACE IS UNDER THE 3" LEGAL MINIMUM`, 'amber');
          startleLobsterAway(lob);
          return;
        }
        if (game.lobsterBag.length >= 2) {
          showToast('BAG LIMIT REACHED — 2 SPINY LOBSTERS PER PERSON PER DAY', 'amber');
          startleLobsterAway(lob);
          return;
        }
        lob.userData.lobsterCollected = true;
        lob.visible = false;
        game.lobsterBag.push(carapace);
        audio.playPickupChime();
        showToast(`BAGGED LEGAL SPINY LOBSTER — ${carapace.toFixed(1)}" CARAPACE (${game.lobsterBag.length}/2)`, 'cyan');
      }

      function tryCollectTargetedTooth() {
        if (game.targetedLobster && (!game.targetedTooth || game.targetedTooth.userData.collected)) {
          tryLobsterGrab();
          return;
        }
        if (!game.targetedTooth || game.targetedTooth.userData.collected) return;
        const t = game.targetedTooth;
        if (player.pos.distanceTo(t.position) > 4.7) {
          showToast('TOO FAR — SWIM CLOSER TO THE FIND', 'amber');
          return;
        }
        if (t.userData.buriedPct > 0.35) {
          showToast(`BURIED IN SAND — USE ${IS_TOUCH_DEVICE ? 'BLOW BUTTON' : (game.hasDpv ? 'DPV REVERSE [R]' : 'HAND-FAN [R]')} TO BLOW SAND!`, 'amber');
          return;
        }
        t.userData.collected = true;
        t.visible = false;
        spawnToothSparkles(t.position.clone());
        game.collectedTeeth.push({
          sizeInches: t.userData.sizeInches,
          isBroken: t.userData.isBroken,
          colorName: t.userData.colorName || 'Slate',
          fossilType: t.userData.fossilType || null,
          fossilKind: t.userData.fossilKind || null,
          findLabel: t.userData.findLabel || null,
          fossilValue: t.userData.fossilValue || null
        });
        audio.playPickupChime();

        document.getElementById('hud-teeth-count').textContent = game.collectedTeeth.length;
        const largest = Math.max(...game.collectedTeeth.map(x => x.sizeInches));
        document.getElementById('hud-largest-tooth').textContent = `${largest.toFixed(1)}"`;

        const tag = t.userData.fossilType
          ? `${t.userData.findLabel} FOSSIL`
          : t.userData.isBroken
          ? 'BROKEN MEG TOOTH'
          : (t.userData.sizeInches >= 6.0 ? '★ 6"+ MONSTER MEG' : (t.userData.sizeInches >= 5.0 ? '★ TROPHY MEG' : 'MEGALODON TOOTH'));
        showToast(`RECOVERED ${t.userData.sizeInches.toFixed(1)}" ${tag}!`, 'amber');
        game.targetedTooth = null;
        game.targetedLobster = null;
      }

      // =========================================================================
      // =========================================================================
      const hudEls = {
        depth: document.getElementById('hud-depth'),
        maxDepth: document.getElementById('hud-max-depth'),
        temp: document.getElementById('hud-temp'),
        ndl: document.getElementById('hud-ndl'),
        ndlLabel: document.getElementById('hud-ndl-label'),
        diveTime: document.getElementById('hud-dive-time'),
        ppo2: document.getElementById('hud-ppo2'),
        cns: document.getElementById('hud-cns'),
        nar: document.getElementById('hud-nar'),
        end: document.getElementById('hud-end'),
        psi: document.getElementById('hud-psi'),
        psiBar: document.getElementById('hud-psi-bar'),
        ponyPsi: document.getElementById('hud-pony-psi'),
        atr: document.getElementById('hud-atr'),
        dpvLabel: document.getElementById('hud-dpv-label'),
        dpvBar: document.getElementById('hud-dpv-bar'),
        bcdPct: document.getElementById('hud-bcd-pct'),
        bcdMeter: document.getElementById('bcd-slider'),
        bcdPodPct: document.getElementById('bcd-pod-pct'),
        bcdPodTrim: document.getElementById('bcd-pod-trim'),
        bcdButtons: document.querySelectorAll('[data-bcd-hold]'),
        bcdBladder: document.getElementById('bcd-bladder'),
        bcdSliderFill: document.getElementById('bcd-slider-fill'),
        bcdSliderNeutral: document.getElementById('bcd-slider-neutral'),
        bcdMarker: document.getElementById('bcd-vert-marker'),
        buoyancyLabel: document.getElementById('hud-buoyancy-label'),
        ascentRate: document.getElementById('hud-ascent-rate'),
        exertionLabel: document.getElementById('hud-exertion-label'),
        exertionBar: document.getElementById('hud-exertion-bar'),
        bpm: document.getElementById('hud-bpm'),
        sac: document.getElementById('hud-sac'),
        spo2: document.getElementById('hud-spo2'),
        touchHeading: document.getElementById('touch-compass-heading'),
        touchArrow: document.getElementById('touch-compass-arrow'),
        touchTarget: document.getElementById('touch-compass-target'),
        touchCue: document.getElementById('touch-compass-cue'),
        heading: document.getElementById('hud-heading'),
        anchorDist: document.getElementById('hud-anchor-dist'),
        anchorState: document.getElementById('hud-anchor-state'),
        anchorHint: document.getElementById('hud-anchor-hint'),
        rockHint: document.getElementById('rock-hint'),
        compassTicks: document.getElementById('compass-ticks'),
        compassAnchor: document.getElementById('compass-anchor-marker'),
        alarmBanner: document.getElementById('hud-alarm-banner'),
        safetyBox: document.getElementById('safety-stop-box'),
        safetyTimer: document.getElementById('safety-stop-timer'),
        safetyBar: document.getElementById('safety-stop-bar'),
        vignette: document.getElementById('mask-vignette'),
        blackout: document.getElementById('blackout-overlay'),
        interactPrompt: document.getElementById('interact-prompt'),
        crosshairRing: document.getElementById('crosshair-ring')
      };

      function updatePerdixCompass(targetPoint, isLadderTarget) {
        let headingDeg = ((-player.yaw * 180) / Math.PI) % 360;
        if (headingDeg < 0) headingDeg += 360;
        hudEls.heading.textContent = `${String(Math.round(headingDeg)).padStart(3, '0')}° ${degToCompass(headingDeg)}`;

        const dx = targetPoint.x - player.pos.x;
        const dz = targetPoint.z - player.pos.z;
        const distHoriz = Math.hypot(dx, dz);
        hudEls.anchorDist.textContent = `${isLadderTarget ? '🪜' : ''}${Math.round(distHoriz)}'`;

        let bearingDeg = (Math.atan2(dx, -dz) * 180) / Math.PI;
        if (bearingDeg < 0) bearingDeg += 360;

        if (IS_TOUCH_DEVICE) {
          const nav = TouchNavigation.readout(headingDeg, bearingDeg, distHoriz, isLadderTarget);
          if (hudEls.touchHeading.textContent !== nav.heading) hudEls.touchHeading.textContent = nav.heading;
          hudEls.touchArrow.style.transform = `rotate(${nav.turn}deg)`;
          if (hudEls.touchTarget.textContent !== nav.target) hudEls.touchTarget.textContent = nav.target;
          if (hudEls.touchCue.textContent !== nav.cue) hudEls.touchCue.textContent = nav.cue;
          return; // The desktop ribbon is hidden on touch; avoid rebuilding its ticks.
        }
        let diff = bearingDeg - headingDeg;
        while (diff > 180) diff -= 360;
        while (diff < -180) diff += 360;

        const pct = Math.max(4, Math.min(96, 50 + (diff / 65) * 46));
        hudEls.compassAnchor.style.left = `${pct}%`;
        if (diff < -65) hudEls.compassAnchor.textContent = '◀';
        else if (diff > 65) hudEls.compassAnchor.textContent = '▶';
        else hudEls.compassAnchor.textContent = '▲';

        const cardinals = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
        let html = '';
        for (let deg = 0; deg < 360; deg += 15) {
          let cd = deg - headingDeg;
          while (cd > 180) cd -= 360;
          while (cd < -180) cd += 360;
          if (Math.abs(cd) <= 66) {
            const p = 50 + (cd / 65) * 46;
            const label = cardinals[deg];
            if (label) {
              const isCard = deg % 90 === 0;
              html += `<span style="left:${p}%" class="absolute bottom-0.5 -translate-x-1/2 leading-none ${isCard ? 'text-[13px] font-mono-tech text-cyan-300 font-extrabold' : 'text-[10px] font-mono-tech text-slate-400 font-bold'}">${label}</span>`;
            } else {
              html += `<span style="left:${p}%" class="absolute bottom-0 -translate-x-1/2 w-px h-1.5 bg-slate-600"></span>`;
            }
          }
        }
        hudEls.compassTicks.innerHTML = html;
      }

      // =========================================================================
      // =========================================================================
      const raycaster = new THREE.Raycaster();
      const E_KEY = IS_TOUCH_DEVICE ? '⛏' : '[E / CLICK]';
      const G_KEY = IS_TOUCH_DEVICE ? '⭕' : 'CLICK';
      const tmpColorTop = new THREE.Color();
      const tmpColorBot = new THREE.Color();
      const liveFogColor = new THREE.Color();
      let bcdSoundTimer = 0;

      function updateSimulation(dt) {
        const depth = Math.max(0, -player.pos.y);
        EarPressure.update(game.ears, depth, dt, -getRenderedFloorY(player.pos.x, player.pos.z));
        renderEarPressure();
        const ata = (depth / 33.0) + 1.0;
        const ccrLoop = game.ccrActive && !game.usingPony;
        if (depth > game.maxDepth) game.maxDepth = depth;
        if (depth >= 50) game.safetyStopArmed = true;


        const waterTempF = depth <= 30 ? game.surfaceTempF
          : depth >= 85 ? game.bottomTempF
          : Math.round(game.surfaceTempF + (game.bottomTempF - game.surfaceTempF) * ((depth - 30) / 55));
        const anchorPt = getAnchorLinePointAtY(player.pos.y);
        const distToLine = Math.hypot(anchorPt.x - player.pos.x, anchorPt.z - player.pos.z);
        game.nearLine = distToLine <= 9.0;
        game.aimingAtLine = false;
        if (game.nearLine) {
          const lineFwd = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'));
          const toLine = new THREE.Vector3().subVectors(anchorPt, player.pos);
          const lineDist = toLine.length();
          if (lineDist > 0.5) game.aimingAtLine = lineFwd.dot(toLine.divideScalar(lineDist)) > 0.96;
        }
        if (game.nearLine) showTip('grab', (IS_TOUCH_DEVICE ? 'Tap the anchor rope to grab it — tap again to let go' : 'Click the anchor rope to grab it — click again to let go') + '. On the line you can climb at up to 2x the recommended rate — vent your BCD or you will blow your ascent.');
        if (game.targetedTooth) showTip('collect', IS_TOUCH_DEVICE ? 'Tap the tooth while the ⭕ marker is on it to collect' : 'Click the tooth while the ⭕ marker is on it to collect');
        if (game.holdingLine && distToLine > 12.5) {
          game.holdingLine = false;
          handRig.visible = false;
          if (document.getElementById('tbtn-grab')) document.getElementById('tbtn-grab').classList.remove('hold-active');
        }

        let closestRock = null;
        let closestRockSurfaceDist = 999;
        let inLeewardShelter = false;

        for (const rc of rockColliders) {
          if (rc.isCoral) continue;   // sponge mounds block you but aren't grabbable rock
          const dx = player.pos.x - rc.x;
          const dz = player.pos.z - rc.z;
          const horizDist = Math.hypot(dx, dz);
          const surfaceDist = horizDist - rc.radius;

          if (surfaceDist < closestRockSurfaceDist && player.pos.y <= rc.y + rc.height + 2.5) {
            closestRockSurfaceDist = surfaceDist;
            closestRock = rc;
          }

          if (horizDist > rc.radius * 0.6 && horizDist < rc.radius + 5.8 && player.pos.y <= rc.y + rc.height + 1.5) {
            const toPlayer = new THREE.Vector2(dx / horizDist, dz / horizDist);
            const cur2D = new THREE.Vector2(game.currentVec.x, game.currentVec.z);
            if (toPlayer.dot(cur2D) > 0.32) {
              inLeewardShelter = true;
            }
          }
        }
        game.nearbyRock = closestRockSurfaceDist <= 4.8 ? closestRock : null;
        game.aimingAtRock = false;
        if (game.nearbyRock) {
          const rc = game.nearbyRock;
          const toP = new THREE.Vector3(player.pos.x - rc.x, 0, player.pos.z - rc.z).normalize();
          const targetY = Math.min(rc.y + rc.height * 0.7, player.pos.y - 0.5);
          const haloPos = new THREE.Vector3(rc.x + toP.x * rc.radius, targetY, rc.z + toP.z * rc.radius);
          const fwd = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'));
          const toHalo = haloPos.sub(player.pos);
          const haloDist = toHalo.length();
          if (haloDist > 0.5) game.aimingAtRock = fwd.dot(toHalo.divideScalar(haloDist)) > 0.955;
        }
        game.shelteredBehindRock = inLeewardShelter;
        if (game.holdingRock) {
          const rDist = Math.hypot(player.pos.x - game.holdingRock.x, player.pos.z - game.holdingRock.z) - game.holdingRock.radius;
          if (rDist > 6.5) {
            game.holdingRock = null;
            handRig.visible = false;
            if (document.getElementById('tbtn-grab')) document.getElementById('tbtn-grab').classList.remove('hold-active');
          }
        }

        bcdSoundTimer -= dt;
        const maxBladderVol = 1.65; // Max physical bladder volume (1.0 = ~35 lbs lift)
        const maxSurfaceMoles = maxBladderVol * ata;

        if (player.keys['KeyQ'] || bcdHoldState.isHeld('KeyQ')) {
          game.bcdSurfaceMoles = Math.min(maxSurfaceMoles, game.bcdSurfaceMoles + dt * 0.6 * ata);
          if (bcdSoundTimer <= 0) { audio.playBcdSound(true); bcdSoundTimer = 0.22; }
        }
        if (player.keys['KeyZ'] || bcdHoldState.isHeld('KeyZ')) {
          const hadGas = game.bcdSurfaceMoles > 0.004; // no gas left = no noise, no bubbles
          game.bcdSurfaceMoles = Math.max(0.0, game.bcdSurfaceMoles - dt * 0.95 * Math.max(1.0, ata * 0.65));
          if (hadGas && bcdSoundTimer <= 0) {
            audio.playBcdSound(false);
            spawnBcdVentBubbles();
            bcdSoundTimer = 0.20;
          }
        }

        if (game.bcdSurfaceMoles > maxSurfaceMoles) {
          game.bcdSurfaceMoles = maxSurfaceMoles;
          if (bcdSoundTimer <= 0) {
            spawnBcdVentBubbles();
            bcdSoundTimer = 0.25;
          }
        }

        game.bcdGasVol = Math.max(0, Math.min(maxBladderVol, game.bcdSurfaceMoles / ata));

        const suitLiftLbs = game.suit.liftLbs / ata;
        const bcdLiftLbs = (game.bcdGasVol - 0.45) * 26.0;
        const tank = game.selectedTank;
        const tankBuoyLbs = tank.buoyEmpty + (1 - game.psi / tank.maxPsi) * tank.cuft * AIR_LB_PER_CUFT;
        const ponyBuoyLbs = game.hasPony ? (1.5 - (game.ponyPsi / diveBailoutTank().maxPsi) * 1.6) : 0;
        const collectedLbs = game.collectedTeeth.reduce((s, th) => s + TOOTH_LB_PER_IN * (th.sizeInches || 4), 0)
                           + game.lobsterBag.length * LOBSTER_LBS;
        game.netBuoyancyLbs = bcdLiftLbs + suitLiftLbs + tankBuoyLbs + ponyBuoyLbs
                            + DIVER_FIXED_BUOY_LBS + collectedLbs - game.leadWeightLbs;

        const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'));
        const right = new THREE.Vector3(1, 0, 0).applyEuler(new THREE.Euler(0, player.yaw, 0, 'YXZ'));

        const inputDir = new THREE.Vector3();
        // Fins drive you forward; backing up is a scull or reverse frog-kick
        // and side-steps are small fin flicks — both cost far more effort
        // than a forward kick, so weight them down hard.
        if (player.keys['KeyW']) inputDir.add(forward);
        if (player.keys['KeyS']) inputDir.addScaledVector(forward, -0.35);
        if (player.keys['KeyD']) inputDir.addScaledVector(right, 0.45);
        if (player.keys['KeyA']) inputDir.addScaledVector(right, -0.45);
        if (stickVec.y < -0.05) inputDir.addScaledVector(forward, -stickVec.y);
        if (stickVec.y > 0.05)  inputDir.addScaledVector(forward, -stickVec.y);
        if (stickVec.x > 0.05)  inputDir.addScaledVector(right, stickVec.x);
        if (stickVec.x < -0.05) inputDir.addScaledVector(right, stickVec.x);

        const ascPreset = ASCENT_PRESETS[game.ascPresetIdx];
        if (player.keys['Space']) inputDir.y += 1.0 * ascPreset.climbMult;
        if (player.keys['KeyC'] || player.keys['ControlLeft'] || player.keys['ControlRight']) inputDir.y -= 1.0;

        const isMoving = inputDir.lengthSq() > 0.001;
        const wantsDpvFwd = (player.keys['ShiftLeft'] || player.keys['ShiftRight']) && !game.holdingLine && !game.holdingRock;
        const wantsDpvRev = Boolean(player.keys['KeyR']);

        let dpvMode = 0; // 0 = off, 1 = forward cruise, -1 = reverse sand-blow
        if (game.hasDpv && game.dpvBattery > 0) {
          if (wantsDpvRev) {
            dpvMode = -1;
            game.dpvBattery = Math.max(0, game.dpvBattery - dt * 2.1 * Economy.dpvDrainMult());
            dpvGroup.rotation.y = Math.PI; // Flip DPV around to blow sand forward!
          } else if (wantsDpvFwd) {
            dpvMode = 1;
            game.dpvBattery = Math.max(0, game.dpvBattery - dt * 1.45 * Economy.dpvDrainMult());
            dpvGroup.rotation.y = 0;
          } else {
            dpvGroup.rotation.y = 0;
          }
        }
        if (game.hasDpv && game.dpvBattery <= 0 && !game.dpvDeadNotified) {
          game.dpvDeadNotified = true;
          showToast('DPV BATTERY DEAD — [R] NOW HAND-FANS SAND', 'amber');
        }

        if (dpvMode === -1 || (wantsDpvRev && (!game.hasDpv || game.dpvBattery <= 0))) {
          // Aim the blow at what the crosshair is pointing at — just a touch of
          // lead so the plume doesn't swallow the camera. (Was 7.5 ft ahead.)
          const blowLead = dpvMode === -1 ? 3.0 : 1.2;
          const blowTarget = player.pos.clone().addScaledVector(forward, blowLead);
          const seabedAtTarget = getRenderedFloorY(blowTarget.x, blowTarget.z);
          game.blowHoldTime = (game.blowHoldTime || 0) + dt;
          if (Math.abs(blowTarget.y - seabedAtTarget) < 5.5) {
            spawnSandSiltPlume(new THREE.Vector3(blowTarget.x, seabedAtTarget + 0.25, blowTarget.z), game.blowHoldTime, dt);
            const clearRate = dpvMode === -1 ? 0.72 : 0.09;

            for (const t of teethObjects) {
              if (!t.userData.collected && t.userData.buriedPct > 0) {
                if (Math.hypot(t.position.x - blowTarget.x, t.position.y - seabedAtTarget, t.position.z - blowTarget.z) < 4.5) {
                  t.userData.buriedPct = Math.max(0, t.userData.buriedPct - dt * clearRate);
                  if (t.userData.decoyShard && t.visible === false && t.userData.buriedPct <= 0.5) {
                    t.userData.decoyShard.visible = false;
                    t.visible = true;
                  }
                  if (!t.userData.decoyShard && t.userData.toothModel && !t.userData.toothModel.visible && t.userData.buriedPct <= 0.45) {
                    t.userData.toothModel.visible = true;   // sand fanned far enough to see the find
                  }
                  if (t.userData.sandMound) {
                    t.userData.sandMound.scale.setScalar(Math.max(0.01, t.userData.buriedPct * 1.7));
                    t.userData.sandMound.visible = t.userData.buriedPct > 0.08;
                  }
                  if (t.userData.exposedTip && t.userData.buriedPct <= 0.4) {
                    t.userData.exposedTip.visible = false;   // real tooth is emerging — tip no longer needed
                  }
                }
              }
            }

            for (const hd of hiddenDebris) {
              if (!hd.userData.revealed) {
                const d = Math.hypot(hd.position.x - blowTarget.x, hd.position.z - blowTarget.z);
                if (d < 4.2) {
                  hd.position.y = Math.min(hd.userData.targetY, hd.position.y + dt * (dpvMode === -1 ? 0.5 : 0.1));
                  if (hd.position.y >= hd.userData.targetY - 0.02) hd.userData.revealed = true;
                }
              }
            }

            game.lastBlowT = game.realTimeSec; // plume freshness, watched by the visitor fish
            game.blowNoiseT = (game.blowNoiseT || 0) + dt;
            if (game.blowNoiseT >= 4.5) {
              game.blowNoiseT = 0;
              triggerBlowAttraction(new THREE.Vector3(blowTarget.x, seabedAtTarget + 3.5, blowTarget.z));
            }
          }
        } else {
          if (siltBudget) siltBudget.credit = SiltEmission.interval;
          game.blowHoldTime = 0;   // blow released — next puff starts its hang time fresh
        }

        const prevY = player.pos.y;
        const effectiveCurrentKnots = inLeewardShelter ? game.currentKnots * 0.16 : game.currentKnots;

        // If the diver pushes off sideways while holding line/rock, remind
        // them how to let go and free-swim (throttled).
        function maybeLetGoHint(toX, toZ, dist) {
          const latX = inputDir.x;
          const latZ = inputDir.z;
          const latMag = Math.hypot(latX, latZ);
          if (latMag < 0.55 || dist < 0.01) return;
          const rx = toX / dist, rz = toZ / dist;
          const radial = latX * rx + latZ * rz;
          const lateralSq = latMag * latMag - radial * radial;
          if (lateralSq > 0.20 && game.realTimeSec - (game.letGoHintAt || 0) > 6) {
            game.letGoHintAt = game.realTimeSec;
            showToast(IS_TOUCH_DEVICE ? 'HOLDING ON — TAP TO LET GO & FREE-SWIM' : 'HOLDING ON — CLICK TO LET GO & FREE-SWIM', 'cyan');
          }
        }

        if (game.holdingLine) {
          const targetPt = getAnchorLinePointAtY(player.pos.y);
          const ox = targetPt.x - player.pos.x;
          const oz = targetPt.z - player.pos.z;
          const d = Math.hypot(ox, oz);
          if (d > 0.01) {
            const desiredX = targetPt.x - (ox / d) * 1.55;
            const desiredZ = targetPt.z - (oz / d) * 1.55;
            player.pos.x += (desiredX - player.pos.x) * Math.min(1, dt * 8.0);
            player.pos.z += (desiredZ - player.pos.z) * Math.min(1, dt * 8.0);
          }

          let vertInput = 0;
          if (player.keys['Space']) vertInput += 1.0 * ascPreset.climbMult;
          if (player.keys['KeyC'] || player.keys['ControlLeft']) vertInput -= 1.0;
          if (player.keys['KeyW']) vertInput += forward.y * (forward.y > 0 ? ascPreset.climbMult : 1.0);
          if (player.keys['KeyS']) vertInput -= forward.y;
          if (stickVec.y < -0.05) vertInput += forward.y * (forward.y > 0 ? ascPreset.climbMult : 1.0) * (-stickVec.y);
          if (stickVec.y > 0.05) vertInput -= forward.y * stickVec.y;

          // Hand-over-hand on the line: the rope stops you at 2x the recommended
          // 30 ft/min — fast enough to blow your ascent if you don't vent the BCD.
          // Staying at your ASC preset is now on you, not the rope.
          const lineVy = vertInput * 3.8 + (game.netBuoyancyLbs / 175.0) * 9.5 * 0.55;
          const maxUpFps = 60 / 60;
          const maxDownFps = 75 / 60;
          const cappedVy = Math.max(-maxDownFps, Math.min(maxUpFps, lineVy));
          player.vel.set(0, cappedVy, 0);
          player.pos.y += player.vel.y * dt;

          handRig.visible = true;
          handRig.position.set(targetPt.x, player.pos.y - 0.18, targetPt.z);
          handRig.lookAt(player.pos.x, player.pos.y, player.pos.z);
          maybeLetGoHint(ox, oz, d);
        } else if (game.holdingRock) {
          player.vel.set(0, 0, 0);
          handRig.visible = true;
          const toRock = new THREE.Vector3(game.holdingRock.x - player.pos.x, -0.45, game.holdingRock.z - player.pos.z).normalize();
          handRig.position.copy(player.pos).addScaledVector(toRock, 1.35);
          handRig.lookAt(game.holdingRock.x, game.holdingRock.y, game.holdingRock.z);
          maybeLetGoHint(game.holdingRock.x - player.pos.x, game.holdingRock.z - player.pos.z,
            Math.hypot(game.holdingRock.x - player.pos.x, game.holdingRock.z - player.pos.z));
        } else if (game.breathingO2 && o2StationPos) {
          const anchorX = o2StationPos.x - 1.1;
          const anchorZ = o2StationPos.z;
          player.pos.x += (anchorX - player.pos.x) * Math.min(1, dt * 6.0);
          player.pos.z += (anchorZ - player.pos.z) * Math.min(1, dt * 6.0);
          player.vel.x *= Math.max(0, 1 - dt * 6);
          player.vel.z *= Math.max(0, 1 - dt * 6);
          const o2BuoyAccelY = (game.netBuoyancyLbs / 175.0) * 9.5;
          player.vel.y += o2BuoyAccelY * dt;
          let o2VertInput = 0;
          if (player.keys['Space']) o2VertInput += 1.0 * ascPreset.climbMult;
          if (player.keys['KeyC'] || player.keys['ControlLeft']) o2VertInput -= 1.0;
          if (stickVec.y < -0.05) o2VertInput += -stickVec.y;
          if (stickVec.y > 0.05) o2VertInput -= stickVec.y;
          player.vel.y += o2VertInput * 2.6 * dt;
          player.vel.y += (0 - player.vel.y) * Math.min(1, 2.7 * 1.2 * dt);
          player.pos.y += player.vel.y * dt;
          if (player.pos.y > -7.0) { player.pos.y = -7.0; if (player.vel.y > 0) player.vel.y = 0; }
          if (player.pos.y < -13.5) { player.pos.y = -13.5; if (player.vel.y < 0) player.vel.y = 0; }
          handRig.visible = true;
          handRig.position.set(o2StationPos.x - 0.42, player.pos.y - 0.1, o2StationPos.z + 0.15);
          handRig.lookAt(player.pos.x, player.pos.y, player.pos.z);
        } else {
          handRig.visible = false;
          const isSprintKick = isMoving && (player.keys['ShiftLeft'] || player.keys['ShiftRight']) && !game.hasDpv;
          const swimAccel = dpvMode === 1 ? 24.0 : (isSprintKick ? 16.5 : 10.5);

          if (dpvMode === 1) {
            player.vel.addScaledVector(forward, swimAccel * dt);
            if (isMoving) {
              const extraDir = inputDir.clone().normalize();
              if (extraDir.y > 0) extraDir.y *= ascPreset.climbMult;
              player.vel.addScaledVector(extraDir, 6.5 * dt);
            }
          } else if (isMoving) {
            const normDir = inputDir.clone().normalize();
            if (normDir.y > 0) normDir.y *= ascPreset.climbMult;
            player.vel.addScaledVector(normDir, swimAccel * dt);
          }

          if (dpvMode === -1) {
            // Blowing sand is nearly stationary work — just a slight pushback
            player.vel.addScaledVector(forward, -0.4 * dt);
          }

          const buoyAccelY = (game.netBuoyancyLbs / 175.0) * 9.5;
          player.vel.y += buoyAccelY * dt;

          const currentDriftSpeed = effectiveCurrentKnots * 1.95;
          const currentVel = game.currentVec.clone().multiplyScalar(currentDriftSpeed);

          const drag = 2.25;
          player.vel.x += (currentVel.x - player.vel.x) * Math.min(1, drag * dt);
          player.vel.z += (currentVel.z - player.vel.z) * Math.min(1, drag * dt);
          player.vel.y += (0 - player.vel.y) * Math.min(1, drag * 0.6 * dt);

          player.pos.addScaledVector(player.vel, dt);
        }

        for (const rc of rockColliders) {
          const dx = player.pos.x - rc.x;
          const dz = player.pos.z - rc.z;
          const horizDist = Math.hypot(dx, dz);
          const minClearance = rc.radius + 1.4;

          if (horizDist < minClearance) {
            const radRatio = Math.min(1, horizDist / minClearance);
            const domeHeight = rc.height * Math.sqrt(Math.max(0, 1 - radRatio * radRatio * 0.72));
            const domeClearY = rc.y + domeHeight + 1.85;

            if (player.pos.y < domeClearY) {
              if (player.pos.y >= rc.y + rc.height * 0.35) {
                const liftDiff = domeClearY - player.pos.y;
                player.pos.y += liftDiff * Math.min(1, dt * 9.5);
                if (player.vel.y < 0) player.vel.y *= Math.max(0, 1 - dt * 10);
              } else if (horizDist > 0.001) {
                const nx = dx / horizDist;
                const nz = dz / horizDist;
                const pushOut = (minClearance - horizDist) * Math.min(1, dt * 8 + 0.18);
                player.pos.x += nx * pushOut;
                player.pos.z += nz * pushOut;

                const vn = player.vel.x * nx + player.vel.z * nz;
                if (vn < 0) {
                  player.vel.x -= nx * vn;
                  player.vel.z -= nz * vn;
                }
              }
            }
          }
        }

        // Ledge slabs are solid boxes: ceiling from below, walls from the sides.
        // No swimming or scootering through the rock in any direction.
        for (const oc of overheadColliders) {
          const cdx = player.pos.x - oc.x;
          const cdz = player.pos.z - oc.z;
          const cy = Math.cos(oc.yaw), sy = Math.sin(oc.yaw);
          const lx = cdx * cy + cdz * sy;
          const lz = -cdx * sy + cdz * cy;
          const margin = 1.3;
          const inW = Math.abs(lx) < oc.halfW + margin;
          const inD = Math.abs(lz) < oc.halfD + margin;
          if (!inW || !inD) continue;
          const ceil = oc.ceilY - margin;
          const topY = oc.topY - margin;
          const midY = (ceil + topY) * 0.5;
          const topClear = topY + 1.85;
          const k = Math.min(1, dt * 12 + 0.3);
          if (player.pos.y >= topY) {
            // At or above the slab top: free water. Only a gentle lift if the
            // body would scrape the rock — the diver is bumped UP, never pulled down.
            if (player.pos.y < topClear) {
              player.pos.y += (topClear - player.pos.y) * k;
              if (player.vel.y < 0) player.vel.y *= Math.max(0, 1 - dt * 10);
            }
          } else if (player.pos.y > midY) {
            // Inside the slab body, nearer its top: pop up over the ledge lip
            player.pos.y += (topClear - player.pos.y) * k;
            if (player.vel.y < 0) player.vel.y *= Math.max(0, 1 - dt * 10);
          } else if (player.pos.y > ceil) {
            // Only just under the slab, still inside its lower half: press down
            player.pos.y += (ceil - player.pos.y) * k;
            if (player.vel.y > 0) player.vel.y = 0;
          } else {
            // Inside the slab footprint at slab height: push out horizontally
            const penX = (oc.halfW + margin) - Math.abs(lx);
            const penZ = (oc.halfD + margin) - Math.abs(lz);
            if (penX <= 0 && penZ <= 0) continue;
            let dlx = 0, dlz = 0;
            if (penX <= penZ) { dlx = Math.sign(lx || 1) * penX * k; }
            else { dlz = Math.sign(lz || 1) * penZ * k; }
            const dwx = dlx * cy - dlz * sy;
            const dwz = dlx * sy + dlz * cy;
            player.pos.x += dwx;
            player.pos.z += dwz;
            const vDot = player.vel.x * (dwx / (Math.hypot(dwx, dwz) || 1)) + player.vel.z * (dwz / (Math.hypot(dwx, dwz) || 1));
            if (vDot > 0) {
              const inv = Math.hypot(dwx, dwz) || 1;
              player.vel.x -= (dwx / inv) * vDot;
              player.vel.z -= (dwz / inv) * vDot;
            }
          }
        }

        const floorY = getRenderedFloorY(player.pos.x, player.pos.z) + 2.15;
        if (player.pos.y < floorY) {
          const floorDiff = floorY - player.pos.y;
          player.pos.y += floorDiff > 0.3 ? floorDiff * Math.min(1, dt * 13) : floorDiff;
          if (player.vel.y < 0) player.vel.y = 0;
        }
        if (player.pos.y > -0.5) player.pos.y = -0.5;

        // Reel line payout runs after all collision response, so recorded
        // points reflect where the diver actually is, never inside rock.
        if (reelState) reelUpdate(dt);

        if (game.maxDepth >= 20) {
          const distToLadder = Math.hypot(player.pos.x - 0, player.pos.z - 19.8);
          const underBoatHull = Math.abs(player.pos.x) < 6.5 && player.pos.z > -18 && player.pos.z < 21.5 && -player.pos.y < 4.5;
          if (-player.pos.y < 6.0 && distToLadder <= 4.2) {
            endDive(null, true);
            return;
          }
          if (underBoatHull || -player.pos.y < 3.4) {
            endDive(null, false);
            return;
          }
        }

        let targetExertion = 8;
        if (game.holdingLine || game.holdingRock) {
          targetExertion = isMoving ? 16 : 8;
        } else if (dpvMode === 1) {
          targetExertion = 15 + effectiveCurrentKnots * 2.5;
        } else if (isMoving) {
          const againstCurrent = Math.max(0, -inputDir.dot(game.currentVec)) * effectiveCurrentKnots * 7.5;
          const isSprintKick = (player.keys['ShiftLeft'] || player.keys['ShiftRight']) && !game.hasDpv;
          targetExertion = (isSprintKick ? 56 : 24) + againstCurrent;
        } else {
          targetExertion = 9 + effectiveCurrentKnots * 2.5;
        }
        // Surface surge: big swells cost effort while shallow
        if (-player.pos.y < 12) targetExertion += Math.max(0, game.wx.swellFt - 2) * 2.5;

        // Thermal comfort: suit insulation vs local water temperature.
        // game.thermal ∈ [-100 cold .. +60 overheating]; drifts slowly toward target.
        const dNow = -player.pos.y;
        const localTempF = dNow <= 30 ? game.surfaceTempF
          : dNow >= 85 ? game.bottomTempF
          : Math.round(game.surfaceTempF + (game.bottomTempF - game.surfaceTempF) * ((dNow - 30) / 55));
        const coldF = Economy.comfortF() - localTempF;          // >0: chilling
        const hotF = localTempF - (game.suit.comfortF + 20);     // >0: cooking in thick rubber
        const targetThermal = THREE.MathUtils.clamp(hotF * 2.2, -100, 60) - THREE.MathUtils.clamp(coldF * 4.0, 0, 100);
        game.thermal += (targetThermal - game.thermal) * Math.min(1, dt * 0.05);
        // Shivering and overheating both cost physical effort
        if (game.thermal < -30) targetExertion += Math.min(28, -game.thermal * 0.16);
        if (game.thermal > 15) targetExertion += game.thermal * 0.4;

        targetExertion = Math.min(100, targetExertion);

        const exertRate = targetExertion > game.exertion ? 0.65 : 0.85;
        game.exertion += (targetExertion - game.exertion) * Math.min(1, dt * exertRate);

        // Cold burns gas (shivering metabolism); heat adds stress near the surface
        const thermalSac = Math.max(0, -game.thermal) * 0.0055 + Math.max(0, game.thermal) * 0.002;
        game.sacRate = 0.48 + (game.exertion / 100) * 1.45
          + game.impairment * 0.75
          + thermalSac;
        game.sacRate *= Economy.sacMultiplier();
        if (CCR) CCR.update(dt, depth, ata, dt * 3.0);
        const heartRate = Math.round(62 + (game.exertion / 100) * 92
          + Math.max(0, -game.thermal) * 0.38
          + Math.max(0, game.thermal) * 0.55);

        if (game.exertion > 84) {
          game.co2Buildup = Math.min(100, game.co2Buildup + dt * (game.exertion - 80) * 0.45 * (ccrLoop ? 0.18 : 1.0));
        } else if (!ccrLoop || (game.ccr.scrubberMin > 0 && game.ccr.fault !== 'flood')) {
          // A working loop scrubs CO2. Breakthrough/flood additions from CCR.update
          // must not be erased by the open-circuit recovery branch in the same frame.
          game.co2Buildup = Math.max(0, game.co2Buildup - dt * 5.0);
        }
        // Cold impairs the mental state: CO2 climbs faster when badly chilled
        if (game.thermal < -35) {
          game.co2Buildup = Math.min(100, game.co2Buildup + dt * (-game.thermal - 35) * 0.035 * (ccrLoop ? 0.35 : 1.0));
        }

        const activeGas = ccrLoop ? 1 : (game.usingPony ? game.ponyPsi : game.psi);
        if (ccrLoop) {
          if (game.ccr.ppo2 < 0.50) game.bloodO2 = Math.max(0, game.bloodO2 - dt * (0.50 - game.ccr.ppo2) * 18.0);
          else game.bloodO2 = Math.min(99, game.bloodO2 + dt * 2.0);
        } else if (activeGas <= 0) {
          game.bloodO2 = Math.max(0, game.bloodO2 - dt * 11.5);
        } else {
          game.bloodO2 = Math.min(99, Math.max(82, 99 - game.co2Buildup * 0.14));
        }

        const blackoutLevel = Math.max(
          game.co2Buildup > 55 ? (game.co2Buildup - 55) / 45 : 0,
          game.bloodO2 < 85 ? (85 - game.bloodO2) / 35 : 0
        );
        game.co2Blackout = blackoutLevel; // combined with tunnel vision below

        if (game.bloodO2 <= 52) {
          endDive(ccrLoop ? 'CCR_HYPOXIA' : 'GAS_DEPLETION', false);
          return;
        }
        if (game.co2Buildup >= 100) {
          endDive('HYPERCAPNIA_BLACKOUT', false);
          return;
        }

        const diveDt = dt * 3.0;
        game.realTimeSec += dt;
        game.diveTimeSec += diveDt;

        const gasUsedCuFt = (game.sacRate / 60.0) * ata * diveDt;
        if (ccrLoop) {
          // O2 metabolism/controller addition and diluent volume were metered by CCR.update.
        } else if (!game.usingPony) {
          const psiPerCuFt = game.selectedTank.maxPsi / game.selectedTank.cuft;
          game.psi = Math.max(0, game.psi - gasUsedCuFt * psiPerCuFt);
        } else {
          const bailout = diveBailoutTank();
          const ponyPsiPerCuFt = bailout.maxPsi / bailout.cuft;
          game.ponyPsi = Math.max(0, game.ponyPsi - gasUsedCuFt * ponyPsiPerCuFt);
        }

        if (!ccrLoop && !game.usingPony && !game.turnBlown && game.psi <= game.turnPsi && depth > 25) {
          game.turnBlown = true;
        }
        const primaryCuFt = (game.psi / game.selectedTank.maxPsi) * game.selectedTank.cuft;
        const bailout = diveBailoutTank();
        const ponyCuFt = game.hasPony ? (game.ponyPsi / bailout.maxPsi) * bailout.cuft : 0;
        const totalCuFtRemaining = primaryCuFt + ponyCuFt;
        const atrMinutes = Math.max(0, Math.floor(totalCuFtRemaining / Math.max(0.1, game.sacRate * ata)));

        const ppo2 = ccrLoop ? game.ccr.displayPpo2 : game.selectedMix.fO2 * ata;
        const effectiveFO2 = ccrLoop ? Math.max(0.05, Math.min(0.95, ppo2 / Math.max(1.0, ata))) : game.selectedMix.fO2;
        const ead = computeEAD(depth, effectiveFO2);
        const ndlAtDepth = getNDLForEAD(ead);

        const narcosis = Math.max(0, Math.min(1, (ead - 70) / 55));
        game.narcosis = narcosis;
        if (depth > 22) {
          game.nitrogenLoad += (diveDt / 60.0) / ndlAtDepth;
        } else {
          game.nitrogenLoad = Math.max(0, game.nitrogenLoad - (diveDt / 60.0) * 0.04 * (game.breathingO2 ? 3.5 : 1));
        }
        const remainingNdl = depth <= 22 ? 99 : Math.max(0, Math.round((1.0 - game.nitrogenLoad) * ndlAtDepth));
        if (game.nitrogenLoad >= 1.0) game.ndlViolated = true;

        if (ccrLoop && (ppo2 < 0.50 || ppo2 > 1.60)) game.ppo2Violated = true;
        if (ppo2 > 1.60) {
          game.ppo2Violated = true;
          game.o2Toxicity = Math.min(100, game.o2Toxicity + dt * (ppo2 - 1.55) * 22);
        } else {
          game.o2Toxicity = Math.max(0, game.o2Toxicity - dt * 2.0);
        }
        if (game.o2Toxicity >= 100) {
          endDive('CNS_O2_SEIZURE', false);
          return;
        }

        // The DCS roll happens once the diver SURFACES (depth < 5), after the
        // safety stop at 10-21 ft. The old check (depth < 25) rolled the die
        // BEFORE the stop was even possible, so the +0.15 armed-but-not-done
        // penalty always applied and the -0.15 stop credit was dead code.
        if (!game.dcsRolled && game.maxDepth > 25 && depth < 5) {
          game.dcsRolled = true;
          let bendRisk = 0;
          if (game.ndlViolated) bendRisk += 0.35;
          if (game.nitrogenLoad > 1.15) bendRisk += 0.20;
          if (game.fastAscentViolations > 1.5) bendRisk += 0.20;
          if (game.safetyStopArmed && !game.safetyStopDone) bendRisk += 0.15;
          if (game.residualNitrogenLoad > 0.4) bendRisk += 0.10;
          if (game.safetyStopDone) bendRisk -= 0.15;
          if (bendRisk > 0 && Math.random() < bendRisk) {
            game.dcsHit = true;
            audio.playPerdixAlert(true);
          }
        }
        if (game.dcsHit) {
          game.dcsSeverity = Math.min(1, game.dcsSeverity + dt * (depth < 30 ? 0.022 : 0.004));
        }

        game.impairment = Math.max(cnsImpairment(game.o2Toxicity), game.dcsSeverity);
        if (game.impairment >= 1.0) {
          hudEls.blackout.style.background = 'radial-gradient(circle at center, #000 100%)';
          hudEls.blackout.style.opacity = '1';
          endDive(game.dcsSeverity >= 1 ? 'DCS_UNCONSCIOUS' : 'NARCOSIS_BLACKOUT', false);
          return;
        }
        if (game.impairment > 0.01) {
          const pulse = 0.5 + 0.5 * Math.sin(game.realTimeSec * 2.4);
          const innerPct = Math.max(0, 46 * (1 - game.impairment) - pulse * 3 * game.impairment);
          hudEls.blackout.style.background =
            `radial-gradient(circle at center, rgba(0,0,0,0) ${innerPct}%, ` +
            `rgba(0,0,0,0.96) ${innerPct + 2.5}%, rgba(0,0,0,0.995) ${innerPct + 5}%)`;
          hudEls.blackout.style.opacity =
            Math.max(game.co2Blackout, game.impairment * 1.2).toFixed(2);
        } else {
          hudEls.blackout.style.background = '';
          hudEls.blackout.style.opacity = Math.min(0.95, game.co2Blackout).toFixed(2);
        }

        game.depthHistory.push({ t: game.diveTimeSec, d: depth });
        while (game.depthHistory.length > 2 && game.diveTimeSec - game.depthHistory[0].t > 7.5) {
          game.depthHistory.shift();
        }
        if (game.depthHistory.length >= 2) {
          const oldest = game.depthHistory[0];
          const spanMin = Math.max(0.03, (game.diveTimeSec - oldest.t) / 60.0);
          const rawFpm = (oldest.d - depth) / spanMin;
          game.ascentRateFpm += (rawFpm - game.ascentRateFpm) * Math.min(1, dt * 3.0);
        }
        // Each fast-ascent second is weighted by how far the 40 ft/min limit
        // was exceeded: a brief 55-65 ft/min blip barely registers, while a
        // sustained rocket ascent adds up quickly. The old flat +1.0/s made a
        // couple of momentary blips count the same as blasting to the surface.
        const fastAscent = game.ascentRateFpm > 40 && depth > 12; // HUD alarm also reads this
        if (fastAscent) {
          const excess = Math.min(2.5, (game.ascentRateFpm - 40) / 40);
          game.fastAscentViolations += dt * excess;
        }

        if (game.safetyStopArmed && !game.safetyStopDone) {
          if (depth >= 10.5 && depth <= 21.5) {
            const onO2 = game.breathingO2;
            game.safetyStopActive = true;
            game.safetyStopRemaining = Math.max(0, game.safetyStopRemaining - dt * 7.2 * (onO2 ? 2.5 : 1));
            if (game.safetyStopRemaining <= 0) {
              game.safetyStopDone = true;
              game.safetyStopActive = false;
              audio.playSafetyStopComplete();
              showToast('SAFETY STOP COMPLETE — BOARD AT STERN LADDER!', 'emerald');
            }
          } else {
            game.safetyStopActive = false;
          }
        }

        const bobMoving = (isMoving || dpvMode === 1 || game.holdingLine) ? 1 : 0;
        player.bobAmt += (bobMoving - player.bobAmt) * Math.min(1, dt * 3.5);
        // Underwater finning is a slow, gentle glide: small amplitude, sub-1 Hz.
        // (Was 1.6-3.4 Hz at up to 0.1 ft — read like running.)
        const swayAmp = (0.014 + (game.exertion / 100) * 0.03) * player.bobAmt;
        const swayFreq = 0.5 + (game.exertion / 100) * 0.45;
        player.camY += (player.pos.y - player.camY) * Math.min(1, dt * 14);
        camera.position.set(
          player.pos.x,
          player.camY + Math.sin(game.realTimeSec * swayFreq) * swayAmp,
          player.pos.z
        );
        camera.rotation.order = 'YXZ';
        camera.rotation.y = player.yaw + Math.sin(game.realTimeSec * 0.7) * 0.05 * narcosis;
        camera.rotation.x = player.pitch + Math.sin(game.realTimeSec * 1.3) * 0.02 * narcosis;
// A diver in trim has essentially ZERO roll — turning the head or body
        // never banks the view. Only severe narcosis (past 0.5) adds a faint,
        // slow head tilt, capped at ~0.6° so the horizon stays flat.
        const narcRoll = narcosis > 0.5 ? (narcosis - 0.5) * 0.02 : 0;
        camera.rotation.z = Math.sin(game.realTimeSec * 0.9) * narcRoll;

        const targetFov = (IS_TOUCH_DEVICE ? 60 : 72) + (dpvMode === 1 ? 7 : 0);
        if (Math.abs(camera.fov - targetFov) > 0.03) {
          camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 3.0);
          camera.updateProjectionMatrix();
        }

        const depthFraction = Math.max(0, Math.min(1, depth / Math.max(40, game.bottomDepth)));
        const currentVisFt = game.visProfile.topVisFt + (game.visProfile.bottomVisFt - game.visProfile.topVisFt) * depthFraction;
        tmpColorTop.setHex(game.visProfile.topTint);
        tmpColorBot.setHex(game.visProfile.bottomTint);
        liveFogColor.lerpColors(tmpColorTop, tmpColorBot, depthFraction);

        let effectiveVisFt = currentVisFt;
        const win = game.visWin;
        if (game.visProfile.bottomVisFt < 30) {
          win.t += dt;
          if (win.phase === 'murk' && win.t >= win.dur) {
            win.phase = 'lift'; win.t = 0; win.dur = 5 + Math.random() * 4;
            win.peakFt = Math.min(58, Math.max(26, game.visProfile.bottomVisFt * 3.4, game.visProfile.topVisFt * 0.6));
            if (depthFraction > 0.35) showToast('Water lifting — silt settling out below!', 'cyan');
          } else if (win.phase === 'lift' && win.t >= win.dur) {
            win.phase = 'window'; win.t = 0; win.dur = 14 + Math.random() * 16;
          } else if (win.phase === 'window' && win.t >= win.dur) {
            win.phase = 'close'; win.t = 0; win.dur = 6 + Math.random() * 4;
            if (depthFraction > 0.35) showToast('Surge picking up — window closing, work the ledge now!', 'amber');
          } else if (win.phase === 'close' && win.t >= win.dur) {
            win.phase = 'murk'; win.t = 0; win.dur = 45 + Math.random() * 60;
          }
          if (win.phase === 'lift') win.boost = Math.min(1, win.t / win.dur);
          else if (win.phase === 'window') win.boost = 1;
          else if (win.phase === 'close') win.boost = Math.max(0, 1 - win.t / win.dur);
          else win.boost = 0;
          effectiveVisFt = currentVisFt + (win.peakFt - currentVisFt) * win.boost;
          liveFogColor.lerp(tmpColorTop, win.boost * 0.6);
        }

        /* Spectral absorption: seawater eats red by ~55 ft, green by ~130 ft */
        const redF = Math.max(0, 1 - depth / 55);
        const grnF = Math.max(0.12, 1 - depth / 130);
        liveFogColor.r *= 0.18 + 0.82 * redF;
        liveFogColor.g *= 0.55 + 0.45 * grnF;
        scene.background.copy(liveFogColor);
        scene.fog.color.copy(liveFogColor);
        scene.fog.density = Math.min(0.42, 2.35 / Math.max(4.5, effectiveVisFt));
        canBtnBlinkT = Math.max(0, canBtnBlinkT - dt);
        canBtnMat.emissiveIntensity = canBtnBlinkT > 0
          ? (Math.sin(game.realTimeSec * 44) > 0 ? 2.6 : 0.12)
          : 0.06;

        if (game.lightMode === LIGHT_MODE_STROBE_IDX) {
          const flashOn = (game.realTimeSec * 10) % 2 < 1;
          diveLight.visible = flashOn;
          diveLight.intensity = LIGHT_MODES[LIGHT_MODE_STROBE_IDX].intensity;
          canLensMat.emissiveIntensity = flashOn ? 2.2 : 0.02;
        } else if (game.lightMode === LIGHT_MODE_OFF_IDX) {
          diveLight.visible = false;
          canLensMat.emissiveIntensity = 0.02;
        } else {
          diveLight.visible = true;
          diveLight.intensity = LIGHT_MODES[game.lightMode].intensity;
          canLensMat.emissiveIntensity = 0.5 + (LIGHT_MODES[game.lightMode].intensity / 4.6) * 1.3;
        }
        sunLight.intensity = Math.max(0.08, (effectiveVisFt / 75) * (1.25 - depthFraction * 0.85));
        hemiLight.intensity = Math.max(0.16, (effectiveVisFt / 75) * (0.95 - depthFraction * 0.6));
        /* Absorption-tinted light channels — the dive light alone restores
           true color at depth, like a real canister light */
        sunLight.color.setRGB(0.81 * (0.07 + 0.93 * redF), 0.98 * (0.32 + 0.68 * grnF), 0.99);
        hemiLight.color.setRGB(0.49 * (0.07 + 0.93 * redF), 0.83 * (0.32 + 0.68 * grnF), 0.99);

        if (marineSnow && marineSnow.geometry && marineSnow.geometry.attributes && marineSnow.geometry.attributes.position) {
          const arr = marineSnow.geometry.attributes.position.array;
          const vx = game.currentVec.x * (effectiveCurrentKnots * 2.6 + 0.3) * dt;
          const vz = game.currentVec.z * (effectiveCurrentKnots * 2.6 + 0.3) * dt;
          const dpx = snowPrevPos ? player.pos.x - snowPrevPos.x : 0;
          const dpy = snowPrevPos ? player.pos.y - snowPrevPos.y : 0;
          const dpz = snowPrevPos ? player.pos.z - snowPrevPos.z : 0;
          snowPrevPos = { x: player.pos.x, y: player.pos.y, z: player.pos.z };
          for (let i = 0; i < arr.length; i += 3) {
            arr[i] += vx - dpx; arr[i + 1] -= 0.16 * dt + dpy; arr[i + 2] += vz - dpz;
            if (arr[i] - player.pos.x > 42) arr[i] -= 84;
            if (arr[i] - player.pos.x < -42) arr[i] += 84;
            if (arr[i + 1] - player.pos.y > 32) arr[i + 1] -= 64;
            if (arr[i + 1] - player.pos.y < -32) arr[i + 1] += 64;
            if (arr[i + 2] - player.pos.z > 42) arr[i + 2] -= 84;
            if (arr[i + 2] - player.pos.z < -42) arr[i + 2] += 84;
          }
          marineSnow.geometry.attributes.position.needsUpdate = true;
        }

        godRays.forEach((ray) => {
          ray.rotation.y += ray.userData.spin * dt;
          const ph = ray.userData.phase;
          ray.rotation.z = ray.userData.baseTiltZ + Math.sin(game.realTimeSec * 0.32 + ph) * 0.07;
          ray.rotation.x = ray.userData.baseTiltX + Math.cos(game.realTimeSec * 0.26 + ph * 1.7) * 0.055;
          const rayVis = Math.max(0, (effectiveVisFt / 85)) * (1.0 - depthFraction);
          const shimmer = 0.55 + 0.45 * Math.sin(game.realTimeSec * 0.55 + ph * 2.3);
          ray.material.opacity = (0.014 + rayVis * 0.05) * shimmer;
        });

        const lightFactor = game.lightMode === LIGHT_MODE_OFF_IDX ? 0.0 : LIGHT_MODES[game.lightMode].intensity / 4.6;
        teethObjects.forEach((t) => {
          if (t.userData.collected || !t.userData.bladeMat) return;
          if (t.userData.decoyShard && t.userData.decoyShard.visible) return;
          const d = t.position.distanceTo(player.pos);
          const glint = d < 32
            ? 0.22 + 0.16 * Math.sin(game.realTimeSec * 3.1 + t.userData.id * 1.7)
            : 0.24;
          t.userData.bladeMat.emissiveIntensity = glint * (0.12 + 0.88 * lightFactor);
        });

        const bendBase = (effectiveCurrentKnots / 3.0) * 0.62;
        kelpMeshes.forEach((k) => {
          const sway = Math.sin(game.realTimeSec * (1.4 + effectiveCurrentKnots) + k.userData.phase) * 0.15;
          k.rotation.x = game.currentVec.z * (bendBase + sway);
          k.rotation.z = -game.currentVec.x * (bendBase + sway);
        });

        sharks.forEach((sh) => {
          if (sh.userData.encounter) { updateGreatWhite(sh, dt, depth); return; }
          const kick = SwimCore.orbitCruise(sh, dt, { sineAmp: 0.9, floorClear: 1.6, orbitClear: 1.4, bodyR: 1.2, repelR: 9, faceRate: 4.0, maxRoll: 0.06, beat: 1.5 });
          // Tail beat frequency and sweep both scale with the kick-glide surge.
          const beatT = game.realTimeSec * (1.6 + kick * 1.6) + sh.userData.angle;
          const swayK = Math.min(1, dt * 4);
          sh.rotateY(Math.sin(beatT) * -0.045 * swayK);
          if (sh.userData.tailPivot) {
            sh.userData.tailPivot.rotation.y = Math.sin(beatT - 0.9) * (0.16 + kick * 0.16);
            sh.userData.tailPivot.rotation.z = Math.sin(beatT) * 0.05;
          }
          if (sh.userData.pectPivots) {
            sh.userData.pectPivots.forEach((pp, pi) => {
              pp.rotation.x = Math.sin(beatT + pi * Math.PI) * 0.05;
            });
          }
        });

        reefResidents.forEach(fish => updateReefResident(fish, dt));

        barracudas.forEach((bc) => {
          const kick = SwimCore.orbitCruise(bc, dt, { sineAmp: 0.35, floorClear: 1.4, orbitClear: 0.7, bodyR: 0.45, repelR: 7, faceRate: 6.0, maxRoll: 0.04, beat: 2.2 });
          if (bc.userData.tailPivot) {
            bc.userData.tailPivot.rotation.y = Math.sin(game.realTimeSec * (5.5 + kick * 4.5) + bc.userData.angle) * 0.25;
          }
        });

        const clampHidingFishToSolids = (hf) => {
          // Keep small ledge-dwellers out of the seabed and out of solid rock:
          // horizontal push from rock colliders, then hard floor/ceiling clamps.
          resolveWildlifeCollision(hf.m, 0.24, true);
          const fyNow = getRenderedFloorY(hf.m.position.x, hf.m.position.z);
          hf.m.position.y = Math.max(hf.m.position.y, fyNow + 0.28);
          if (hf.ceilY !== undefined && hf.m.position.y > hf.ceilY - 0.3) {
            hf.m.position.y = hf.ceilY - 0.3;
          }
        };
        hidingFish.forEach((hf) => {
          if (hf.fleeT > 0) {
            // Darted out: fast straight-line escape, tail flicking, then settles at a new spot
            hf.fleeT -= dt;
            hf.m.position.addScaledVector(hf.fleeVec, dt * 4.5);
            hf.m.rotation.y = Math.atan2(hf.fleeVec.x, hf.fleeVec.z);
            hf.m.rotation.z = Math.sin(game.realTimeSec * 18) * 0.22;
            resolveWildlifeCollision(hf.m, 0.24);
            clampHidingFishToSolids(hf);
            if (hf.fleeT <= 0) {
              hf.home.copy(hf.m.position);
              hf.ceilY = undefined;   // new spot is open water — no ceiling to respect
              hf.m.rotation.z = 0;
            }
          } else {
            // Hovering in the shade under the slab
            const t = game.realTimeSec;
            hf.m.position.x = hf.home.x + Math.sin(t * 0.8 + hf.phase) * 0.16;
            hf.m.position.y = hf.home.y + Math.sin(t * 1.1 + hf.phase) * 0.10;
            hf.m.position.z = hf.home.z + Math.cos(t * 0.9 + hf.phase) * 0.16;
            clampHidingFishToSolids(hf);
            hf.m.rotation.z = Math.sin(t * 8 + hf.phase) * 0.06;
            const d = hf.m.position.distanceTo(player.pos);
            if (d < 4.5) {
              hf.fleeT = 1.8;
              const away = new THREE.Vector3(hf.m.position.x - player.pos.x, 0, hf.m.position.z - player.pos.z);
              hf.fleeVec = away.lengthSq() > 0.0001 ? away.normalize() : new THREE.Vector3(1, 0, 0);
            }
          }
        });

        lobsters.forEach((lob, idx) => updateLobster(lob, idx, dt));

        seaTurtles.forEach((st) => {
          if (!st.userData.flipL || !st.userData.flipR) return;
          st.userData.angle += st.userData.speed * dt;
          const tx = st.userData.centerX + Math.cos(st.userData.angle) * st.userData.radius;
          const tz = st.userData.centerZ + Math.sin(st.userData.angle) * st.userData.radius;
          const ty = easedY(st.userData, st.userData.y + Math.sin(st.userData.angle * 2) * 1.6, dt);
          const lookAhead = st.userData.angle + Math.sign(st.userData.speed || 1) * 0.08;
          const lx = st.userData.centerX + Math.cos(lookAhead) * st.userData.radius;
          const lz = st.userData.centerZ + Math.sin(lookAhead) * st.userData.radius;
          const ly = Math.max(ty, st.userData.y + Math.sin(lookAhead * 2) * 1.6);
          const stPrevX = st.position.x, stPrevY = st.position.y, stPrevZ = st.position.z;
          st.position.set(tx, ty, tz);
          resolveWildlifeCollision(st, 0.9, undefined, Math.min(1, dt * 6));
          faceAlongMotion(st, stPrevX, stPrevY, stPrevZ, dt, 3.0);
          const flap = Math.sin(game.realTimeSec * 2.6) * 0.38;
          st.userData.flipL.rotation.z = flap;
          st.userData.flipR.rotation.z = -flap;
        });

        eagleRays.forEach((er) => {
          const ud = er.userData;
          const erPrevX = er.position.x, erPrevY = er.position.y, erPrevZ = er.position.z;
          const dDiver = Math.hypot(er.position.x - player.pos.x, er.position.z - player.pos.z);

          if (ud.state === 'rest') {
            // Flat on the sand, lazily shifting heading a few degrees.
            er.position.y = getRenderedFloorY(er.position.x, er.position.z) + 0.16;
            ud.heading += Math.sin(game.realTimeSec * 0.18 + ud.seed) * dt * 0.06;
            er.rotation.y = ud.heading;
            // Settle fully level: leftover pitch/roll from a descent would
            // otherwise leave a landed ray lying on its back.
            er.rotation.x *= 1 - Math.min(1, dt * 4);
            er.rotation.z *= 1 - Math.min(1, dt * 4);
            ud.nextCruise -= dt;
            if (ud.nextCruise <= 0) {
              // Occasional glide: lift off and circle the site for a while.
              ud.state = 'cruise';
              ud.cruiseT = 22 + Math.random() * 26;
              ud.cruiseAng = Math.random() * Math.PI * 2;
              ud.cruiseDir = Math.random() < 0.5 ? 1 : -1;
              ud.cruiseR = 10 + Math.random() * 9;
              ud.cruiseCx = er.position.x + Math.cos(ud.heading) * (ud.cruiseR * 0.8);
              ud.cruiseCz = er.position.z + Math.sin(ud.heading) * (ud.cruiseR * 0.8);
              ud.cruiseBaseY = er.position.y + 2.5 + Math.random() * 4.5;
            } else if (dDiver < 6.5) {
              // Startled off the bottom: a small sand cloud, then a graceful
              // powered glide away that relaxes into a cruise-out.
              ud.state = 'flee';
              ud.fleeT = 8 + Math.random() * 4;
              const away = new THREE.Vector3(er.position.x - player.pos.x, 0, er.position.z - player.pos.z);
              ud.fleeVec = away.lengthSq() > 0.0001 ? away.normalize() : new THREE.Vector3(1, 0, 0);
              spawnSandSiltPlume(new THREE.Vector3(er.position.x, er.position.y - 0.1, er.position.z), 1.6, dt);
            }
          } else if (ud.state === 'cruise') {
            ud.cruiseT -= dt;
            ud.cruiseAng += dt * 0.08 * ud.cruiseDir; // ~0.8-1.5 ft/s on a 10-19 ft circle: a slow, bird-like glide
            er.position.set(
              ud.cruiseCx + Math.cos(ud.cruiseAng) * ud.cruiseR,
              ud.cruiseBaseY + Math.sin(ud.cruiseAng * 2.5) * 1.3,
              ud.cruiseCz + Math.sin(ud.cruiseAng) * ud.cruiseR
            );
            if (ud.cruiseT <= 0) {
              ud.state = 'descend';
              ud.landX = er.position.x + Math.cos(ud.cruiseAng + ud.cruiseDir * 1.57) * (6 + Math.random() * 8);
              ud.landZ = er.position.z + Math.sin(ud.cruiseAng + ud.cruiseDir * 1.57) * (6 + Math.random() * 8);
            }
          } else if (ud.state === 'flee') {
            ud.fleeT -= dt;
            const fSpd = ud.fleeT > 5.5 ? 2.6 : 1.4;   // short burst, then a relaxed glide away
            er.position.x += ud.fleeVec.x * fSpd * dt;
            er.position.z += ud.fleeVec.z * fSpd * dt;
            er.position.y += (getRenderedFloorY(er.position.x, er.position.z) + 2.2 - er.position.y) * Math.min(1, dt * 1.6);
            if (ud.fleeT <= 0) {
              ud.state = 'descend';
              ud.landX = er.position.x + ud.fleeVec.x * 9;
              ud.landZ = er.position.z + ud.fleeVec.z * 9;
            }
          } else if (ud.state === 'descend') {
            const toX = ud.landX - er.position.x;
            const toZ = ud.landZ - er.position.z;
            const distL = Math.hypot(toX, toZ);
            if (distL < 1.2) {
              ud.state = 'rest';
              ud.heading = Math.random() * Math.PI * 2;
              ud.nextCruise = 45 + Math.random() * 75;
              // Touch down LEVEL so no residual pitch or roll can freeze a
              // landed ray onto its back (main's faceAlongMotion pitch clamp
              // already prevents the mid-descent flip).
              er.rotation.set(0, ud.heading, 0);
              if (!ud.isModel && ud.wingGeo && ud.wingGeo.attributes) {
                const wFlat = ud.wingGeo.attributes.position;   // sit flat again
                for (let i = 0; i < wFlat.count; i++) wFlat.setY(i, 0);
                wFlat.needsUpdate = true;
              }
            } else {
              const step = Math.min(distL, dt * 2.5);
              er.position.x += (toX / distL) * step;
              er.position.z += (toZ / distL) * step;
              er.position.y += (getRenderedFloorY(er.position.x, er.position.z) + 0.16 - er.position.y) * Math.min(1, dt * 1.5);
            }
          }

          if (ud.state !== 'rest') {
            resolveWildlifeCollision(er, 1.3, undefined, Math.min(1, dt * 6));
            const erRepel = diverRepel(er.position.x, er.position.z, er.position.y, 8);
            if (erRepel) {
              er.position.x += erRepel.x; er.position.z += erRepel.z;
              if (ud.state === 'cruise') { ud.cruiseCx += erRepel.x; ud.cruiseCz += erRepel.z; }
            }
            faceAlongMotion(er, erPrevX, erPrevY, erPrevZ, dt);
            if (ud.isModel) {
              // GLB ray: single static mesh, so no per-vertex wing flap.
              // The old slow-bank oscillation wrote rotation.z (a world-frame
              // Euler component) on a quaternion-driven object, the same
              // corruption that put sharks on their side. Rays stay upright.
            } else if (ud.wingGeo && ud.wingGeo.attributes) {
              const wPos = ud.wingGeo.attributes.position;
              for (let i = 0; i < wPos.count; i++) {
                const wx = wPos.getX(i);
                wPos.setY(i, Math.sin(game.realTimeSec * 3.4 - Math.abs(wx) * 0.85) * (Math.abs(wx) * 0.24));
              }
              wPos.needsUpdate = true;
            }
          }
        });

        flounders.forEach((fl, fi) => {
          const d = fl.position.distanceTo(player.pos);
          if (fl.userData.fleeT <= 0 && d < 3.4) {
            fl.userData.fleeT = 1.7;
            const away = new THREE.Vector3(fl.position.x - player.pos.x, 0, fl.position.z - player.pos.z);
            fl.userData.fleeVec = away.lengthSq() > 0.0001 ? away.normalize() : new THREE.Vector3(1, 0, 0);
            fl.rotation.y = Math.atan2(fl.userData.fleeVec.x, fl.userData.fleeVec.z);
          }
          if (fl.userData.fleeT > 0) {
            fl.userData.fleeT -= dt;
            fl.position.addScaledVector(fl.userData.fleeVec, dt * 3.1);
            fl.position.y = getRenderedFloorY(fl.position.x, fl.position.z) + 0.16 + Math.max(0, Math.sin(fl.userData.fleeT * 6)) * 0.05;
            resolveWildlifeCollision(fl, 0.3);
            if (fl.userData.tailFin) fl.userData.tailFin.rotation.y = Math.sin(game.realTimeSec * 15) * 0.35;
          } else {
            if (fl.userData.pect) fl.userData.pect.rotation.y = Math.sin(game.realTimeSec * 3 + fi) * 0.12;
            if (fl.userData.tailFin) fl.userData.tailFin.rotation.y = 0;
            if (fl.userData.finSegs) {
              fl.userData.finSegs.forEach((s, si) => {
                const side = s.position.x > 0 ? 1 : -1;
                const wave = Math.sin(game.realTimeSec * 5 - si * 0.55 + (side > 0 ? 0 : Math.PI));
                s.position.y = 0.012 + Math.max(0, wave) * 0.03;
                s.rotation.z = side * 0.25 + wave * 0.15;
              });
            }
          }
        });

        for (let swIdx = 0; swIdx < swimShaderRefs.length; swIdx++) {
          swimShaderRefs[swIdx].uniforms.uSwimT.value = game.realTimeSec;
        }

        fishSchools.forEach((sc) => {
          const scKick = SwimCore.kickGlide(game.realTimeSec, sc.angle, 1.9);
          sc.angle += sc.speed * scKick * dt;
          const sx = sc.center.x + Math.cos(sc.angle) * sc.radius;
          const sz = sc.center.z + Math.sin(sc.angle) * sc.radius;
          let rawY = sc.center.y + Math.sin(sc.angle * 2) * 1.2;
          const floorY = getRenderedFloorY(sx, sz);
          if (rawY < floorY + 2.6) rawY = floorY + 2.6;
          const sy = easedY(sc, rawY, dt);
          const lookAhead = sc.angle + Math.sign(sc.speed || 1) * 0.08;
          const lx = sc.center.x + Math.cos(lookAhead) * sc.radius;
          const lz = sc.center.z + Math.sin(lookAhead) * sc.radius;
          const ly = Math.max(sy, sc.center.y + Math.sin(lookAhead * 2) * 1.2);
          const scPrevX = sc.group.position.x, scPrevY = sc.group.position.y, scPrevZ = sc.group.position.z;
          let scTargetX = sx, scTargetZ = sz;
          const scOrbit = { centerX: sc.center.x, centerZ: sc.center.z, radius: sc.radius };
          keepOrbitOutsideColliders(scOrbit, 2.2);
          const scRepel = diverRepel(scOrbit.centerX, scOrbit.centerZ, sy, 8);
          if (scRepel) {
            scOrbit.centerX += scRepel.x; scOrbit.centerZ += scRepel.z;
            scTargetX += scRepel.x; scTargetZ += scRepel.z;
          }
          sc.center.x = scOrbit.centerX; sc.center.z = scOrbit.centerZ;
          // Smooth pursuit of the orbit point: schools glide toward their
          // target instead of snapping, so diver spook-outs and orbit shifts
          // read as fish swimming, not teleporting.
          const scGlide = Math.min(1, dt * 3.0);
          sc.group.position.x += (scTargetX - sc.group.position.x) * scGlide;
          sc.group.position.z += (scTargetZ - sc.group.position.z) * scGlide;
          sc.group.position.y = sy;
          resolveWildlifeCollision(sc.group, 1.4, undefined, Math.min(1, dt * 6));
          faceAlongMotion(sc.group, scPrevX, scPrevY, scPrevZ, dt);
          SwimCore.bank(sc.group, (sc.speed || 0.2) * scKick, 0.05, dt);
          sc.members.forEach((m) => {
            const off = m.userData.offset;
            if (off) {
              const t = game.realTimeSec;
              m.position.x = off.x + Math.sin(t * 0.9 + m.userData.phase * 1.7) * 0.55;
              m.position.y = off.y + Math.sin(t * 1.3 + m.userData.phase * 2.3) * 0.34;
              m.position.z = off.z + Math.cos(t * 0.8 + m.userData.phase * 1.1) * 0.55;
            }
            keepSchoolMemberClear(m, sc.group.position.x, sc.group.position.y, sc.group.position.z, 0.45, sc.group);
            if (m.userData.tail) m.userData.tail.rotation.y = Math.sin(game.realTimeSec * 12 + m.userData.phase) * (0.22 + scKick * 0.18);
          });
        });

        baitSchools.forEach((bs) => {
          const bsKick = SwimCore.kickGlide(game.realTimeSec, bs.angle, 2.3);
          bs.angle += bs.speed * bsKick * dt;
          const bx = bs.center.x + Math.cos(bs.angle) * bs.radius;
          const bz = bs.center.z + Math.sin(bs.angle) * bs.radius;
          let rawY = bs.center.y + Math.sin(bs.angle * 2) * 1.7;
          const floorY = getRenderedFloorY(bx, bz);
          if (rawY < floorY + 5.2) rawY = floorY + 5.2;
          const by = easedY(bs, rawY, dt);
          const lookAhead = bs.angle + Math.sign(bs.speed || 1) * 0.08;
          const lx = bs.center.x + Math.cos(lookAhead) * bs.radius;
          const lz = bs.center.z + Math.sin(lookAhead) * bs.radius;
          const ly = Math.max(by, bs.center.y + Math.sin(lookAhead * 2) * 1.7);
          const bsPrevX = bs.group.position.x, bsPrevY = bs.group.position.y, bsPrevZ = bs.group.position.z;
          let bsTargetX = bx, bsTargetZ = bz;
          const bsOrbit = { centerX: bs.center.x, centerZ: bs.center.z, radius: bs.radius };
          keepOrbitOutsideColliders(bsOrbit, 2.4);
          const bsRepel = diverRepel(bsOrbit.centerX, bsOrbit.centerZ, by, 8);
          if (bsRepel) {
            bsOrbit.centerX += bsRepel.x; bsOrbit.centerZ += bsRepel.z;
            bsTargetX += bsRepel.x; bsTargetZ += bsRepel.z;
          }
          bs.center.x = bsOrbit.centerX; bs.center.z = bsOrbit.centerZ;
          // Same glide as the bigger schools: baitfish sweep away from the
          // diver in smooth arcs rather than blinking sideways.
          const bsGlide = Math.min(1, dt * 3.4);
          bs.group.position.x += (bsTargetX - bs.group.position.x) * bsGlide;
          bs.group.position.z += (bsTargetZ - bs.group.position.z) * bsGlide;
          bs.group.position.y = by;
          resolveWildlifeCollision(bs.group, 1.6, undefined, Math.min(1, dt * 6));
          faceAlongMotion(bs.group, bsPrevX, bsPrevY, bsPrevZ, dt);
          SwimCore.bank(bs.group, (bs.speed || 0.2) * bsKick, 0.04, dt);
          bs.members.forEach((m) => {
            const off = m.userData.offset;
            if (off) {
              const t = game.realTimeSec;
              m.position.x = off.x + Math.sin(t * 1.1 + m.userData.phase * 1.3) * 0.42;
              m.position.y = off.y + Math.sin(t * 1.6 + m.userData.phase * 2.1) * 0.3;
              m.position.z = off.z + Math.cos(t * 1.0 + m.userData.phase * 0.9) * 0.42;
            }
            keepSchoolMemberClear(m, bx, by, bz, 0.4, bs.group);
            m.rotation.z = Math.sin(game.realTimeSec * 14 + m.userData.phase) * (0.12 + bsKick * 0.1);
          });
        });

        for (let vi = blowVisitors.length - 1; vi >= 0; vi--) {
          const v = blowVisitors[vi];
          const t = game.realTimeSec;
          let done = false;
          const bvx = v.m.position.x, bvy = v.m.position.y, bvz = v.m.position.z;

          if (v.phase === 'arrive') {
            const dir = v.hover.clone().sub(v.m.position);
            const dist = dir.length();
            if (dist < 0.35 || t > v.arriveBy) {
              v.phase = 'hover';
              v.giveUpAt = t + 25; // eventually lose interest even if the diver keeps blowing
            } else {
              dir.normalize();
              v.m.position.addScaledVector(dir, Math.min(dist, dt * 2.4));
              v.m.lookAt(v.hover.x, v.hover.y, v.hover.z);
            }
          } else if (v.phase === 'hover') {
            const toPlume = v.plume.clone().sub(v.hover).setY(0).normalize();
            const surge = 0.10 + Math.sin(t * 2.4 + v.bobPhase) * 0.12;       // fin forward, gentle drift
            const sway = Math.sin(t * 1.3 + v.bobPhase * 2.0) * 0.09;        // lateral fin correction
            const bob = Math.sin(t * 2.8 + v.bobPhase) * 0.07;               // pectoral scull
            const side = new THREE.Vector3(-toPlume.z, 0, toPlume.x);
            v.m.position.set(
              v.hover.x + toPlume.x * surge + side.x * sway,
              v.hover.y + bob,
              v.hover.z + toPlume.z * surge + side.z * sway
            );
            const cloudGone = t - (game.lastBlowT || 0) > 2.5;
            if (cloudGone || t > v.giveUpAt) {
              v.phase = 'leave';
              const awayAng = Math.atan2(v.m.position.x - v.plume.x, v.m.position.z - v.plume.z) + (Math.random() - 0.5) * 1.2;
              v.leaveDir = new THREE.Vector3(Math.sin(awayAng), 0, Math.cos(awayAng));
              v.leaveUntil = t + 2.6 + Math.random() * 1.4;
            }
          } else {
            v.m.position.addScaledVector(v.leaveDir, dt * 2.6);
            // Face where the fish is actually going: leaving visitors used to
            // drift away tail-first while still staring at the plume.
            v.m.lookAt(v.m.position.x + v.leaveDir.x, v.m.position.y, v.m.position.z + v.leaveDir.z);
            if (t > v.leaveUntil) done = true;
          }

          const fy = getRenderedFloorY(v.m.position.x, v.m.position.z);
          if (v.m.position.y < fy + 0.55) v.m.position.y = fy + 0.55;
          resolveWildlifeCollision(v.m, 0.45);
          faceAlongMotion(v.m, bvx, bvy, bvz, dt, 6.0);
          if (v.m.userData.tail) v.m.userData.tail.rotation.y = Math.sin(game.realTimeSec * 12 + v.bobPhase) * (v.phase === 'hover' ? 0.3 : 0.4);

          if (done || !v.school.group.parent) {
            v.school.group.attach(v.m);
            v.m.userData.offset = v.m.position.clone();
            v.school.members.push(v.m);
            blowVisitors.splice(vi, 1);
            continue;
          }
        }

        for (let i = bubbleParticles.length - 1; i >= 0; i--) {
          const b = bubbleParticles[i];
          b.userData.life -= dt;
          b.position.y += b.userData.riseSpeed * dt;
          b.position.x += effectiveCurrentKnots * game.currentVec.x * 0.8 * dt;
          b.position.z += effectiveCurrentKnots * game.currentVec.z * 0.8 * dt;
          if (b.userData.life <= 0 || b.position.y >= 0) {
            worldGroup.remove(b);
            bubbleParticles.splice(i, 1);
          }
        }

        for (let i = siltParticles.length - 1; i >= 0; i--) {
          const s = siltParticles[i];
          s.userData.life -= dt;
          s.position.addScaledVector(s.userData.vel, dt);
          // Suspend and drift: as the puff ages it stops rising and follows the current
          const siltAge = 1 - Math.max(0, Math.min(1, s.userData.life / 1.2));
          s.userData.vel.y *= (1 - Math.min(1, dt * (0.4 + siltAge * 1.6)));
          const drift = (game.currentKnots || 0) * 1.7 * siltAge;
          s.position.x += game.currentVec.x * drift * dt;
          s.position.z += game.currentVec.z * drift * dt;
          s.scale.addScalar(dt * 1.0);
          if (s.userData.life <= 0) {
            releaseSandSilt(s);
            siltParticles.splice(i, 1);
          }
        }

        for (let i = sparkleParticles.length - 1; i >= 0; i--) {
          const sp = sparkleParticles[i];
          sp.userData.life -= dt;
          sp.position.addScaledVector(sp.userData.vel, dt);
          sp.userData.vel.y -= dt * 0.6;
          sp.userData.vel.multiplyScalar(Math.max(0, 1 - dt * 1.2));
          sp.rotation.z += sp.userData.spin * dt;
          sp.quaternion.copy(camera.quaternion);
          sp.rotateZ(sp.userData.spin * game.realTimeSec);
          sp.material.opacity = Math.max(0, sp.userData.life * 0.9);
          if (sp.userData.life <= 0) {
            worldGroup.remove(sp);
            sparkleParticles.splice(i, 1);
          }
        }

        if (safetyBuoyMesh) safetyBuoyMesh.rotation.y += dt * 1.1;

        if (toothBeaconsOn) {
          // Beacons bob and pulse; collected finds drop their marker immediately.
          for (let bi = toothBeacons.length - 1; bi >= 0; bi--) {
            const b = toothBeacons[bi];
            if (b.tooth.userData.collected) {
              if (b.root.parent) b.root.parent.remove(b.root);
              toothBeacons.splice(bi, 1);
              continue;
            }
            b.root.position.copy(b.tooth.position).add(new THREE.Vector3(0, 0.9 + Math.sin(game.realTimeSec * 2 + b.phase) * 0.18, 0));
            const pulse = 0.85 + Math.sin(game.realTimeSec * 4 + b.phase) * 0.15;
            b.root.scale.setScalar(pulse);
          }
        }

        raycaster.setFromCamera({ x: 0, y: 0 }, camera);
        let foundTooth = null;
        let bestDist = 4.5;   // generous arm's reach — easy pickup

        for (const t of teethObjects) {
          if (t.userData.collected) continue;
          if (t.userData.decoyShard && t.userData.decoyShard.visible) continue;
          const d = player.pos.distanceTo(t.position);
          if (d < bestDist) {
            const toTooth = t.position.clone().sub(camera.position).normalize();
            if (toTooth.dot(forward) > 0.93) {
              foundTooth = t;
              bestDist = d;
            }
          }
        }
        game.targetedTooth = foundTooth;

        let foundLobster = null;
        let bestLobDist = 4.4;
        for (const lob of lobsters) {
          if (lob.userData.lobsterCollected) continue;
          const dl = player.pos.distanceTo(lob.position);
          if (dl < bestLobDist) {
            const toLob = lob.position.clone().sub(camera.position).normalize();
            if (toLob.dot(forward) > 0.82) { foundLobster = lob; bestLobDist = dl; }
          }
        }
        game.targetedLobster = foundLobster;

        const tbtnCollect = document.getElementById('tbtn-collect');
        if (foundTooth) {
          if (foundTooth.userData.buriedPct > 0.35) {
            hudEls.interactPrompt.textContent = `SAND-COVERED (${Math.round(foundTooth.userData.buriedPct * 100)}%) — HOLD ${IS_TOUCH_DEVICE ? 'BLOW' : '[R]'} ${game.hasDpv ? 'DPV BLOW' : 'HAND-FAN'}`;
            hudEls.interactPrompt.className = 'mt-2.5 px-3 py-1 rounded-lg bg-slate-950/90 border border-cyan-400/80 text-cyan-200 text-xs font-mono-tech tracking-wider whitespace-nowrap shadow-lg';
          } else {
            const condTag = foundTooth.userData.isBroken ? 'BROKEN ' : '';
            hudEls.interactPrompt.textContent = `${E_KEY} RECOVER ~${foundTooth.userData.sizeInches.toFixed(1)}" ${condTag}${foundTooth.userData.findLabel || 'MEG TOOTH'}`;
            hudEls.interactPrompt.className = 'mt-2.5 px-3 py-1 rounded-lg bg-slate-950/90 border border-amber-400/80 text-amber-300 text-xs font-mono-tech tracking-wider whitespace-nowrap shadow-lg';
          }
          hudEls.interactPrompt.classList.remove('hidden');
          hudEls.crosshairRing.classList.add('scale-125', 'border-amber-400');
          if (tbtnCollect) tbtnCollect.classList.add('tooth-ready');
        } else if (foundLobster) {
          const lobPrompt = foundLobster.userData.berried
            ? `${G_KEY} GRAB LOBSTER — EGGS VISIBLE (MUST RELEASE)`
            : `${G_KEY} GRAB LOBSTER ~${foundLobster.userData.carapaceInches.toFixed(1)}" CARAPACE`;
          hudEls.interactPrompt.textContent = lobPrompt;
          hudEls.interactPrompt.className = 'mt-2.5 px-3 py-1 rounded-lg bg-slate-950/90 border border-orange-400/80 text-orange-300 text-xs font-mono-tech tracking-wider whitespace-nowrap shadow-lg';
          hudEls.interactPrompt.classList.remove('hidden');
          hudEls.crosshairRing.classList.add('scale-125', 'border-orange-400');
          if (tbtnCollect) tbtnCollect.classList.add('tooth-ready');
        } else {
          hudEls.interactPrompt.classList.add('hidden');
          hudEls.crosshairRing.classList.remove('scale-125', 'border-amber-400', 'border-orange-400');
          if (tbtnCollect) tbtnCollect.classList.remove('tooth-ready');
        }

        updateTouchActionButton();

        audio.update(dt, Math.min(100, game.exertion + game.impairment * 60), effectiveCurrentKnots, depth, dpvMode,
          ccrLoop ? null : spawnExhaleBubbles, ccrLoop ? 'ccr' : 'oc');

        hudEls.depth.textContent = depth.toFixed(1);
        hudEls.maxDepth.textContent = Math.round(game.maxDepth);
        hudEls.temp.textContent = `${waterTempF}°F · ${game.suit.mil === 0 ? 'SKIN' : game.suit.mil + 'mm'}`;
        hudEls.diveTime.textContent = formatTime(game.diveTimeSec);

        if (game.nitrogenLoad >= 1.0) {
          hudEls.ndlLabel.textContent = 'DECO STOP';
          hudEls.ndl.textContent = '15\'';
          hudEls.ndl.className = 'font-mono-tech text-2xl sm:text-3xl font-extrabold oled-red blink-fast leading-none my-0.5';
        } else {
          hudEls.ndlLabel.textContent = 'NDL (MIN)';
          hudEls.ndl.textContent = remainingNdl;
          hudEls.ndl.className = `font-mono-tech text-2xl sm:text-3xl font-extrabold leading-none my-0.5 ${
            remainingNdl <= 5 ? 'oled-amber' : 'oled-green'
          }`;
        }
        // Pulse the NDL cell itself when minutes are nearly gone / deco owed
        document.getElementById('perdix-ndl-cell').classList.toggle(
          'crit-cell',
          game.nitrogenLoad >= 1.0 || remainingNdl <= 3
        );

        hudEls.ppo2.textContent = ppo2.toFixed(2);
        hudEls.ppo2.className = ppo2 > 1.60 ? 'oled-red blink-fast' : (ppo2 > 1.40 ? 'oled-amber' : 'oled-green');
        hudEls.cns.textContent = `${Math.round(game.o2Toxicity)}%`;
        hudEls.cns.className = game.o2Toxicity > 70 ? 'oled-red' : (game.o2Toxicity > 40 ? 'oled-amber' : 'oled-green');
        // Pulse the stats cell on oxygen toxicity or heavy narcosis
        document.getElementById('perdix-stats-cell').classList.toggle(
          'crit-cell',
          ppo2 > 1.40 || game.o2Toxicity > 70 || narcosis >= 0.45
        );

        hudEls.end.textContent = Math.round(ead);
        if (narcosis >= 0.45) {
          hudEls.nar.textContent = 'HEAVY';
          hudEls.nar.className = 'oled-red blink-fast';
        } else if (narcosis >= 0.18) {
          hudEls.nar.textContent = 'MILD';
          hudEls.nar.className = 'oled-amber';
        } else {
          hudEls.nar.textContent = 'CLEAR';
          hudEls.nar.className = 'oled-green';
        }

        const activePsi = game.usingPony ? game.ponyPsi : game.psi;
        const activeMax = game.usingPony ? 3000 : game.selectedTank.maxPsi;
        const psiPct = (activePsi / activeMax) * 100;
        hudEls.psi.textContent = Math.round(activePsi);
        hudEls.atr.textContent = ccrLoop ? '--' : (atrMinutes > 99 ? '99+' : atrMinutes);
        hudEls.psiBar.style.width = `${psiPct}%`;
        if (activePsi <= 300) {
          hudEls.psiBar.className = 'h-full bg-red-500 transition-all duration-150';
          hudEls.psi.className = 'font-mono-tech text-xl sm:text-2xl font-extrabold oled-red blink-fast';
        } else if (activePsi <= 700) {
          hudEls.psiBar.className = 'h-full bg-amber-400 transition-all duration-150';
          hudEls.psi.className = 'font-mono-tech text-xl sm:text-2xl font-extrabold oled-amber';
        } else {
          hudEls.psiBar.className = 'h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-150';
          hudEls.psi.className = 'font-mono-tech text-xl sm:text-2xl font-extrabold oled-white';
        }
        // Pulse the gas cell once turn pressure is hit
        document.getElementById('perdix-gas-cell').classList.toggle(
          'crit-cell',
          !ccrLoop && game.psi <= (game.turnPsi || 700)
        );

        if (game.hasPony) {
          // On the pony, the big readout shows the bailout gas, so this small
          // row swaps to the abandoned main tank: both pressures stay visible.
          const ponyLabelEl = document.getElementById('hud-pony-label');
          ponyLabelEl.textContent = game.ccrActive ? (game.usingPony ? 'DILUENT' : 'BAILOUT [P]') : (game.usingPony ? 'MAIN' : 'PONY [P]');
          hudEls.ponyPsi.textContent = Math.round(game.usingPony ? game.psi : game.ponyPsi);
          hudEls.ponyPsi.className = 'oled-cyan';
        }

        if (game.hasDpv) {
          hudEls.dpvLabel.textContent = `${Math.round(game.dpvBattery)}%`;
          hudEls.dpvBar.style.width = `${game.dpvBattery}%`;
          const lcdPct = Math.round(game.dpvBattery);
          const lcdBlink = game.dpvBattery <= 20 ? Math.floor(performance.now() / 400) % 2 : 0;
          if (lcdPct !== game.dpvLcdLastPct || lcdBlink !== game.dpvLcdLastBlink) {
            drawDpvLcd(game.dpvBattery);
            game.dpvLcdLastPct = lcdPct;
            game.dpvLcdLastBlink = lcdBlink;
          }
        }

        const bcdGauge = BcdControls.gauge(game.bcdGasVol, game.netBuoyancyLbs);
        const bcdPct = bcdGauge.percent;
        const bladderT = bcdPct <= 5 ? 0.5 : 3 + 21 * (bcdPct / 100);
        hudEls.bcdBladder.setAttribute('d',
          `M 8 30 C 20 ${30 - bladderT}, 64 ${30 - bladderT}, 76 30 C 64 ${30 - bladderT * 0.45}, 20 ${30 - bladderT * 0.45}, 8 30 Z`);
        const rateNorm = Math.max(-1, Math.min(1, game.ascentRateFpm / 60));
        // One-time nudge toward BCD management when buoyancy is way out of trim
        const bcdPctEl = hudEls.bcdPct;
        if (bcdPctEl) {
          bcdPctEl.textContent = `${bcdPct}%`;
          bcdPctEl.className = bcdPct > 85 ? 'text-amber-300' : 'text-cyan-100';
        }
        if (Math.abs(game.netBuoyancyLbs) > 7 && depth > 8) {
          showTip('bcd', IS_TOUCH_DEVICE ? 'Trim your BCD with INFLATE / DEFLATE — hold neutral like a real diver' : 'Trim your BCD with [Q] inflate / [Z] deflate — hold neutral like a real diver');
        }
        hudEls.bcdMarker.style.bottom = `${50 + rateNorm * 45}%`;
        hudEls.bcdMarker.textContent = rateNorm > 0.08 ? '▲' : (rateNorm < -0.08 ? '▼' : '●');
        if (hudEls.bcdSliderFill) {
          hudEls.bcdSliderFill.style.height = `${bcdPct}%`;
          hudEls.bcdSliderNeutral.style.bottom = `${bcdGauge.neutralPercent}%`;
          const meter = hudEls.bcdMeter;
          meter.setAttribute('aria-valuenow', String(bcdPct));
          meter.setAttribute('aria-valuetext', `${bcdPct}% full; neutral target ${Math.round(bcdGauge.neutralPercent)}%${bcdGauge.neutralReachable ? '' : ' (outside BCD capacity)'}`);
        }
        hudEls.bcdPodPct.textContent = `${bcdPct}%`;
        hudEls.bcdButtons.forEach(function (button) {
          const code = button.dataset.bcdHold;
          button.classList.toggle('is-held', game.phase === 'playing' && (!!player.keys[code] || bcdHoldState.isHeld(code)));
        });
        hudEls.bcdMarker.style.color = Math.abs(game.ascentRateFpm) > 60 ? '#f87171' : '#67e8f9';
        if (game.netBuoyancyLbs > 2.2) {
          hudEls.buoyancyLabel.textContent = `POS +${Math.round(game.netBuoyancyLbs)}lb`;
          hudEls.buoyancyLabel.className = 'font-bold text-amber-300 whitespace-nowrap';
        } else if (game.netBuoyancyLbs < -2.2) {
          hudEls.buoyancyLabel.textContent = `NEG ${Math.round(game.netBuoyancyLbs)}lb`;
          hudEls.buoyancyLabel.className = 'font-bold text-sky-300 whitespace-nowrap';
        } else {
          hudEls.buoyancyLabel.textContent = 'NEUTRAL';
          hudEls.buoyancyLabel.className = 'font-bold text-emerald-300 whitespace-nowrap';
        }

        const podTrim = hudEls.bcdPodTrim;
        podTrim.textContent = hudEls.buoyancyLabel.textContent;
        podTrim.className = hudEls.buoyancyLabel.className;

        const clampedAscent = Math.max(0, game.ascentRateFpm);
        hudEls.ascentRate.textContent = `${Math.round(clampedAscent)} ft/m`;
        hudEls.ascentRate.className = `font-bold ${clampedAscent > 40 ? 'oled-red blink-fast' : (clampedAscent > 28 ? 'oled-amber' : 'oled-green')}`;

        hudEls.exertionBar.style.width = `${Math.max(4, Math.round(game.exertion))}%`;
        hudEls.bpm.textContent = heartRate;
        hudEls.sac.textContent = game.sacRate.toFixed(2);
        hudEls.spo2.textContent = `${Math.round(game.bloodO2)}%`;
        hudEls.spo2.className = game.bloodO2 < 90 ? 'text-red-400 font-bold blink-fast' : 'text-emerald-300';

        // Thermal comfort readout + one-time warnings at the extremes
        const elThermal = document.getElementById('hud-thermal');
        if (elThermal) {
          let tLabel, tCls;
          if (game.thermal > 25) { tLabel = 'OVERHEATING'; tCls = 'text-red-400 blink-fast'; }
          else if (game.thermal > 10) { tLabel = 'TOO WARM'; tCls = 'text-amber-300'; }
          else if (game.thermal > -25) { tLabel = 'COMFY'; tCls = 'text-emerald-300'; }
          else if (game.thermal > -55) { tLabel = 'COLD'; tCls = 'text-amber-300'; }
          else if (game.thermal > -80) { tLabel = 'SHIVERING'; tCls = 'text-orange-400 blink-fast'; }
          else { tLabel = 'HYPOTHERMIC'; tCls = 'text-red-400 blink-fast'; }
          elThermal.textContent = tLabel;
          elThermal.className = tCls;
          if (game.thermal < -70 && game.thermalWarned < 1) {
            game.thermalWarned = 1;
            showToast('HYPOTHERMIA SETTING IN — SURFACE OR WARM UP!', 'red');
          } else if (game.thermal > 35 && game.thermalWarned < 2) {
            game.thermalWarned = 2;
            showToast('OVERHEATING IN THAT SUIT — DESCEND TO COOLER WATER', 'amber');
          } else if (Math.abs(game.thermal) < 20) game.thermalWarned = 0;
        }

        if (game.exertion > 78) {
          hudEls.exertionLabel.textContent = 'HEAVY';
          hudEls.exertionLabel.className = 'font-bold text-red-400 whitespace-nowrap';
        } else if (game.exertion > 45) {
          hudEls.exertionLabel.textContent = 'MOD';
          hudEls.exertionLabel.className = 'font-bold text-amber-300 whitespace-nowrap';
        } else {
          hudEls.exertionLabel.textContent = 'REST';
          hudEls.exertionLabel.className = 'font-bold text-emerald-300 whitespace-nowrap';
        }

        const o2DepthNow = -player.pos.y;
        const nearO2Rig = o2StationPos && o2DepthNow >= 7 && o2DepthNow <= 13.5 &&
          Math.hypot(player.pos.x - o2StationPos.x, player.pos.z - o2StationPos.z) < 2.4;
        if (game.breathingO2 && !nearO2Rig) {
          game.breathingO2 = false;
          showToast('O2 REG OUT OF REACH — BACK ON PRIMARY REGULATOR', 'amber');
        }
        if (o2HaloRing) {
          o2HaloRing.visible = !!nearO2Rig;
          if (nearO2Rig) o2HaloRing.material.opacity = 0.35 + 0.3 * (0.5 + 0.5 * Math.sin(game.realTimeSec * 5));
        }
        if (game.breathingO2) {
          hudEls.anchorState.textContent = '🫁 ON PURE O2 (10\')';
          hudEls.anchorState.className = 'text-[11px] font-mono-tech font-bold text-emerald-300';
          hudEls.anchorHint.textContent = `Stop credits 2.5× • ${G_KEY} Release reg`;
          grabHaloMesh.visible = false;
        } else if (nearO2Rig) {
          hudEls.anchorState.textContent = `${G_KEY} GRAB O2 REG`;
          hudEls.anchorState.className = 'text-[11px] font-mono-tech font-bold text-emerald-300 blink-fast';
          hudEls.anchorHint.textContent = 'Pure O2 deco rig — stop credits 2.5×';
          grabHaloMesh.visible = false;
        } else if (game.holdingLine) {
          hudEls.anchorState.textContent = '⚓ HOLDING LINE';
          hudEls.anchorState.className = 'text-[11px] font-mono-tech font-bold text-emerald-300';
          hudEls.anchorHint.textContent = IS_TOUCH_DEVICE ? `BCD infl/vent climbs • ${G_KEY} Release` : `SPC/C Climb • ${G_KEY} Release`;
          grabHaloMesh.visible = false;
        } else if (game.holdingRock) {
          hudEls.anchorState.textContent = '🪨 HOLDING ROCK';
          hudEls.anchorState.className = 'text-[11px] font-mono-tech font-bold text-emerald-300';
          hudEls.anchorHint.textContent = `Anchored • ${G_KEY} Release`;
          grabHaloMesh.visible = false;
        } else if (game.nearLine) {
          if (game.aimingAtLine) {
            hudEls.anchorState.textContent = `${G_KEY} GRAB LINE`;
            hudEls.anchorState.className = 'text-[11px] font-mono-tech font-bold text-amber-300 blink-fast';
            hudEls.anchorHint.textContent = 'Lock position on rope';
          } else {
            hudEls.anchorState.textContent = '🎯 CLICK LINE ⭕';
            hudEls.anchorState.className = 'text-[11px] font-mono-tech font-bold text-slate-300';
            hudEls.anchorHint.textContent = 'Click/tap anywhere on the rope to grab it';
          }
          grabHaloMesh.visible = true;
          grabHaloMesh.position.copy(gazeNearestLinePoint(anchorPt));
        } else if (game.nearbyRock) {
          hudEls.anchorState.textContent = `${G_KEY} GRAB ROCK`;
          hudEls.anchorState.className = 'text-[11px] font-mono-tech font-bold text-amber-300 blink-fast';
          hudEls.anchorHint.textContent = game.shelteredBehindRock ? 'Leeward cover active' : 'Hold boulder in current';
          grabHaloMesh.visible = true;
          const toP = new THREE.Vector3(player.pos.x - game.nearbyRock.x, 0, player.pos.z - game.nearbyRock.z).normalize();
          grabHaloMesh.position.set(
            game.nearbyRock.x + toP.x * game.nearbyRock.radius,
            Math.min(game.nearbyRock.y + game.nearbyRock.height * 0.7, player.pos.y - 0.5),
            game.nearbyRock.z + toP.z * game.nearbyRock.radius
          );
          if (!game.aimingAtRock) {
            hudEls.anchorState.textContent = '🎯 AIM AT ROCK ⭕';
            hudEls.anchorState.className = 'text-[11px] font-mono-tech font-bold text-slate-300';
            hudEls.anchorHint.textContent = 'Put the round marker in your sights to grab';
          }
        } else if (game.shelteredBehindRock) {
          hudEls.anchorState.textContent = '🛡️ LEEWARD COVER';
          hudEls.anchorState.className = 'text-[11px] font-mono-tech font-bold text-cyan-300';
          hudEls.anchorHint.textContent = 'Current blocked by boulder';
          grabHaloMesh.visible = false;
        } else {
          hudEls.anchorState.textContent = depth < 14 && game.maxDepth >= 20 ? '🪜 BOARD STERN LADDER' : 'FREE SWIMMING';
          hudEls.anchorState.className = 'text-[11px] font-mono-tech font-bold text-slate-200';
          hudEls.anchorHint.textContent = `${G_KEY} Grab line/rock • [R] Blow sand`;
          grabHaloMesh.visible = false;
        }

        if (hudEls.rockHint) {
          if (game.holdingRock) {
            hudEls.rockHint.textContent = 'CLICK TO LET GO';
            hudEls.rockHint.classList.add('show', 'let-go');
          } else if (game.aimingAtRock && !game.holdingLine && !game.breathingO2) {
            hudEls.rockHint.textContent = 'CLICK TO HOLD ON TO THE ROCK';
            hudEls.rockHint.classList.add('show');
            hudEls.rockHint.classList.remove('let-go');
          } else {
            hudEls.rockHint.classList.remove('show', 'let-go');
          }
        }

        if (game.safetyStopActive) {
          if (game.hasO2Rig) showTip('safety', 'Hold your stop at 15 ft — grab the O₂ rig for 2.5× deco credit');
          hudEls.safetyBox.classList.remove('hidden');
          hudEls.safetyTimer.textContent = formatTime(game.safetyStopRemaining);
          hudEls.safetyBar.style.width = `${((180 - game.safetyStopRemaining) / 180) * 100}%`;
        } else {
          hudEls.safetyBox.classList.add('hidden');
        }

        if (CCR) CCR.updateHud();
        let alarmMsg = null;
        let isCrit = false;
        if (ccrLoop && game.ccr.alarm) {
          alarmMsg = game.ccr.alarm;
          isCrit = game.ccr.critical;
        } else if (activeGas <= 0) {
          alarmMsg = game.hasPony && !game.usingPony
            ? 'OUT OF MAIN AIR — PRESS [P] FOR ' + diveBailoutTank().label + '!'
            : 'NO BREATHING GAS — ASCEND IMMEDIATELY!';
          isCrit = true;
        } else if (ppo2 > 1.60) {
          alarmMsg = `HIGH PPO2 (${ppo2.toFixed(2)}) — ASCEND NOW!`;
          isCrit = true;
        } else if (game.co2Buildup > 68) {
          alarmMsg = 'HIGH CO2 / EXERTION — STOP & REST!';
          isCrit = true;
        } else if (fastAscent) {
          alarmMsg = `ASCENT RATE ${Math.round(game.ascentRateFpm)} FT/MIN`;
        } else if (game.nitrogenLoad >= 1.0) {
          showTip('deco', 'You are past NDL — make your deco stop at 15 ft before surfacing');
          alarmMsg = 'NDL EXCEEDED — DECO STOP AT 15 FT';
        } else if (!ccrLoop && !game.usingPony && game.psi <= game.turnPsi && depth > 25) {
          showTip('turn', 'Rock-bottom pressure reached — turn the dive and begin your ascent');
          alarmMsg = `ROCK BOTTOM ${Math.round(game.turnPsi)} PSI — TURN THE DIVE & ASCEND`;
        } else if (game.psi <= 650 && !game.usingPony) {
          alarmMsg = ccrLoop ? `LOW DILUENT: ${Math.round(game.psi)} PSI — MONITOR LOOP` : `LOW GAS: ${Math.round(game.psi)} PSI — RETURN TO LINE`;
        }

        if (alarmMsg) {
          hudEls.alarmBanner.textContent = alarmMsg;
          hudEls.alarmBanner.classList.remove('hidden');
          audio.playPerdixAlert(isCrit);
        } else {
          hudEls.alarmBanner.classList.add('hidden');
        }

        if (game.impairment > 0.03 && !alarmMsg) {
          audio.playPerdixAlert(game.impairment > 0.4);
        }

        const guideToLadder = game.maxDepth >= 20 && depth <= 13 && (game.safetyStopDone || !game.safetyStopArmed);
        const compassTarget = guideToLadder ? new THREE.Vector3(0, 0, 19.8) : anchorPt;
        updatePerdixCompass(compassTarget, guideToLadder);
      }

      // =========================================================================
      // =========================================================================
      let lastTime = performance.now();

      function animate(now) {
        requestAnimationFrame(animate);
        seagrassWind.forEach(wind => { wind.value = now * 0.001; });
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        if (waterSurfaceMesh) {
          const t = now * 0.0011;
          const wp = waterSurfaceMesh.geometry.attributes.position;
          for (let i = 0; i < wp.count; i++) {
            const wx = wp.getX(i), wz = wp.getZ(i);
            wp.setY(i, Math.sin(wx * 0.055 + t * 1.6) * 0.45 + Math.cos(wz * 0.042 - t * 1.2) * 0.38);
          }
          wp.needsUpdate = true;
          waterSurfaceMesh.position.y = Math.sin(now * 0.0018) * 0.14;
        }

        if (causticsMesh) {
          causticsMesh.material.opacity = causticsMesh.userData.baseOpacity * (0.78 + 0.22 * Math.sin(now * 0.0016));
        }

        if (game.phase === 'playing') {
          updateSimulation(dt);
        } else if (game.phase === 'splash') {
          const t = now * 0.00035;
          splashToothGroup.visible = true;
          splashToothGroup.rotation.y = t * 1.4;
          splashToothGroup.position.y = -18 + Math.sin(t * 2.2) * 0.7;
          camera.position.set(Math.sin(t * 0.6) * 14, -17.5 + Math.sin(t) * 1.2, Math.cos(t * 0.6) * 14);
          camera.lookAt(0, -18, 0);
          camera.rotation.z = 0;
        } else if (game.phase === 'briefing') {
          const t = now * 0.00024;
          camera.position.set(Math.sin(t) * 18, -28 + Math.sin(t * 1.4) * 3, Math.cos(t) * 18);
          camera.lookAt(0, -45, 0);
          camera.rotation.z = 0;
        } else if (game.phase === 'debrief') {
          const t = now * 0.00028;
          camera.position.set(Math.cos(t) * 34, 24, 4 + Math.sin(t) * 34);
          camera.lookAt(0, 1.5, 4);
        }

        renderer.render(scene, camera);
      }

      window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        applyHudPrefs();

        if (IS_TOUCH_DEVICE && window.innerHeight > window.innerWidth && game.phase === 'playing') {
          pauseDive();
        }
      });


      // =========================================================================
      // Career economy: persistent wallet, dive shop, certifications, gear
      // maintenance and per-dive costs (boat charter + gas fill + consumables).
      // Save data lives in localStorage under megledge-career-v1.
      // =========================================================================
      /* CERTIFICATION_KNOWLEDGE_START
         Original simulator questions. Background references:
         https://dan.org/alert-diver/article/nitrox-diving-safety/
         https://www.padi.com/us/en/blog/deep-diving-what-to-expect
         https://dan.org/alert-diver/article/drysuit-buoyancy/
         https://world.dan.org/safety-prevention/diver-safety/divers-blog/proper-disposal-of-used-rebreather-scrubber/
         In-game progression only; these tests do not award real diving qualifications. */
      const CertificationKnowledge = (function () {
        const bank = {
          nitrox: [
            { prompt: 'Before using a nitrox cylinder, what must match your dive plan?', options: ['The cylinder paint and your suit color', 'The analyzed oxygen mix, computer setting, and maximum operating depth', 'Only the cylinder pressure'], answer: 1, explanation: 'Analyze the gas and use its actual oxygen fraction when setting the computer and checking MOD. Cylinder color does not establish its contents.' },
            { prompt: 'At the same oxygen partial-pressure limit, a higher oxygen fraction means…', options: ['A shallower maximum operating depth', 'An unlimited depth rating', 'A deeper maximum operating depth'], answer: 0, explanation: 'Increasing the oxygen fraction makes the oxygen limit occur at a shallower depth. Nitrox is not a way to extend the depth limit.' },
            { prompt: 'Your planned ledge is deeper than the selected mix’s MOD. What should change?', options: ['Keep the mix and ignore the warning', 'Use a larger cylinder without changing the plan', 'Choose a compatible gas and depth before entering'], answer: 2, explanation: 'Match both gas and planned depth to the MOD. More cylinder capacity does not change oxygen exposure at a given depth.' },
            { prompt: 'What does nitrox offer in this simulator when you stay inside its MOD?', options: ['No need to monitor gas', 'More no-decompression time than air at the same depth', 'Protection from every diving hazard'], answer: 1, explanation: 'The game gives nitrox a longer NDL at the same depth. Gas reserves, oxygen exposure, and ascent control still matter.' }
          ],
          deep: [
            { prompt: 'On open circuit, how does going deeper affect gas use for the same breathing effort?', options: ['The same cylinder lasts longer', 'Depth has no effect', 'Gas is used faster because ambient pressure is higher'], answer: 2, explanation: 'A regulator supplies gas at ambient pressure. At greater depth, each breath uses more gas from the cylinder.' },
            { prompt: 'Compared with a shallower dive, a deeper air dive generally has…', options: ['Less available no-decompression time', 'Unlimited bottom time', 'No need for a dive computer'], answer: 0, explanation: 'Greater depth increases inert-gas uptake and reduces available NDL. Watch both bottom time and gas.' },
            { prompt: 'You become confused while hunting deep. Which response fits the game’s narcosis warning?', options: ['Keep hunting until the cylinder is empty', 'Stop the task and make a controlled move to shallower water', 'Descend farther to clear your head'], answer: 1, explanation: 'Narcosis can impair judgment. Stop the task rather than pushing deeper; reducing depth is the appropriate direction.' },
            { prompt: 'What is the purpose of the planned turn pressure?', options: ['To leave only enough gas for one more fossil', 'To mark when a cylinder becomes empty', 'To preserve gas for the return and ascent'], answer: 2, explanation: 'Turn pressure is a planning boundary that protects return and ascent gas. Finding another tooth does not increase your reserve.' }
          ],
          drysuit: [
            { prompt: 'What is the dry suit’s main role in the simulator?', options: ['Thermal protection in cold water', 'Producing breathing oxygen', 'Removing decompression obligations'], answer: 0, explanation: 'A dry suit provides exposure protection. It does not supply breathing gas or remove gas and decompression limits.' },
            { prompt: 'As a diver ascends, gas trapped in a suit tends to…', options: ['Disappear', 'Expand and increase buoyancy', 'Stay the same volume at every depth'], answer: 1, explanation: 'Decreasing pressure lets gas expand. Dry suit diving requires practiced control of that changing gas volume.' },
            { prompt: 'Before a dry suit dive, what deserves attention?', options: ['Only the color of the suit', 'Only the number of fossils expected', 'Seals, closures, valves, and appropriate weighting'], answer: 2, explanation: 'The complete exposure system and buoyancy setup matter. A dry suit is equipment that needs checks, maintenance, and suitable training.' },
            { prompt: 'In Meg Ledge, passing the Dry Suit Diver test…', options: ['Immediately gives you a free dry suit', 'Unlocks the ability to purchase and use the dry suit', 'Makes every depth safe'], answer: 1, explanation: 'The certification unlock and the suit purchase are separate steps. Depth and gas restrictions still apply.' }
          ],
          rebreather: [
            { prompt: 'What is the scrubber’s job?', options: ['Add unlimited oxygen', 'Increase cylinder pressure', 'Remove carbon dioxide from exhaled gas'], answer: 2, explanation: 'The absorbent removes carbon dioxide. An oxygen supply does not make an exhausted scrubber usable.' },
            { prompt: 'What is the independent bailout cylinder for?', options: ['An open-circuit breathing supply if the loop is unsafe', 'A substitute for all pre-dive checks', 'Extra buoyancy only'], answer: 0, explanation: 'Bailout is a breathing system independent of the loop. In this simulator, [P] switches to bailout and ends the CCR dive.' },
            { prompt: 'Before launching CCR in this game, what must be ready?', options: ['Only the setpoint button', 'Cell, loop, scrubber, and bailout checks, with bailout equipped', 'Only a full diluent cylinder'], answer: 1, explanation: 'The game requires the complete CCR checklist and an equipped bailout supply. One full cylinder is not a complete preflight.' },
            { prompt: 'The loop has an unsafe gas alarm. What should you avoid doing?', options: ['Ending the fossil hunt', 'Using the independent bailout as needed', 'Assuming the controller will always fix the fault while you keep hunting'], answer: 2, explanation: 'Automation does not guarantee breathable loop gas. In the game, respond to an unsafe loop and abort on bailout rather than continuing the hunt.' }
          ]
        };
        function questions(id) {
          if (!Object.prototype.hasOwnProperty.call(bank, id)) throw new Error('Unknown certification');
          return bank[id];
        }
        function grade(id, answers) {
          const quiz = questions(id);
          const complete = Array.isArray(answers) && answers.length === quiz.length && quiz.every(function (q, i) {
            return Number.isInteger(answers[i]) && answers[i] >= 0 && answers[i] < q.options.length;
          });
          const correct = complete ? quiz.filter(function (q, i) { return answers[i] === q.answer; }).length : 0;
          return { complete: complete, correct: correct, total: quiz.length, passed: complete && correct === quiz.length };
        }
        // One transaction gate: incomplete/failed tests and repeats never spend or unlock.
        function complete(career, id, answers, price, reserve) {
          const result = grade(id, answers);
          if (!result.passed) return Object.assign(result, { status: 'retry' });
          if (career.certs.indexOf(id) >= 0) return Object.assign(result, { status: 'owned' });
          if (!Number.isFinite(price) || price < 0 || !Number.isFinite(reserve) || reserve < 0 || !Number.isFinite(career.wallet) || career.wallet - price < reserve) {
            return Object.assign(result, { status: 'funds' });
          }
          career.wallet -= price;
          career.spent += price;
          career.certs.push(id);
          return Object.assign(result, { status: 'awarded' });
        }
        return Object.freeze({ questions: questions, grade: grade, complete: complete });
      })();
      /* CERTIFICATION_KNOWLEDGE_END */

      /* TIER_PROGRESSION_START */
      const TierProgression = (function () {
        const ids = ['beginner', 'intermediate', 'advanced'];
        function counts(saved) {
          const result = {};
          ids.forEach(function (id) {
            const value = saved && saved[id];
            result[id] = Number.isSafeInteger(value) && value >= 0 ? value : 0;
          });
          return result;
        }
        function missing(career, id) {
          if (ids.indexOf(id) < 0) return ['Unknown expedition tier'];
          const requirements = [];
          if (id !== 'beginner' && career.certs.indexOf('nitrox') < 0) requirements.push('Nitrox Diver certification');
          if (id === 'advanced') {
            if (career.tiers.indexOf('intermediate') < 0) requirements.push('Intermediate Expedition unlock');
            if (counts(career.tierDives).intermediate < 1) requirements.push('1 completed Intermediate dive');
          }
          return requirements;
        }
        function canUse(career, id) {
          return id === 'beginner' || (career.tiers.indexOf(id) >= 0 && missing(career, id).length === 0);
        }
        function recordDive(career, id, completed) {
          if (!completed || ids.indexOf(id) < 0) return false;
          career.tierDives = counts(career.tierDives);
          career.tierDives[id] += 1;
          return true;
        }
        return Object.freeze({ counts: counts, missing: missing, canUse: canUse, recordDive: recordDive });
      })();
      /* TIER_PROGRESSION_END */

      const Economy = (function () {
        const KEY = 'megledge-career-v1';
        const START_WALLET = 300;   // enough for 3 beginner trips (charter + AL80 air fill, ~$93 each)
        const MIN_RESERVE = 100; // never let a purchase strand the diver without fare

        // Per-site charter price, unlock cost (0 = open to everyone) and the
        // fossil-value multiplier for richer ledges.
        const SITE_INFO = [
          { charter: 85, unlock: 0,   mult: 1.00 },
          { charter: 95, unlock: 4800, mult: 1.15 },
          { charter: 75, unlock: 0,   mult: 1.00 },
          { charter: 70, unlock: 4500, mult: 1.10 },
          { charter: 90, unlock: 5250, mult: 1.25 }
        ];
        const TANK_FILL = { AL80: 8, HP100: 10, HP120: 12, DIL2L: 6, DIL3L: 8 };
        const MIX_FILL = { AIR: 0, EAN28: 14, EAN32: 14, EAN36: 14 };
        const CCR_DIVE_COST = 45; // sorb + oxygen per dive on the loop

        const CERTS = [
          { id: 'nitrox',      name: 'Nitrox Diver',     price: 270, desc: 'Required for EAN28 / EAN32 / EAN36 fills and Intermediate / Advanced expedition tiers. Longer NDL inside the MOD.' },
          { id: 'deep',        name: 'Deep Diver',       price: 375, desc: 'Required below 100 ft. Raises the ledge-depth limit from 100 to 125 ft.' },
          { id: 'drysuit',     name: 'Dry Suit Diver',   price: 375, desc: 'Required to purchase and dive the dry suit.' },
          { id: 'rebreather',  name: 'Rebreather Diver', price: 600, desc: 'CCR setpoints, cell voting, scrubber management and open-circuit bailout procedures.' }
        ];
        const TIERS = [
          { id: 'intermediate', name: 'Intermediate Expedition', price: 225, desc: 'Mid-depth ledges, working drift, mixed vis. 30% of finds start buried.' },
          { id: 'advanced', name: 'Advanced Expedition', price: 525, requires: 'intermediate', desc: 'Deep ledges to 125 ft, ripping current, silt-outs. 50% of finds start buried.' }
        ];
        const GEAR = [
          { id: 'dpv',        name: 'DPV Scooter',      price: 1125, service: 90,  desc: 'Underwater scooter. Hold Shift to cruise, [R] to blow sand. Battery drains faster as it wears.' },
          { id: 'drysuit',    name: 'Dry Suit',         price: 1350, service: 75,  cert: 'drysuit',    desc: 'Keeps you near 42°F comfort instead of suit-rated water temps. Worn seals lose insulation.' },
          { id: 'rebreather', name: 'CCR Rebreather',   price: 3750, service: 120, cert: 'rebreather', desc: 'Constant-PPO2 loop with 3 cells, scrubber, O2/diluent metering and independent bailout. Includes 2L and 3L diluent cylinders; 3L is the default. Pre-dive checks required; $45 consumables.' }
        ];
        const SERVICEABLE = [
          { id: 'reg',        name: 'Regulator',      service: 60,  wear: 2.0, desc: 'Worn reg breathes hard: up to +40% gas consumption at 0% condition.' },
          { id: 'dpv',        name: 'DPV Scooter',    service: 90,  wear: 1.5, desc: 'Worn drive train: up to 2x battery drain at 0% condition.' },
          { id: 'drysuit',    name: 'Dry Suit',       service: 75,  wear: 1.0, desc: 'Worn seals: comfort rating drifts from 42°F toward 67°F.' },
          { id: 'rebreather', name: 'CCR Rebreather', service: 120, wear: 2.5, desc: 'Worn cells, controller and seals increase cell, controller and loop-fault risk.' }
        ];

        function defaults() {
          return {
            wallet: START_WALLET,
            econVersion: 2,
            owned: ['AL80', 'AIR', 'pony', 'reg'],
            certs: [],
            tiers: ['beginner'],
            tierDives: { beginner: 0, intermediate: 0, advanced: 0 },
            sites: [0, 2],
            condition: { reg: 100, dpv: 100, drysuit: 100, rebreather: 100 },
            useRebreather: true,
            dives: 0,
            earned: 0,
            spent: 0
          };
        }
        let career = defaults();
        try {
          const raw = localStorage.getItem(KEY);
          if (raw) {
            const p = JSON.parse(raw);
            const legacy = p.econVersion !== 2;
            career = Object.assign(defaults(), p);
            career.condition = Object.assign(defaults().condition, p.condition || {});
            career.tierDives = TierProgression.counts(p.tierDives);
            if (legacy) {
              // One-time top-up: every career can afford its first 3 beginner trips.
              career.wallet = Math.max(career.wallet, START_WALLET);
              career.econVersion = 2;
            }
          }
        } catch (e) { /* private mode: run with a session-only wallet */ }
        function save() { try { localStorage.setItem(KEY, JSON.stringify(career)); } catch (e) {} }

        function owns(id) { return career.owned.indexOf(id) >= 0; }
        function hasCert(id) { return career.certs.indexOf(id) >= 0; }
        function ownsTank(id) {
          if (CCR_TANKS.some(function (t) { return t.id === id; })) return owns('rebreather');
          return owns(id);
        }
        function ownsMix(id) { return id === 'AIR' || hasCert('nitrox'); }
        function ownsTier(id) { return TierProgression.canUse(career, id); }
        function tierLockReason(id) {
          const missing = TierProgression.missing(career, id);
          if (missing.length) return 'Requires ' + missing.join(' + ');
          return ownsTier(id) ? '' : 'Purchase the ' + (id === 'advanced' ? 'Advanced' : 'Intermediate') + ' Expedition in the dive shop';
        }
        function cond(id) { return career.condition[id] == null ? 100 : career.condition[id]; }

        // Both purchases are required for CCR. Open circuit always remains available.
        function rebreatherAvailable() { return owns('rebreather') && hasCert('rebreather'); }
        function rebreatherActive() { return rebreatherAvailable() && career.useRebreather === true; }
        function renderSelectedModeOptions(ccrSelected) {
          const ocPanel = document.getElementById('opencircuit-options');
          const ccrPanel = document.getElementById('rebreather-options');
          const ocSlot = document.getElementById('opencircuit-loadout-slot');
          const ccrSlot = document.getElementById('rebreather-loadout-slot');
          const checklistSlot = document.getElementById('rebreather-checklist-slot');
          const loadout = document.getElementById('breathing-loadout-section');
          if (!ocPanel || !ccrPanel || !ocSlot || !ccrSlot || !loadout) return;

          // Move the existing controls instead of cloning them: IDs and listeners stay unique.
          const target = ccrSelected ? ccrSlot : ocSlot;
          if (loadout.parentNode !== target) target.appendChild(loadout);
          const modWarning = document.getElementById('brief-mod-warning');
          if (modWarning && modWarning.parentNode !== target) target.appendChild(modWarning);
          const checklist = document.getElementById('ccr-briefing');
          if (checklist && checklistSlot && checklist.parentNode !== checklistSlot) checklistSlot.appendChild(checklist);

          ocPanel.classList.toggle('hidden', ccrSelected);
          ccrPanel.classList.toggle('hidden', !ccrSelected);
          ocPanel.setAttribute('aria-hidden', String(ccrSelected));
          ccrPanel.setAttribute('aria-hidden', String(!ccrSelected));
        }
        function renderBreathingModeSelector() {
          const panel = document.getElementById('breathing-mode-panel');
          if (!panel) return;
          const available = rebreatherAvailable();
          const active = rebreatherActive();
          renderSelectedModeOptions(active);
          const visible = available || owns('rebreather') || hasCert('rebreather');
          panel.classList.toggle('hidden', !visible);
          const ocBtn = document.querySelector('[data-breathing-mode="oc"]');
          const ccrBtn = document.querySelector('[data-breathing-mode="ccr"]');
          if (ocBtn) {
            ocBtn.classList.toggle('active', !active);
            ocBtn.setAttribute('aria-pressed', String(!active));
            ocBtn.setAttribute('aria-expanded', String(!active));
          }
          if (ccrBtn) {
            ccrBtn.classList.toggle('active', active);
            ccrBtn.setAttribute('aria-pressed', String(active));
            ccrBtn.setAttribute('aria-expanded', String(active));
            ccrBtn.disabled = !available;
            ccrBtn.title = available ? 'Dive the CCR rebreather' : 'Requires both Rebreather Diver certification and CCR equipment';
          }
          const status = document.getElementById('breathing-mode-status');
          if (status) {
            status.textContent = !available ? 'CCR LOCKED' : (active ? 'CCR SELECTED' : 'OPEN CIRCUIT');
            status.className = 'font-mono-tech text-[10px] font-bold px-2.5 py-1 rounded-full border ' +
              (active ? 'border-emerald-400/70 bg-emerald-950 text-emerald-300' : 'border-slate-600 bg-slate-900 text-slate-300');
          }
          const help = document.getElementById('breathing-mode-help');
          if (help) {
            help.textContent = !available
              ? 'CCR requires both the Rebreather Diver certification and the CCR Rebreather equipment. Open circuit remains available.'
              : (active
                ? (game.hasPony ? 'CCR selected • complete all four loop checks before launch • $45 consumables.' : 'CCR selected • equip the ' + activeBailoutTank().label + ' bailout and complete all four loop checks before launch.')
                : 'Open circuit selected • standard regulator, gas consumption and audio • no $45 CCR charge or loop checklist.');
          }
        }
        function setRebreatherMode(useCcr) {
          const requested = useCcr === true;
          if (requested && !rebreatherAvailable()) {
            showToast('CCR REQUIRES BOTH THE REBREATHER CERTIFICATION AND EQUIPMENT', 'amber');
            renderBreathingModeSelector();
            return false;
          }
          career.useRebreather = requested;
          if (requested) {
            const currentOc = TANKS.find(function (t) { return t.id === game.selectedTank.id; });
            if (currentOc) game.selectedOcTank = currentOc;
            game.selectedTank = game.selectedCcrTank;
          } else {
            const currentCcr = CCR_TANKS.find(function (t) { return t.id === game.selectedTank.id; });
            if (currentCcr) game.selectedCcrTank = currentCcr;
            game.selectedTank = game.selectedOcTank;
          }
          if (!game.leadManual) game.leadWeightLbs = recommendedLeadLbs();
          save();
          renderBreathingModeSelector();
          updateBriefingUI();
          showToast(requested ? 'REBREATHER SELECTED — COMPLETE CCR PRE-DIVE CHECKS' : 'OPEN CIRCUIT SELECTED — CCR CHARGES AND CHECKS OFF', requested ? 'cyan' : 'emerald');
          return true;
        }
        function maxDepthFt() { return hasCert('deep') ? 125 : 100; }
        function siteIdx() { const i = DIVE_SITES.indexOf(game.site); return i < 0 ? 0 : i; }
        function siteInfo(i) { return SITE_INFO[i] || SITE_INFO[0]; }

        function pickSite() {
          const open = [];
          for (let i = 0; i < DIVE_SITES.length; i++) if (career.sites.indexOf(i) >= 0) open.push(i);
          const pick = open.length ? open[Math.floor(Math.random() * open.length)] : 0;
          return DIVE_SITES[pick];
        }
        function ownsSite(i) { return !!DIVE_SITES[i] && career.sites.indexOf(i) >= 0; }
        function refreshSites() {
          const select = document.getElementById('select-dive-site');
          select.replaceChildren();
          DIVE_SITES.forEach(function (site, i) {
            const option = document.createElement('option');
            option.value = String(i);
            option.disabled = !ownsSite(i);
            option.textContent = site.name + (option.disabled ? ' — Locked · ' + money(siteInfo(i).unlock) : '');
            select.appendChild(option);
          });
          select.value = String(siteIdx());
        }

        // --- sim effect hooks -------------------------------------------------
        function comfortF() {
          if (owns('drysuit') && hasCert('drysuit')) return 42 + (100 - cond('drysuit')) * 0.25;
          return game.suit.comfortF;
        }
        function sacMultiplier() {
          let m = 1 + (100 - cond('reg')) * 0.004;
          return m;
        }
        function dpvDrainMult() { return 1 + (100 - cond('dpv')) * 0.01; }
        function applyOwnership() {
          if (!owns('dpv')) game.hasDpv = false;
          if (!owns('pony')) game.hasPony = false;
          if (!ownsTank(game.selectedOcTank.id)) game.selectedOcTank = TANKS[0];
          game.selectedTank = rebreatherActive() ? game.selectedCcrTank : game.selectedOcTank;
          if (!ownsMix(game.selectedMix.id)) game.selectedMix = GAS_MIXES[0];
          if (!ownsTier(game.difficulty)) game.difficulty = ownsTier('intermediate') ? 'intermediate' : 'beginner';
        }

        // --- money ------------------------------------------------------------
        function quote() {
          const si = siteInfo(siteIdx());
          const lines = [];
          lines.push({ label: 'Boat charter — ' + game.site.name, amt: si.charter });
          const fill = (TANK_FILL[game.selectedTank.id] || 10) + (MIX_FILL[game.selectedMix.id] || 0);
          lines.push({ label: 'Gas fill — ' + game.selectedTank.name + ' / ' + game.selectedMix.badge, amt: fill });
          if (rebreatherActive()) {
            lines.push({ label: 'CCR consumables — fresh sorb', amt: 35 });
            lines.push({ label: 'CCR O2 + cell reserve', amt: CCR_DIVE_COST - 35 });
          }
          let total = 0;
          lines.forEach(function (l) { total += l.amt; });
          return { lines: lines, total: total };
        }

        function payout(total, bonus = 0) {
          const mult = siteInfo(siteIdx()).mult;
          const credited = Math.round(total * mult) + bonus;
          career.wallet += credited;
          career.earned += credited;
          career.dives += 1;
          if (!game.tierDiveRecorded) {
            // Entry alone does not count: finish an actual submerged dive without a fatal incident.
            TierProgression.recordDive(career, game.activeDiveTier, !game.incidentCause && game.maxDepth >= 10);
            game.tierDiveRecorded = true;
          }
          SERVICEABLE.forEach(function (s) {
            const ownedItem = s.id === 'reg' || owns(s.id);
            const usedItem = s.id !== 'rebreather' || rebreatherActive();
            if (ownedItem && usedItem) career.condition[s.id] = Math.max(0, cond(s.id) - s.wear);
          });
          save();
          refreshWalletUI();
          renderDebriefWallet();
          return credited;
        }

        // --- DOM: wallet chips, shop, checkout --------------------------------
        function money(n) { return '$' + Math.round(n).toLocaleString(); }
        function el(tag, cls, text) {
          const e = document.createElement(tag);
          if (cls) e.className = cls;
          if (text != null) e.textContent = text;
          return e;
        }

        const shopEl = el('div', 'apex-shop mb-2');
        shopEl.id = 'economy-shop';
        const checkoutEl = el('div', 'hidden fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-sm');
        checkoutEl.id = 'economy-checkout';
        checkoutEl.classList.add('expedition-overlay');

        function walletChip(id) {
          const chip = el('span', 'cash-wallet');
          chip.id = id;
          return chip;
        }
        function renderCashWallet(node) {
          node.classList.add('cash-wallet');
          node.setAttribute('role', 'group');
          node.setAttribute('aria-label', 'In-game wallet: ' + money(career.wallet));
          const badge = el('span', 'cash-wallet-symbol', '$');
          badge.setAttribute('aria-hidden', 'true');
          const copy = el('span', 'cash-wallet-copy');
          copy.appendChild(el('span', 'cash-wallet-label', 'DIVE CASH · IN-GAME'));
          copy.appendChild(el('span', 'cash-wallet-value', money(career.wallet)));
          node.replaceChildren(badge, copy);
        }
        const walletSplash = walletChip('economy-wallet-splash');
        const walletBrief = walletChip('economy-wallet-brief');
        function refreshWalletUI() {
          renderCashWallet(walletSplash);
          renderCashWallet(walletBrief);
          const w = document.getElementById('economy-wallet-debrief');
          if (w) w.textContent = 'Career wallet: ' + money(career.wallet) + '  •  dives: ' + career.dives;
          const sw = document.getElementById('economy-shop-wallet');
          if (sw) renderCashWallet(sw);
        }
        function renderDebriefWallet() {
          const anchor = document.getElementById('debrief-value');
          if (!anchor) return;
          let w = document.getElementById('economy-wallet-debrief');
          if (!w) {
            w = el('div', 'text-[10px] font-mono-tech text-slate-400 mt-0.5');
            w.id = 'economy-wallet-debrief';
            anchor.parentNode.appendChild(w);
          }
          refreshWalletUI();
        }

        function makeShopBtn() {
          const b = el('button', 'px-4 py-2.5 rounded-xl bg-amber-950/80 hover:bg-amber-900 border border-amber-400/50 text-amber-200 font-mono-tech text-xs font-bold tracking-wider cursor-pointer transition', 'DIVE SHOP');
          b.type = 'button';
          b.addEventListener('click', function () { openShop(); });
          return b;
        }

        // Apex Oceanic Dive Shop panel
        const shopPanel = el('div', 'apex-shop-panel');
        shopEl.appendChild(shopPanel);
        const shopHead = el('div', 'apex-shop-head');
        const shopBrand = el('div', 'apex-shop-brand');
        shopBrand.setAttribute('aria-label', 'Apex Oceanic Dive Shop');
        const shopLogo = el('div', 'apex-shop-logo apex-shop-sign');
        const shopSign = el('img');
        shopSign.src = 'assets/dive-shop-flag-sign.webp';
        shopSign.alt = 'Apex Oceanic Dive Shop — weathered red-and-white diver-down flag sign';
        shopSign.width = 2060;
        shopSign.height = 763;
        shopSign.decoding = 'async';
        shopLogo.appendChild(shopSign);
        shopBrand.appendChild(shopLogo);
        const shopBrandText = el('div', 'apex-shop-brand-text');
        shopBrandText.appendChild(el('div', 'apex-shop-eyebrow', 'Your local dive headquarters'));
        shopBrandText.appendChild(el('h2', 'apex-shop-title', 'Dive Shop'));
        shopBrandText.appendChild(el('div', 'apex-shop-tagline', 'Gear • Gas • Good Advice'));
        shopBrand.appendChild(shopBrandText);
        shopHead.appendChild(shopBrand);
        const shopHeadActions = el('div', 'apex-shop-actions');
        const shopWallet = el('div', 'font-mono-tech text-sm font-bold');
        shopWallet.id = 'economy-shop-wallet';
        shopHeadActions.appendChild(shopWallet);
        const shopClose = el('button', 'apex-shop-collapse', 'BACK TO DIVE PLAN');
        shopClose.type = 'button';
        shopClose.addEventListener('click', function () { if (shopOpen) closeShop(); else openShop(); });
        shopHeadActions.appendChild(shopClose);
        shopHead.appendChild(shopHeadActions);
        shopPanel.appendChild(shopHead);
        const shopStats = el('div', 'apex-shop-stats');
        shopPanel.appendChild(shopStats);
        const shopTabs = el('div', 'apex-shop-tabs');
        shopPanel.appendChild(shopTabs);
        const shopList = el('div', 'apex-shop-list');
        shopPanel.appendChild(shopList);
        const shopFooter = el('div', 'apex-shop-footer', "Thanks for shopping local. See you at the water's edge.");
        shopPanel.appendChild(shopFooter);

        const TABS = ['TANKS & GAS', 'GEAR', 'CERTIFICATIONS', 'DIVE SITES', 'TIERS', 'SERVICE'];
        let shopTab = 0;

        let shopOpen = false;
        let planningPanel, planningFooter, planTab, storeTab;
        function setShopOpen(open) {
          shopOpen = open;
          shopEl.hidden = !open;
          if (planningPanel) {
            planningPanel.hidden = open;
            planningFooter.classList.toggle('hidden', open);
            planTab.setAttribute('aria-selected', String(!open));
            storeTab.setAttribute('aria-selected', String(open));
            planTab.tabIndex = open ? -1 : 0;
            storeTab.tabIndex = open ? 0 : -1;
          }
          if (open) renderShop();
          refreshWalletUI();
        }
        function openShop() { window.MegAnalytics?.track('dive_shop_open'); setShopOpen(true); }
        function closeShop() {
          setShopOpen(false);
          applyOwnership();
          refreshLocks();
          refreshDepthLimit();
          refreshWalletUI();
          updateBriefingUI();
          save();
        }

        function itemRow(title, sub, rightNode) {
          const row = el('div', 'apex-shop-item');
          const left = el('div', 'apex-shop-item-copy');
          left.appendChild(el('div', 'apex-shop-item-title', title));
          left.appendChild(el('div', 'apex-shop-item-sub', sub));
          row.appendChild(left);
          row.appendChild(rightNode);
          return row;
        }
        function buyBtn(label, enabled, fn) {
          const b = el('button', 'apex-buy-btn', label);
          b.type = 'button';
          b.disabled = !enabled;
          if (enabled) b.addEventListener('click', fn);
          else b.title = 'Locked: check cert requirements and keep ' + money(MIN_RESERVE) + ' reserved for dive costs';
          return b;
        }
        function affordable(n) { return career.wallet - n >= MIN_RESERVE; }
        function spend(amount, what) {
          if (game.phase !== 'briefing') { showToast('Upgrades & purchases happen on the dive plan for a new site.', 'amber'); return false; }
          if (career.wallet - amount < MIN_RESERVE) {
            showToast('Keep at least ' + money(MIN_RESERVE) + ' reserved for charters & fills.', 'amber');
            return false;
          }
          career.wallet -= amount;
          career.spent += amount;
          save();
          showToast('Purchased: ' + what, 'cyan');
          return true;
        }

        function renderShop() {
          refreshWalletUI();
          const loadout = [];
          TANKS.forEach(function (t) { if (ownsTank(t.id)) loadout.push(t.id); });
          if (owns('rebreather')) loadout.push('CCR 2L/3L diluent');
          loadout.push(hasCert('nitrox') ? 'Nitrox' : 'Air only');
          if (owns('pony')) loadout.push('Pony');
          GEAR.forEach(function (g) { if (owns(g.id)) loadout.push(g.name); });
          CERTS.forEach(function (c) { if (hasCert(c.id)) loadout.push(c.name + ' cert'); });
          shopStats.textContent = 'Your loadout: ' + loadout.join(' • ') + '  |  dives: ' + career.dives + '  •  earned: ' + money(career.earned) + '  •  spent: ' + money(career.spent) +
            (hasCert('deep') ? '' : '  •  depth limited to 100 ft (Deep Diver cert)');
          shopTabs.innerHTML = '';
          TABS.forEach(function (t, i) {
            const b = el('button', 'apex-shop-tab' + (i === shopTab ? ' active' : ''), t);
            b.type = 'button';
            b.addEventListener('click', function () { shopTab = i; renderShop(); });
            shopTabs.appendChild(b);
          });
          shopList.innerHTML = '';
          if (shopTab === 0) renderTanksGas();
          else if (shopTab === 1) renderGear();
          else if (shopTab === 2) renderCerts();
          else if (shopTab === 3) renderSites();
          else if (shopTab === 4) renderTiers();
          else renderService();
        }

        function renderTanksGas() {
          TANKS.forEach(function (t) {
            const owned = ownsTank(t.id);
            const sub = t.cuft + ' cu ft @ ' + t.maxPsi + ' psi  •  fill ' + money(TANK_FILL[t.id] || 10) + ' air / +' + money(14) + ' nitrox  •  ' + t.desc;
            const price = t.id === 'HP100' ? 675 : 975;
            const equipped = game.selectedTank.id === t.id;
            shopList.appendChild(itemRow(t.name, sub, owned
              ? el('span', 'shrink-0 font-mono-tech text-xs font-bold ' + (equipped ? 'text-cyan-300' : 'text-emerald-300'), equipped ? 'EQUIPPED' : 'OWNED')
              : buyBtn(money(price), affordable(price), function () {
                  if (spend(price, t.name)) { career.owned.push(t.id); game.selectedTank = t; game.selectedOcTank = t; save(); renderShop(); refreshLocks(); }
                })));
          });
          GAS_MIXES.forEach(function (m) {
            const ok = ownsMix(m.id);
            const sub = 'MOD ' + m.mod + ' ft  •  fill surcharge ' + money(MIX_FILL[m.id] || 0) + '  •  ' + m.desc +
              (m.id === 'AIR' ? '' : (ok ? '  •  nitrox certified' : '  •  requires Nitrox Diver cert'));
            shopList.appendChild(itemRow(m.name, sub, el('span', 'shrink-0 font-mono-tech text-xs font-bold ' + (ok ? 'text-emerald-300' : 'text-slate-500'), ok ? (m.id === 'AIR' ? 'STANDARD' : 'CERTIFIED') : 'LOCKED')));
          });
        }

        function renderGear() {
          GEAR.forEach(function (g) {
            const owned = owns(g.id);
            const certOk = !g.cert || hasCert(g.cert);
            let sub = g.desc + '  •  service ' + money(g.service);
            if (g.cert && !certOk) sub += '  •  requires ' + g.cert + ' cert';
            let right;
            if (owned) {
              right = el('span', 'shrink-0 font-mono-tech text-xs font-bold text-emerald-300', 'OWNED ' + Math.round(cond(g.id)) + '%');
            } else {
              right = buyBtn(money(g.price), certOk && affordable(g.price), function () {
                if (spend(g.price, g.name)) {
                  career.owned.push(g.id);
                  if (g.id === 'dpv') game.hasDpv = true;
                  save(); renderShop(); refreshLocks();
                }
              });
            }
            shopList.appendChild(itemRow(g.name, sub, right));
          });
        }

        function renderCerts() {
          shopList.appendChild(el('p', 'certification-shop-note', 'Earn simulator certifications by passing a four-question test. All answers must be correct. Retries are free; the in-game fee is charged only on a pass.'));
          CERTS.forEach(function (cert) {
            const owned = hasCert(cert.id);
            const actions = el('div', 'certification-shop-actions');
            if (owned) actions.appendChild(el('span', 'text-xs text-emerald-300', 'CERTIFIED'));
            const button = buyBtn(owned ? 'Review test' : 'Take test · ' + money(cert.price), owned || affordable(cert.price), function () {
              openCertificationTest(cert);
            });
            actions.appendChild(button);
            shopList.appendChild(itemRow(cert.name, cert.desc, actions));
          });
        }

        // The native dialog supplies focus trapping, Escape handling, and an inert background.
        const certDialog = el('dialog', 'expedition-overlay certification-exam');
        certDialog.id = 'certification-exam';
        certDialog.setAttribute('aria-labelledby', 'certification-exam-title');
        certDialog.setAttribute('aria-describedby', 'certification-exam-scope');
        const certPanel = el('div', 'dive-panel');
        certDialog.appendChild(certPanel);
        document.body.appendChild(certDialog);
        let certReturnFocus = null;
        certDialog.addEventListener('close', function () {
          if (certReturnFocus && certReturnFocus.isConnected) certReturnFocus.focus();
          else if (storeTab) storeTab.focus();
        });
        function openCertificationTest(cert) {
          if (game.phase !== 'briefing' || certDialog.open) return;
          certReturnFocus = document.activeElement;
          const reviewing = hasCert(cert.id);
          const quiz = CertificationKnowledge.questions(cert.id);
          let answers = new Array(quiz.length).fill(null);
          let submitted = false;
          certPanel.replaceChildren();
          const head = el('div', 'certification-exam-head');
          const titleBlock = el('div');
          titleBlock.appendChild(el('div', 'expedition-dialog-eyebrow', 'APEX OCEANIC · KNOWLEDGE CHECK'));
          const title = el('h2', null, cert.name + (reviewing ? ' · Review' : ' · Test'));
          title.id = 'certification-exam-title';
          titleBlock.appendChild(title);
          head.appendChild(titleBlock);
          const close = el('button', 'expedition-secondary', 'Close');
          close.type = 'button';
          close.addEventListener('click', function () { certDialog.close(); });
          head.appendChild(close);
          certPanel.appendChild(head);
          const scope = el('p', 'certification-exam-scope', 'Simulator unlock only. This is not a real-world scuba qualification or a substitute for instructor-led training.');
          scope.id = 'certification-exam-scope';
          certPanel.appendChild(scope);
          certPanel.appendChild(el('p', 'certification-exam-terms', '4 questions · All 4 required · Free retries · ' + (reviewing ? 'Already certified: review is free.' : money(cert.price) + ' in-game fee, charged only after you pass.')));
          const form = el('form', 'certification-exam-form');
          certPanel.appendChild(form);
          const feedback = el('div', 'certification-exam-feedback');
          feedback.setAttribute('role', 'status');
          feedback.setAttribute('aria-live', 'polite');
          feedback.tabIndex = -1;
          const progress = el('p', 'certification-exam-progress', '0 of 4 answered');
          const fields = [];
          quiz.forEach(function (question, index) {
            const field = el('fieldset', 'certification-exam-question');
            field.appendChild(el('legend', null, (index + 1) + '. ' + question.prompt));
            // Shuffle the presentation, preserving canonical answer indices for grading.
            const order = question.options.map(function (_, i) { return i; });
            for (let i = order.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              const swap = order[i]; order[i] = order[j]; order[j] = swap;
            }
            order.forEach(function (option) {
              const label = el('label', 'certification-exam-option');
              const input = el('input');
              input.type = 'radio'; input.name = 'cert-answer-' + index;
              input.value = String(option); input.required = true;
              input.addEventListener('change', function () {
                answers[index] = option;
                const count = answers.filter(function (answer) { return answer !== null; }).length;
                progress.textContent = count + ' of ' + quiz.length + ' answered';
                submit.disabled = !CertificationKnowledge.grade(cert.id, answers).complete;
              });
              label.appendChild(input);
              label.appendChild(el('span', null, question.options[option]));
              field.appendChild(label);
            });
            fields.push(field);
            form.appendChild(field);
          });
          form.appendChild(feedback);
          const actions = el('div', 'certification-exam-actions');
          actions.appendChild(progress);
          const submit = el('button', 'expedition-action', 'Submit test');
          submit.type = 'submit'; submit.disabled = true;
          const retry = el('button', 'expedition-secondary', 'Retry test');
          retry.type = 'button'; retry.hidden = true;
          retry.addEventListener('click', function () {
            certDialog.close(); openCertificationTest(cert);
          });
          const bottomClose = el('button', 'expedition-secondary', 'Close');
          bottomClose.type = 'button';
          bottomClose.addEventListener('click', function () { certDialog.close(); });
          actions.appendChild(bottomClose);
          actions.appendChild(retry);
          actions.appendChild(submit);
          form.appendChild(actions);
          form.addEventListener('submit', function (event) {
            event.preventDefault();
            if (submitted || game.phase !== 'briefing') return;
            const assessed = CertificationKnowledge.grade(cert.id, answers);
            if (!assessed.complete) return;
            submitted = true;
            const result = CertificationKnowledge.complete(career, cert.id, answers, cert.price, MIN_RESERVE);
            submit.disabled = true;
            fields.forEach(function (field, i) {
              field.disabled = true;
              const correct = answers[i] === quiz[i].answer;
              field.classList.add(correct ? 'is-correct' : 'is-incorrect');
              field.appendChild(el('p', 'certification-exam-explanation', (correct ? 'Correct. ' : 'Correct answer: ' + quiz[i].options[quiz[i].answer] + '. ') + quiz[i].explanation));
            });
            if (result.status === 'awarded') {
              save(); renderShop(); applyOwnership(); refreshLocks(); refreshDepthLimit(); refreshWalletUI(); renderDifficultyCards(); updateBriefingUI();
              feedback.textContent = '4/4 — ' + cert.name + ' unlocked. ' + money(cert.price) + ' in-game fee paid. ' + cert.desc;
              feedback.classList.add('is-passed');
              showToast(cert.name.toUpperCase() + ' — TEST PASSED', 'emerald');
            } else if (result.status === 'owned') {
              feedback.textContent = '4/4 — Review passed. Your certification stays unlocked. No fee charged.';
              feedback.classList.add('is-passed');
            } else if (result.status === 'funds') {
              feedback.textContent = '4/4 — Knowledge check passed, but the unlock needs ' + money(cert.price) + ' plus ' + money(MIN_RESERVE) + ' kept for diving. No fee charged. Return when your wallet covers both.';
              retry.hidden = false;
            } else {
              feedback.textContent = result.correct + '/' + result.total + ' — Review the explanations, then retry for 4/4. No fee charged.';
              retry.hidden = false;
            }
            submit.hidden = true;
            bottomClose.textContent = 'Continue';
            if (result.status === 'awarded' || result.status === 'owned') {
              bottomClose.classList.replace('expedition-secondary', 'expedition-action');
            }
            progress.textContent = result.correct + ' of ' + result.total + ' correct';
            feedback.focus();
          });
          certDialog.showModal();
          title.tabIndex = -1; title.focus();
        }

        function renderSites() {
          DIVE_SITES.forEach(function (s, i) {
            const info = siteInfo(i);
            const open = career.sites.indexOf(i) >= 0;
            const sub = s.note + '  •  charter ' + money(info.charter) + '/dive  •  fossil value x' + info.mult.toFixed(2);
            shopList.appendChild(itemRow(s.name, sub, open
              ? el('span', 'shrink-0 font-mono-tech text-xs font-bold text-emerald-300', 'OPEN')
              : buyBtn('UNLOCK ' + money(info.unlock), affordable(info.unlock), function () {
                  if (spend(info.unlock, s.name)) { career.sites.push(i); save(); renderShop(); refreshSites(); }
                })));
          });
        }

        function renderTiers() {
          TIERS.forEach(function (tier) {
            const purchased = career.tiers.indexOf(tier.id) >= 0;
            const unlocked = ownsTier(tier.id);
            const missing = TierProgression.missing(career, tier.id);
            let sub = tier.desc + '  •  Requires Nitrox Diver certification';
            if (tier.id === 'advanced') {
              sub += ' + Intermediate Expedition + 1 completed Intermediate dive (' + career.tierDives.intermediate + '/1)';
            }
            if (missing.length) sub += '  •  Still needed: ' + missing.join(' + ');
            let action;
            if (purchased) {
              action = el('span', 'shrink-0 font-mono-tech text-xs font-bold ' + (unlocked ? 'text-emerald-300' : 'text-amber-300'), unlocked ? 'UNLOCKED' : 'PURCHASED · REQUIREMENTS PENDING');
            } else {
              action = buyBtn('UNLOCK ' + money(tier.price), missing.length === 0 && affordable(tier.price), function () {
                // Recheck at purchase time as well as when rendering the button.
                const stillMissing = TierProgression.missing(career, tier.id);
                if (stillMissing.length) { showToast(tierLockReason(tier.id), 'amber'); return; }
                if (career.tiers.indexOf(tier.id) >= 0) return;
                if (spend(tier.price, tier.name)) { career.tiers.push(tier.id); save(); renderShop(); renderDifficultyCards(); }
              });
              if (missing.length) action.title = tierLockReason(tier.id);
            }
            shopList.appendChild(itemRow(tier.name, sub, action));
          });
        }

        function renderService() {
          SERVICEABLE.forEach(function (s) {
            const ownedItem = s.id === 'reg' || owns(s.id);
            if (!ownedItem) return;
            const c = Math.round(cond(s.id));
            const sub = s.desc + '  •  condition ' + c + '%  •  wear ' + s.wear + '%/dive';
            shopList.appendChild(itemRow(s.name, sub, buyBtn('SERVICE ' + money(s.service), c < 100 && affordable(s.service), function () {
              if (spend(s.service, s.name + ' service')) { career.condition[s.id] = 100; save(); renderShop(); }
            })));
          });
        }

        // Checkout modal
        const coPanel = el('div', 'dive-panel checkout-panel rounded-2xl max-w-md w-full p-5 border border-cyan-400/50');
        checkoutEl.appendChild(coPanel);
        coPanel.appendChild(el('div', 'expedition-dialog-eyebrow', 'APEX OCEANIC · EXPEDITION DESK'));
        coPanel.appendChild(el('h2', 'text-lg font-bold text-white mb-1', 'PRE-DIVE CHECKOUT'));
        coPanel.appendChild(el('p', 'expedition-dialog-intro', 'Your charter and gas, ready for the next adventure.'));
        const coRows = el('div', 'checkout-line-items flex flex-col gap-1.5 my-3');
        coPanel.appendChild(coRows);
        const coTotal = el('div', 'font-mono-tech text-sm font-bold text-white border-t border-cyan-500/25 pt-2');
        coTotal.classList.add('checkout-total');
        coPanel.appendChild(coTotal);
        const coWallet = el('div', 'font-mono-tech text-xs text-amber-300 mt-1');
        coWallet.classList.add('checkout-wallet');
        coPanel.appendChild(coWallet);
        coPanel.appendChild(el('div', 'checkout-reminder text-[11px] font-mono-tech text-emerald-300 mt-2', 'Reminder: find teeth and fossils on this dive to add money back to your account.'));
        const coWarn = el('div', 'checkout-warning text-[11px] font-mono-tech text-red-400 mt-2 hidden');
        coPanel.appendChild(coWarn);
        const coBtns = el('div', 'checkout-actions flex justify-end gap-2 mt-4');
        coPanel.appendChild(coBtns);
        const coCancel = el('button', 'px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-mono-tech text-xs font-bold cursor-pointer', 'CANCEL');
        coCancel.type = 'button';
        coCancel.addEventListener('click', function () { checkoutEl.classList.add('hidden'); });
        const coConfirm = el('button', 'px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-mono-tech text-xs font-extrabold cursor-pointer', 'PAY & DIVE ▼');
        coConfirm.type = 'button';
        coBtns.classList.add('expedition-dialog-actions');
        coCancel.classList.add('expedition-secondary');
        coConfirm.classList.add('expedition-action');
        coBtns.appendChild(coCancel);
        coBtns.appendChild(coConfirm);
        document.body.appendChild(checkoutEl);

        let approved = false;
        let pendingRep = false;
        coConfirm.addEventListener('click', function () {
          const q = quote();
          if (career.wallet < q.total) return;
          approved = true;
          checkoutEl.classList.add('hidden');
          startDive(pendingRep);
        });

        function cheapestDiveCost() {
          let minCharter = Infinity;
          career.sites.forEach(function (i) { minCharter = Math.min(minCharter, siteInfo(i).charter); });
          if (!isFinite(minCharter)) minCharter = 85;
          return minCharter + (TANK_FILL.AL80 || 8);
        }
        function ensureFare() {
          // Never strand a diver: if the wallet cannot cover the cheapest
          // charter + fill, the shop extends credit for one basic trip.
          const fare = cheapestDiveCost();
          if (career.wallet < fare) {
            career.wallet = fare;
            save();
            showToast('DIVE SHOP CREDIT — a basic charter & fill is covered. Find teeth to add money back!', 'cyan');
            refreshWalletUI();
          }
        }
        function tryCharge(isRep) {
          if (approved) {
            approved = false;
            const q = quote();
            career.wallet -= q.total;
            career.spent += q.total;
            save();
            refreshWalletUI();
            return true;
          }
          pendingRep = isRep;
          ensureFare();
          renderCheckout();
          checkoutEl.classList.remove('hidden');
          return false;
        }
        function renderCheckout() {
          const q = quote();
          coRows.innerHTML = '';
          q.lines.forEach(function (l) {
            const row = el('div', 'flex justify-between text-xs font-mono-tech text-slate-300');
            row.appendChild(el('span', null, l.label));
            row.appendChild(el('span', 'text-white font-bold', money(l.amt)));
            coRows.appendChild(row);
          });
          coTotal.textContent = 'TOTAL DUE: ' + money(q.total);
          coWallet.textContent = 'Wallet ' + money(career.wallet) + '  →  ' + money(career.wallet - q.total) + ' after this dive';
          const short = career.wallet < q.total;
          coWarn.classList.toggle('hidden', !short);
          coWarn.textContent = short ? 'Insufficient funds. Cancel, visit the dive shop, or choose a cheaper site / gas.' : '';
          coConfirm.disabled = short;
          coConfirm.classList.toggle('opacity-40', short);
        }

        // Ownership locks on the briefing tank/mix slot buttons
        function refreshLocks() {
          const tankOptions = rebreatherActive() ? CCR_TANKS : TANKS;
          document.querySelectorAll('[data-tank]').forEach(function (b) {
            const t = tankOptions[Number(b.dataset.tank)];
            if (!t) return;
            const ok = ownsTank(t.id);
            b.classList.toggle('opacity-40', !ok);
            b.title = ok ? t.name : t.name + ' — buy it in the dive shop';
          });
          document.querySelectorAll('[data-mix]').forEach(function (b) {
            const m = GAS_MIXES[Number(b.dataset.mix)];
            if (!m) return;
            const ok = ownsMix(m.id);
            b.classList.toggle('opacity-40', !ok);
            b.title = ok ? m.name : m.name + ' — requires Nitrox Diver cert';
          });
          renderBreathingModeSelector();
        }
        function refreshDepthLimit() {
          const cap = maxDepthFt();
          if (inputBriefDepth) {
            inputBriefDepth.max = String(cap);
            if (game.bottomDepth > cap) {
              game.bottomDepth = cap;
              inputBriefDepth.value = String(cap);
            }
          }
        }

        // Separate planning and shopping into accessible tabs, preserving form state.
        function injectUI() {
          const splashIn = document.getElementById('btn-splash-in');
          const footer = splashIn && splashIn.parentNode;
          const panel = footer && footer.parentNode;
          if (panel) {
            const header = panel.firstElementChild;
            planningFooter = footer;
            planningPanel = el('div');
            planningPanel.id = 'dive-plan-panel';
            planningPanel.setAttribute('role', 'tabpanel');
            planningPanel.setAttribute('aria-labelledby', 'dive-plan-tab');
            planningPanel.tabIndex = 0;
            while (header.nextSibling && header.nextSibling !== footer) planningPanel.appendChild(header.nextSibling);
            const tabs = el('div', 'planning-tabs');
            tabs.setAttribute('role', 'tablist');
            tabs.setAttribute('aria-label', 'Dive planning');
            planTab = el('button', 'planning-tab', 'DIVE PLAN');
            const planDiver = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            planDiver.setAttribute('class', 'planning-diver-icon');
            planDiver.setAttribute('aria-hidden', 'true');
            planDiver.setAttribute('focusable', 'false');
            const planDiverUse = document.createElementNS('http://www.w3.org/2000/svg', 'use');
            planDiverUse.setAttribute('href', '#scuba-diver');
            planDiver.appendChild(planDiverUse);
            planTab.prepend(planDiver);
            storeTab = el('button', 'planning-tab planning-tab-shop-sign');
            storeTab.setAttribute('aria-label', 'Dive Shop — get upgrades, gear, gas, and certifications');
            storeTab.title = 'Apex Oceanic Dive Shop — gear, gas, and certifications';
            const shopTabSign = el('img');
            shopTabSign.src = 'assets/dive-shop-flag-sign.webp';
            shopTabSign.alt = '';
            shopTabSign.setAttribute('aria-hidden', 'true');
            shopTabSign.width = 2060;
            shopTabSign.height = 763;
            shopTabSign.decoding = 'async';
            storeTab.appendChild(shopTabSign);
            const shopTabNote = el('span', 'planning-shop-upgrades');
            shopTabNote.setAttribute('aria-hidden', 'true');
            shopTabNote.appendChild(el('strong', null, 'Get upgrades'));
            shopTabNote.appendChild(el('span', null, 'Gear · gas · certifications'));
            storeTab.appendChild(shopTabNote);
            [planTab, storeTab].forEach(function (tab, i) {
              tab.type = 'button';
              tab.id = i ? 'dive-shop-tab' : 'dive-plan-tab';
              tab.setAttribute('role', 'tab');
              tab.setAttribute('aria-controls', i ? 'economy-shop' : 'dive-plan-panel');
              tab.addEventListener('click', function () { if (i) openShop(); else closeShop(); });
              tab.addEventListener('keydown', function (event) {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
                event.preventDefault();
                const next = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : 1 - i;
                if (next) openShop(); else closeShop();
                (next ? storeTab : planTab).focus();
              });
              tabs.appendChild(tab);
            });
            shopEl.setAttribute('role', 'tabpanel');
            shopEl.setAttribute('aria-labelledby', 'dive-shop-tab');
            shopEl.tabIndex = 0;
            // Keep the wallet beside the shop entrance in one accessible header tablist.
            tabs.insertBefore(walletBrief, storeTab);
            header.appendChild(tabs);
            panel.insertBefore(planningPanel, footer);
            panel.insertBefore(shopEl, footer);
            shopClose.addEventListener('click', function () { planTab.focus(); });
          }
          document.querySelectorAll('[data-breathing-mode]').forEach(function (btn) {
            btn.addEventListener('click', function () { setRebreatherMode(btn.dataset.breathingMode === 'ccr'); });
          });
          renderBreathingModeSelector();
        }

        injectUI();
        applyOwnership();
        refreshSites();
        refreshLocks();
        refreshWalletUI();
        setShopOpen(false);
        ensureFare();

        return {
          tryCharge: tryCharge,
          payout: payout,
          pickSite: pickSite,
          ownsSite: ownsSite,
          refreshSites: refreshSites,
          ownsTank: ownsTank,
          ownsMix: ownsMix,
          ownsTier: ownsTier,
          tierLockReason: tierLockReason,
          maxDepthFt: maxDepthFt,
          comfortF: comfortF,
          sacMultiplier: sacMultiplier,
          rebreatherAvailable: rebreatherAvailable,
          rebreatherActive: rebreatherActive,
          setRebreatherMode: setRebreatherMode,
          rebreatherCondition: function () { return cond('rebreather'); },
          dpvDrainMult: dpvDrainMult,
          applyOwnership: applyOwnership,
          refreshLocks: refreshLocks,
          refreshDepthLimit: refreshDepthLimit,
          refreshWalletUI: refreshWalletUI,
          closeShop: closeShop
        };
      })();

      /* CCR_EXPERIMENT_START
         Playable electronic-CCR approximation. Units: feet, ATA, PSI, cu ft,
         real seconds for control response, and accelerated dive minutes for
         metabolism/scrubber use. This is a training game, not a deco planner. */
      CCR = (function () {
        const SP_VALUES = [null, 0.7, 1.0, 1.3];
        const O2_CYL_CUFT = 13.0;
        const O2_CYL_PSI = 3000;
        const SCRUBBER_RATING_MIN = 120;
        const byId = function (id) { return document.getElementById(id); };
        const clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
        const median3 = function (a) { return a.slice().sort(function (x, y) { return x - y; })[1]; };

        function activeLoop() { return game.ccrActive && !game.usingPony; }
        function preflightComplete() {
          const p = game.ccr.preflight;
          return !!(p.cells && p.loop && p.sorb && p.bailout && game.hasPony);
        }
        function targetSetpoint(depth) {
          const idx = game.ccr.setpointIdx;
          if (idx > 0) return SP_VALUES[idx];
          // Common game-scale profile: low setpoint shallow, higher on the ledge.
          return depth < 30 ? 0.7 : 1.2;
        }
        function setpointLabel() {
          const c = game.ccr;
          if (c.setpointIdx === 0) return 'AUTO ' + targetSetpoint(Math.max(0, -player.pos.y)).toFixed(1);
          return SP_VALUES[c.setpointIdx].toFixed(1);
        }
        function updateSpButtons() {
          document.querySelectorAll('[data-ccr-sp]').forEach(function (b) {
            b.classList.toggle('active', Number(b.dataset.ccrSp) === game.ccr.setpointIdx);
          });
          const help = byId('ccr-brief-sp-help');
          if (help) help.textContent = game.ccr.setpointIdx === 0
            ? 'AUTO: 0.7 below 30 ft / 1.2 on the ledge'
            : 'Manual SP ' + SP_VALUES[game.ccr.setpointIdx].toFixed(1) + ' • watch depth and CNS';
          const touch = byId('tbtn-ccr-sp-val');
          if (touch) touch.textContent = game.ccr.setpointIdx === 0 ? 'AUTO' : SP_VALUES[game.ccr.setpointIdx].toFixed(1);
        }
        function refreshBriefing() {
          const panel = byId('ccr-briefing');
          if (!panel) return;
          const on = Economy.rebreatherActive();
          panel.classList.toggle('hidden', !on);
          if (!on) return;
          const p = game.ccr.preflight;
          ['cells', 'loop', 'sorb', 'bailout'].forEach(function (key) {
            const box = byId('ccr-check-' + key);
            if (box) box.checked = !!p[key];
          });
          const ready = preflightComplete();
          const status = byId('ccr-brief-status');
          if (status) {
            status.textContent = ready ? 'READY FOR LOOP' : (game.hasPony ? 'CHECKLIST INCOMPLETE' : 'BAILOUT OFF');
            status.className = 'font-mono-tech text-[11px] font-bold px-2.5 py-1 rounded-full border ' +
              (ready ? 'bg-emerald-950 text-emerald-300 border-emerald-400/60' : 'bg-amber-950 text-amber-300 border-amber-400/60');
          }
          const warn = byId('ccr-brief-warning');
          if (warn) warn.textContent = game.hasPony
            ? activeBailoutTank().label + ' is your independent open-circuit bailout. [P] switches to it and ends the CCR dive.'
            : activeBailoutTank().label + ' bailout is OFF. Equip it in Optional Expedition Gear before diving CCR.';
          updateSpButtons();
        }
        function cycleSetpoint() {
          if (!Economy.rebreatherActive()) return;
          if (game.ccrActive && game.usingPony) {
            showToast('ON OPEN-CIRCUIT BAILOUT — CCR SETPOINT LOCKED', 'amber');
            return;
          }
          const c = game.ccr;
          c.setpointIdx = (c.setpointIdx + 1) % SP_VALUES.length;
          c.setpoint = targetSetpoint(Math.max(0, -player.pos.y));
          updateSpButtons();
          showToast('CCR SETPOINT: ' + setpointLabel(), 'cyan');
        }
        function applyModeUI() {
          const on = game.ccrActive;
          const hud = byId('ccr-hud');
          if (hud) hud.classList.toggle('hidden', !on);
          ['tbtn-ccr-sp', 'tbtn-ccr-o2', 'tbtn-ccr-dil'].forEach(function (id) {
            const b = byId(id);
            if (b) b.classList.toggle('hidden', !on);
          });
          const pony = byId('tbtn-pony');
          if (pony && pony.lastElementChild) pony.lastElementChild.textContent = on ? 'BAILOUT' : 'PONY';
          const tankLabel = byId('hud-tank-label');
          const mixLabel = byId('hud-mix-badge');
          if (tankLabel) tankLabel.textContent = on ? 'DIL ' + game.selectedTank.id : game.selectedTank.id;
          if (mixLabel) mixLabel.textContent = on ? 'CCR ' + game.selectedMix.badge : game.selectedMix.badge;
          updateSpButtons();
        }
        function start() {
          const on = Economy.rebreatherActive();
          game.ccrActive = on;
          const c = game.ccr;
          c.bailout = false;
          c.alarm = '';
          c.critical = false;
          c.fault = null;
          c.faultCell = -1;
          c.ventTimer = 0;
          c.prevAta = Math.max(0, -player.pos.y) / 33.0 + 1.0;
          c.setpoint = targetSetpoint(Math.max(0, -player.pos.y));
          c.ppo2 = Math.min(c.setpoint, c.prevAta * 0.95);
          c.displayPpo2 = c.ppo2;
          c.cells = [c.ppo2, c.ppo2, c.ppo2];
          c.o2CuFt = O2_CYL_CUFT;
          c.o2Psi = O2_CYL_PSI;
          c.scrubberMax = SCRUBBER_RATING_MIN;
          c.scrubberMin = SCRUBBER_RATING_MIN;
          game.usingPony = false;
          game.breathingO2 = false;

          // Rare unit faults scale with wear. Checklist completion is required
          // before launch; condition affects reliability, not sorb rating.
          const wear = 100 - Economy.rebreatherCondition();
          if (on && Math.random() < 0.008 + wear * 0.00065) {
            const kind = Math.random();
            if (kind < 0.45) {
              c.fault = 'cell';
              c.faultCell = Math.floor(Math.random() * 3);
            } else if (kind < 0.80) {
              c.fault = 'controller';
            } else {
              c.fault = 'flood';
            }
          }
          applyModeUI();
          updateHud();
        }
        function update(dt, depth, ata, diveDt) {
          if (!activeLoop()) { updateHud(); return; }
          const c = game.ccr;
          const condition = Economy.rebreatherCondition();
          const requestedSp = targetSetpoint(depth);
          const target = Math.min(requestedSp, ata * 0.98);
          const minutes = diveDt / 60.0;
          c.setpoint = requestedSp;

          // Ambient pressure changes the loop PPO2 before controller correction.
          if (c.prevAta > 0 && Math.abs(ata - c.prevAta) > 0.000001) c.ppo2 *= ata / c.prevAta;

          // Metabolic O2 is roughly workload-based and far less depth-sensitive
          // than open-circuit ventilation. Game-scaled from the existing SAC.
          const metabolicCuFt = game.sacRate * 0.035 * minutes;
          c.o2CuFt = Math.max(0, c.o2CuFt - metabolicCuFt);
          c.ppo2 = Math.max(0.03, c.ppo2 - metabolicCuFt * 0.10);

          const controllerOk = c.o2CuFt > 0 && c.fault !== 'controller';
          if (controllerOk) {
            const error = target - c.ppo2;
            c.ppo2 += error * Math.min(1, dt * (error > 0 ? 0.42 : 0.65));
            if (error > 0) c.o2CuFt = Math.max(0, c.o2CuFt - error * 0.0015 * dt);
          } else {
            c.ppo2 = Math.max(0.03, c.ppo2 - dt * (0.008 + game.exertion * 0.00012));
          }

          // Manual additions are deliberate controls, not automatic fixes.
          if (player.keys['KeyO'] && c.o2CuFt > 0) {
            c.ppo2 += dt * 0.11;
            c.o2CuFt = Math.max(0, c.o2CuFt - dt * 0.025);
          }
          if (player.keys['KeyU'] && game.psi > 0) {
            c.ppo2 = Math.max(0.03, c.ppo2 - dt * 0.16);
            const flushCuFt = dt * 0.02;
            game.psi = Math.max(0, game.psi - flushCuFt * game.selectedTank.maxPsi / game.selectedTank.cuft);
            c.ventTimer -= dt;
            if (c.ventTimer <= 0) {
              spawnCcrVentBubbles();
              audio.playCcrVent();
              c.ventTimer = 0.45;
            }
          }

          // Diluent makes up loop volume on descent; a tiny baseline accounts
          // for sampling/leaks. Ascent vents a small amount overboard.
          const deltaAta = Math.max(0, ata - c.prevAta);
          const diluentCuFt = deltaAta * 0.30 + minutes * 0.002;
          game.psi = Math.max(0, game.psi - diluentCuFt * game.selectedTank.maxPsi / game.selectedTank.cuft);
          if (ata < c.prevAta - 0.00001) {
            c.ventTimer -= dt;
            if (c.ventTimer <= 0) {
              spawnCcrVentBubbles();
              audio.playCcrVent();
              c.ventTimer = 1.4 + Math.random() * 1.8;
            }
          }
          c.prevAta = ata;
          c.ppo2 = clamp(c.ppo2, 0.03, ata * 1.02);

          // Three cells with voting. One failed cell is visible as an outlier;
          // the median remains usable, as on a properly functioning eCCR.
          const cells = [];
          for (let i = 0; i < 3; i++) {
            let reading = c.ppo2 + (Math.random() - 0.5) * 0.008;
            if (c.fault === 'cell' && i === c.faultCell) reading += i % 2 ? 0.28 : -0.22;
            cells.push(Math.max(0, reading));
          }
          c.cells = cells;
          c.displayPpo2 = median3(cells);

          // Scrubber rating is consumed faster by work, cold and worn seals.
          const wearFactor = 1 + (100 - condition) * 0.004;
          const drain = (0.65 + game.exertion / 70.0 + Math.max(0, -game.thermal) / 100.0) * wearFactor;
          c.scrubberMin = Math.max(0, c.scrubberMin - minutes * drain);
          if (c.scrubberMin <= 0) game.co2Buildup = Math.min(100, game.co2Buildup + dt * (7.0 + game.exertion * 0.05));
          if (c.fault === 'flood') game.co2Buildup = Math.min(100, game.co2Buildup + dt * 2.2);

          c.alarm = '';
          c.critical = false;
          if (c.fault === 'flood') {
            c.alarm = 'LOOP FLOOD — BAIL OUT [P]'; c.critical = true;
          } else if (c.o2CuFt <= 0) {
            c.alarm = 'O2 SUPPLY EMPTY — BAIL OUT [P]'; c.critical = true;
          } else if (game.psi <= 0) {
            c.alarm = 'DILUENT EMPTY — BAIL OUT [P]'; c.critical = true;
          } else if (c.ppo2 < 0.35) {
            c.alarm = 'LOW PPO2 — O2 FLUSH [O] OR BAIL OUT [P]'; c.critical = true;
          } else if (c.ppo2 > 1.60) {
            c.alarm = 'HIGH PPO2 — DIL FLUSH [U] OR ASCEND'; c.critical = true;
          } else if (c.scrubberMin <= 0) {
            c.alarm = 'SCRUBBER EXHAUSTED — BAIL OUT [P]'; c.critical = true;
          } else if (c.fault === 'controller') {
            c.alarm = 'O2 CONTROLLER FAULT — MONITOR / MANUAL O2 [O]';
          } else if (c.fault === 'cell') {
            c.alarm = 'O2 CELL DISAGREEMENT — MONITOR ALL 3 CELLS';
          } else if (c.scrubberMin < 20) {
            c.alarm = 'SORB LOW — ' + Math.ceil(c.scrubberMin) + ' MIN RATING LEFT';
          } else if (c.ppo2 < 0.50) {
            c.alarm = 'LOW PPO2 — ADD O2 [O]';
          } else if (c.ppo2 > 1.40) {
            c.alarm = 'HIGH PPO2 — WATCH CNS';
          }
          if (c.ppo2 < 0.50 || c.ppo2 > 1.60) game.ppo2Violated = true;
          c.o2Psi = Math.round(c.o2CuFt / O2_CYL_CUFT * O2_CYL_PSI);
          updateHud();
        }
        function updateHud() {
          const hud = byId('ccr-hud');
          if (!hud) return;
          hud.classList.toggle('hidden', !game.ccrActive);
          if (!game.ccrActive) return;
          const c = game.ccr;
          const loop = activeLoop();
          const setText = function (id, value) { const e = byId(id); if (e) e.textContent = value; };
          setText('ccr-mode', game.usingPony ? 'OC BAILOUT' : (c.fault ? 'LOOP • FAULT' : 'CCR LOOP'));
          setText('ccr-ppo2', loop ? c.displayPpo2.toFixed(2) : (game.selectedMix.fO2 * (Math.max(0, -player.pos.y) / 33.0 + 1.0)).toFixed(2));
          setText('ccr-cells', loop ? c.cells.map(function (v) { return v.toFixed(2); }).join(' │ ') : 'OPEN-CIRCUIT BAILOUT');
          setText('ccr-setpoint', game.usingPony ? 'OFF' : setpointLabel());
          setText('ccr-scrub', Math.round(c.scrubberMin / c.scrubberMax * 100) + '%');
          setText('ccr-scrub-time', Math.ceil(c.scrubberMin) + ' MIN');
          setText('ccr-o2', loop ? Math.round(c.o2Psi) : '--');
          setText('ccr-dil', Math.round(game.psi));
          setText('ccr-bailout', Math.round(game.ponyPsi));
          setText('hud-mod', loop ? 'LOOP' : game.selectedMix.mod);
          const ppo2El = byId('ccr-ppo2');
          if (ppo2El) ppo2El.className = 'ccr-big ' + (!loop ? 'oled-cyan' : (c.ppo2 < 0.50 || c.ppo2 > 1.40 ? 'oled-red blink-fast' : 'oled-green'));
          const scrubEl = byId('ccr-scrub');
          if (scrubEl) scrubEl.className = 'ccr-big ' + (c.scrubberMin <= 0 ? 'oled-red blink-fast' : (c.scrubberMin < 20 ? 'oled-amber' : 'oled-green'));
          const modeEl = byId('ccr-mode');
          if (modeEl) modeEl.className = 'font-bold ' + (game.usingPony ? 'oled-amber' : (c.critical ? 'oled-red blink-fast' : 'oled-green'));
          hud.classList.toggle('ccr-critical', !!(loop && c.critical));
        }

        ['cells', 'loop', 'sorb', 'bailout'].forEach(function (key) {
          const box = byId('ccr-check-' + key);
          if (box) box.addEventListener('change', function () {
            game.ccr.preflight[key] = box.checked;
            refreshBriefing();
          });
        });
        document.querySelectorAll('[data-ccr-sp]').forEach(function (b) {
          b.addEventListener('click', function () {
            game.ccr.setpointIdx = Number(b.dataset.ccrSp);
            game.ccr.setpoint = targetSetpoint(Math.max(0, -player.pos.y));
            refreshBriefing();
          });
        });
        const touchSp = byId('tbtn-ccr-sp');
        if (touchSp) touchSp.addEventListener('click', cycleSetpoint);
        refreshBriefing();

        return {
          start: start,
          update: update,
          updateHud: updateHud,
          refreshBriefing: refreshBriefing,
          preflightComplete: preflightComplete,
          cycleSetpoint: cycleSetpoint,
          targetSetpoint: targetSetpoint,
          activeLoop: activeLoop
        };
      })();
      /* CCR_EXPERIMENT_END */

      window.onload = function () {
        applyDifficultySliders();
        renderDifficultyCards();
        rollDiveSite();
        buildUnderwaterWorld();
        lastTime = performance.now();
        requestAnimationFrame(animate);
      };
    })();
  