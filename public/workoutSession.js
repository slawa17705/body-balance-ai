(function () {
    'use strict';

    const PLAN_KEY = 'bb_workout_plan';
    const STATE_KEY = 'bb_workout_state';

    function loadJson(key) {
        try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
    }

    function saveJson(key, val) {
        try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
    }

    // ==================== ГОЛОСОВОЙ ТРЕНЕР (RU: М / Ж) ====================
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

    // ==================== SVG-РЕНДЕРЕР (НА БАЗЕ window.btSolveFK) ====================
    const NS = 'http://www.' + 'w3.org/2000/svg';

    function svgEl(tag, attrs) {
        const el = document.createElementNS(NS, tag);
        if (attrs) for (const k in attrs) el.setAttribute(k, attrs[k]);
        return el;
    }

    function buildTvSvgShell() {
        const svg = svgEl('svg', { viewBox: '0 0 320 220', xmlns: NS });
        const defs = svgEl('defs');
        const glow = svgEl('filter', { id: 'tv-glow', x: '-40%', y: '-40%', width: '180%', height: '180%' });
        glow.appendChild(svgEl('feGaussianBlur', { stdDeviation: '6' }));
        defs.appendChild(glow);
        svg.appendChild(defs);

        const floor = svgEl('line', { x1: '20', y1: '196', x2: '300', y2: '196', stroke: '#38bdf8', 'stroke-opacity': '0.35', 'stroke-width': '2', 'stroke-dasharray': '6 4' });
        const shadow = svgEl('ellipse', { cx: '160', cy: '197', rx: '60', ry: '4', fill: 'rgba(0,0,0,0.45)' });
        svg.appendChild(floor);
        svg.appendChild(shadow);

        const propGroup = svgEl('g');
        const props = {
            wall: svgEl('g', { display: 'none' }),
            chair: svgEl('g', { display: 'none' }),
            mat: svgEl('g', { display: 'none' }),
            dumbbell: svgEl('g', { display: 'none' }),
            barbell: svgEl('g', { display: 'none' })
        };
        props.wall.appendChild(svgEl('line', { x1: '290', y1: '20', x2: '290', y2: '196', stroke: '#38bdf8', 'stroke-width': '12', 'stroke-opacity': '0.28' }));
        props.wall.appendChild(svgEl('line', { x1: '290', y1: '20', x2: '290', y2: '196', stroke: '#38bdf8', 'stroke-width': '4', 'stroke-linecap': 'round' }));
        props.chair.appendChild(svgEl('rect', { x: '214', y: '170', width: '54', height: '7', rx: '2', fill: 'rgba(15,23,42,0.9)', stroke: '#38bdf8', 'stroke-width': '1.6' }));
        props.chair.appendChild(svgEl('line', { x1: '220', y1: '177', x2: '220', y2: '196', stroke: '#38bdf8', 'stroke-width': '2' }));
        props.chair.appendChild(svgEl('line', { x1: '262', y1: '177', x2: '262', y2: '196', stroke: '#38bdf8', 'stroke-width': '2' }));
        props.mat.appendChild(svgEl('rect', { x: '70', y: '196', width: '180', height: '6', rx: '3', fill: 'rgba(14,165,233,0.28)', stroke: '#38bdf8', 'stroke-width': '1' }));
        props.dumbbell.appendChild(svgEl('rect', { x: '-10', y: '-4', width: '20', height: '8', rx: '3', fill: '#0f172a', stroke: '#38bdf8', 'stroke-width': '1.6' }));
        props.barbell.appendChild(svgEl('line', { x1: '-26', y1: '0', x2: '26', y2: '0', stroke: '#e2e8f0', 'stroke-width': '3', 'stroke-linecap': 'round' }));
        Object.values(props).forEach(g => propGroup.appendChild(g));
        svg.appendChild(propGroup);

        const body = svgEl('g', { fill: 'rgba(14,165,233,0.28)', stroke: '#38bdf8', 'stroke-width': '1.9', 'stroke-linejoin': 'round' });
        const parts = {};
        ['torso', 'neck', 'upperArmL', 'foreArmL', 'upperArmR', 'foreArmR', 'thighL', 'shinL', 'thighR', 'shinR'].forEach(id => {
            const g = svgEl('g');
            const line = svgEl('line', { 'stroke-linecap': 'round', stroke: '#38bdf8' });
            const c1 = svgEl('circle', { fill: '#38bdf8' });
            const c2 = svgEl('circle', { fill: '#38bdf8' });
            g.appendChild(line); g.appendChild(c1); g.appendChild(c2);
            body.appendChild(g);
            parts[id] = { line, c1, c2 };
        });
        parts.head = svgEl('ellipse', { rx: '9.5', ry: '11.5' });
        parts.ponytail = svgEl('path', { 'stroke-width': '2.2', 'stroke-linecap': 'round' });
        body.appendChild(parts.head);
        body.appendChild(parts.ponytail);

        const glowGroup = svgEl('g');
        const glowSlots = [];
        for (let i = 0; i < 10; i++) {
            const e1 = svgEl('ellipse', { filter: 'url(#tv-glow)', display: 'none' });
            const e2 = svgEl('ellipse', { fill: 'rgba(255,120,130,0.85)', display: 'none' });
            glowGroup.appendChild(e1); glowGroup.appendChild(e2);
            glowSlots.push({ e1, e2 });
        }
        body.appendChild(glowGroup);
        svg.appendChild(body);
        return { svg, parts, props, glowSlots, shadow, floor };
    }

    function setCap(part, p1, p2, r1, r2, color) {
        part.line.setAttribute('x1', p1.x.toFixed(1)); part.line.setAttribute('y1', p1.y.toFixed(1));
        part.line.setAttribute('x2', p2.x.toFixed(1)); part.line.setAttribute('y2', p2.y.toFixed(1));
        part.line.setAttribute('stroke-width', ((r1 + r2) * 0.9).toFixed(1));
        part.line.setAttribute('stroke', color);
        part.c1.setAttribute('cx', p1.x.toFixed(1)); part.c1.setAttribute('cy', p1.y.toFixed(1));
        part.c1.setAttribute('r', r1.toFixed(1)); part.c1.setAttribute('fill', color);
        part.c2.setAttribute('cx', p2.x.toFixed(1)); part.c2.setAttribute('cy', p2.y.toFixed(1));
        part.c2.setAttribute('r', r2.toFixed(1)); part.c2.setAttribute('fill', color);
    }
    function updateTvRig(refs, pose, factor, sex, isGold, effort) {
        if (typeof window.btSolveFK !== 'function') return;
        const J = window.btSolveFK(pose, factor, sex);
        const neon = isGold ? '#fbbf24' : '#38bdf8';
        const fill = isGold ? 'rgba(245,158,11,0.28)' : 'rgba(14,165,233,0.28)';
        const f = sex === 'f';

        const elL = J.elbowL || J.shoulderL;
        const wrL = J.wristL || J.elbowL;
        const elR = J.elbowR || J.shoulderR;
        const wrR = J.wristR || J.elbowR;

        for (const k in refs.props) refs.props[k].setAttribute('display', 'none');
        if (pose.prop && refs.props[pose.prop]) {
            refs.props[pose.prop].setAttribute('display', 'inline');
            if (pose.prop === 'dumbbell' || pose.prop === 'barbell') {
                refs.props[pose.prop].setAttribute('transform', 'translate(' + wrR.x.toFixed(1) + ',' + wrR.y.toFixed(1) + ')');
            }
        }

        const xs = [J.ankleL.x, J.ankleR.x, J.pelvis.x, J.sh.x, J.head.x];
        const minX = Math.min.apply(null, xs) - 10;
        const maxX = Math.max.apply(null, xs) + 10;
        refs.shadow.setAttribute('cx', ((minX + maxX) / 2).toFixed(1));
        refs.shadow.setAttribute('rx', Math.max(30, (maxX - minX) / 2).toFixed(1));
        refs.floor.setAttribute('stroke', neon);

        setCap(refs.parts.torso, J.pelvis, J.sh, f ? 10.5 : 13.5, f ? 8.5 : 10.5, neon);
        setCap(refs.parts.neck, J.sh, J.neck, 4.0, 4.0, neon);
        setCap(refs.parts.upperArmL, J.sh, elL, f ? 6.0 : 7.2, f ? 4.4 : 5.2, neon);
        setCap(refs.parts.foreArmL, elL, wrL, f ? 4.0 : 4.6, f ? 2.8 : 3.4, neon);
        setCap(refs.parts.upperArmR, J.sh, elR, f ? 6.0 : 7.2, f ? 4.4 : 5.2, neon);
        setCap(refs.parts.foreArmR, elR, wrR, f ? 4.0 : 4.6, f ? 2.8 : 3.4, neon);
        setCap(refs.parts.thighL, J.pelvis, J.kneeL, 10.5, f ? 5.8 : 5.2, neon);
        setCap(refs.parts.shinL, J.kneeL, J.ankleL, f ? 5.6 : 5.2, f ? 3.6 : 3.4, neon);
        setCap(refs.parts.thighR, J.pelvis, J.kneeR, 10.5, f ? 5.8 : 5.2, neon);
        setCap(refs.parts.shinR, J.kneeR, J.ankleR, f ? 5.6 : 5.2, f ? 3.6 : 3.4, neon);

        refs.parts.head.setAttribute('cx', J.head.x.toFixed(1));
        refs.parts.head.setAttribute('cy', J.head.y.toFixed(1));
        refs.parts.head.setAttribute('fill', fill);
        refs.parts.head.setAttribute('stroke', neon);

        if (f) {
            const hx = J.head.x, hy = J.head.y;
            refs.parts.ponytail.setAttribute('d', 'M' + (hx - 8).toFixed(1) + ',' + (hy - 4).toFixed(1) + ' Q' + (hx - 22).toFixed(1) + ',' + (hy + 4).toFixed(1) + ' ' + (hx - 16).toFixed(1) + ',' + (hy + 20).toFixed(1));
            refs.parts.ponytail.setAttribute('stroke', neon);
            refs.parts.ponytail.setAttribute('fill', fill);
        } else {
            refs.parts.ponytail.setAttribute('d', '');
        }

        const centers = {
            chest: [{ x: (J.sh.x + J.pelvis.x) / 2, y: (J.sh.y + J.pelvis.y) / 2, rx: 14, ry: 11 }],
            back: [{ x: (J.sh.x + J.pelvis.x) / 2, y: (J.sh.y + J.pelvis.y) / 2, rx: 15, ry: 12 }],
            core: [{ x: (J.sh.x + J.pelvis.x) / 2, y: (J.sh.y + J.pelvis.y) / 2 + 8, rx: 13, ry: 14 }],
            shoulders: [{ x: J.sh.x, y: J.sh.y, rx: 12, ry: 12 }],
            front_delts: [{ x: J.sh.x, y: J.sh.y, rx: 9, ry: 9 }],
            triceps: [{ x: (J.sh.x + elL.x) / 2, y: (J.sh.y + elL.y) / 2, rx: 7, ry: 9 }, { x: (J.sh.x + elR.x) / 2, y: (J.sh.y + elR.y) / 2, rx: 7, ry: 9 }],
            biceps: [{ x: (J.sh.x + elL.x) / 2, y: (J.sh.y + elL.y) / 2, rx: 7, ry: 9 }, { x: (J.sh.x + elR.x) / 2, y: (J.sh.y + elR.y) / 2, rx: 7, ry: 9 }],
            glutes: [{ x: J.pelvis.x, y: J.pelvis.y, rx: 13, ry: 11 }],
            quads: [{ x: (J.pelvis.x + J.kneeL.x) / 2, y: (J.pelvis.y + J.kneeL.y) / 2, rx: 10, ry: 16 }, { x: (J.pelvis.x + J.kneeR.x) / 2, y: (J.pelvis.y + J.kneeR.y) / 2, rx: 10, ry: 16 }],
            hamstrings: [{ x: (J.pelvis.x + J.kneeL.x) / 2, y: (J.pelvis.y + J.kneeL.y) / 2, rx: 10, ry: 16 }, { x: (J.pelvis.x + J.kneeR.x) / 2, y: (J.pelvis.y + J.kneeR.y) / 2, rx: 10, ry: 16 }],
            calves: [{ x: (J.kneeL.x + J.ankleL.x) / 2, y: (J.kneeL.y + J.ankleL.y) / 2, rx: 7, ry: 10 }, { x: (J.kneeR.x + J.ankleR.x) / 2, y: (J.kneeR.y + J.ankleR.y) / 2, rx: 7, ry: 10 }]
        };

        const op = (0.2 + effort * 0.6).toFixed(2);
        let slot = 0;
        (pose.muscles || []).forEach(m => {
            (centers[m] || []).forEach(c => {
                if (slot >= refs.glowSlots.length) return;
                const s = refs.glowSlots[slot++];
                s.e1.setAttribute('display', 'inline'); s.e1.setAttribute('cx', c.x.toFixed(1)); s.e1.setAttribute('cy', c.y.toFixed(1));
                s.e1.setAttribute('rx', c.rx); s.e1.setAttribute('ry', c.ry); s.e1.setAttribute('fill', 'rgba(255,30,56,' + op + ')');
                s.e2.setAttribute('display', 'inline'); s.e2.setAttribute('cx', c.x.toFixed(1)); s.e2.setAttribute('cy', c.y.toFixed(1));
                s.e2.setAttribute('rx', (c.rx * 0.5).toFixed(1)); s.e2.setAttribute('ry', (c.ry * 0.5).toFixed(1));
            });
        });
        for (let i = slot; i < refs.glowSlots.length; i++) {
            refs.glowSlots[i].e1.setAttribute('display', 'none');
            refs.glowSlots[i].e2.setAttribute('display', 'none');
        }
    }
    // ==================== ЛОГИКА ТРЕНИРОВКИ (ПОДХОДЫ, ПАУЗА, ТВ, ГОЛОС) ====================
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
            const sex = document.body.classList.contains('theme-royal-gold') ? 'f' : 'm';

            phaseEl.textContent = finished ? '🏆 Завершено' : paused ? '⏸ Пауза' : isRest ? 'Вдох и выдох · Отдых' : (wave > 0.5 ? 'Выдох · Усилие' : 'Вдох · Возврат');
            updateTvRig(refs, curPose, wave, sex, sex === 'f', effort);
            requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initWorkoutSession);
    else initWorkoutSession();
})();
