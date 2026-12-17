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
    // Exercise recognition and both camera views are delegated to exerciseVisualizer.js.
    function resolveExerciseSpec(ex) {
        return window.ExerciseVisualizer.normalize(ex);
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

        exercises.forEach(ex => { ex.visual = resolveExerciseSpec(ex); });
        let renderedKey = '';
        let stage = null;
        function renderCurrentExercise() {
            const key = (isRest || finished) ? 'rest' : String(exIdx);
            if (key === renderedKey) return;
            renderedKey = key;
            if (stage) stage.destroy();
            stage = window.ExerciseVisualizer.create(
                (isRest || finished) ? { title: 'Отдых' } : exercises[exIdx],
                { host: svgHost, theme: isGold ? 'gold' : 'blue' }
            );
        }

        const saved = loadJson(STATE_KEY);
        let exIdx = (saved && Number.isInteger(saved.exIdx) && exercises[saved.exIdx]) ? saved.exIdx : 0;
        let setNum = (saved && saved.setNum >= 1) ? saved.setNum : 1;
        let isRest = Boolean(saved && saved.isRest);
        let remaining = (saved && saved.remaining > 0) ? saved.remaining : exercises[exIdx].workSec;
        let paused = false, finished = false, lastSpokenSec = -1, animClock = 0, lastTick = performance.now();
        renderCurrentExercise();

        function persistProgress() {
            if (finished) { localStorage.removeItem(STATE_KEY); return; }
            saveJson(STATE_KEY, { exIdx, setNum, isRest, remaining: Math.ceil(remaining), savedAt: Date.now() });
        }

        function announcePhase(announceExercise) {
            const cur = exercises[exIdx];
            if (finished) { VoiceCoach.speak('Тренировка завершена! Отличная работа.'); return; }
            if (isRest) VoiceCoach.speak('Отдых ' + cur.restSec + ' секунд. Восстановите дыхание.');
            else if (announceExercise) VoiceCoach.speak('Упражнение ' + (exIdx + 1) + '. ' + cur.title + '. Подход ' + setNum + ' из ' + cur.sets + '. Начали!');
            else VoiceCoach.speak('Подход ' + setNum + ' из ' + cur.sets + '. Начали!');
        }

        function syncUi() {
            const cur = exercises[exIdx];
            badgeEl.classList.toggle('rest', isRest);
            if (finished) {
                badgeEl.textContent = '🏆 Готово!'; setPillEl.textContent = 'Тренировка завершена';
                titleEl.textContent = 'Все упражнения выполнены'; metaEl.textContent = 'Прогресс очищен. Можно вернуться в приложение.';
                timerEl.textContent = '00:00'; phaseEl.textContent = 'Финиш'; return;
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
                if (setNum < cur.sets) { setNum += 1; isRest = true; remaining = cur.restSec; announcePhase(false); }
                else if (exIdx < exercises.length - 1) { exIdx += 1; setNum = 1; isRest = true; remaining = exercises[exIdx].restSec; announcePhase(false); }
                else { finished = true; announcePhase(false); }
            } else {
                isRest = false; remaining = exercises[exIdx].workSec; announcePhase(setNum === 1);
            }
            lastSpokenSec = -1; syncUi(); persistProgress();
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
        exitBtn.onclick = () => { VoiceCoach.stop(); persistProgress(); window.location.href = '/'; };
        toggleBtn.onclick = () => {
            if (finished) return;
            paused = !paused; toggleBtn.textContent = paused ? '▶ Продолжить' : '⏸ Пауза';
            if (paused) { VoiceCoach.stop(); persistProgress(); } else { lastTick = performance.now(); }
        };
        document.getElementById('tv-prev-btn').onclick = () => {
            finished = false; exIdx = (exIdx - 1 + exercises.length) % exercises.length;
            setNum = 1; isRest = false; remaining = exercises[exIdx].workSec; lastSpokenSec = -1;
            syncUi(); persistProgress(); announcePhase(true);
        };
        document.getElementById('tv-next-btn').onclick = () => {
            finished = false; exIdx = (exIdx + 1) % exercises.length;
            setNum = 1; isRest = false; remaining = exercises[exIdx].workSec; lastSpokenSec = -1;
            syncUi(); persistProgress(); announcePhase(true);
        };

        window.addEventListener('beforeunload', persistProgress);
        syncUi();
        setTimeout(() => announcePhase(!saved), 350);

        function frame(now) {
            const dt = (now - lastTick) * 0.001; lastTick = now;
            if (!paused && !finished) {
                animClock += dt; remaining -= dt;
                const ceilSec = Math.ceil(remaining);
                if (ceilSec <= 3 && ceilSec >= 1 && ceilSec !== lastSpokenSec) {
                    lastSpokenSec = ceilSec; playBeep(ceilSec === 1 ? 880 : 620); VoiceCoach.speak(String(ceilSec));
                }
                if (remaining <= 0) { playBeep(980); advanceStep(); }
                else { timerEl.textContent = formatSec(remaining); }
            }
            const wave = 0.5 - 0.5 * Math.cos(animClock * 2.5);
            const effort = Math.max(0, Math.sin(animClock * 2.5));
            renderCurrentExercise();
            phaseEl.textContent = finished ? '🏆 Завершено' : paused ? '⏸ Пауза' : isRest ? 'Вдох и выдох · Отдых' : (wave > 0.5 ? 'Выдох · Усилие' : 'Вдох · Возврат');
            if (stage) stage.update(wave, effort, isRest || finished);
            requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initWorkoutSession);
    else initWorkoutSession();
})();
