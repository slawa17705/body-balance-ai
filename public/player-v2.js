// ==================== BT PLAYER V2.2: ИНТЕРПРЕТАТОР УПРАЖНЕНИЙ ИИ ====================
// Читает текст упражнения от ИИ, строит скелет (локальные углы FK), рисует SVG.
// Никакого каталога упражнений. Только биомеханические шаблоны + модификаторы из текста.
(function () {
    'use strict';

    const STYLE_ID = 'bt-neon-player-styles-v2';
    const LOG = '[bt-player]';

    // ==================== ЧАСТЬ 1: СТИЛИ ====================
    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const st = document.createElement('style');
        st.id = STYLE_ID;
        st.textContent = `
.bt-player-wrap{margin:10px 0 14px 0;border-radius:16px;overflow:hidden;background:radial-gradient(circle at 50% 35%,rgba(14,165,233,.24) 0%,rgba(2,8,23,.98) 85%);border:1px solid rgba(56,189,248,.5);box-shadow:inset 0 0 32px rgba(14,165,233,.2),0 8px 24px rgba(0,0,0,.55);color:#fff}
body.theme-royal-gold .bt-player-wrap{background:radial-gradient(circle at 50% 35%,rgba(245,158,11,.25) 0%,rgba(28,10,4,.98) 85%);border:1px solid rgba(253,230,138,.55);box-shadow:inset 0 0 32px rgba(245,158,11,.22),0 8px 24px rgba(0,0,0,.55)}
.bt-player-header{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;background:rgba(0,0,0,.35);border-bottom:1px solid rgba(255,255,255,.1)}
.bt-player-badge{background:rgba(239,68,68,.28);border:1px solid rgba(248,113,113,.6);color:#fecaca;border-radius:8px;padding:4px 9px;font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:70%}
.bt-player-step{font-size:12px;font-weight:800;color:#38bdf8;white-space:nowrap}
body.theme-royal-gold .bt-player-step{color:#fde68a}
.bt-player-stage{position:relative;width:100%;height:250px}
.bt-player-stage svg{width:100%;height:100%;display:block}
.bt-player-timer-box{position:absolute;top:10px;right:12px;text-align:right;pointer-events:none}
.bt-player-timer{font-size:26px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1;text-shadow:0 0 14px rgba(56,189,248,.75)}
body.theme-royal-gold .bt-player-timer{text-shadow:0 0 14px rgba(251,191,36,.75)}
.bt-player-phase{margin-top:4px;font-size:10.5px;font-weight:700;color:rgba(255,255,255,.88)}
.bt-player-info{padding:8px 12px;text-align:center;background:rgba(0,0,0,.25);border-top:1px solid rgba(255,255,255,.08)}
.bt-player-title{font-size:15px;font-weight:800;margin-bottom:3px}
.bt-player-meta{font-size:12px;color:rgba(255,255,255,.78)}
.bt-player-controls{display:flex;align-items:center;justify-content:center;gap:8px;padding:10px 12px 12px;background:rgba(0,0,0,.38)}
.bt-p-btn{border:1px solid rgba(255,255,255,.28)!important;background:rgba(255,255,255,.12)!important;color:#fff!important;border-radius:10px;padding:8px 13px;font-size:12.5px;font-weight:700;cursor:pointer}
.bt-p-btn-main{background:linear-gradient(135deg,#0284c7,#0ea5e9)!important;border-color:#7dd3fc!important;min-width:118px}
body.theme-royal-gold .bt-p-btn-main{background:linear-gradient(135deg,#b45309,#f59e0b)!important;border-color:#fde68a!important}
.bt-player-queue{display:flex;flex-direction:column;gap:5px;padding:8px 10px 10px;border-top:1px solid rgba(255,255,255,.1);max-height:155px;overflow-y:auto}
.bt-q-item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-radius:8px;background:rgba(255,255,255,.05);font-size:12px;cursor:pointer;border:1px solid transparent}
.bt-q-item.active{background:rgba(56,189,248,.18);border-color:rgba(56,189,248,.55);font-weight:700}
body.theme-royal-gold .bt-q-item.active{background:rgba(245,158,11,.2);border-color:rgba(253,230,138,.6)}
.bt-q-item .bt-q-sub{opacity:.65;font-size:11px}
`;
        document.head.appendChild(st);
    }

    // ==================== ЧАСТЬ 2: ПАРСЕР СТРОКИ ИИ ====================
    function parseExerciseLine(text) {
        const t = String(text || '').replace(/\s+/g, ' ').trim();
        if (!t) return null;

        const numMatch = t.match(/^(\d+)[\.\)]\s*/);
        const num = numMatch ? +numMatch[1] : null;
        let rest = t.replace(/^(\d+)[\.\)]\s*/, '');

        let title = rest;
        let afterTitle = '';
        const dashMatch = rest.match(/^(.+?)\s*[—–-]\s*(.+)$/);
        if (dashMatch) {
            title = dashMatch[1].trim();
            afterTitle = dashMatch[2];
        } else {
            const m = rest.match(/^(.+?)\s+(?=\d+\s*(?:подход|х|x|×))/i);
            if (m) { title = m[1].trim(); afterTitle = rest.slice(m[0].length); }
        }
        if (!title || title.length < 2) return null;

        let sets = 1, repsMin = 10, repsMax = 10;
        let m = afterTitle.match(/(\d+)\s*подход\w*\s*по\s*(\d+)(?:\s*[-–]\s*(\d+))?/i);
        if (m) {
            sets = +m[1]; repsMin = +m[2]; repsMax = m[3] ? +m[3] : repsMin;
        } else {
            m = afterTitle.match(/(\d+)\s*[хx×]\s*(\d+)(?:\s*[-–]\s*(\d+))?/i);
            if (m) { sets = +m[1]; repsMin = +m[2]; repsMax = m[3] ? +m[3] : repsMin; }
        }

        let restMin = 60, restMax = 60;
        m = afterTitle.match(/отдых[^\d]*(\d+)(?:\s*[-–]\s*(\d+))?\s*сек/i);
        if (m) { restMin = +m[1]; restMax = m[2] ? +m[2] : restMin; }

        let propRaw = '';
        m = afterTitle.match(/инвентар\w*\s*:\s*([^|]+)/i);
        if (m) propRaw = m[1].trim();

        let muscleRaw = '';
        m = afterTitle.match(/(?:целевые\s+мышцы|targetMuscle|группа)\s*:\s*([^|]+)/i);
        if (m) muscleRaw = m[1].trim();

        const isHold = /сек|удержан/i.test(afterTitle.split('|')[0] || '');
        const workSec = isHold ? repsMax : Math.max(15, repsMax * 3);
        const restSec = Math.round((restMin + restMax) / 2);

        return {
            num, title, sets, repsMin, repsMax,
            workSec: Math.min(300, workSec),
            restSec: Math.max(15, Math.min(180, restSec)),
            propRaw, muscleRaw, targetMuscle: muscleRaw,
        };
    }

    function extractTechnique(el) {
        let next = el.nextElementSibling;
        let guard = 0;
        while (next && guard < 4) {
            const t = (next.textContent || '').replace(/\s+/g, ' ').trim();
            if (/техника|дыхание|выполнен/i.test(t)) {
                return t.replace(/^[^:]*:\s*/, '');
            }
            next = next.nextElementSibling;
            guard++;
        }
        return '';
    }

    // All exercise interpretation and rendering is owned by exerciseVisualizer.js.
    function buildPose(title, technique, propRaw, muscleRaw) {
        return window.ExerciseVisualizer.normalize({ title, technique, propRaw, muscleRaw, targetMuscle: muscleRaw });
    }

    // ==================== ЧАСТЬ 7: ПЛЕЕР ====================
    function formatSec(sec) {
        const s = Math.max(0, Math.ceil(sec));
        const m = Math.floor(s / 60), r = s % 60;
        return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
    }
    function playBeep() {
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            const ctx = new Ctx();
            const osc = ctx.createOscillator(), gain = ctx.createGain();
            osc.type = 'sine'; osc.frequency.value = 660; gain.gain.value = 0.12;
            osc.connect(gain); gain.connect(ctx.destination);
            osc.start(); setTimeout(() => { osc.stop(); ctx.close(); }, 180);
        } catch (e) {}
    }

    function createWorkoutPlayer(items, sex) {
        const wrap = document.createElement('div');
        wrap.className = 'bt-player-wrap';
        wrap.innerHTML =
            '<div class="bt-player-header"><div class="bt-player-badge"></div><div class="bt-player-step"></div></div>' +
            '<div class="bt-player-stage"><div class="bt-player-svg-host" style="width:100%;height:100%"></div>' +
            '<div class="bt-player-timer-box"><div class="bt-player-timer">00:45</div><div class="bt-player-phase">Выдох · Усилие</div></div></div>' +
            '<div class="bt-player-info"><div class="bt-player-title"></div><div class="bt-player-meta"></div></div>' +
            '<div class="bt-player-controls"><button type="button" class="bt-p-btn" data-act="prev">⏮ Назад</button>' +
            '<button type="button" class="bt-p-btn bt-p-btn-main" data-act="toggle">⏸ Пауза</button>' +
            '<button type="button" class="bt-p-btn" data-act="next">Вперёд ⏭</button></div>' +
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

        let stage = window.ExerciseVisualizer.create(items[0], {
            host: svgHost,
            theme: document.body.classList.contains('theme-royal-gold') ? 'gold' : 'blue'
        });

        let idx = 0, isRest = false, paused = false;
        let remaining = items[0].workSec;
        let lastTick = performance.now();
        let animClock = 0;
        let rafId = null;

        items.forEach((it, i) => {
            const q = document.createElement('div');
            q.className = 'bt-q-item' + (i === 0 ? ' active' : '');
            q.innerHTML = '<span>' + (i + 1) + '. ' + it.title + '</span><span class="bt-q-sub">' + it.workSec + 'с</span>';
            q.addEventListener('click', () => selectExercise(i, false));
            queueEl.appendChild(q);
        });

        function updateHeaderAndInfo() {
            const cur = items[idx];
            badgeEl.textContent = isRest ? '😮‍💨 Восстановление' : ('🔥 ' + cur.title);
            stepEl.textContent = 'Упр. ' + (idx + 1) + ' из ' + items.length;
            titleEl.textContent = isRest ? ('Отдых перед: ' + cur.title) : ((idx + 1) + '. ' + cur.title);
            metaEl.textContent = isRest ? ('Восстановите дыхание · ' + cur.restSec + ' сек') : cur.meta;
            timerEl.textContent = formatSec(remaining);
            Array.from(queueEl.children).forEach((el, i) => el.classList.toggle('active', i === idx));
        }
        function selectExercise(newIdx, startWithRest) {
            idx = (newIdx + items.length) % items.length;
            isRest = Boolean(startWithRest);
            remaining = isRest ? items[idx].restSec : items[idx].workSec;
            stage.destroy();
            stage = window.ExerciseVisualizer.create(isRest ? { title: 'Отдых' } : items[idx], {
                host: svgHost,
                theme: document.body.classList.contains('theme-royal-gold') ? 'gold' : 'blue'
            });
            updateHeaderAndInfo();
        }
        wrap.querySelector('[data-act="prev"]').addEventListener('click', () => selectExercise(idx - 1, false));
        wrap.querySelector('[data-act="next"]').addEventListener('click', () => selectExercise(idx + 1, false));
        toggleBtn.addEventListener('click', () => {
            paused = !paused;
            toggleBtn.textContent = paused ? '▶ Продолжить' : '⏸ Пауза';
            lastTick = performance.now();
        });

        updateHeaderAndInfo();

        function frame(now) {
            if (!document.body.contains(wrap)) { if (rafId) cancelAnimationFrame(rafId); return; }
            const dt = (now - lastTick) * 0.001; lastTick = now;
            if (!paused) {
                animClock += dt; remaining -= dt;
                if (remaining <= 0) {
                    playBeep();
                    if (!isRest && idx < items.length - 1) selectExercise(idx + 1, true);
                    else if (isRest) selectExercise(idx, false);
                    else selectExercise(0, false);
                }
                timerEl.textContent = formatSec(remaining);
            }
            const wave = 0.5 - 0.5 * Math.cos(animClock * 2.5);
            const effort = Math.max(0, Math.sin(animClock * 2.5));
            const isGold = document.body.classList.contains('theme-royal-gold');
            phaseEl.textContent = paused ? '⏸ На паузе' : isRest ? 'Ровный глубокий вдох и выдох' : (wave > 0.5 ? 'Выдох · Рабочая фаза' : 'Вдох · Возврат');
            stage.update(wave, effort, isRest);
            rafId = requestAnimationFrame(frame);
        }
        rafId = requestAnimationFrame(frame);
        const tvBtn = document.createElement('a');
        tvBtn.href = '/workout.html';
        tvBtn.className = 'bt-p-btn bt-p-btn-main';
        tvBtn.style.cssText = 'display:block;text-align:center;text-decoration:none;width:calc(100% - 24px);margin:0 12px 10px;box-sizing:border-box;';
        tvBtn.textContent = '▶ Начать тренировку / На телек';
        const savePlanForTv = (e) => {
            if (e) e.stopPropagation();
            const isGold = document.body.classList.contains('theme-royal-gold');
            try {
                localStorage.setItem('bb_workout_plan', JSON.stringify({
                    createdAt: Date.now(),
                    gender: isGold ? 'female' : 'male',
                    exercises: items.map(it => ({
                        title: it.title,
                        sets: it.sets || 3,
                        meta: it.meta || '',
                        workSec: it.workSec || 36,
                        restSec: it.restSec || 30,
                        technique: it.technique || '',
                        propRaw: it.propRaw || '',
                        muscleRaw: it.muscleRaw || '',
                        targetMuscle: it.targetMuscle || it.muscleRaw || ''
                    }))
                }));
                localStorage.removeItem('bb_workout_state');
            } catch (err) {}
        };
        tvBtn.addEventListener('pointerdown', savePlanForTv);
        tvBtn.addEventListener('click', savePlanForTv);

        wrap.querySelector('.bt-player-controls').insertAdjacentElement('afterend', tvBtn);

        return wrap;

    }

    // ==================== ЧАСТЬ 8: ПЕРЕХВАТ ПЛАНА ====================
    function parsePlanFromDom(root) {
        const candidates = Array.from(root.querySelectorAll('p, li, div'));
        const matched = [];
        candidates.forEach((el) => {
            if (el.closest('.bt-player-wrap')) return;
            if (el.children.length > 3) return;
            const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
            if (!/^\d+[\.\)]\s+/.test(txt)) return;
            if (!/подход|повтор|\d+\s*[хx×]\s*\d+/i.test(txt)) return;

            const parsed = parseExerciseLine(txt);
            if (!parsed || parsed.title.length < 3 || parsed.title.length > 140) return;
            const tech = extractTechnique(el);
            const pose = buildPose(parsed.title, tech, parsed.propRaw, parsed.muscleRaw);
            matched.push({
                el, title: parsed.title,
                sets: parsed.sets,
                propRaw: parsed.propRaw,
                muscleRaw: parsed.muscleRaw,
                targetMuscle: parsed.targetMuscle || parsed.muscleRaw,
                meta: `${parsed.sets} × ${parsed.repsMin}${parsed.repsMax !== parsed.repsMin ? '–' + parsed.repsMax : ''} · отдых ${parsed.restSec}с`,
                workSec: parsed.workSec, restSec: parsed.restSec,
                pose, technique: tech,
            });

        });
        return matched;
    }

    function attachHologramsToContainer(containerEl, sex) {
        const root = containerEl || document.body;
        if (!root) return;
        injectStyles();
        sex = sex || window.btPlayerSex || (root.getAttribute && root.getAttribute('data-sex')) || 'm';

        const items = parsePlanFromDom(root);
        if (!items.length) {
            console.info(LOG, 'упражнений не найдено. Формат строки: "1. Название — 3 подхода по 10-12 повторений | Отдых: 60-90 секунд | Инвентарь: ... | Группа: ..."');
            return;
        }

        function findDayKey(el) {
            let cur = el;
            let guard = 0;
            while (cur && guard < 8) {
                const t = (cur.textContent || '').slice(0, 200);
                const m = t.match(/День\s*(\d+)/i);
                if (m) return 'day-' + m[1];
                cur = cur.parentElement;
                guard++;
            }
            return 'default';
        }

        const groups = [];
        let cur = [items[0]];
        for (let i = 1; i < items.length; i++) {
            if (findDayKey(items[i].el) === findDayKey(items[i - 1].el)) cur.push(items[i]);
            else { groups.push(cur); cur = [items[i]]; }
        }
        groups.push(cur);

        groups.forEach((grp) => {
            const firstEl = grp[0].el;
            if (firstEl.dataset.btPlayerAttached === '1') return;
            if (firstEl.previousElementSibling && firstEl.previousElementSibling.classList.contains('bt-player-wrap')) return;

            grp.forEach((g) => {
                g.el.dataset.btPlayerAttached = '1';
                g.el.style.display = 'none';
                let next = g.el.nextElementSibling, guard = 0;
                while (next && guard < 4) {
                    const t = (next.textContent || '').replace(/\s+/g, ' ').trim();
                    if (/техника|дыхание|выполнен/i.test(t)) next.style.display = 'none';
                    next = next.nextElementSibling; guard++;
                }
            });

            const playerItems = grp.map((g) => ({
                title: g.title, meta: g.meta,
                sets: g.sets,
                technique: g.technique,
                propRaw: g.propRaw,
                muscleRaw: g.muscleRaw,
                targetMuscle: g.targetMuscle || g.muscleRaw,
                workSec: g.workSec, restSec: g.restSec,
                pose: g.pose,
            }));

            const playerEl = createWorkoutPlayer(playerItems, sex);
            firstEl.insertAdjacentElement('beforebegin', playerEl);
        });

        const allLines = Array.from(root.querySelectorAll('p, li, div')).filter((el) => {
            if (el.closest('.bt-player-wrap')) return false;
            if (el.children.length > 3) return false;
            const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
            return /^\d+[\.\)]\s+/.test(t) && /подход|повтор/i.test(t);
        });

        allLines.forEach((el) => {
            if (el.dataset.btPlayerAttached !== '1') {
                console.warn(LOG, 'не распознано:', (el.textContent || '').slice(0, 140));
            }
        });
    }

    // ==================== ЧАСТЬ 9: ПУБЛИЧНЫЙ API + АВТО-СТАРТ ====================
    window.btAttachExerciseHolograms = attachHologramsToContainer;
    window.btParseExerciseLine = parseExerciseLine;
    window.btBuildPose = buildPose;
    window.btCreateWorkoutPlayer = createWorkoutPlayer;

    window.btDebug = function (title, technique, propRaw, muscleRaw) {
        const p = buildPose(title || '', technique || '', propRaw || '', muscleRaw || '');
        console.log(LOG, 'распознанное движение:', p.family || 'не определено', '| уверенность:', p.confidence, '| инвентарь:', p.prop, '| мышцы:', p.muscles);
        if (!p.supported) console.warn(LOG, 'анимация отключена: движение не распознано надёжно.');
        return p;
    };

    let autoTimer = null;
    function scheduleAutoAttach() {
        if (autoTimer) clearTimeout(autoTimer);
        autoTimer = setTimeout(() => {
            attachHologramsToContainer(document.body, window.btPlayerSex);
        }, 400);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scheduleAutoAttach);
    else scheduleAutoAttach();

    const observer = new MutationObserver((muts) => {
        for (const m of muts) {
            if (m.target && m.target.closest && m.target.closest('.bt-player-wrap')) return;
        }
        scheduleAutoAttach();
    });
    if (document.body) observer.observe(document.body, { childList: true, subtree: true });
    else document.addEventListener('DOMContentLoaded', () => observer.observe(document.body, { childList: true, subtree: true }));
})();
