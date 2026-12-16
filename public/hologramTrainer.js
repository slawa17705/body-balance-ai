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
            '  background: radial-gradient(circle at 50% 45%, rgba(14, 165, 233, 0.2) 0%, rgba(2, 8, 23, 0.96) 82%);' +
            '  border: 1px solid rgba(56, 189, 248, 0.45);' +
            '  box-shadow: inset 0 0 28px rgba(14, 165, 233, 0.2), 0 6px 18px rgba(0, 0, 0, 0.48);' +
            '}' +
            'body.theme-royal-gold .bt-holo-card {' +
            '  background: radial-gradient(circle at 50% 45%, rgba(245, 158, 11, 0.22) 0%, rgba(28, 10, 4, 0.96) 82%);' +
            '  border: 1px solid rgba(253, 230, 138, 0.5);' +
            '  box-shadow: inset 0 0 28px rgba(245, 158, 11, 0.22), 0 6px 18px rgba(0, 0, 0, 0.48);' +
            '}' +
            '.bt-holo-tv-btn {' +
            '  background: rgba(255, 255, 255, 0.14) !important;' +
            '  border: 1px solid rgba(255, 255, 255, 0.38) !important;' +
            '  color: #ffffff !important;' +
            '  border-radius: 7px;' +
            '  padding: 4px 9px;' +
            '  font-size: 11px;' +
            '  font-weight: 700;' +
            '  cursor: pointer;' +
            '  white-space: nowrap;' +
            '}' +
            '.bt-holo-canvas {' +
            '  display: block;' +
            '  width: 100%;' +
            '  height: 175px;' +
            '}' +
            '.bt-holo-phase {' +
            '  padding: 5px 10px 7px;' +
            '  text-align: center;' +
            '  font-size: 11.5px;' +
            '  font-weight: 700;' +
            '  letter-spacing: 0.3px;' +
            '  color: rgba(255, 255, 255, 0.92);' +
            '  background: rgba(0, 0, 0, 0.22);' +
            '  border-top: 1px solid rgba(255, 255, 255, 0.09);' +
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
        if (/наклон|румынск|станов|доброе утро/i.test(t)) return 'hinge';
        if (/скручиван|велосипед|пресс|подъём ног|подъем ног/i.test(t)) return 'crunch';
        if (/супермен|лодочк|гиперэкстенз/i.test(t)) return 'superman';
        if (/кошк.*коров/i.test(t)) return 'cat_cow';
        if (/тяг|подтягиван|сведен.*лопат/i.test(t)) return 'row';
        if (/бицепс|сгибан.*рук|молотк/i.test(t)) return 'biceps';
        if (/махи|разведен.*стоя|подъём.*плеч|подъем.*плеч|дельт|подъём.*рук|подъем.*рук/i.test(t)) return 'shoulder_raise';
        if (/жим|трицепс|французск/i.test(t)) return 'press';
        if (/носк|икр/i.test(t)) return 'calf';

        if (/мах.*ног|отведен.*ног/i.test(t)) return 'leg_raise';
        return 'cardio';
    }

    function getPhaseLabel(pattern, isEffort) {
        if (pattern === 'plank') return 'Удержание корпуса · Ровное глубокое дыхание';
        if (pattern === 'cat_cow') return isEffort ? 'Выдох · Округление спины вверх' : 'Вдох · Прогиб и раскрытие груди';
        if (pattern === 'cardio') return isEffort ? 'Выдох · Высокий подъём колена + пресс' : 'Вдох · Смена опорной ноги';
        return isEffort ? 'Выдох · Рабочее усилие мышц' : 'Вдох · Плавный возврат в исходное';
    }

// ==================== ЧАСТЬ 3: БИОМЕХАНИКА И МЫШЕЧНЫЕ ЗОНЫ ====================
    function getPoseGroupA(pattern, s) {
        if (pattern === 'squat') {
            return {
                head: pt(100, lerp(25, 55, s)),
                shoulder: pt(100, lerp(41, 69, s)),
                hip: pt(lerp(100, 80, s), lerp(76, 98, s)),
                knee: pt(lerp(102, 118, s), lerp(102, 98, s)),
                ankle: pt(100, 126),
                toe: pt(110, 126),
                elbow: pt(lerp(104, 122, s), lerp(61, 67, s)),
                wrist: pt(lerp(106, 138, s), lerp(77, 65, s)),
                hotSeg: 'thigh'
            };
        }
        if (pattern === 'hinge') {
            return {
                head: pt(lerp(100, 138, s), lerp(25, 58, s)),
                shoulder: pt(lerp(100, 124, s), lerp(41, 66, s)),
                hip: pt(lerp(100, 84, s), lerp(76, 79, s)),
                knee: pt(lerp(101, 95, s), 102),
                ankle: pt(100, 126),
                toe: pt(110, 126),
                elbow: pt(lerp(103, 124, s), lerp(61, 86, s)),
                wrist: pt(lerp(105, 124, s), lerp(77, 105, s)),
                hotSeg: 'glute'
            };
        }
        if (pattern === 'lunge') {
            return {
                head: pt(100, lerp(25, 47, s)),
                shoulder: pt(100, lerp(41, 63, s)),
                hip: pt(100, lerp(76, 96, s)),
                knee: pt(lerp(116, 128, s), lerp(102, 96, s)),
                ankle: pt(126, 126),
                toe: pt(136, 126),
                kneeBack: pt(lerp(84, 76, s), lerp(102, 120, s)),
                ankleBack: pt(68, 126),
                elbow: pt(96, lerp(61, 81, s)),
                wrist: pt(102, lerp(77, 95, s)),
                hotSeg: 'thigh'
            };
        }
        if (pattern === 'bridge') {
            return {
                head: pt(42, 118),
                shoulder: pt(64, 118),
                hip: pt(106, lerp(118, 86, s)),
                knee: pt(142, lerp(88, 86, s)),
                ankle: pt(158, 126),
                toe: pt(168, 126),
                elbow: pt(82, 122),
                wrist: pt(104, 124),
                hotSeg: 'glute'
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
                hotSeg: 'torso'
            };
        }
        if (pattern === 'wall_pushup') {
            return {
                head: pt(lerp(112, 134, s), lerp(28, 34, s)),
                shoulder: pt(lerp(110, 132, s), lerp(44, 50, s)),
                hip: pt(lerp(102, 116, s), lerp(78, 82, s)),
                knee: pt(lerp(98, 106, s), 102),
                ankle: pt(94, 126),
                toe: pt(104, 126),
                elbow: pt(lerp(126, 130, s), lerp(48, 60, s)),
                wrist: pt(146, 50),
                wallX: 148,
                hotSeg: 'arm'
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
                hotSeg: 'arm'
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
                hotSeg: 'arm'
            };
        }
        return null;
    }
    function getPoseAtPhase(pattern, phase) {
        const s = Math.sin(phase * Math.PI);
        const groupA = getPoseGroupA(pattern, s);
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
                toe: pt(166, 126),
                hotSeg: 'torso'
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
                hotSeg: 'torso'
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
                hotSeg: 'torso'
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
                toe: pt(94, 126),
                hotSeg: 'torso'
            };
        }
        if (pattern === 'press') {
            return {
                head: pt(100, 28),
                shoulder: pt(100, 46),
                elbow: pt(lerp(122, 110, s), lerp(60, 32, s)),
                wrist: pt(lerp(122, 108, s), lerp(40, 12, s)),
                hip: pt(100, 78),
                knee: pt(100, 104),
                ankle: pt(100, 126),
                toe: pt(110, 126),
                dumbbell: true,
                hotSeg: 'arm'
            };
        }
        if (pattern === 'biceps') {
            // Плечо жёстко прижато к корпусу, вращается только предплечье по дуге вокруг локтя
            const forearmLen = 22;
            const ang = lerp(Math.PI * 0.44, -Math.PI * 0.34, s);
            const elbowPt = pt(100, 68);
            return {
                head: pt(100, 26),
                shoulder: pt(100, 44),
                elbow: elbowPt,
                wrist: pt(
                    elbowPt.x + Math.cos(ang) * forearmLen,
                    elbowPt.y + Math.sin(ang) * forearmLen
                ),
                hip: pt(100, 78),
                knee: pt(100, 104),
                ankle: pt(100, 126),
                toe: pt(110, 126),
                dumbbell: true,
                hotSeg: 'biceps'
            };
        }
        if (pattern === 'shoulder_raise') {
            // Фронтальная стойка: обе руки с гантелями разводятся строго в стороны до уровня плеч
            return {
                frontView: true,
                head: pt(100, 26),
                shoulder: pt(100, 45),
                shoulderL: pt(88, 45),
                shoulderR: pt(112, 45),
                elbowL: pt(lerp(84, 68, s), lerp(66, 46, s)),
                wristL: pt(lerp(81, 48, s), lerp(86, 45, s)),
                elbow: pt(lerp(116, 132, s), lerp(66, 46, s)),
                wrist: pt(lerp(119, 152, s), lerp(86, 45, s)),
                hip: pt(100, 78),
                hipL: pt(92, 78),
                hipR: pt(108, 78),
                knee: pt(108, 104),
                kneeL: pt(91, 104),
                ankle: pt(109, 126),
                ankleL: pt(90, 126),
                dumbbell: true,
                hotSeg: 'shoulders'
            };
        }


        if (pattern === 'calf') {
            return {
                head: pt(100, lerp(26, 18, s)),
                shoulder: pt(100, lerp(42, 34, s)),
                hip: pt(100, lerp(76, 68, s)),
                knee: pt(100, lerp(102, 94, s)),
                ankle: pt(100, lerp(124, 114, s)),
                toe: pt(110, 126),
                elbow: pt(106, lerp(62, 54, s)),
                wrist: pt(114, lerp(78, 70, s)),
                hotSeg: 'calf'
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
                hotSeg: 'thigh'
            };
        }
        return {
            head: pt(100, lerp(26, 22, s)),
            shoulder: pt(100, lerp(42, 38, s)),
            hip: pt(100, 76),
            knee: pt(lerp(102, 130, s), lerp(102, 68, s)),
            ankle: pt(lerp(100, 126, s), lerp(126, 94, s)),
            toe: pt(lerp(110, 136, s), lerp(126, 96, s)),
            kneeBack: pt(98, 102),
            ankleBack: pt(96, 126),
            elbow: pt(lerp(90, 118, s), lerp(60, 50, s)),
            wrist: pt(lerp(102, 130, s), lerp(72, 38, s)),
            hotSeg: 'core_thigh'
        };

    }

// ==================== ЧАСТЬ 4: РЕНТГЕН-ОТРИСОВКА МЫШЦ И СКЕЛЕТА ====================
    function drawMuscleCapsule(ctx, a, b, rStart, rEnd, isHot, isGold, pulse) {
        if (!a || !b) return;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len < 1) return;

        const angle = Math.atan2(dy, dx);
        const hotBoost = isHot ? (1 + pulse * 0.22) : 1;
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
            grad.addColorStop(0, 'rgba(255, 160, 175, 0.96)');
            grad.addColorStop(0.5, 'rgba(255, 30, 56, 0.86)');
            grad.addColorStop(1, 'rgba(185, 16, 42, 0.95)');
            ctx.fillStyle = grad;
            ctx.shadowColor = '#ff1e38';
            ctx.shadowBlur = 14;
            ctx.fill();
            ctx.strokeStyle = '#ffd6dc';
            ctx.lineWidth = 1.1;
            ctx.stroke();
        } else {
            const bodyGrad = ctx.createLinearGradient(0, -r1, 0, r1);
            if (isGold) {
                bodyGrad.addColorStop(0, 'rgba(253, 230, 138, 0.34)');
                bodyGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.14)');
                bodyGrad.addColorStop(1, 'rgba(253, 230, 138, 0.34)');
            } else {
                bodyGrad.addColorStop(0, 'rgba(125, 211, 252, 0.34)');
                bodyGrad.addColorStop(0.5, 'rgba(14, 165, 233, 0.14)');
                bodyGrad.addColorStop(1, 'rgba(125, 211, 252, 0.34)');
            }
            ctx.fillStyle = bodyGrad;
            ctx.fill();
            ctx.strokeStyle = isGold ? 'rgba(253, 230, 138, 0.78)' : 'rgba(125, 211, 252, 0.78)';
            ctx.lineWidth = 0.95;
            ctx.stroke();
        }

        ctx.shadowBlur = 0;
        ctx.strokeStyle = isHot ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(len, 0);
        ctx.stroke();
        ctx.restore();
    }
    function drawHologramFrame(canvas, pattern, phase, isGold, nowMs) {
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        ctx.save();
        ctx.scale(w / 200, h / 140);

        const primary = isGold ? '#fde68a' : '#7dd3fc';
        const pulse = Math.sin(phase * Math.PI);

        ctx.strokeStyle = isGold ? 'rgba(253, 230, 138, 0.11)' : 'rgba(125, 211, 252, 0.11)';
        ctx.lineWidth = 0.6;
        for (let gx = 16; gx <= 184; gx += 16) {
            ctx.beginPath();
            ctx.moveTo(gx, 8);
            ctx.lineTo(gx, 132);
            ctx.stroke();
        }
        for (let gy = 16; gy <= 128; gy += 16) {
            ctx.beginPath();
            ctx.moveTo(12, gy);
            ctx.lineTo(188, gy);
            ctx.stroke();
        }

        ctx.strokeStyle = isGold ? 'rgba(253, 230, 138, 0.55)' : 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(14, 128);
        ctx.lineTo(186, 128);
        ctx.stroke();

        const p = getPoseAtPhase(pattern, phase);

        if (p.wallX) {
            ctx.strokeStyle = primary;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(p.wallX, 14);
            ctx.lineTo(p.wallX, 128);
            ctx.stroke();
        }
        if (p.bench) {
            ctx.fillStyle = isGold ? 'rgba(253,230,138,0.14)' : 'rgba(125,211,252,0.14)';
            ctx.strokeStyle = primary;
            ctx.lineWidth = 1.3;
            ctx.fillRect(p.bench.x, p.bench.y, p.bench.w, p.bench.h);
            ctx.strokeRect(p.bench.x, p.bench.y, p.bench.w, p.bench.h);
        }

        if (p.frontView) {
            // Широкий фронтальный торс (плечи -> таз)
            drawMuscleCapsule(ctx, p.shoulderL, p.shoulderR, 5.5, 5.5, p.hotSeg === 'shoulders', isGold, pulse);
            drawMuscleCapsule(ctx, p.shoulder, p.hip, 11.5, 8.8, false, isGold, pulse);

            // Обе ноги фронтально
            drawMuscleCapsule(ctx, p.hipL, p.kneeL, 6.2, 4.4, false, isGold, pulse);
            drawMuscleCapsule(ctx, p.kneeL, p.ankleL, 4.2, 2.5, false, isGold, pulse);
            drawMuscleCapsule(ctx, p.hipR, p.knee, 6.2, 4.4, false, isGold, pulse);
            drawMuscleCapsule(ctx, p.knee, p.ankle, 4.2, 2.5, false, isGold, pulse);

            // Левая и правая руки разводятся в стороны (горят дельты/плечи)
            const deltHot = p.hotSeg === 'shoulders';
            drawMuscleCapsule(ctx, p.shoulderL, p.elbowL, 5.2, 3.6, deltHot, isGold, pulse);
            drawMuscleCapsule(ctx, p.elbowL, p.wristL, 3.5, 2.1, false, isGold, pulse);
            drawMuscleCapsule(ctx, p.shoulderR, p.elbow, 5.2, 3.6, deltHot, isGold, pulse);
            drawMuscleCapsule(ctx, p.elbow, p.wrist, 3.5, 2.1, false, isGold, pulse);

            // Две гантели в обеих руках
            [p.wristL, p.wrist].forEach((wPt) => {
                if (!wPt) return;
                ctx.save();
                ctx.translate(wPt.x, wPt.y);
                ctx.fillStyle = primary;
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 0.8;
                ctx.fillRect(-6, -1.6, 12, 3.2);
                ctx.fillRect(-7.5, -4.2, 2.6, 8.4);
                ctx.strokeRect(-7.5, -4.2, 2.6, 8.4);
                ctx.fillRect(4.9, -4.2, 2.6, 8.4);
                ctx.strokeRect(4.9, -4.2, 2.6, 8.4);
                ctx.restore();
            });

            // Голова и шея
            drawMuscleCapsule(ctx, p.shoulder, p.head, 4.0, 3.0, false, isGold, pulse);
            if (p.head) {
                ctx.save();
                ctx.fillStyle = isGold ? 'rgba(253, 230, 138, 0.28)' : 'rgba(125, 211, 252, 0.28)';
                ctx.strokeStyle = primary;
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.arc(p.head.x, p.head.y, 6.8, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            }

            const fJoints = [p.shoulderL, p.shoulderR, p.elbowL, p.elbow, p.wristL, p.wrist, p.hipL, p.hipR, p.kneeL, p.knee, p.ankleL, p.ankle];
            fJoints.forEach((jPt) => {
                if (!jPt) return;
                ctx.fillStyle = primary;
                ctx.beginPath();
                ctx.arc(jPt.x, jPt.y, 1.9, 0, Math.PI * 2);
                ctx.fill();
            });

            const scanY = 12 + ((nowMs * 0.045) % 116);
            const scanGrad = ctx.createLinearGradient(0, scanY - 6, 0, scanY + 2);
            scanGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
            scanGrad.addColorStop(1, isGold ? 'rgba(253, 230, 138, 0.25)' : 'rgba(56, 189, 248, 0.25)');
            ctx.fillStyle = scanGrad;
            ctx.fillRect(14, scanY - 6, 172, 8);
            ctx.restore();
            return;
        }

        // Дальняя нога (в выпадах)
        if (p.kneeBack && p.ankleBack) {
            ctx.save();
            ctx.globalAlpha = 0.42;
            drawMuscleCapsule(ctx, p.hip, p.kneeBack, 7.5, 4.6, false, isGold, pulse);
            drawMuscleCapsule(ctx, p.kneeBack, p.ankleBack, 4.5, 2.6, false, isGold, pulse);
            ctx.restore();
        }


        // Дальняя рука
        ctx.save();
        ctx.globalAlpha = 0.35;
        drawMuscleCapsule(ctx, { x: p.shoulder.x - 2, y: p.shoulder.y }, { x: p.elbow.x - 3, y: p.elbow.y }, 5.0, 3.5, false, isGold, pulse);
        ctx.restore();

        // Торс
        const torsoHot = p.hotSeg === 'torso' || p.hotSeg === 'glute' || p.hotSeg === 'core_thigh';
        const thighHot = p.hotSeg === 'thigh' || p.hotSeg === 'glute' || p.hotSeg === 'core_thigh';

        if (p.spineMid) {
            drawMuscleCapsule(ctx, p.shoulder, p.spineMid, 9.8, 7.2, p.hotSeg === 'torso', isGold, pulse);
            drawMuscleCapsule(ctx, p.spineMid, p.hip, 7.2, 8.2, torsoHot, isGold, pulse);
        } else {
            drawMuscleCapsule(ctx, p.shoulder, p.hip, 10.2, 8.2, torsoHot, isGold, pulse);
        }

        // Бедро
        drawMuscleCapsule(ctx, p.hip, p.knee, 8.4, 4.8, thighHot, isGold, pulse);

        // Голень
        drawMuscleCapsule(ctx, p.knee, p.ankle, 4.7, 2.6, p.hotSeg === 'calf', isGold, pulse);
        // Стопа
        if (p.toe) {
            drawMuscleCapsule(ctx, p.ankle, p.toe, 2.7, 1.6, p.hotSeg === 'calf', isGold, pulse);
        }

        // Плечо
        // Плечо
        const upperArmHot = p.hotSeg === 'arm' || p.hotSeg === 'biceps';
        drawMuscleCapsule(ctx, p.shoulder, p.elbow, 5.4, 3.6, upperArmHot, isGold, pulse);
        // Предплечье + кисть
        drawMuscleCapsule(ctx, p.elbow, p.wrist, 3.6, 2.1, p.hotSeg === 'arm', isGold, pulse);
        const handTip = {
            x: p.wrist.x + (p.wrist.x - p.elbow.x) * 0.24,
            y: p.wrist.y + (p.wrist.y - p.elbow.y) * 0.24
        };
        drawMuscleCapsule(ctx, p.wrist, handTip, 2.2, 1.3, p.hotSeg === 'arm', isGold, pulse);

        // Гантель в кисти
        if (p.dumbbell && p.wrist) {
            ctx.save();
            ctx.translate(p.wrist.x, p.wrist.y);
            ctx.fillStyle = primary;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 0.8;
            ctx.fillRect(-7, -1.6, 14, 3.2);
            ctx.fillRect(-8.5, -4.5, 3, 9);
            ctx.strokeRect(-8.5, -4.5, 3, 9);
            ctx.fillRect(5.5, -4.5, 3, 9);
            ctx.strokeRect(5.5, -4.5, 3, 9);
            ctx.restore();
        }


        // Голова и шея
        drawMuscleCapsule(ctx, p.shoulder, p.head, 4.0, 3.0, false, isGold, pulse);
        if (p.head) {
            ctx.save();
            ctx.fillStyle = isGold ? 'rgba(253, 230, 138, 0.28)' : 'rgba(125, 211, 252, 0.28)';
            ctx.strokeStyle = primary;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(p.head.x, p.head.y, 6.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }


        // Аккуратные световые маркеры основных суставов
        const joints = [p.shoulder, p.hip, p.knee, p.ankle, p.elbow, p.wrist];
        joints.forEach((jPt) => {
            if (!jPt) return;
            ctx.fillStyle = primary;
            ctx.beginPath();
            ctx.arc(jPt.x, jPt.y, 2.0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(jPt.x, jPt.y, 0.9, 0, Math.PI * 2);
            ctx.fill();
        });


        const scanY = 12 + ((nowMs * 0.045) % 116);
        const scanGrad = ctx.createLinearGradient(0, scanY - 6, 0, scanY + 2);
        scanGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        scanGrad.addColorStop(1, isGold ? 'rgba(253, 230, 138, 0.25)' : 'rgba(56, 189, 248, 0.25)');
        ctx.fillStyle = scanGrad;
        ctx.fillRect(14, scanY - 6, 172, 8);

        ctx.restore();
    }

    let activeAnimations = [];
    function cleanupDetachedAnimations() {
        activeAnimations = activeAnimations.filter((st) => {
            if (!st || !st.canvas || !document.body.contains(st.canvas)) {
                if (st && st.rafId) cancelAnimationFrame(st.rafId);
                return false;
            }
            return true;
        });
    }

    function startCanvasLoop(canvas, pattern, phaseEl) {
        cleanupDetachedAnimations();
        const startTs = performance.now();
        const cycleMs = 3400;
        const st = { rafId: null, canvas: canvas };
        activeAnimations.push(st);

        function step(now) {
            if (!document.body.contains(canvas)) return;

            const t = ((now - startTs) % cycleMs) / cycleMs;
            const isEffort = t >= 0.5;
            const raw = isEffort ? (1 - (t - 0.5) * 2) : (t * 2);
            const phase = 0.5 - 0.5 * Math.cos(raw * Math.PI);

            if (phaseEl) {
                const label = getPhaseLabel(pattern, isEffort);
                if (phaseEl.textContent !== label) phaseEl.textContent = label;
            }

            const isGold = document.body.classList.contains('theme-royal-gold');
            drawHologramFrame(canvas, pattern, phase, isGold, now);
            st.rafId = requestAnimationFrame(step);
        }
        st.rafId = requestAnimationFrame(step);
    }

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
        tvCanvas.width = 600;
        tvCanvas.height = 420;
        tvCanvas.style.cssText = 'width:100%;max-height:52vh;border-radius:16px;border:1px solid rgba(255,255,255,0.25);background:rgba(0,0,0,0.35);';

        const tvPhase = document.createElement('div');
        tvPhase.className = 'bt-holo-phase';
        tvPhase.style.cssText = 'border-radius:10px;font-size:14px;';

        const detailsBox = document.createElement('div');
        detailsBox.style.cssText = 'font-size:15px;line-height:1.5;padding:12px;border-radius:12px;background:rgba(255,255,255,0.08);';
        detailsBox.textContent = exDetails;

        bodyBox.appendChild(tvCanvas);
        bodyBox.appendChild(tvPhase);
        bodyBox.appendChild(detailsBox);

        overlay.appendChild(topRow);
        overlay.appendChild(bodyBox);
        document.body.appendChild(overlay);

        startCanvasLoop(tvCanvas, pattern, tvPhase);
    }

    function attachHologramsToContainer(containerEl) {
        const root = containerEl || document.body;
        if (!root) return;
        injectHologramStyles();
        cleanupDetachedAnimations();

        const blocks = Array.from(root.querySelectorAll('p, li, div'));
        blocks.forEach((el) => {
            if (el.closest('.bt-holo-card') || el.closest('#bt-holo-tv-overlay')) return;
            if (el.children.length > 3) return;

            const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
            const match = txt.match(/^(\d+)[\.\)]\s+([^—–\-:]+?)(?:\s*[—–\-:]\s*(.+))?$/);
            if (!match) return;

            const rawTitle = match[2].trim();
            const rest = (match[3] || '').trim();
            if (rawTitle.length < 3 || rawTitle.length > 80) return;
            if (!rest && !/подход|повтор|раз|сек|мин|отдых/i.test(txt)) return;

            if (el.dataset.btHoloAttached === '1') return;
            if (el.nextElementSibling && el.nextElementSibling.classList.contains('bt-holo-card')) return;
            el.dataset.btHoloAttached = '1';

            const pattern = detectExercisePattern(rawTitle);
            const nextEl = el.nextElementSibling;
            const techText = (nextEl && /техника|дыхание|совет|акцент/i.test(nextEl.textContent || ''))
                ? nextEl.textContent.trim()
                : txt;

            const card = document.createElement('div');
            card.className = 'bt-holo-card';

            const tvBtn = document.createElement('button');
            tvBtn.type = 'button';
            tvBtn.className = 'bt-holo-tv-btn';
            tvBtn.style.cssText = 'position:absolute;top:8px;right:8px;z-index:2;';
            tvBtn.textContent = '📺 На весь экран (ТВ)';
            tvBtn.addEventListener('click', () => openTvFullscreen(rawTitle, techText, pattern));

            const canvas = document.createElement('canvas');
            canvas.className = 'bt-holo-canvas';
            canvas.width = 400;
            canvas.height = 280;

            const phaseBar = document.createElement('div');
            phaseBar.className = 'bt-holo-phase';

            card.appendChild(tvBtn);
            card.appendChild(canvas);
            card.appendChild(phaseBar);

            el.insertAdjacentElement('afterend', card);
            startCanvasLoop(canvas, pattern, phaseBar);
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

