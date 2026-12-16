// ==================== ЧАСТЬ 1: ТАБАТА-ТАЙМЕР (РАЗМЕТКА И ЗВУК) ====================
(function () {
    'use strict';

    function initTabataWidget() {
        const quoteEl = document.getElementById('daily-quote-text');
        const badgeEl = document.getElementById('active-day-badge');
        if (!quoteEl || !badgeEl) return;

        const cardEl = quoteEl.parentElement;
        if (!cardEl || cardEl.dataset.tabataReady === '1') return;
        cardEl.dataset.tabataReady = '1';

        const dayText = badgeEl.textContent || 'День 1 из 60';
        cardEl.style.padding = '12px 14px';

        cardEl.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;">' +
            '  <span id="tabata-phase-label" style="font-size:12px;font-weight:800;color:#ffffff;text-transform:uppercase;letter-spacing:0.4px;">🔥 РАБОТА • Раунд 1/8</span>' +
            '  <span id="active-day-badge" style="font-size:12px;font-weight:700;background:rgba(15,23,42,0.75);color:#10b981;padding:3px 10px;border-radius:20px;border:1px solid rgba(16,185,129,0.35);white-space:nowrap;">' + dayText + '</span>' +
            '</div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">' +
            '  <div id="tabata-clock" style="font-size:32px;font-weight:800;font-variant-numeric:tabular-nums;letter-spacing:1px;color:#ffffff;line-height:1;">00:20</div>' +
            '  <div style="display:flex;gap:6px;">' +
            '    <button type="button" id="tabata-start-btn" class="drawer-btn" style="width:auto;margin:0;padding:8px 14px;font-weight:700;font-size:13px;">▶ Старт</button>' +
            '    <button type="button" id="tabata-reset-btn" class="drawer-btn" style="width:auto;margin:0;padding:8px 11px;font-weight:700;font-size:13px;" title="Сброс">↺</button>' +
            '  </div>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;">' +
            '  <button type="button" class="drawer-btn tabata-preset-btn" data-work="20" data-rest="10" data-rounds="8" data-name="Табата 20/10" style="margin:0;padding:6px 2px;font-size:11px;font-weight:700;justify-content:center;text-align:center;">🔥 20/10×8</button>' +
            '  <button type="button" class="drawer-btn tabata-preset-btn" data-work="40" data-rest="20" data-rounds="6" data-name="Интервал 40/20" style="margin:0;padding:6px 2px;font-size:11px;font-weight:700;justify-content:center;text-align:center;">⚡ 40/20×6</button>' +
            '  <button type="button" class="drawer-btn tabata-preset-btn" data-work="60" data-rest="0" data-rounds="1" data-name="Отдых 60с" style="margin:0;padding:6px 2px;font-size:11px;font-weight:700;justify-content:center;text-align:center;">⏳ 60 сек</button>' +
            '  <button type="button" class="drawer-btn tabata-preset-btn" data-work="90" data-rest="0" data-rounds="1" data-name="Отдых 90с" style="margin:0;padding:6px 2px;font-size:11px;font-weight:700;justify-content:center;text-align:center;">⏳ 90 сек</button>' +
            '</div>';
// ==================== ЧАСТЬ 2: ЛОГИКА ОТСЧЁТА И СИГНАЛОВ ====================
        const clockEl = document.getElementById('tabata-clock');
        const phaseEl = document.getElementById('tabata-phase-label');
        const startBtn = document.getElementById('tabata-start-btn');
        const resetBtn = document.getElementById('tabata-reset-btn');
        const presetBtns = cardEl.querySelectorAll('.tabata-preset-btn');

        let cfg = { work: 20, rest: 10, rounds: 8, name: 'Табата 20/10' };
        let phase = 'work';
        let round = 1;
        let leftSec = cfg.work;
        let timerId = null;
        let audioCtx = null;

        function playBeep(freq, duration, count) {
            try {
                const Ctx = window.AudioContext || window.webkitAudioContext;
                if (!Ctx) return;
                if (!audioCtx) audioCtx = new Ctx();
                if (audioCtx.state === 'suspended') audioCtx.resume();
                for (let i = 0; i < count; i += 1) {
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.type = 'sine';
                    osc.frequency.value = freq;
                    gain.gain.setValueAtTime(0.2, audioCtx.currentTime + i * 0.22);
                    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + i * 0.22 + duration);
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);
                    osc.start(audioCtx.currentTime + i * 0.22);
                    osc.stop(audioCtx.currentTime + i * 0.22 + duration);
                }
            } catch (e) {}
        }

        function fmtTime(sec) {
            const s = Math.max(0, Math.floor(sec));
            const mm = String(Math.floor(s / 60)).padStart(2, '0');
            const ss = String(s % 60).padStart(2, '0');
            return mm + ':' + ss;
        }

        function renderTimer() {
            clockEl.textContent = fmtTime(leftSec);
            startBtn.textContent = timerId ? '⏸ Пауза' : '▶ Старт';
            if (phase === 'done') {
                phaseEl.textContent = '🏁 ' + cfg.name + ' • Завершено!';
            } else if (phase === 'rest') {
                phaseEl.textContent = '🌿 ОТДЫХ • Раунд ' + round + '/' + cfg.rounds;
            } else {
                phaseEl.textContent = cfg.rounds > 1
                    ? ('🔥 РАБОТА • Раунд ' + round + '/' + cfg.rounds)
                    : ('⏱️ ' + cfg.name);
            }
        }

        function stopTimer() {
            if (timerId) {
                clearInterval(timerId);
                timerId = null;
            }
            renderTimer();
        }

        function resetTimer() {
            stopTimer();
            phase = 'work';
            round = 1;
            leftSec = cfg.work;
            renderTimer();
        }

        function tick() {
            leftSec -= 1;
            if (leftSec > 0 && leftSec <= 3) {
                playBeep(660, 0.08, 1);
            }
            if (leftSec <= 0) {
                if (phase === 'work' && cfg.rest > 0 && round < cfg.rounds) {
                    phase = 'rest';
                    leftSec = cfg.rest;
                    playBeep(520, 0.16, 2);
                } else if (phase === 'rest' && round < cfg.rounds) {
                    round += 1;
                    phase = 'work';
                    leftSec = cfg.work;
                    playBeep(920, 0.16, 2);
                } else {
                    phase = 'done';
                    leftSec = 0;
                    playBeep(1040, 0.22, 3);
                    stopTimer();
                    return;
                }
            }
            renderTimer();
        }

        startBtn.addEventListener('click', function () {
            if (timerId) {
                stopTimer();
                return;
            }
            if (phase === 'done') resetTimer();
            playBeep(920, 0.12, 1);
            timerId = setInterval(tick, 1000);
            renderTimer();
        });

        resetBtn.addEventListener('click', resetTimer);

        presetBtns.forEach(function (btn) {
            btn.addEventListener('click', function () {
                cfg = {
                    work: Number(btn.dataset.work) || 20,
                    rest: Number(btn.dataset.rest) || 0,
                    rounds: Number(btn.dataset.rounds) || 1,
                    name: btn.dataset.name || 'Таймер'
                };
                resetTimer();
            });
        });

        renderTimer();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initTabataWidget);
    } else {
        initTabataWidget();
    }
})();
