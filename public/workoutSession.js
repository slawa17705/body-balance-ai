(function () {
    'use strict';

    const PLAN_KEY = 'bb_workout_plan';
    const STATE_KEY = 'bb_workout_state';
    const NS = 'http://www.' + 'w3.org/2000/svg';

    function loadJson(key) {
        try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
    }

    function saveJson(key, val) {
        try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
    }

    const VoiceCoach = {
        gender: 'female',
        muted: false,
        voices: [],
        init(defaultGender) {
            this.gender = defaultGender === 'male' ? 'male' : 'female';
            if (!('speechSynthesis' in window)) return;
            const load = () => { this.voices = window.speechSynthesis.getVoices() || []; };
            load();
            window.speechSynthesis.onvoiceschanged = load;
        },
        pickVoice() {
            const ru = this.voices.filter(v => /^ru/i.test(v.lang));
            if (!ru.length) return null;
            const femRe = /irina|milena|katya|svetlana|elena|tatyana|female|жен/i;
            const maleRe = /dmitry|pavel|yuri|maxim|aleksandr|male|муж/i;
            const targetRe = this.gender === 'female' ? femRe : maleRe;
            return ru.find(v => targetRe.test(v.name)) || ru[0];
        },
        speak(text) {
            if (this.muted || !('speechSynthesis' in window) || !text) return;
            try {
                window.speechSynthesis.cancel();
                const u = new SpeechSynthesisUtterance(String(text));
                u.lang = 'ru-RU';
                const v = this.pickVoice();
                if (v) u.voice = v;
                u.pitch = this.gender === 'female' ? 1.12 : 0.86;
                u.rate = 1.02;
                window.speechSynthesis.speak(u);
            } catch (e) {}
        },
        stop() {
            if ('speechSynthesis' in window) {
                try { window.speechSynthesis.cancel(); } catch (e) {}
            }
        }
    };

    function formatSec(sec) {
        const s = Math.max(0, Math.ceil(sec));
        const m = Math.floor(s / 60);
        const r = s % 60;
        return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
    }

    function playBeep(freq) {
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            const ctx = new Ctx();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq || 660;
            gain.gain.value = 0.14;
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            setTimeout(() => { osc.stop(); ctx.close(); }, 160);
        } catch (e) {}
    }
    function svgEl(tag, attrs) {
        const el = document.createElementNS(NS, tag);
        if (attrs) for (const k in attrs) el.setAttribute(k, attrs[k]);
        return el;
    }

    function limbPath(p1, p2, r1, r2, bulge) {
        const dx = p2.x - p1.x, dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const mx = (p1.x + p2.x) * 0.5 + nx * (bulge || 0);
        const my = (p1.y + p2.y) * 0.5 + ny * (bulge || 0);
        const rm = (r1 + r2) * 0.55;
        return (
            'M' + (p1.x + nx * r1).toFixed(1) + ',' + (p1.y + ny * r1).toFixed(1) +
            ' Q' + (mx + nx * rm).toFixed(1) + ',' + (my + ny * rm).toFixed(1) + ' ' + (p2.x + nx * r2).toFixed(1) + ',' + (p2.y + ny * r2).toFixed(1) +
            ' A' + r2 + ',' + r2 + ' 0 1,1 ' + (p2.x - nx * r2).toFixed(1) + ',' + (p2.y - ny * r2).toFixed(1) +
            ' Q' + (mx - nx * rm).toFixed(1) + ',' + (my - ny * rm).toFixed(1) + ' ' + (p1.x - nx * r1).toFixed(1) + ',' + (p1.y - ny * r1).toFixed(1) +
            ' A' + r1 + ',' + r1 + ' 0 1,1 ' + (p1.x + nx * r1).toFixed(1) + ',' + (p1.y + ny * r1).toFixed(1) + ' Z'
        );
    }

    function footShape(ankle, foot) {
        const dx = foot.x - ankle.x, dy = foot.y - ankle.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len, uy = dy / len;
        const nx = -uy, ny = ux;
        const heelX = ankle.x - ux * 4, heelY = ankle.y - uy * 4;
        const toeX = ankle.x + ux * 15, toeY = ankle.y + uy * 15;
        return (
            'M' + (heelX - nx * 2).toFixed(1) + ',' + (heelY - ny * 2).toFixed(1) +
            ' L' + (toeX - nx * 1.5).toFixed(1) + ',' + (toeY - ny * 1.5).toFixed(1) +
            ' Q' + (toeX + ux * 3 + nx * 1.5).toFixed(1) + ',' + (toeY + uy * 3 + ny * 1.5).toFixed(1) +
            ' ' + (toeX + nx * 3.5).toFixed(1) + ',' + (toeY + ny * 3.5).toFixed(1) +
            ' L' + (heelX + nx * 3.5).toFixed(1) + ',' + (heelY + ny * 3.5).toFixed(1) + ' Z'
        );
    }

    function segCapsule(p1, p2, r, offsetN) {
        const dx = p2.x - p1.x, dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const cx = (p1.x + p2.x) * 0.5 + nx * (offsetN || 0);
        const cy = (p1.y + p2.y) * 0.5 + ny * (offsetN || 0);
        const ang = (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1);
        return { cx, cy, w: len * 0.72, h: r * 2, ang };
    }
    function buildTvSvgShell() {
        const svg = svgEl('svg', { viewBox: '0 0 320 220', xmlns: NS });
        const defs = svgEl('defs');
        const glow = svgEl('filter', { id: 'tv-glow', x: '-40%', y: '-40%', width: '180%', height: '180%' });
        glow.appendChild(svgEl('feGaussianBlur', { stdDeviation: '5.5' }));
        defs.appendChild(glow);

        const grad = svgEl('linearGradient', { id: 'tv-body-grad', x1: '0', y1: '0', x2: '1', y2: '1' });
        const stop1 = svgEl('stop', { offset: '0%', 'stop-color': 'rgba(14,165,233,0.34)' });
        const stop2 = svgEl('stop', { offset: '100%', 'stop-color': 'rgba(4,16,36,0.92)' });
        grad.appendChild(stop1); grad.appendChild(stop2);
        defs.appendChild(grad);
        svg.appendChild(defs);

        const floor = svgEl('line', { x1: '20', y1: '196', x2: '300', y2: '196', stroke: '#38bdf8', 'stroke-opacity': '0.35', 'stroke-width': '2', 'stroke-dasharray': '6 4' });
        const shadow = svgEl('ellipse', { cx: '160', cy: '197', rx: '60', ry: '4', fill: 'rgba(0,0,0,0.5)' });
        svg.appendChild(floor); svg.appendChild(shadow);

        const propGroup = svgEl('g');
        const props = {
            wall: svgEl('g', { display: 'none' }),
            chair: svgEl('g', { display: 'none' }),
            mat: svgEl('g', { display: 'none' }),
            dumbbell: svgEl('g', { display: 'none' }),
            barbell: svgEl('g', { display: 'none' })
        };
        props.wall.appendChild(svgEl('line', { x1: '290', y1: '20', x2: '290', y2: '196', stroke: '#38bdf8', 'stroke-width': '12', 'stroke-opacity': '0.25' }));
        props.wall.appendChild(svgEl('line', { x1: '290', y1: '20', x2: '290', y2: '196', stroke: '#38bdf8', 'stroke-width': '3.5', 'stroke-linecap': 'round' }));
        props.chair.appendChild(svgEl('rect', { x: '214', y: '170', width: '54', height: '7', rx: '2', fill: 'rgba(15,23,42,0.9)', stroke: '#38bdf8', 'stroke-width': '1.6' }));
        props.chair.appendChild(svgEl('line', { x1: '220', y1: '177', x2: '220', y2: '196', stroke: '#38bdf8', 'stroke-width': '2' }));
        props.chair.appendChild(svgEl('line', { x1: '262', y1: '177', x2: '262', y2: '196', stroke: '#38bdf8', 'stroke-width': '2' }));
        props.mat.appendChild(svgEl('rect', { x: '70', y: '196', width: '180', height: '6', rx: '3', fill: 'rgba(14,165,233,0.28)', stroke: '#38bdf8', 'stroke-width': '1' }));
        props.dumbbell.appendChild(svgEl('rect', { x: '-10', y: '-4', width: '20', height: '8', rx: '3', fill: '#0f172a', stroke: '#38bdf8', 'stroke-width': '1.6' }));
        props.barbell.appendChild(svgEl('line', { x1: '-26', y1: '0', x2: '26', y2: '0', stroke: '#e2e8f0', 'stroke-width': '3', 'stroke-linecap': 'round' }));
        Object.values(props).forEach(g => propGroup.appendChild(g));
        svg.appendChild(propGroup);

        const body = svgEl('g', { fill: 'url(#tv-body-grad)', stroke: '#38bdf8', 'stroke-width': '1.8', 'stroke-linejoin': 'round' });
        const farGroup = svgEl('g', { opacity: '0.45' });
        const nearGroup = svgEl('g');

        const mkPath = (parent) => { const p = svgEl('path'); parent.appendChild(p); return p; };
        const parts = {
            thighR: mkPath(farGroup), shinR: mkPath(farGroup), footR: mkPath(farGroup),
            upperArmR: mkPath(farGroup), foreArmR: mkPath(farGroup),
            neck: mkPath(nearGroup), torso: mkPath(nearGroup),
            thighL: mkPath(nearGroup), shinL: mkPath(nearGroup), footL: mkPath(nearGroup),
            upperArmL: mkPath(nearGroup), foreArmL: mkPath(nearGroup),
            ponytail: mkPath(nearGroup)
        };
        parts.head = svgEl('ellipse', { rx: '9.5', ry: '11.5' });
        nearGroup.appendChild(parts.head);

        const glowGroup = svgEl('g', { stroke: 'none' });
        const glowSlots = [];
        for (let i = 0; i < 10; i++) {
            const e1 = svgEl('rect', { rx: '8', filter: 'url(#tv-glow)', display: 'none' });
            const e2 = svgEl('rect', { rx: '4', fill: 'rgba(255,140,150,0.9)', display: 'none' });
            glowGroup.appendChild(e1); glowGroup.appendChild(e2);
            glowSlots.push({ e1, e2 });
        }

        body.appendChild(farGroup);
        body.appendChild(nearGroup);
        body.appendChild(glowGroup);
        svg.appendChild(body);
        return { svg, body, parts, props, glowSlots, shadow, floor, stop1, stop2 };
    }
    function updateTvRig(refs, pose, factor, sex, isGold, effort) {
        if (typeof window.btSolveFK !== 'function') return;
        const J = window.btSolveFK(pose, factor, sex);
        const neon = isGold ? '#fbbf24' : '#38bdf8';
        const fill = isGold ? 'rgba(245,158,11,0.32)' : 'rgba(14,165,233,0.32)';
        const deep = isGold ? 'rgba(45,16,3,0.92)' : 'rgba(4,16,36,0.92)';
        const f = sex === 'f';

        refs.body.setAttribute('stroke', neon);
        refs.stop1.setAttribute('stop-color', fill);
        refs.stop2.setAttribute('stop-color', deep);
        refs.floor.setAttribute('stroke', neon);

        const elL = J.elbowL || J.shoulderL, wrL = J.wristL || J.elbowL;
        const elR = J.elbowR || J.shoulderR, wrR = J.wristR || J.elbowR;

        for (const k in refs.props) refs.props[k].setAttribute('display', 'none');
        if (pose.prop && refs.props[pose.prop]) {
            refs.props[pose.prop].setAttribute('display', 'inline');
            if (pose.prop === 'dumbbell' || pose.prop === 'barbell') {
                refs.props[pose.prop].setAttribute('transform', 'translate(' + wrR.x.toFixed(1) + ',' + wrR.y.toFixed(1) + ')');
            }
        }

        const xs = [J.ankleL.x, J.ankleR.x, J.pelvis.x, J.sh.x, J.head.x];
        const minX = Math.min.apply(null, xs) - 10, maxX = Math.max.apply(null, xs) + 10;
        refs.shadow.setAttribute('cx', ((minX + maxX) / 2).toFixed(1));
        refs.shadow.setAttribute('rx', Math.max(30, (maxX - minX) / 2).toFixed(1));

        const off = { x: -4, y: -2 };
        const shR = { x: J.sh.x + off.x, y: J.sh.y + off.y };
        const elRs = { x: elR.x + off.x, y: elR.y + off.y };
        const wrRs = { x: wrR.x + off.x, y: wrR.y + off.y };
        const pelR = { x: J.pelvis.x + off.x, y: J.pelvis.y + off.y };
        const knRs = { x: J.kneeR.x + off.x, y: J.kneeR.y + off.y };
        const anRs = { x: J.ankleR.x + off.x, y: J.ankleR.y + off.y };
        const ftRs = { x: J.footR.x + off.x, y: J.footR.y + off.y };

        refs.parts.thighR.setAttribute('d', limbPath(pelR, knRs, f ? 11 : 10.5, f ? 6.2 : 5.8, 2.2));
        refs.parts.shinR.setAttribute('d', limbPath(knRs, anRs, f ? 6.0 : 5.6, 3.6, -2.0));
        refs.parts.footR.setAttribute('d', footShape(anRs, ftRs));
        refs.parts.upperArmR.setAttribute('d', limbPath(shR, elRs, f ? 5.6 : 7.2, f ? 4.0 : 4.8, 1.4));
        refs.parts.foreArmR.setAttribute('d', limbPath(elRs, wrRs, f ? 3.8 : 4.6, 2.8, 1.0));

        refs.parts.neck.setAttribute('d', limbPath(J.sh, J.neck, 5.2, 4.0, 0));
        refs.parts.torso.setAttribute('d', limbPath(J.sh, J.pelvis, f ? 9.5 : 14.0, f ? 13.0 : 10.5, f ? -2.2 : 2.0));
        refs.parts.thighL.setAttribute('d', limbPath(J.pelvis, J.kneeL, f ? 11.2 : 10.8, f ? 6.2 : 5.8, 2.4));
        refs.parts.shinL.setAttribute('d', limbPath(J.kneeL, J.ankleL, f ? 6.0 : 5.8, 3.6, -2.0));
        refs.parts.footL.setAttribute('d', footShape(J.ankleL, J.footL));
        refs.parts.upperArmL.setAttribute('d', limbPath(J.sh, elL, f ? 5.8 : 7.4, f ? 4.0 : 4.8, 1.5));
        refs.parts.foreArmL.setAttribute('d', limbPath(elL, wrL, f ? 3.8 : 4.6, 2.8, 1.0));

        refs.parts.head.setAttribute('cx', J.head.x.toFixed(1));
        refs.parts.head.setAttribute('cy', J.head.y.toFixed(1));
        if (f) {
            const hx = J.head.x, hy = J.head.y;
            refs.parts.ponytail.setAttribute('d', 'M' + (hx - 8).toFixed(1) + ',' + (hy - 4).toFixed(1) + ' Q' + (hx - 23).toFixed(1) + ',' + (hy + 4).toFixed(1) + ' ' + (hx - 16).toFixed(1) + ',' + (hy + 21).toFixed(1));
        } else {
            refs.parts.ponytail.setAttribute('d', '');
        }

        const segs = {
            chest: [segCapsule(J.sh, J.pelvis, 8, 5)],
            back: [segCapsule(J.sh, J.pelvis, 8, -6)],
            core: [segCapsule(J.sh, J.pelvis, 7, 2)],
            shoulders: [segCapsule(J.sh, elL, 6, 0)],
            front_delts: [segCapsule(J.sh, elL, 5, 3)],
            triceps: [segCapsule(J.sh, elL, 5.2, -3.5)],
            biceps: [segCapsule(J.sh, elL, 5.2, 3.5)],
            glutes: [segCapsule(J.pelvis, J.kneeL, 8.5, -5)],
            quads: [segCapsule(J.pelvis, J.kneeL, 7.5, 4)],
            hamstrings: [segCapsule(J.pelvis, J.kneeL, 7.5, -4)],
            calves: [segCapsule(J.kneeL, J.ankleL, 5, -3)]
        };

        const op = (0.45 + effort * 0.5).toFixed(2);
        let slot = 0;
        (pose.muscles || []).forEach(m => {
            (segs[m] || []).forEach(c => {
                if (slot >= refs.glowSlots.length) return;
                const s = refs.glowSlots[slot++];
                const tr = 'rotate(' + c.ang + ' ' + c.cx.toFixed(1) + ' ' + c.cy.toFixed(1) + ')';
                s.e1.setAttribute('display', 'inline');
                s.e1.setAttribute('x', (c.cx - c.w * 0.5).toFixed(1)); s.e1.setAttribute('y', (c.cy - c.h * 0.5).toFixed(1));
                s.e1.setAttribute('width', c.w.toFixed(1)); s.e1.setAttribute('height', c.h.toFixed(1));
                s.e1.setAttribute('fill', 'rgba(255,30,56,' + op + ')'); s.e1.setAttribute('transform', tr);

                s.e2.setAttribute('display', 'inline');
                s.e2.setAttribute('x', (c.cx - c.w * 0.35).toFixed(1)); s.e2.setAttribute('y', (c.cy - c.h * 0.25).toFixed(1));
                s.e2.setAttribute('width', (c.w * 0.7).toFixed(1)); s.e2.setAttribute('height', (c.h * 0.5).toFixed(1));
                s.e2.setAttribute('transform', tr);
            });
        });
        for (let i = slot; i < refs.glowSlots.length; i++) {
            refs.glowSlots[i].e1.setAttribute('display', 'none');
            refs.glowSlots[i].e2.setAttribute('display', 'none');
        }
    }

    function initWorkoutSession() {
        const planData = loadJson(PLAN_KEY);
        const exercises = (planData && Array.isArray(planData.exercises)) ? planData.exercises : [];
        const isGold = planData && planData.gender === 'female';
        if (isGold) document.body.classList.add('theme-royal-gold');

        const badgeEl = document.getElementById('tv-badge');
        const setPillEl = document.getElementById('tv-set-pill');
        const svgHost = document.getElementById('tv-svg-host');
        const timerEl = document.getElementById('tv-timer');
        const phaseEl = document.getElementById('tv-phase');
        const titleEl = document.getElementById('tv-title');
        const metaEl = document.getElementById('tv-meta');
        const voiceBtn = document.getElementById('tv-voice-btn');
        const fsBtn = document.getElementById('tv-fs-btn');
        const exitBtn = document.getElementById('tv-exit-btn');
        const toggleBtn = document.getElementById('tv-toggle-btn');

        if (!exercises.length) {
            titleEl.textContent = 'План тренировки не найден';
            metaEl.textContent = 'Вернитесь в чат и нажмите «Начать тренировку / На телек»';
            exitBtn.textContent = '← Вернуться';
            exitBtn.onclick = () => { window.location.href = '/'; };
            return;
        }

        VoiceCoach.init(isGold ? 'female' : 'male');
        const updateVoiceBtn = () => {
            voiceBtn.textContent = VoiceCoach.muted ? '🔇 Без звука' : ('🔊 Голос: ' + (VoiceCoach.gender === 'female' ? 'Ж' : 'М'));
        };
        updateVoiceBtn();

        const refs = buildTvSvgShell();
        svgHost.appendChild(refs.svg);

        const restPose = typeof window.btBuildPose === 'function'
            ? window.btBuildPose('Отдых', 'лягте на спину, руки вдоль тела, ровное дыхание', 'Коврик', 'Диафрагма')
            : { a: {}, b: {}, pelvis: { x: 160, y: 168 }, lying: true, prop: 'mat', muscles: ['core'] };

        exercises.forEach(ex => {
            if (!ex.pose && typeof window.btBuildPose === 'function') {
                ex.pose = window.btBuildPose(ex.title, ex.technique || '', ex.propRaw || '', ex.muscleRaw || '');
            }
        });

        const saved = loadJson(STATE_KEY);
        let exIdx = (saved && Number.isInteger(saved.exIdx) && exercises[saved.exIdx]) ? saved.exIdx : 0;
        let setNum = (saved && saved.setNum >= 1) ? saved.setNum : 1;
        let isRest = Boolean(saved && saved.isRest);
        let remaining = (saved && saved.remaining > 0) ? saved.remaining : exercises[exIdx].workSec;
        let paused = false;
        let finished = false;
        let lastSpokenSec = -1;
        let animClock = 0;
        let lastTick = performance.now();

        function persistProgress() {
            if (finished) { localStorage.removeItem(STATE_KEY); return; }
            saveJson(STATE_KEY, { exIdx, setNum, isRest, remaining: Math.ceil(remaining), savedAt: Date.now() });
        }

        function announcePhase(announceExercise) {
            const cur = exercises[exIdx];
            if (finished) {
                VoiceCoach.speak('Тренировка завершена! Отличная работа.');
                return;
            }
            if (isRest) {
                VoiceCoach.speak('Отдых ' + cur.restSec + ' секунд. Восстановите дыхание.');
            } else if (announceExercise) {
                VoiceCoach.speak('Упражнение ' + (exIdx + 1) + '. ' + cur.title + '. Подход ' + setNum + ' из ' + cur.sets + '. Начали!');
            } else {
                VoiceCoach.speak('Подход ' + setNum + ' из ' + cur.sets + '. Начали!');
            }
        }

        function syncUi() {
            const cur = exercises[exIdx];
            badgeEl.classList.toggle('rest', isRest);
            if (finished) {
                badgeEl.textContent = '🏆 Готово!';
                setPillEl.textContent = 'Тренировка завершена';
                titleEl.textContent = 'Все упражнения выполнены';
                metaEl.textContent = 'Прогресс очищен. Можно вернуться в приложение.';
                timerEl.textContent = '00:00';
                phaseEl.textContent = 'Финиш';
                return;
            }
            badgeEl.textContent = isRest ? '😮‍💨 Отдых' : ('🔥 ' + cur.title);
            setPillEl.textContent = 'Упр. ' + (exIdx + 1) + '/' + exercises.length + ' · Подход ' + setNum + '/' + cur.sets;
            titleEl.textContent = isRest ? ('Отдых · Далее: ' + cur.title + ' (подход ' + setNum + ')') : ((exIdx + 1) + '. ' + cur.title);
            metaEl.textContent = isRest ? ('Восстановление · ' + cur.restSec + ' сек') : (cur.meta || '');
            timerEl.textContent = formatSec(remaining);
        }

        function advanceStep() {
            const cur = exercises[exIdx];
            if (!isRest) {
                if (setNum < cur.sets) {
                    setNum += 1;
                    isRest = true;
                    remaining = cur.restSec;
                    announcePhase(false);
                } else if (exIdx < exercises.length - 1) {
                    exIdx += 1;
                    setNum = 1;
                    isRest = true;
                    remaining = exercises[exIdx].restSec;
                    announcePhase(false);
                } else {
                    finished = true;
                    announcePhase(false);
                }
            } else {
                isRest = false;
                remaining = exercises[exIdx].workSec;
                announcePhase(setNum === 1);
            }
            lastSpokenSec = -1;
            syncUi();
            persistProgress();
        }

        voiceBtn.onclick = () => {
            if (VoiceCoach.muted) { VoiceCoach.muted = false; VoiceCoach.gender = 'female'; }
            else if (VoiceCoach.gender === 'female') { VoiceCoach.gender = 'male'; }
            else { VoiceCoach.muted = true; VoiceCoach.stop(); }
            updateVoiceBtn();
            if (!VoiceCoach.muted) VoiceCoach.speak('Голос тренера включён');
        };

        fsBtn.onclick = () => {
            const el = document.documentElement;
            if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().catch(() => {});
            else if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
        };

        exitBtn.onclick = () => {
            VoiceCoach.stop();
            persistProgress();
            window.location.href = '/';
        };

        toggleBtn.onclick = () => {
            if (finished) return;
            paused = !paused;
            toggleBtn.textContent = paused ? '▶ Продолжить' : '⏸ Пауза';
            if (paused) { VoiceCoach.stop(); persistProgress(); }
            else { lastTick = performance.now(); }
        };

        document.getElementById('tv-prev-btn').onclick = () => {
            finished = false;
            exIdx = (exIdx - 1 + exercises.length) % exercises.length;
            setNum = 1; isRest = false; remaining = exercises[exIdx].workSec; lastSpokenSec = -1;
            syncUi(); persistProgress(); announcePhase(true);
        };

        document.getElementById('tv-next-btn').onclick = () => {
            finished = false;
            exIdx = (exIdx + 1) % exercises.length;
            setNum = 1; isRest = false; remaining = exercises[exIdx].workSec; lastSpokenSec = -1;
            syncUi(); persistProgress(); announcePhase(true);
        };

        window.addEventListener('beforeunload', persistProgress);
        syncUi();
        setTimeout(() => announcePhase(!saved), 350);

        function frame(now) {
            const dt = (now - lastTick) * 0.001;
            lastTick = now;

            if (!paused && !finished) {
                animClock += dt;
                remaining -= dt;
                const ceilSec = Math.ceil(remaining);
                if (ceilSec <= 3 && ceilSec >= 1 && ceilSec !== lastSpokenSec) {
                    lastSpokenSec = ceilSec;
                    playBeep(ceilSec === 1 ? 880 : 620);
                    VoiceCoach.speak(String(ceilSec));
                }
                if (remaining <= 0) {
                    playBeep(980);
                    advanceStep();
                } else {
                    timerEl.textContent = formatSec(remaining);
                }
            }

            const wave = 0.5 - 0.5 * Math.cos(animClock * 2.5);
            const effort = Math.max(0, Math.sin(animClock * 2.5));
            const curPose = (isRest || finished) ? restPose : (exercises[exIdx].pose || restPose);
            const sex = isGold ? 'f' : 'm';

            phaseEl.textContent = finished ? '🏆 Завершено' : paused ? '⏸ Пауза' : isRest ? 'Вдох и выдох · Отдых' : (wave > 0.5 ? 'Выдох · Усилие' : 'Вдох · Возврат');
            updateTvRig(refs, curPose, wave, sex, isGold, effort);
            requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initWorkoutSession);
    else initWorkoutSession();
})();
