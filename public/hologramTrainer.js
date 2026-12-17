// ==================== ЧАСТЬ 1 из 5: СТИЛИ ЖИВОГО НЕОНОВОГО SVG-ПЛЕЕРА ====================
(function () {
    'use strict';

    const STYLE_ID = 'bt-neon-player-styles';
    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const st = document.createElement('style');
        st.id = STYLE_ID;
        st.textContent =
            '.bt-player-wrap {' +
            '  margin: 10px 0 14px 0;' +
            '  border-radius: 16px;' +
            '  overflow: hidden;' +
            '  background: radial-gradient(circle at 50% 35%, rgba(14, 165, 233, 0.24) 0%, rgba(2, 8, 23, 0.98) 85%);' +
            '  border: 1px solid rgba(56, 189, 248, 0.5);' +
            '  box-shadow: inset 0 0 32px rgba(14, 165, 233, 0.2), 0 8px 24px rgba(0, 0, 0, 0.55);' +
            '  color: #ffffff;' +
            '}' +
            'body.theme-royal-gold .bt-player-wrap {' +
            '  background: radial-gradient(circle at 50% 35%, rgba(245, 158, 11, 0.25) 0%, rgba(28, 10, 4, 0.98) 85%);' +
            '  border: 1px solid rgba(253, 230, 138, 0.55);' +
            '  box-shadow: inset 0 0 32px rgba(245, 158, 11, 0.22), 0 8px 24px rgba(0, 0, 0, 0.55);' +
            '}' +
            '.bt-player-header {' +
            '  display: flex;' +
            '  align-items: center;' +
            '  justify-content: space-between;' +
            '  gap: 8px;' +
            '  padding: 10px 12px;' +
            '  background: rgba(0, 0, 0, 0.35);' +
            '  border-bottom: 1px solid rgba(255, 255, 255, 0.1);' +
            '}' +
            '.bt-player-badge {' +
            '  background: rgba(239, 68, 68, 0.28);' +
            '  border: 1px solid rgba(248, 113, 113, 0.6);' +
            '  color: #fecaca;' +
            '  border-radius: 8px;' +
            '  padding: 4px 9px;' +
            '  font-size: 11px;' +
            '  font-weight: 700;' +
            '  white-space: nowrap;' +
            '  overflow: hidden;' +
            '  text-overflow: ellipsis;' +
            '}' +
            '.bt-player-step {' +
            '  font-size: 12px;' +
            '  font-weight: 800;' +
            '  color: #38bdf8;' +
            '  white-space: nowrap;' +
            '}' +
            'body.theme-royal-gold .bt-player-step {' +
            '  color: #fde68a;' +
            '}' +
            '.bt-player-stage {' +
            '  position: relative;' +
            '  width: 100%;' +
            '  height: 250px;' +
            '}' +
            '.bt-player-stage svg {' +
            '  width: 100%;' +
            '  height: 100%;' +
            '  display: block;' +
            '}' +
            '.bt-player-timer-box {' +
            '  position: absolute;' +
            '  top: 10px;' +
            '  right: 12px;' +
            '  text-align: right;' +
            '  pointer-events: none;' +
            '}' +
            '.bt-player-timer {' +
            '  font-size: 26px;' +
            '  font-weight: 900;' +
            '  font-variant-numeric: tabular-nums;' +
            '  line-height: 1;' +
            '  text-shadow: 0 0 14px rgba(56, 189, 248, 0.75);' +
            '}' +
            'body.theme-royal-gold .bt-player-timer {' +
            '  text-shadow: 0 0 14px rgba(251, 191, 36, 0.75);' +
            '}' +
            '.bt-player-phase {' +
            '  margin-top: 4px;' +
            '  font-size: 10.5px;' +
            '  font-weight: 700;' +
            '  color: rgba(255, 255, 255, 0.88);' +
            '}' +
            '.bt-player-info {' +
            '  padding: 8px 12px;' +
            '  text-align: center;' +
            '  background: rgba(0, 0, 0, 0.25);' +
            '  border-top: 1px solid rgba(255, 255, 255, 0.08);' +
            '}' +
            '.bt-player-title {' +
            '  font-size: 15px;' +
            '  font-weight: 800;' +
            '  margin-bottom: 3px;' +
            '}' +
            '.bt-player-meta {' +
            '  font-size: 12px;' +
            '  color: rgba(255, 255, 255, 0.78);' +
            '}' +
            '.bt-player-controls {' +
            '  display: flex;' +
            '  align-items: center;' +
            '  justify-content: center;' +
            '  gap: 8px;' +
            '  padding: 10px 12px 12px;' +
            '  background: rgba(0, 0, 0, 0.38);' +
            '}' +
            '.bt-p-btn {' +
            '  border: 1px solid rgba(255, 255, 255, 0.28) !important;' +
            '  background: rgba(255, 255, 255, 0.12) !important;' +
            '  color: #ffffff !important;' +
            '  border-radius: 10px;' +
            '  padding: 8px 13px;' +
            '  font-size: 12.5px;' +
            '  font-weight: 700;' +
            '  cursor: pointer;' +
            '}' +
            '.bt-p-btn-main {' +
            '  background: linear-gradient(135deg, #0284c7, #0ea5e9) !important;' +
            '  border-color: #7dd3fc !important;' +
            '  min-width: 118px;' +
            '}' +
            'body.theme-royal-gold .bt-p-btn-main {' +
            '  background: linear-gradient(135deg, #b45309, #f59e0b) !important;' +
            '  border-color: #fde68a !important;' +
            '}' +
            '.bt-player-queue {' +
            '  display: flex;' +
            '  flex-direction: column;' +
            '  gap: 5px;' +
            '  padding: 8px 10px 10px;' +
            '  border-top: 1px solid rgba(255, 255, 255, 0.1);' +
            '  max-height: 155px;' +
            '  overflow-y: auto;' +
            '}' +
            '.bt-q-item {' +
            '  display: flex;' +
            '  align-items: center;' +
            '  justify-content: space-between;' +
            '  gap: 8px;' +
            '  padding: 6px 10px;' +
            '  border-radius: 8px;' +
            '  background: rgba(255, 255, 255, 0.05);' +
            '  font-size: 12px;' +
            '  cursor: pointer;' +
            '  border: 1px solid transparent;' +
            '}' +
            '.bt-q-item.active {' +
            '  background: rgba(56, 189, 248, 0.18);' +
            '  border-color: rgba(56, 189, 248, 0.55);' +
            '  font-weight: 700;' +
            '}' +
            'body.theme-royal-gold .bt-q-item.active {' +
            '  background: rgba(245, 158, 11, 0.2);' +
            '  border-color: rgba(253, 230, 138, 0.6);' +
            '}';
        document.head.appendChild(st);
    }


// ==================== ЧАСТЬ 2 из 4: КООРДИНАТЫ ПОЗ И НЕОНОВЫЙ SVG-РЕНДЕРЕР М / Ж ====================
    const RAW_POSES = {
        pushup: {
            label: 'Грудные мышцы и трицепс', muscle: 'chest', prop: 'floor',
            a: '226,120 212,130 198,136 198,164 198,190 120,162 80,176 42,190',
            b: '234,158 218,166 202,172 174,174 198,190 120,180 80,185 42,190'
        },
                wall_pushup: {
            label: 'Грудные и трицепс (от стены)', muscle: 'chest', prop: 'wall',
            a: '188,42 182,56 178,66 206,74 234,78 164,126 156,160 148,192',
            b: '208,48 200,62 194,72 216,88 234,78 172,128 160,160 148,192'
        },
        half_squat: {
            label: 'Квадрицепс и ягодицы (ЛФК)', muscle: 'legs', prop: 'floor',
            a: '158,34 156,50 154,60 174,84 192,102 152,114 156,154 154,192',
            b: '162,54 158,70 155,80 182,94 206,102 142,132 166,152 154,192'
        },
        bend_forward: {
            label: 'Поясница и задняя цепь (наклон)', muscle: 'back', prop: 'floor',
            a: '158,34 156,50 155,60 152,92 150,122 154,114 155,154 155,192',
            b: '214,108 198,110 186,112 186,144 186,174 146,114 152,154 155,192'
        },
        side_bend: {
            label: 'Косые мышцы корпуса (в стороны)', muscle: 'core', prop: 'floor',
            a: '136,42 142,56 146,66 130,96 122,124 154,114 155,154 155,192',
            b: '180,42 174,56 170,66 186,96 194,124 154,114 155,154 155,192'
        },

        plank: {
            label: 'Мышцы кора, пресс и спина', muscle: 'core', prop: 'floor',
            a: '228,128 214,136 198,142 198,168 198,190 120,164 80,177 42,190',
            b: '228,126 214,134 198,140 198,168 198,190 120,162 80,176 42,190'
        },
        squat: {
            label: 'Квадрицепс и ягодицы', muscle: 'legs', prop: 'floor',
            a: '158,34 156,50 154,60 174,84 192,102 152,114 156,154 154,192',
            b: '166,76 160,92 156,102 186,106 214,106 132,148 176,150 154,192'
        },
        bicep: {
            label: 'Бицепс и предплечья', muscle: 'biceps', prop: 'dumbbell',
            a: '158,34 156,50 155,60 158,94 162,124 154,114 155,154 155,192',
            b: '158,34 156,50 155,60 160,94 178,66 154,114 155,154 155,192'
        },
        row: {
            label: 'Широчайшие мышцы спины', muscle: 'back', prop: 'barbell',
            a: '204,76 192,86 182,94 184,126 186,156 138,116 146,154 146,192',
            b: '204,76 192,86 182,94 154,96 164,120 138,116 146,154 146,192'
        },
        press: {
            label: 'Дельты и плечевой пояс', muscle: 'shoulders', prop: 'dumbbell',
            a: '158,34 156,50 155,60 176,68 172,44 154,114 155,154 155,192',
            b: '158,34 156,50 155,60 164,34 162,14 154,114 155,154 155,192'
        },
        crunch: {
            label: 'Прямая и косые мышцы пресса', muscle: 'core', prop: 'floor',
            a: '82,174 96,176 108,178 102,158 88,154 154,184 198,146 238,188',
            b: '116,134 124,146 132,154 152,144 168,136 154,184 198,146 238,188'
        },
        rest: {
            label: 'Восстановление дыхания', muscle: 'none', prop: 'floor',
            a: '158,34 156,50 155,60 152,92 150,122 154,114 155,154 155,192',
            b: '158,36 156,52 155,62 152,94 150,124 154,114 155,154 155,192'
        }
    };

    function parsePosePts(str) {
        const keys = ['head', 'neck', 'sh', 'el', 'wr', 'hip', 'kn', 'an'];
        const out = {};
        str.split(' ').forEach((pair, i) => {
            const p = pair.split(',');
            out[keys[i]] = { x: Number(p[0]), y: Number(p[1]) };
        });
        return out;
    }

    const PARSED_POSES = {};
    Object.keys(RAW_POSES).forEach((k) => {
        PARSED_POSES[k] = {
            label: RAW_POSES[k].label,
            muscle: RAW_POSES[k].muscle,
            prop: RAW_POSES[k].prop,
            a: parsePosePts(RAW_POSES[k].a),
            b: parsePosePts(RAW_POSES[k].b)
        };
    });

    function lerpPt(p1, p2, f) {
        return { x: p1.x + (p2.x - p1.x) * f, y: p1.y + (p2.y - p1.y) * f };
    }

    function limbPoly(p1, p2, r1, r2, bulge) {
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const mx = (p1.x + p2.x) * 0.5 + nx * (bulge || 0);
        const my = (p1.y + p2.y) * 0.5 + ny * (bulge || 0);
        const rm = (r1 + r2) * 0.56;

        const a1x = (p1.x + nx * r1).toFixed(1), a1y = (p1.y + ny * r1).toFixed(1);
        const a2x = (mx + nx * rm).toFixed(1), a2y = (my + ny * rm).toFixed(1);
        const a3x = (p2.x + nx * r2).toFixed(1), a3y = (p2.y + ny * r2).toFixed(1);

        const b3x = (p2.x - nx * r2).toFixed(1), b3y = (p2.y - ny * r2).toFixed(1);
        const b2x = (mx - nx * rm).toFixed(1), b2y = (my - ny * rm).toFixed(1);
        const b1x = (p1.x - nx * r1).toFixed(1), b1y = (p1.y - ny * r1).toFixed(1);

        return (
            'M' + a1x + ',' + a1y +
            ' Q' + a2x + ',' + a2y + ' ' + a3x + ',' + a3y +
            ' A' + r2 + ',' + r2 + ' 0 1,1 ' + b3x + ',' + b3y +
            ' Q' + b2x + ',' + b2y + ' ' + b1x + ',' + b1y +
            ' A' + r1 + ',' + r1 + ' 0 1,1 ' + a1x + ',' + a1y + ' Z'
        );
    }

    function renderNeonAthleteSvg(poseKey, factor, isGold) {
        const cfg = PARSED_POSES[poseKey] || PARSED_POSES.squat;
        const p = {};
        Object.keys(cfg.a).forEach((k) => { p[k] = lerpPt(cfg.a[k], cfg.b[k], factor); });

        const neon = isGold ? '#fbbf24' : '#38bdf8';
        const fillCore = isGold ? 'rgba(245, 158, 11, 0.28)' : 'rgba(14, 165, 233, 0.28)';
        const fillDeep = isGold ? 'rgba(69, 26, 3, 0.85)' : 'rgba(7, 25, 48, 0.85)';
        const pulseOp = (0.38 + factor * 0.55).toFixed(2);

        // Анатомические пропорции фигур М и Ж (плечи, таз, бедро, голень, плечо, предплечье)
        const shR = isGold ? 9.5 : 14.5;
        const hipR = isGold ? 13.5 : 10.5;
        const thighR = isGold ? 9.5 : 10.5;
        const kneeR = isGold ? 5.2 : 5.8;
        const ankleR = isGold ? 3.5 : 4.0;
        const armR = isGold ? 5.2 : 7.2;
        const elbowR = isGold ? 3.8 : 4.6;
        const wristR = isGold ? 2.8 : 3.4;

        const torsoPath = limbPoly(p.sh, p.hip, shR, hipR, isGold ? -2.2 : 2.0);
        const thighPath = limbPoly(p.hip, p.kn, thighR, kneeR, 2.2);
        const calfPath = limbPoly(p.kn, p.an, kneeR + 0.8, ankleR, -2.0);
        const upperArmPath = limbPoly(p.sh, p.el, armR, elbowR, 1.4);
        const foreArmPath = limbPoly(p.el, p.wr, elbowR, wristR, 1.0);
        const neckPath = limbPoly(p.neck, p.sh, 4.2, 5.5, 0);

        const footPath =
            'M' + (p.an.x - 3).toFixed(1) + ',' + (p.an.y - 2).toFixed(1) +
            ' L' + (p.an.x + 15).toFixed(1) + ',' + (p.an.y + 1).toFixed(1) +
            ' Q' + (p.an.x + 18).toFixed(1) + ',' + (p.an.y + 4).toFixed(1) + ' ' + (p.an.x + 13).toFixed(1) + ',' + (p.an.y + 5).toFixed(1) +
            ' L' + (p.an.x - 4).toFixed(1) + ',' + (p.an.y + 5).toFixed(1) + ' Z';

        let muscleGlow = '';
        const glowTarget = {
            chest: { x: (p.sh.x + p.hip.x) * 0.54, y: (p.sh.y + p.hip.y) * 0.42, rx: 16, ry: 12 },
            biceps: { x: (p.sh.x + p.el.x) * 0.5, y: (p.sh.y + p.el.y) * 0.5, rx: 10, ry: 13 },
            back: { x: (p.sh.x + p.hip.x) * 0.46, y: (p.sh.y + p.hip.y) * 0.46, rx: 17, ry: 13 },
            shoulders: { x: p.sh.x, y: p.sh.y, rx: 13, ry: 13 },
            legs: { x: (p.hip.x + p.kn.x) * 0.5, y: (p.hip.y + p.kn.y) * 0.5, rx: 13, ry: 18 },
            core: { x: (p.sh.x + p.hip.x) * 0.5, y: (p.sh.y + p.hip.y) * 0.65, rx: 14, ry: 15 }
        }[cfg.muscle];

        if (glowTarget) {
            muscleGlow =
                '<ellipse cx="' + glowTarget.x.toFixed(1) + '" cy="' + glowTarget.y.toFixed(1) + '" rx="' + glowTarget.rx + '" ry="' + glowTarget.ry + '" fill="rgba(255,30,56,' + pulseOp + ')" filter="url(#bt-glow)"/>' +
                '<ellipse cx="' + glowTarget.x.toFixed(1) + '" cy="' + glowTarget.y.toFixed(1) + '" rx="' + (glowTarget.rx * 0.5).toFixed(1) + '" ry="' + (glowTarget.ry * 0.5).toFixed(1) + '" fill="rgba(255,120,130,0.85)"/>';
        }

        let propSvg = '';
        if (cfg.prop === 'dumbbell') {
            propSvg =
                '<rect x="' + (p.wr.x - 12).toFixed(1) + '" y="' + (p.wr.y - 4).toFixed(1) + '" width="24" height="8" rx="3" fill="#0f172a" stroke="' + neon + '" stroke-width="1.6"/>' +
                '<rect x="' + (p.wr.x - 13).toFixed(1) + '" y="' + (p.wr.y - 8).toFixed(1) + '" width="5" height="16" rx="2" fill="#1e293b" stroke="' + neon + '" stroke-width="1.6"/>' +
                '<rect x="' + (p.wr.x + 8).toFixed(1) + '" y="' + (p.wr.y - 8).toFixed(1) + '" width="5" height="16" rx="2" fill="#1e293b" stroke="' + neon + '" stroke-width="1.6"/>';
        } else if (cfg.prop === 'barbell') {
            propSvg =
                '<line x1="' + (p.wr.x - 26).toFixed(1) + '" y1="' + p.wr.y.toFixed(1) + '" x2="' + (p.wr.x + 26).toFixed(1) + '" y2="' + p.wr.y.toFixed(1) + '" stroke="#e2e8f0" stroke-width="3" stroke-linecap="round"/>' +
                '<circle cx="' + p.wr.x.toFixed(1) + '" cy="' + p.wr.y.toFixed(1) + '" r="14" fill="rgba(15,23,42,0.92)" stroke="' + neon + '" stroke-width="2.2"/>' +
                '<circle cx="' + p.wr.x.toFixed(1) + '" cy="' + p.wr.y.toFixed(1) + '" r="5" fill="' + neon + '"/>';
        } else if (cfg.prop === 'wall') {
            propSvg =
                '<line x1="238" y1="22" x2="238" y2="194" stroke="' + neon + '" stroke-width="4" stroke-linecap="round"/>' +
                '<line x1="238" y1="22" x2="238" y2="194" stroke="' + fillCore + '" stroke-width="12"/>';
        }

        const ponytail = isGold
            ? '<path d="M' + (p.head.x - 8).toFixed(1) + ',' + (p.head.y - 4).toFixed(1) + ' Q' + (p.head.x - 22).toFixed(1) + ',' + (p.head.y + 4).toFixed(1) + ' ' + (p.head.x - 16).toFixed(1) + ',' + (p.head.y + 20).toFixed(1) + '" fill="' + fillCore + '" stroke="' + neon + '" stroke-width="2.2" stroke-linecap="round"/>'
            : '';

        return (
            '<svg viewBox="0 0 320 220" xmlns="http://w3.org">' +
            '<defs>' +
            '  <filter id="bt-glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="6"/></filter>' +
            '  <linearGradient id="bt-body-grad" x1="0" y1="0" x2="1" y2="1">' +
            '    <stop offset="0%" stop-color="' + fillCore + '"/>' +
            '    <stop offset="100%" stop-color="' + fillDeep + '"/>' +
            '  </linearGradient>' +
            '</defs>' +
            '<line x1="24" y1="195" x2="296" y2="195" stroke="' + neon + '" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="6 4"/>' +
            '<g fill="url(#bt-body-grad)" stroke="' + neon + '" stroke-width="1.9" stroke-linejoin="round">' +
            '  <path d="' + neckPath + '"/>' +
            '  <path d="' + thighPath + '"/>' +
            '  <path d="' + calfPath + '"/>' +
            '  <path d="' + footPath + '"/>' +
            '  <path d="' + torsoPath + '"/>' +
            muscleGlow +
            '  <path d="' + upperArmPath + '"/>' +
            '  <path d="' + foreArmPath + '"/>' +
            ponytail +
            '  <ellipse cx="' + p.head.x.toFixed(1) + '" cy="' + p.head.y.toFixed(1) + '" rx="9.5" ry="11.5"/>' +
            '</g>' +
            propSvg +
            '</svg>'
        );
    }

// ==================== ЧАСТЬ 3 из 4: ЖИВОЙ ПЛЕЕР ТРЕНИРОВКИ (ТАЙМЕР, ПАУЗА И АВТОСМЕНА) ====================
    function formatSec(sec) {
        const s = Math.max(0, Math.ceil(sec));
        const m = Math.floor(s / 60);
        const r = s % 60;
        return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
    }

    function parseDurationSec(rawMeta) {
        const t = String(rawMeta || '').toLowerCase();
        const minMatch = t.match(/(\d+)\s*мин/);
        if (minMatch) return Math.min(300, Math.max(30, Number(minMatch[1]) * 60));
        const secMatch = t.match(/(\d+)\s*сек/);
        if (secMatch) return Math.min(180, Math.max(20, Number(secMatch[1])));
        return 45;
    }

    function parseRestSec(rawMeta) {
        const t = String(rawMeta || '').toLowerCase();
        const m = t.match(/отдых[^\d]*(\d+)/);
        if (m) return Math.min(180, Math.max(15, Number(m[1])));
        return 30;
    }

    function playBeep() {
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            const ctx = new Ctx();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = 660;
            gain.gain.value = 0.12;
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            setTimeout(() => { osc.stop(); ctx.close(); }, 180);
        } catch (e) {}
    }

    function createWorkoutPlayer(containerEl, items) {
        const wrap = document.createElement('div');
        wrap.className = 'bt-player-wrap';

        wrap.innerHTML =
            '<div class="bt-player-header">' +
            '  <div class="bt-player-badge"></div>' +
            '  <div class="bt-player-step"></div>' +
            '</div>' +
            '<div class="bt-player-stage">' +
            '  <div class="bt-player-svg-host" style="width:100%;height:100%;"></div>' +
            '  <div class="bt-player-timer-box">' +
            '    <div class="bt-player-timer">00:45</div>' +
            '    <div class="bt-player-phase">Выдох · Усилие</div>' +
            '  </div>' +
            '</div>' +
            '<div class="bt-player-info">' +
            '  <div class="bt-player-title"></div>' +
            '  <div class="bt-player-meta"></div>' +
            '</div>' +
            '<div class="bt-player-controls">' +
            '  <button type="button" class="bt-p-btn" data-act="prev">⏮ Назад</button>' +
            '  <button type="button" class="bt-p-btn bt-p-btn-main" data-act="toggle">⏸ Пауза</button>' +
            '  <button type="button" class="bt-p-btn" data-act="next">Вперёд ⏭</button>' +
            '</div>' +
            '<div class="bt-player-queue"></div>';

        const badgeEl = wrap.querySelector('.bt-player-badge');
        const stepEl = wrap.querySelector('.bt-player-step');
        const svgHost = wrap.querySelector('.bt-player-svg-host');
        const timerEl = wrap.querySelector('.bt-player-timer');
        const phaseEl = wrap.querySelector('.bt-player-phase');
        const titleEl = wrap.querySelector('.bt-player-title');
        const metaEl = wrap.querySelector('.bt-player-meta');
        const toggleBtn = wrap.querySelector('[data-act="toggle"]');
        const queueEl = wrap.querySelector('.bt-player-queue');

        let idx = 0;
        let isRest = false;
        let paused = false;
        let remaining = items[0].workSec;
        let lastTick = performance.now();
        let animClock = 0;

        items.forEach((it, i) => {
            const q = document.createElement('div');
            q.className = 'bt-q-item' + (i === 0 ? ' active' : '');
            q.innerHTML = '<span>' + (i + 1) + '. ' + it.title + '</span><span style="opacity:0.7;">' + it.workSec + 'с</span>';
            q.addEventListener('click', () => selectExercise(i, false));
            queueEl.appendChild(q);
        });

        function updateHeaderAndInfo() {
            const cur = items[idx];
            const poseKey = isRest ? 'rest' : cur.poseKey;
            const cfg = PARSED_POSES[poseKey] || PARSED_POSES.squat;

            badgeEl.textContent = isRest ? '😮‍💨 Пауза на восстановление' : ('🔥 ' + cfg.label);
            stepEl.textContent = 'Упр. ' + (idx + 1) + ' из ' + items.length;
            titleEl.textContent = isRest ? ('Отдых перед: ' + cur.title) : ((idx + 1) + '. ' + cur.title);
            metaEl.textContent = isRest ? ('Восстановите дыхание · ' + cur.restSec + ' сек') : cur.meta;
            timerEl.textContent = formatSec(remaining);

            Array.from(queueEl.children).forEach((el, i) => {
                el.classList.toggle('active', i === idx);
            });
        }

        function selectExercise(newIdx, startWithRest) {
            idx = (newIdx + items.length) % items.length;
            isRest = Boolean(startWithRest);
            remaining = isRest ? items[idx].restSec : items[idx].workSec;
            updateHeaderAndInfo();
        }

        wrap.querySelector('[data-act="prev"]').addEventListener('click', () => {
            selectExercise(idx - 1, false);
        });
        wrap.querySelector('[data-act="next"]').addEventListener('click', () => {
            selectExercise(idx + 1, false);
        });
        toggleBtn.addEventListener('click', () => {
            paused = !paused;
            toggleBtn.textContent = paused ? '▶ Продолжить' : '⏸ Пауза';
            lastTick = performance.now();
        });

        updateHeaderAndInfo();

        function frame(now) {
            if (!document.body.contains(wrap)) return;
            const dt = (now - lastTick) * 0.001;
            lastTick = now;

            if (!paused) {
                animClock += dt;
                remaining -= dt;

                if (remaining <= 0) {
                    playBeep();
                    if (!isRest && idx < items.length - 1) {
                        selectExercise(idx + 1, true);
                    } else if (isRest) {
                        selectExercise(idx, false);
                    } else {
                        selectExercise(0, false);
                    }
                }
                timerEl.textContent = formatSec(remaining);
            }

            const wave = 0.5 - 0.5 * Math.cos(animClock * 2.5);
            const isGold = document.body.classList.contains('theme-royal-gold');
            const activePose = isRest ? 'rest' : items[idx].poseKey;

            phaseEl.textContent = paused
                ? '⏸ На паузе'
                : isRest
                    ? 'Ровный глубокий вдох и выдох'
                    : (wave > 0.5 ? 'Выдох · Рабочая фаза' : 'Вдох · Возврат в исходное');

            svgHost.innerHTML = renderNeonAthleteSvg(activePose, wave, isGold);
            requestAnimationFrame(frame);
        }

        requestAnimationFrame(frame);
        return wrap;
    }

// ==================== ЧАСТЬ 4 из 4: АВТО-ПЕРЕХВАТ ПЛАНА ИИ И ИНИЦИАЛИЗАЦИЯ ====================
    function detectPoseKey(titleText) {
        const clean = String(titleText || '')
            .split(/[—–\-:|]/)[0]
            .replace(/\([^)]*\)/g, '')
            .trim()
            .toLowerCase();
        if (/отжиман.*стен|от стен/i.test(clean)) return 'wall_pushup';
        if (/наклон.*сторон|в сторон|боков.*наклон/i.test(clean)) return 'side_bend';
        if (/наклон/i.test(clean)) return 'bend_forward';
        if (/полуприсед/i.test(clean)) return 'half_squat';

        if (/отжиман/i.test(clean)) return 'pushup';
        if (/планк/i.test(clean)) return 'plank';
        if (/присед|выпад|зашагиван|ягодиц/i.test(clean)) return 'squat';
        if (/бицепс|сгибан.*рук|молотк/i.test(clean)) return 'bicep';
        if (/тяг|наклон|румынск|станов|спин|лопат/i.test(clean)) return 'row';
        if (/жим|махи|разведен|плеч|дельт|подъ[её]м.*рук/i.test(clean)) return 'press';
        if (/пресс|скручиван|велосипед|подъ[её]м.*ног|мостик/i.test(clean)) return 'crunch';
        return 'squat';
    }

    function attachHologramsToContainer(containerEl) {
        const root = containerEl || document.body;
        if (!root) return;
        injectStyles();

        const candidates = Array.from(root.querySelectorAll('p, li, div'));
        const matchedNodes = [];

        candidates.forEach((el) => {
            if (el.closest('.bt-player-wrap')) return;
            if (el.children.length > 3) return;

            const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
            const match = txt.match(/^(?:(\d+)[\.\)]|[•\-\*])\s*\**\s*([^—–\-:\*]+?)\**\s*(?:[—–\-:]\s*(.+))?$/);
            if (!match) return;

            const rawTitle = match[2].trim();
            const rest = (match[3] || '').trim();
            if (rawTitle.length < 3 || rawTitle.length > 80) return;
            if (!rest && !/подход|повтор|раз|сек|мин|отдых/i.test(txt)) return;

            matchedNodes.push({
                el: el,
                title: rawTitle,
                meta: rest || 'Следуйте темпу 3D-тренера',
                poseKey: detectPoseKey(rawTitle),
                workSec: parseDurationSec(rest),
                restSec: parseRestSec(rest)
            });
        });

        if (matchedNodes.length === 0) return;

        // Группируем подряд идущие упражнения одного блока в единый живой плеер
        const groups = [];
        let curGroup = [matchedNodes[0]];

        for (let i = 1; i < matchedNodes.length; i++) {
            const prevParent = matchedNodes[i - 1].el.parentElement;
            const curParent = matchedNodes[i].el.parentElement;
            if (prevParent === curParent || prevParent.parentElement === curParent.parentElement) {
                curGroup.push(matchedNodes[i]);
            } else {
                groups.push(curGroup);
                curGroup = [matchedNodes[i]];
            }
        }
        groups.push(curGroup);

        groups.forEach((grp) => {
            const firstEl = grp[0].el;
            if (firstEl.dataset.btPlayerAttached === '1') return;
            if (firstEl.previousElementSibling && firstEl.previousElementSibling.classList.contains('bt-player-wrap')) return;

            const items = grp.map((g) => {
                g.el.dataset.btPlayerAttached = '1';
                // Скрываем длинный текст описания упражнения и его техническую строку, чтобы не засорять экран iPhone
                g.el.style.display = 'none';
                const nextEl = g.el.nextElementSibling;
                if (nextEl && /техника|дыхание|совет|акцент/i.test(nextEl.textContent || '')) {
                    nextEl.style.display = 'none';
                }
                return {
                    title: g.title,
                    meta: g.meta,
                    poseKey: g.poseKey,
                    workSec: g.workSec,
                    restSec: g.restSec
                };
            });

            const playerEl = createWorkoutPlayer(firstEl.parentElement, items);
            firstEl.insertAdjacentElement('beforebegin', playerEl);
        });
    }

    window.btAttachExerciseHolograms = attachHologramsToContainer;

    let autoTimer = null;
    function scheduleAutoAttach() {
        if (autoTimer) clearTimeout(autoTimer);
        autoTimer = setTimeout(() => attachHologramsToContainer(document.body), 180);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', scheduleAutoAttach);
    } else {
        scheduleAutoAttach();
    }

    const observer = new MutationObserver(() => scheduleAutoAttach());
    if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
    } else {
        document.addEventListener('DOMContentLoaded', () => {
            observer.observe(document.body, { childList: true, subtree: true });
        });
    }
})();
