// ==================== ЧАСТЬ 1: ИНИЦИАЛИЗАЦИЯ И СТИЛИ ГОЛОГРАММЫ ====================
(function () {
    'use strict';

    function pt(x, y) {
        return { x: x, y: y };
    }

    function lerp(a, b, k) {
        return a + (b - a) * k;
    }

    const STYLE_ID = 'bt-hologram-styles';
    function injectHologramStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent =
            '.bt-holo-card {' +
            '  position: relative;' +
            '  margin: 10px 0 12px 0;' +
            '  border-radius: 14px;' +
            '  overflow: hidden;' +
            '  background: radial-gradient(circle at 50% 45%, rgba(14, 165, 233, 0.16) 0%, rgba(2, 8, 23, 0.94) 80%);' +
            '  border: 1px solid rgba(56, 189, 248, 0.42);' +
            '  box-shadow: inset 0 0 24px rgba(14, 165, 233, 0.18), 0 6px 18px rgba(0, 0, 0, 0.45);' +
            '}' +
            'body.theme-royal-gold .bt-holo-card {' +
            '  background: radial-gradient(circle at 50% 45%, rgba(245, 158, 11, 0.18) 0%, rgba(28, 10, 4, 0.94) 80%);' +
            '  border: 1px solid rgba(253, 230, 138, 0.48);' +
            '  box-shadow: inset 0 0 24px rgba(245, 158, 11, 0.2), 0 6px 18px rgba(0, 0, 0, 0.45);' +
            '}' +
            '.bt-holo-top {' +
            '  display: flex;' +
            '  align-items: center;' +
            '  justify-content: space-between;' +
            '  gap: 8px;' +
            '  padding: 6px 10px;' +
            '  border-bottom: 1px solid rgba(255, 255, 255, 0.1);' +
            '  font-size: 11px;' +
            '  font-weight: 700;' +
            '  letter-spacing: 0.4px;' +
            '  color: #ffffff;' +
            '}' +
            '.bt-holo-tv-btn {' +
            '  background: rgba(255, 255, 255, 0.12) !important;' +
            '  border: 1px solid rgba(255, 255, 255, 0.35) !important;' +
            '  color: #ffffff !important;' +
            '  border-radius: 7px;' +
            '  padding: 3px 8px;' +
            '  font-size: 11px;' +
            '  font-weight: 700;' +
            '  cursor: pointer;' +
            '  white-space: nowrap;' +
            '}' +
            '.bt-holo-canvas {' +
            '  display: block;' +
            '  width: 100%;' +
            '  height: 155px;' +
            '}' +
            '.bt-holo-phase {' +
            '  padding: 5px 10px 7px;' +
            '  text-align: center;' +
            '  font-size: 12px;' +
            '  font-weight: 700;' +
            '  letter-spacing: 0.3px;' +
            '  color: #ffffff;' +
            '  border-top: 1px solid rgba(255, 255, 255, 0.08);' +
            '}' +
            '#bt-holo-tv-overlay {' +
            '  position: fixed;' +
            '  inset: 0;' +
            '  z-index: 10080;' +
            '  background: #020817;' +
            '  color: #ffffff;' +
            '  display: flex;' +
            '  flex-direction: column;' +
            '  padding: 14px;' +
            '  box-sizing: border-box;' +
            '}' +
            'body.theme-royal-gold #bt-holo-tv-overlay {' +
            '  background: #1c0802;' +
            '}';
        document.head.appendChild(style);
    }
// ==================== ЧАСТЬ 2: РАСПОЗНАВАНИЕ ТИПА УПРАЖНЕНИЯ ====================
    function detectExercisePattern(titleText) {
        const t = String(titleText || '').toLowerCase();
        if (/мостик|ягодичн.*мост/i.test(t)) return 'bridge';
        if (/выпад|зашагиван/i.test(t)) return 'lunge';
        if (/планк/i.test(t)) return 'plank';
        if (/отжиман.*стен/i.test(t)) return 'wall_pushup';
        if (/обратн.*отжиман|отжиман.*стул|брусь/i.test(t)) return 'dip';
        if (/отжиман/i.test(t)) return 'pushup';
        if (/присед/i.test(t)) return 'squat';
        if (/скручиван|велосипед|пресс|подъём ног|подъем ног/i.test(t)) return 'crunch';
        if (/супермен|лодочк|гиперэкстенз/i.test(t)) return 'superman';
        if (/кошк.*коров/i.test(t)) return 'cat_cow';
        if (/тяг|подтягиван|сведен.*лопат/i.test(t)) return 'row';
        if (/жим|разведен|махи.*сторон|подъём.*рук|подъем.*рук|сгибан.*рук|бицепс|трицепс/i.test(t)) return 'press';
        if (/носк|икр/i.test(t)) return 'calf';
        if (/мах.*ног|отведен.*ног/i.test(t)) return 'leg_raise';
        return 'cardio';
    }
// ==================== ЧАСТЬ 3: БИОМЕХАНИКА (ЧАСТЬ 1) ====================
    function getPoseGroupA(pattern, s, phase) {
        if (pattern === 'squat') {
            return {
                head: pt(100, lerp(26, 56, s)),
                shoulder: pt(100, lerp(42, 70, s)),
                hip: pt(lerp(100, 82, s), lerp(76, 98, s)),
                knee: pt(lerp(102, 118, s), lerp(102, 98, s)),
                ankle: pt(100, 126),
                elbow: pt(lerp(102, 122, s), lerp(62, 68, s)),
                wrist: pt(lerp(104, 138, s), lerp(78, 66, s)),
                muscle: pt(lerp(92, 102, s), lerp(90, 98, s)),
                label: s > 0.65 ? 'ПАУЗА ВНИЗУ • СПИНА ПРЯМО' : (phase < 0.5 ? 'ВДОХ • ТАЗ НАЗАД, ВНИЗ' : 'ВЫДОХ • МОЩНЫЙ ПОДЪЁМ')
            };
        }
        if (pattern === 'lunge') {
            return {
                head: pt(100, lerp(26, 48, s)),
                shoulder: pt(100, lerp(42, 64, s)),
                hip: pt(100, lerp(76, 96, s)),
                knee: pt(lerp(116, 128, s), lerp(102, 96, s)),
                ankle: pt(126, 126),
                kneeBack: pt(lerp(84, 76, s), lerp(102, 120, s)),
                ankleBack: pt(68, 126),
                elbow: pt(96, lerp(62, 82, s)),
                wrist: pt(102, lerp(78, 96, s)),
                muscle: pt(114, lerp(90, 96, s)),
                label: phase < 0.5 ? 'ВДОХ • ПЛАВНЫЙ ШАГ И УГОЛ 90°' : 'ВЫДОХ • ТОЛЧОК ПЯТКОЙ ВВЕРХ'
            };
        }
        if (pattern === 'bridge') {
            return {
                head: pt(42, 118),
                shoulder: pt(64, 118),
                hip: pt(106, lerp(118, 86, s)),
                knee: pt(142, lerp(88, 86, s)),
                ankle: pt(158, 126),
                elbow: pt(82, 122),
                wrist: pt(104, 124),
                muscle: pt(106, lerp(114, 88, s)),
                label: s > 0.7 ? 'ПИКОВОЕ СОКРАЩЕНИЕ ЯГОДИЦ (1–2 СЕК)' : (phase < 0.5 ? 'ВЫДОХ • ПОДЪЁМ ТАЗА ВВЕРХ' : 'ВДОХ • ПЛАВНОЕ ОПУСКАНИЕ')
            };
        }
        if (pattern === 'plank') {
            return {
                head: pt(154, lerp(86, 84, s)),
                shoulder: pt(138, 90),
                elbow: pt(138, 122),
                wrist: pt(156, 124),
                hip: pt(94, lerp(94, 91, s)),
                knee: pt(62, 108),
                ankle: pt(34, 124),
                muscle: pt(112, 95),
                label: 'РОВНАЯ ЛИНИЯ • ПРЕСС И ЯГОДИЦЫ В ТОНУСЕ • ДЫШИМ РОВНО'
            };
        }
        if (pattern === 'wall_pushup') {
            return {
                head: pt(lerp(112, 134, s), lerp(28, 34, s)),
                shoulder: pt(lerp(110, 132, s), lerp(44, 50, s)),
                hip: pt(lerp(102, 116, s), lerp(78, 82, s)),
                knee: pt(lerp(98, 106, s), 102),
                ankle: pt(94, 126),
                elbow: pt(lerp(126, 130, s), lerp(48, 60, s)),
                wrist: pt(146, 50),
                wallX: 148,
                muscle: pt(lerp(116, 134, s), lerp(48, 54, s)),
                label: phase < 0.5 ? 'ВДОХ • ПЛАВНО ГРУДЬЮ К СТЕНЕ' : 'ВЫДОХ • ОТТАЛКИВАЕМСЯ ОТ СТЕНЫ'
            };
        }
        if (pattern === 'pushup') {
            return {
                head: pt(154, lerp(78, 102, s)),
                shoulder: pt(138, lerp(82, 106, s)),
                elbow: pt(132, lerp(102, 98, s)),
                wrist: pt(140, 124),
                hip: pt(94, lerp(94, 110, s)),
                knee: pt(62, lerp(108, 116, s)),
                ankle: pt(34, 124),
                muscle: pt(134, lerp(88, 108, s)),
                label: phase < 0.5 ? 'ВДОХ • КОНТРОЛЬ ОПУСКАНИЯ' : 'ВЫДОХ • МОЩНЫЙ ЖИМ ВВЕРХ'
            };
        }
        if (pattern === 'dip') {
            return {
                head: pt(112, lerp(52, 72, s)),
                shoulder: pt(110, lerp(68, 88, s)),
                elbow: pt(92, lerp(78, 76, s)),
                wrist: pt(96, 96),
                hip: pt(118, lerp(96, 114, s)),
                knee: pt(148, lerp(96, 110, s)),
                ankle: pt(164, 126),
                bench: { x: 74, y: 96, w: 28, h: 30 },
                muscle: pt(98, lerp(74, 84, s)),
                label: phase < 0.5 ? 'ВДОХ • ЛОКТИ НАЗАД ДО 90°' : 'ВЫДОХ • ВЫЖИМАЕМ СЕБЯ ТРИЦЕПСОМ'
            };
        }
        return null;
    }
// ==================== ЧАСТЬ 4: БИОМЕХАНИКА (ЧАСТЬ 2) ====================
    function getPoseAtPhase(pattern, phase) {
        const s = Math.sin(phase * Math.PI);
        const groupA = getPoseGroupA(pattern, s, phase);
        if (groupA) return groupA;

        if (pattern === 'crunch') {
            return {
                head: pt(lerp(46, 78, s), lerp(114, 86, s)),
                shoulder: pt(lerp(66, 90, s), lerp(116, 96, s)),
                elbow: pt(lerp(56, 86, s), lerp(102, 82, s)),
                wrist: pt(lerp(48, 80, s), lerp(108, 82, s)),
                hip: pt(106, 118),
                knee: pt(138, 88),
                ankle: pt(156, 126),
                muscle: pt(96, lerp(114, 104, s)),
                label: phase < 0.5 ? 'ВЫДОХ • СКРУЧИВАНИЕ К БЁДРАМ' : 'ВДОХ • ПЛАВНОЕ ВОЗВРАЩЕНИЕ'
            };
        }
        if (pattern === 'superman') {
            return {
                head: pt(152, lerp(114, 94, s)),
                shoulder: pt(134, lerp(118, 102, s)),
                elbow: pt(154, lerp(118, 96, s)),
                wrist: pt(172, lerp(118, 90, s)),
                hip: pt(96, 120),
                knee: pt(62, lerp(120, 106, s)),
                ankle: pt(34, lerp(120, 94, s)),
                muscle: pt(110, lerp(116, 108, s)),
                label: s > 0.65 ? 'ПАУЗА ВВЕРХУ (2–3 СЕК)' : 'ВЫДОХ • ПОДЪЁМ РУК И НОГ БЕЗ РЫВКОВ'
            };
        }
        if (pattern === 'cat_cow') {
            return {
                head: pt(146, lerp(78, 96, s)),
                shoulder: pt(128, 84),
                elbow: pt(128, 104),
                wrist: pt(128, 124),
                hip: pt(74, 84),
                knee: pt(74, 124),
                ankle: pt(52, 124),
                spineMid: pt(101, lerp(92, 66, s)),
                muscle: pt(101, lerp(90, 70, s)),
                label: phase < 0.5 ? 'ВДОХ • МЯГКИЙ ПРОГИБ («КОРОВА»)' : 'ВЫДОХ • ОКРУГЛЕНИЕ СПИНЫ («КОШКА»)'
            };
        }
        if (pattern === 'row') {
            return {
                head: pt(136, 46),
                shoulder: pt(118, 56),
                elbow: pt(lerp(116, 104, s), lerp(88, 52, s)),
                wrist: pt(lerp(116, 112, s), lerp(108, 70, s)),
                hip: pt(82, 74),
                knee: pt(86, 102),
                ankle: pt(84, 126),
                muscle: pt(106, 58),
                label: phase < 0.5 ? 'ВЫДОХ • ТЯГА ЛОКТЯ ВВЕРХ, СВОДИМ ЛОПАТКИ' : 'ВДОХ • ПЛАВНОЕ РАСТЯЖЕНИЕ'
            };
        }
        if (pattern === 'press') {
            return {
                head: pt(100, 26),
                shoulder: pt(100, 44),
                elbow: pt(lerp(122, 114, s), lerp(56, 28, s)),
                wrist: pt(lerp(126, 110, s), lerp(42, 12, s)),
                hip: pt(100, 78),
                knee: pt(100, 104),
                ankle: pt(100, 126),
                muscle: pt(112, lerp(44, 36, s)),
                label: phase < 0.5 ? 'ВЫДОХ • МОЩНЫЙ ЖИМ / ПОДЪЁМ' : 'ВДОХ • КОНТРОЛЬ НЕГАТИВНОЙ ФАЗЫ'
            };
        }
        if (pattern === 'calf') {
            return {
                head: pt(100, lerp(26, 18, s)),
                shoulder: pt(100, lerp(42, 34, s)),
                hip: pt(100, lerp(76, 68, s)),
                knee: pt(100, lerp(102, 94, s)),
                ankle: pt(100, lerp(124, 114, s)),
                elbow: pt(106, lerp(62, 54, s)),
                wrist: pt(114, lerp(78, 70, s)),
                muscle: pt(96, lerp(112, 104, s)),
                label: s > 0.65 ? 'ПАУЗА НА НОСКАХ (1–2 СЕК)' : 'ВЫДОХ • МАКСИМАЛЬНЫЙ ПОДЪЁМ НА НОСКИ'
            };
        }
        if (pattern === 'leg_raise') {
            return {
                head: pt(46, 114),
                shoulder: pt(66, 116),
                elbow: pt(58, 122),
                wrist: pt(76, 122),
                hip: pt(104, 116),
                knee: pt(134, lerp(116, 94, s)),
                ankle: pt(164, lerp(116, 72, s)),
                muscle: pt(112, lerp(112, 104, s)),
                label: phase < 0.5 ? 'ВЫДОХ • ПЛАВНЫЙ ПОДЪЁМ НОГИ БЕЗ РЫВКОВ' : 'ВДОХ • МЕДЛЕННОЕ ОПУСКАНИЕ'
            };
        }
        return {
            head: pt(100, lerp(26, 22, s)),
            shoulder: pt(100, lerp(42, 38, s)),
            hip: pt(100, 76),
            knee: pt(lerp(100, 124, s), lerp(102, 76, s)),
            ankle: pt(lerp(100, 122, s), lerp(126, 98, s)),
            elbow: pt(lerp(94, 116, s), lerp(60, 52, s)),
            wrist: pt(lerp(104, 128, s), lerp(74, 44, s)),
            muscle: pt(112, lerp(90, 78, s)),
            label: 'РИТМИЧНОЕ ДЫХАНИЕ • КОЛЕНИ К ТАЗУ • СПИНА ПРЯМО'
        };
    }
// ==================== ЧАСТЬ 5: ОТРИСОВКА АНАТОМИЧЕСКОГО МАНЕКЕНА ====================
    function drawMuscleCapsule(ctx, a, b, rStart, rEnd, isHot, isGold, pulse) {
        if (!a || !b) return;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len < 1) return;

        const angle = Math.atan2(dy, dx);
        const hotBoost = isHot ? (1 + pulse * 0.24) : 1;
        const r1 = rStart * hotBoost;
        const r2 = rEnd * hotBoost;

        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(angle);

        ctx.beginPath();
        ctx.arc(0, 0, r1, Math.PI * 0.5, Math.PI * 1.5);
        ctx.lineTo(len, -r2);
        ctx.arc(len, 0, r2, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.closePath();

        if (isHot) {
            const grad = ctx.createLinearGradient(0, -r1, 0, r1);
            if (isGold) {
                grad.addColorStop(0, 'rgba(254, 240, 138, 0.94)');
                grad.addColorStop(0.5, 'rgba(245, 158, 11, 0.78)');
                grad.addColorStop(1, 'rgba(180, 83, 9, 0.9)');
            } else {
                grad.addColorStop(0, 'rgba(224, 242, 254, 0.96)');
                grad.addColorStop(0.5, 'rgba(14, 165, 233, 0.8)');
                grad.addColorStop(1, 'rgba(3, 105, 161, 0.9)');
            }
            ctx.fillStyle = grad;
            ctx.shadowColor = isGold ? '#fbbf24' : '#38bdf8';
            ctx.shadowBlur = 15;
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.4;
            ctx.stroke();
        } else {
            ctx.fillStyle = isGold ? 'rgba(253, 230, 138, 0.16)' : 'rgba(125, 211, 252, 0.16)';
            ctx.fill();
            ctx.strokeStyle = isGold ? 'rgba(253, 230, 138, 0.65)' : 'rgba(125, 211, 252, 0.65)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
        }
        ctx.restore();
    }

    function drawHologramFrame(canvas, pattern, phase, isGold) {
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        const primary = isGold ? '#fde68a' : '#7dd3fc';
        const pulse = Math.sin(phase * Math.PI);

        ctx.save();
        ctx.strokeStyle = isGold ? 'rgba(253, 230, 138, 0.12)' : 'rgba(125, 211, 252, 0.12)';
        ctx.lineWidth = 1;
        for (let gx = 16; gx <= w - 16; gx += 20) {
            ctx.beginPath();
            ctx.moveTo(gx, 10);
            ctx.lineTo(gx, h - 10);
            ctx.stroke();
        }
        for (let gy = 18; gy <= h - 12; gy += 18) {
            ctx.beginPath();
            ctx.moveTo(12, gy);
            ctx.lineTo(w - 12, gy);
            ctx.stroke();
        }
        ctx.strokeStyle = isGold ? 'rgba(253, 230, 138, 0.45)' : 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(16, 128);
        ctx.lineTo(w - 16, 128);
        ctx.stroke();
        ctx.restore();

        const p = getPoseAtPhase(pattern, phase);

        if (p.wallX) {
            ctx.save();
            ctx.strokeStyle = primary;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(p.wallX, 14);
            ctx.lineTo(p.wallX, 128);
            ctx.stroke();
            ctx.restore();
        }
        if (p.bench) {
            ctx.save();
            ctx.fillStyle = isGold ? 'rgba(253,230,138,0.12)' : 'rgba(125,211,252,0.12)';
            ctx.strokeStyle = primary;
            ctx.lineWidth = 1.8;
            ctx.fillRect(p.bench.x, p.bench.y, p.bench.w, p.bench.h);
            ctx.strokeRect(p.bench.x, p.bench.y, p.bench.w, p.bench.h);
            ctx.restore();
        }

        if (p.kneeBack && p.ankleBack) {
            ctx.save();
            ctx.globalAlpha = 0.45;
            drawMuscleCapsule(ctx, p.hip, p.kneeBack, 6.5, 4.5, false, isGold, pulse);
            drawMuscleCapsule(ctx, p.kneeBack, p.ankleBack, 4.5, 2.8, false, isGold, pulse);
            ctx.restore();
        }

        drawMuscleCapsule(ctx, p.shoulder, p.hip, 8.5, 6.5, p.hotSeg === 'torso' || p.hotSeg === 'glute', isGold, pulse);
        drawMuscleCapsule(ctx, p.hip, p.knee, 7.2, 4.8, p.hotSeg === 'thigh' || p.hotSeg === 'glute', isGold, pulse);
        drawMuscleCapsule(ctx, p.knee, p.ankle, 4.8, 2.8, p.hotSeg === 'calf', isGold, pulse);
        drawMuscleCapsule(ctx, p.shoulder, p.elbow, 4.8, 3.6, p.hotSeg === 'arm', isGold, pulse);
        drawMuscleCapsule(ctx, p.elbow, p.wrist, 3.5, 2.4, p.hotSeg === 'arm', isGold, pulse);

        drawMuscleCapsule(ctx, p.head, p.shoulder, 3.2, 4.0, false, isGold, pulse);
        ctx.save();
        ctx.fillStyle = isGold ? 'rgba(253, 230, 138, 0.22)' : 'rgba(125, 211, 252, 0.22)';
        ctx.strokeStyle = primary;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(p.head.x, p.head.y - 6, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        const joints = new Array(p.shoulder, p.hip, p.knee, p.ankle, p.elbow, p.wrist);
        joints.forEach((jPt) => {
            if (!jPt) return;
            ctx.beginPath();
            ctx.arc(jPt.x, jPt.y, 2.1, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();
    }

    let activeAnimations = new Array();
    function clearAnimations() {
        activeAnimations.forEach((id) => cancelAnimationFrame(id));
        activeAnimations = new Array();
    }

    function startCanvasLoop(canvas, pattern) {
        const startTs = performance.now();
        const cycleMs = 3400;

        function step(now) {
            if (!document.body.contains(canvas)) return;
            const t = ((now - startTs) % cycleMs) / cycleMs;
            const phase = t < 0.5 ? (t * 2) : (1 - (t - 0.5) * 2);
            const isGold = document.body.classList.contains('theme-royal-gold');
            drawHologramFrame(canvas, pattern, phase, isGold);
            const rafId = requestAnimationFrame(step);
            activeAnimations.push(rafId);
        }
        const firstId = requestAnimationFrame(step);
        activeAnimations.push(firstId);
    }

// ==================== ЧАСТЬ 6: РЕЖИМ ТВ И ВСТРОЙКА В КАРТОЧКИ ====================
    function openTvFullscreen(exTitle, exDetails, pattern) {
        const old = document.getElementById('bt-holo-tv-overlay');
        if (old) old.remove();

        const overlay = document.createElement('div');
        overlay.id = 'bt-holo-tv-overlay';

        const topRow = document.createElement('div');
        topRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;padding-bottom:10px;border-bottom:1px solid rgba(255,255,255,0.2);';

        const titleDiv = document.createElement('div');
        titleDiv.style.cssText = 'font-size:16px;font-weight:800;';
        titleDiv.textContent = '📺 ' + exTitle;

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'bt-holo-tv-btn';
        closeBtn.style.cssText = 'padding:8px 14px;font-size:13px;';
        closeBtn.textContent = '✕ Закрыть';
        closeBtn.addEventListener('click', () => overlay.remove());

        topRow.appendChild(titleDiv);
        topRow.appendChild(closeBtn);

        const bodyBox = document.createElement('div');
        bodyBox.style.cssText = 'flex:1;display:flex;flex-direction:column;justify-content:center;gap:14px;padding-top:10px;';

        const tvCanvas = document.createElement('canvas');
        tvCanvas.width = 200;
        tvCanvas.height = 140;
        tvCanvas.style.cssText = 'width:100%;max-height:52vh;border-radius:16px;border:1px solid rgba(255,255,255,0.25);background:rgba(0,0,0,0.35);';

        const detailsBox = document.createElement('div');
        detailsBox.style.cssText = 'font-size:15px;line-height:1.5;padding:12px;border-radius:12px;background:rgba(255,255,255,0.08);';
        detailsBox.textContent = exDetails;

        bodyBox.appendChild(tvCanvas);
        bodyBox.appendChild(detailsBox);

        overlay.appendChild(topRow);
        overlay.appendChild(bodyBox);
        document.body.appendChild(overlay);

        startCanvasLoop(tvCanvas, pattern);
    }

    function attachHologramsToContainer(containerEl) {
        if (!containerEl) return;
        injectHologramStyles();
        clearAnimations();

        const paragraphs = Array.from(containerEl.querySelectorAll('p'));
        paragraphs.forEach((pEl) => {
            const txt = (pEl.textContent || '').trim();
            if (!/^\d+\.\s+.+—/.test(txt)) return;
            if (pEl.nextElementSibling && pEl.nextElementSibling.classList.contains('bt-holo-card')) return;

            const parts = txt.split('—');
            const titleOnly = String(parts.shift() || '').replace(/^\d+\.\s+/, '').trim();
            const pattern = detectExercisePattern(titleOnly);

            const nextP = pEl.nextElementSibling;
            const techText = (nextP && /техника и дыхание/i.test(nextP.textContent || ''))
                ? nextP.textContent.trim()
                : txt;

            const card = document.createElement('div');
            card.className = 'bt-holo-card';

            const tvBtn = document.createElement('button');
            tvBtn.type = 'button';
            tvBtn.className = 'bt-holo-tv-btn';
            tvBtn.style.cssText = 'position:absolute;top:8px;right:8px;z-index:2;';
            tvBtn.textContent = '📺 На весь экран (ТВ)';
            tvBtn.addEventListener('click', () => openTvFullscreen(titleOnly, techText, pattern));

            const canvas = document.createElement('canvas');
            canvas.className = 'bt-holo-canvas';
            canvas.width = 200;
            canvas.height = 140;

            card.appendChild(tvBtn);
            card.appendChild(canvas);

            pEl.insertAdjacentElement('afterend', card);
            startCanvasLoop(canvas, pattern);
        });
    }

    window.btAttachExerciseHolograms = attachHologramsToContainer;
})();
