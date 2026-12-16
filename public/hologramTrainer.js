// ==================== ЧАСТЬ 1: ИНИЦИАЛИЗАЦИЯ, СТИЛИ И КИНЕМАТИКА ====================
(function () {
    'use strict';

    // Фиксированные анатомические длины сегментов (в виртуальных координатах 200x140)
    const BONE = {
        neck: 15,
        torso: 34,
        thigh: 27,
        shin: 25,
        foot: 10,
        upperArm: 21,
        forearm: 21
    };

    function pt(x, y) {
        return { x: x, y: y };
    }

    function lerp(a, b, k) {
        return a + (b - a) * k;
    }

    function degToRad(deg) {
        return (deg * Math.PI) / 180;
    }

    // Прямая кинематика: вычисляет сустав строго на заданной длине кости под углом (0° = вправо, 90° = вниз, -90° = вверх)
    function jointFromAngle(origin, length, angleDeg) {
        const rad = degToRad(angleDeg);
        return {
            x: origin.x + Math.cos(rad) * length,
            y: origin.y + Math.sin(rad) * length
        };
    }

    // Кривая движения с плато (паузой пикового сокращения) в верхней точке
    // t от 0 до 1: 0..0.40 — усилие, 0.40..0.55 — пиковая пауза, 0.55..0.95 — возврат, 0.95..1.0 — старт
    function getBioPhase(t) {
        if (t < 0.40) {
            const p = t / 0.40;
            return { s: 0.5 - 0.5 * Math.cos(p * Math.PI), isEffort: true, isPeak: false };
        }
        if (t < 0.55) {
            return { s: 1.0, isEffort: true, isPeak: true };
        }
        if (t < 0.95) {
            const p = (t - 0.55) / 0.40;
            return { s: 0.5 + 0.5 * Math.cos(p * Math.PI), isEffort: false, isPeak: false };
        }
        return { s: 0.0, isEffort: false, isPeak: false };
    }

    const STYLE_ID = 'bt-hologram-styles';
    function injectHologramStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = [
            '.bt-holo-card {',
            '  position: relative;',
            '  margin: 10px 0 12px 0;',
            '  border-radius: 14px;',
            '  overflow: hidden;',
            '  background: radial-gradient(circle at 50% 45%, rgba(14,165,233,0.2) 0%, rgba(2,8,23,0.96) 82%);',
            '  border: 1px solid rgba(56, 189, 248, 0.45);',
            '  box-shadow: inset 0 0 28px rgba(14, 165, 233, 0.2), 0 6px 18px rgba(0, 0, 0, 0.48);',
            '}',
            'body.theme-royal-gold .bt-holo-card {',
            '  background: radial-gradient(circle at 50% 45%, rgba(245,158,11,0.22) 0%, rgba(28,10,4,0.96) 82%);',
            '  border: 1px solid rgba(253, 230, 138, 0.5);',
            '  box-shadow: inset 0 0 28px rgba(245, 158, 11, 0.22), 0 6px 18px rgba(0, 0, 0, 0.48);',
            '}',
            '.bt-holo-tv-btn {',
            '  background: rgba(255, 255, 255, 0.14) !important;',
            '  border: 1px solid rgba(255, 255, 255, 0.38) !important;',
            '  color: #ffffff !important;',
            '  border-radius: 7px;',
            '  padding: 4px 9px;',
            '  font-size: 11px;',
            '  font-weight: 700;',
            '  cursor: pointer;',
            '  white-space: nowrap;',
            '}',
            '.bt-holo-canvas {',
            '  display: block;',
            '  width: 100%;',
            '  height: 175px;',
            '}',
            '.bt-holo-phase {',
            '  padding: 5px 10px 7px;',
            '  text-align: center;',
            '  font-size: 11.5px;',
            '  font-weight: 700;',
            '  letter-spacing: 0.3px;',
            '  color: rgba(255, 255, 255, 0.92);',
            '  background: rgba(0, 0, 0, 0.22);',
            '  border-top: 1px solid rgba(255, 255, 255, 0.09);',
            '}',
            '#bt-holo-tv-overlay {',
            '  position: fixed;',
            '  inset: 0;',
            '  z-index: 10080;',
            '  background: #020817;',
            '  color: #ffffff;',
            '  display: flex;',
            '  flex-direction: column;',
            '  padding: 14px;',
            '  box-sizing: border-box;',
            '}',
            'body.theme-royal-gold #bt-holo-tv-overlay {',
            '  background: #1c0802;',
            '}'
        ].join('\n');
        document.head.appendChild(style);
    }
// ==================== ЧАСТЬ 2: РАСПОЗНАВАНИЕ ТИПА УПРАЖНЕНИЯ И МЫШЦ ====================
    function detectExerciseConfig(titleText) {
        const t = String(titleText || '').toLowerCase();

        // Ноги и ягодицы
        if (/мостик|ягодичн.*мост/i.test(t)) {
            return { pattern: 'bridge', muscles: ['glute', 'hamstring'] };
        }
        if (/выпад|зашагиван|болгарск/i.test(t)) {
            return { pattern: 'lunge', muscles: ['quad', 'glute'] };
        }
        if (/полуприсед|присед.*стул|присед.*опор/i.test(t)) {
            return { pattern: 'chair_squat', muscles: ['quad', 'glute'] };
        }
        if (/присед/i.test(t)) {
            return { pattern: 'squat', muscles: ['quad', 'glute'] };
        }
        if (/румынск|мертв.*тяг/i.test(t)) {
            return { pattern: 'hinge', muscles: ['hamstring', 'glute'] };
        }
        if (/станов/i.test(t)) {
            return { pattern: 'hinge', muscles: ['glute', 'hamstring', 'lower_back'] };
        }
        if (/наклон|доброе утро/i.test(t)) {
            return { pattern: 'hinge', muscles: ['lower_back', 'hamstring'] };
        }
        if (/сгибан.*ног/i.test(t)) {
            return { pattern: 'leg_curl', muscles: ['hamstring'] };
        }
        if (/подъ[её]м.*ног|мах.*ног|отведен.*ног|ножниц/i.test(t)) {
            return { pattern: 'leg_raise', muscles: ['abs', 'quad'] };
        }
        if (/носк|икр/i.test(t)) {
            return { pattern: 'calf', muscles: ['calf'] };
        }

        // Грудь и отжимания
        if (/отжиман.*стен/i.test(t)) {
            return { pattern: 'wall_pushup', muscles: ['chest', 'triceps'] };
        }
        if (/обратн.*отжиман|отжиман.*стул|брусь/i.test(t)) {
            return { pattern: 'dip', muscles: ['triceps', 'shoulders'] };
        }
        if (/отжиман/i.test(t)) {
            return { pattern: 'pushup', muscles: ['chest', 'triceps', 'shoulders'] };
        }
        if (/жим.*л[её]ж|разводк.*л[её]ж|сведен.*груд/i.test(t)) {
            return { pattern: 'chest_press', muscles: ['chest', 'triceps'] };
        }

        // Спина и дельты
        if (/разведен.*наклон|обратн.*мах|задн.*дельт/i.test(t)) {
            return { pattern: 'bent_fly', muscles: ['upper_back', 'shoulders'] };
        }
        if (/верхн.*блок|подтягиван|пуловер/i.test(t)) {
            return { pattern: 'lat_pulldown', muscles: ['upper_back', 'biceps'] };
        }
        if (/подбородк|протяжк/i.test(t)) {
            return { pattern: 'upright_row', muscles: ['shoulders', 'upper_back'] };
        }
        if (/тяг|полотенц|сведен.*лопат|гребл/i.test(t)) {
            return { pattern: 'row', muscles: ['upper_back', 'biceps'] };
        }
        if (/махи|разведен|плеч|дельт|подъ[её]м.*рук/i.test(t)) {
            return { pattern: 'shoulder_raise', muscles: ['shoulders'] };
        }

        // Руки
        if (/бицепс|сгибан.*рук|молотк/i.test(t)) {
            return { pattern: 'biceps', muscles: ['biceps'] };
        }
        if (/французск|разгибан.*рук.*трицепс|кикбэк/i.test(t)) {
            return { pattern: 'triceps_ext', muscles: ['triceps'] };
        }
        if (/жим/i.test(t)) {
            return { pattern: 'press', muscles: ['shoulders', 'triceps'] };
        }

        // Кор и спина ЛФК
        if (/планк/i.test(t)) {
            return { pattern: 'plank', muscles: ['abs', 'lower_back'] };
        }
        if (/скручиван|велосипед|пресс|уголок/i.test(t)) {
            return { pattern: 'crunch', muscles: ['abs'] };
        }
        if (/супермен|лодочк|гиперэкстенз/i.test(t)) {
            return { pattern: 'superman', muscles: ['lower_back', 'glute'] };
        }
        if (/кошк|коров|прогиб.*спин/i.test(t)) {
            return { pattern: 'cat_cow', muscles: ['upper_back', 'lower_back'] };
        }

        return { pattern: 'cardio', muscles: ['quad', 'abs'] };
    }

    function getPhaseLabel(pattern, bio) {
        if (pattern === 'plank') {
            return 'Удержание корпуса · Ровное глубокое дыхание';
        }
        if (pattern === 'cat_cow') {
            if (bio.isPeak) return 'Фиксация · Мягкое вытяжение позвоночника';
            return bio.isEffort ? 'Выдох · Округление спины вверх' : 'Вдох · Прогиб и раскрытие груди';
        }
        if (pattern === 'cardio') {
            return bio.isEffort ? 'Выдох · Активная фаза движения' : 'Вдох · Возврат в исходное положение';
        }
        if (bio.isPeak) {
            return 'Пиковое сокращение · Пауза 1 сек в точке усилия';
        }
        return bio.isEffort ? 'Выдох · Рабочее усилие мышц' : 'Вдох · Плавный подконтрольный возврат';
    }
// ==================== ЧАСТЬ 3А: БАЗОВАЯ КИНЕМАТИКА И ГРУППА А ====================
    function buildStandingFromAnkle(ankle, shinDeg, thighDeg, torsoDeg, upperArmDeg, forearmDeg, extra) {
        const knee = jointFromAngle(ankle, BONE.shin, shinDeg);
        const hip = jointFromAngle(knee, BONE.thigh, thighDeg);
        const shoulder = jointFromAngle(hip, BONE.torso, torsoDeg);
        const head = jointFromAngle(shoulder, BONE.neck, torsoDeg + (extra && extra.neckOffset ? extra.neckOffset : 0));
        const elbow = jointFromAngle(shoulder, BONE.upperArm, upperArmDeg);
        const wrist = jointFromAngle(elbow, BONE.forearm, forearmDeg);
        return Object.assign({
            ankle, toe: pt(ankle.x + BONE.foot, ankle.y),
            knee, hip, shoulder, head, elbow, wrist
        }, extra || {});
    }

    function buildFrontStanding(headY, shY, elL, wrL, elR, wrR, dumbbell) {
        return {
            frontView: true,
            head: pt(100, headY),
            shoulder: pt(100, shY),
            shoulderL: pt(89, shY),
            shoulderR: pt(111, shY),
            elbowL: elL, wristL: wrL,
            elbow: elR, wrist: wrR,
            hip: pt(100, shY + 33),
            hipL: pt(92, shY + 33),
            hipR: pt(108, shY + 33),
            kneeL: pt(92, 104), knee: pt(108, 104),
            ankleL: pt(91, 126), ankle: pt(109, 126),
            dumbbell: !!dumbbell
        };
    }

    function getPoseGroupA(pattern, s) {
        if (pattern === 'squat' || pattern === 'chair_squat') {
            const k = pattern === 'chair_squat' ? s * 0.55 : s;
            return buildStandingFromAnkle(pt(102, 126), lerp(-88, -62, k), lerp(-92, -168, k), lerp(-90, -56, k), lerp(86, 8, k), lerp(82, -4, k), { neckOffset: 6 });
        }
        if (pattern === 'hinge') {
            return buildStandingFromAnkle(pt(96, 126), lerp(-89, -95, s), lerp(-91, -106, s), lerp(-90, -14, s), lerp(87, 89, s), lerp(87, 89, s), { dumbbell: true });
        }
        if (pattern === 'lunge') {
            const pose = buildStandingFromAnkle(pt(126, 126), lerp(-90, -76, s), lerp(-105, -168, s), lerp(-90, -84, s), lerp(88, 82, s), lerp(84, 76, s));
            pose.ankleBack = pt(64, 126);
            pose.kneeBack = jointFromAngle(pose.hip, BONE.thigh, lerp(115, 96, s));
            return pose;
        }
        if (pattern === 'bridge') {
            const shoulder = pt(62, 118);
            const hip = jointFromAngle(shoulder, BONE.torso, lerp(0, -24, s));
            return {
                head: pt(45, 118), shoulder, hip,
                knee: jointFromAngle(hip, BONE.thigh, lerp(-44, -24, s)),
                ankle: pt(156, 126), toe: pt(167, 126),
                elbow: pt(82, 122), wrist: pt(106, 124)
            };
        }
        if (pattern === 'plank') {
            const elbow = pt(140, 122);
            const shoulder = jointFromAngle(elbow, BONE.upperArm, -92);
            const hip = jointFromAngle(shoulder, BONE.torso, lerp(171, 173, s));
            const knee = jointFromAngle(hip, BONE.thigh, 166);
            return {
                head: jointFromAngle(shoulder, BONE.neck, -12), shoulder, elbow, wrist: pt(158, 124),
                hip, knee, ankle: jointFromAngle(knee, BONE.shin, 165)
            };
        }
        if (pattern === 'wall_pushup') {
            const ankle = pt(92, 126);
            const d = lerp(-80, -68, s);
            const knee = jointFromAngle(ankle, BONE.shin, d);
            const hip = jointFromAngle(knee, BONE.thigh, d);
            const shoulder = jointFromAngle(hip, BONE.torso, d);
            return {
                head: jointFromAngle(shoulder, BONE.neck, d), shoulder, hip, knee, ankle,
                toe: pt(103, 126), wallX: 150,
                elbow: jointFromAngle(shoulder, BONE.upperArm, lerp(8, 56, s)),
                wrist: pt(148, 52)
            };
        }
        if (pattern === 'pushup') {
            const ankle = pt(34, 124);
            const d = lerp(-21, -9, s);
            const knee = jointFromAngle(ankle, BONE.shin, d);
            const hip = jointFromAngle(knee, BONE.thigh, d);
            const shoulder = jointFromAngle(hip, BONE.torso, d);
            return {
                head: jointFromAngle(shoulder, BONE.neck, d - 4), shoulder, hip, knee, ankle,
                elbow: jointFromAngle(shoulder, BONE.upperArm, lerp(94, 148, s)),
                wrist: pt(142, 124)
            };
        }
        if (pattern === 'dip') {
            const wrist = pt(92, 96);
            const elbow = jointFromAngle(wrist, BONE.forearm, -96);
            const shoulder = jointFromAngle(elbow, BONE.upperArm, lerp(-84, -138, s));
            const hip = jointFromAngle(shoulder, BONE.torso, 86);
            const knee = jointFromAngle(hip, BONE.thigh, 8);
            return {
                head: jointFromAngle(shoulder, BONE.neck, -88), shoulder, elbow, wrist,
                hip, knee, ankle: jointFromAngle(knee, BONE.shin, 62),
                bench: { x: 70, y: 96, w: 28, h: 30 }
            };
        }
        return null;
    }
// ==================== ЧАСТЬ 3Б: ОСТАЛЬНЫЕ ПОЗЫ (ГРУППА Б) ====================
    function getPoseAtPhase(pattern, s) {
        const groupA = getPoseGroupA(pattern, s);
        if (groupA) return groupA;

        if (pattern === 'biceps') {
            return buildStandingFromAnkle(pt(100, 126), -90, -90, -90, lerp(89, 84, s), lerp(86, -68, s), { dumbbell: true, lockBackArm: true });
        }
        if (pattern === 'triceps_ext') {
            return buildStandingFromAnkle(pt(100, 126), -90, -90, -90, -92, lerp(65, -88, s), { dumbbell: true, lockBackArm: true });
        }
        if (pattern === 'row') {
            return buildStandingFromAnkle(pt(88, 126), -84, -104, -34, lerp(86, 152, s), lerp(88, 76, s), { dumbbell: true });
        }
        if (pattern === 'bent_fly') {
            const sp = lerp(12, 68, s), dr = lerp(34, 8, s);
            return buildFrontStanding(48, 56, pt(88 - sp * 0.55, 56 + dr * 0.6), pt(88 - sp, 56 + dr), pt(112 + sp * 0.55, 56 + dr * 0.6), pt(112 + sp, 56 + dr), true);
        }
        if (pattern === 'lat_pulldown') {
            const ex = lerp(26, 22, s), ey = lerp(-24, 18, s), wx = lerp(32, 24, s), wy = lerp(-44, -2, s);
            return buildFrontStanding(34, 50, pt(89 - ex, 50 + ey), pt(89 - wx, 50 + wy), pt(111 + ex, 50 + ey), pt(111 + wx, 50 + wy), false);
        }
        if (pattern === 'upright_row') {
            return buildFrontStanding(27, 45, pt(lerp(84, 66, s), lerp(66, 38, s)), pt(92, lerp(84, 43, s)), pt(lerp(116, 134, s), lerp(66, 38, s)), pt(108, lerp(84, 43, s)), true);
        }
        if (pattern === 'press') {
            return buildFrontStanding(27, 45, pt(lerp(72, 81, s), lerp(54, 27, s)), pt(lerp(74, 85, s), lerp(36, 10, s)), pt(lerp(128, 119, s), lerp(54, 27, s)), pt(lerp(126, 115, s), lerp(36, 10, s)), true);
        }
        if (pattern === 'shoulder_raise') {
            const a = lerp(82, 0, s);
            const elL = jointFromAngle(pt(89, 45), BONE.upperArm, 180 - a);
            const elR = jointFromAngle(pt(111, 45), BONE.upperArm, a);
            return buildFrontStanding(27, 45, elL, jointFromAngle(elL, BONE.forearm, 184 - a), elR, jointFromAngle(elR, BONE.forearm, a - 4), true);
        }
        if (pattern === 'chest_press') {
            const shoulder = pt(64, 118);
            const hip = jointFromAngle(shoulder, BONE.torso, 0);
            const elbow = jointFromAngle(shoulder, BONE.upperArm, lerp(12, -88, s));
            return {
                head: pt(46, 118), shoulder, hip, knee: jointFromAngle(hip, BONE.thigh, -42),
                ankle: pt(154, 126), toe: pt(165, 126), elbow, wrist: jointFromAngle(elbow, BONE.forearm, -90), dumbbell: true
            };
        }
        if (pattern === 'crunch') {
            const hip = pt(104, 118);
            const d = lerp(180, 134, s);
            const shoulder = jointFromAngle(hip, BONE.torso, d);
            const elbow = jointFromAngle(shoulder, BONE.upperArm * 0.85, d - 52);
            return {
                head: jointFromAngle(shoulder, BONE.neck, d - 16), shoulder, elbow,
                wrist: jointFromAngle(elbow, BONE.forearm * 0.75, d - 135),
                hip, knee: jointFromAngle(hip, BONE.thigh, -44), ankle: pt(154, 126), toe: pt(165, 126)
            };
        }
        if (pattern === 'leg_raise') {
            const hip = pt(102, 118);
            const shoulder = jointFromAngle(hip, BONE.torso, 180);
            const d = lerp(-4, -76, s);
            const knee = jointFromAngle(hip, BONE.thigh, d);
            const ankle = jointFromAngle(knee, BONE.shin, d - 3);
            return {
                head: jointFromAngle(shoulder, BONE.neck, 180), shoulder,
                elbow: pt(76, 123), wrist: pt(98, 124), hip, knee, ankle,
                toe: jointFromAngle(ankle, BONE.foot, d - 85)
            };
        }
        if (pattern === 'leg_curl') {
            const pose = buildStandingFromAnkle(pt(100, 126), -90, -90, -90, 82, 55);
            pose.kneeBack = pt(98, 101);
            pose.ankleBack = jointFromAngle(pose.kneeBack, BONE.shin, lerp(92, 175, s));
            return pose;
        }
        if (pattern === 'superman') {
            const hip = pt(98, 120);
            const td = lerp(180, 154, s), ld = lerp(0, 22, s);
            const shoulder = jointFromAngle(hip, BONE.torso, td);
            const elbow = jointFromAngle(shoulder, BONE.upperArm, td - 8);
            const knee = jointFromAngle(hip, BONE.thigh, ld);
            return {
                head: jointFromAngle(shoulder, BONE.neck, td - 8), shoulder, elbow,
                wrist: jointFromAngle(elbow, BONE.forearm, td - 10),
                hip, knee, ankle: jointFromAngle(knee, BONE.shin, ld + 6)
            };
        }
        if (pattern === 'cat_cow') {
            const wrist = pt(132, 124);
            const elbow = jointFromAngle(wrist, BONE.forearm, -90);
            const shoulder = jointFromAngle(elbow, BONE.upperArm, -90);
            const knee = pt(74, 124);
            return {
                head: jointFromAngle(shoulder, BONE.neck, lerp(-18, 28, s)), shoulder, elbow, wrist,
                hip: jointFromAngle(knee, BONE.thigh, -90), knee, ankle: pt(50, 124),
                spineMid: pt(103, lerp(92, 65, s))
            };
        }
        if (pattern === 'calf') {
            const toe = pt(111, 126);
            return buildStandingFromAnkle(jointFromAngle(toe, BONE.foot, lerp(-180, -138, s)), -90, -90, -90, 84, 72, { toe });
        }

        const pose = buildStandingFromAnkle(pt(98, 126), -90, -90, -90, lerp(110, 42, s), lerp(85, -12, s));
        pose.kneeBack = jointFromAngle(pose.hip, BONE.thigh, lerp(88, 8, s));
        pose.ankleBack = jointFromAngle(pose.kneeBack, BONE.shin, lerp(92, 86, s));
        return pose;
    }
// ==================== ЧАСТЬ 4: РЕНТГЕН-ОТРИСОВКА МЫШЦ И СКЕЛЕТА ====================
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
            grad.addColorStop(0, 'rgba(255, 165, 180, 0.96)');
            grad.addColorStop(0.5, 'rgba(255, 28, 56, 0.88)');
            grad.addColorStop(1, 'rgba(185, 16, 42, 0.96)');
            ctx.fillStyle = grad;
            ctx.shadowColor = '#ff1e38';
            ctx.shadowBlur = 15;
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
        ctx.restore();
    }

    function drawDumbbellIcon(ctx, wrist, primary) {
        if (!wrist) return;
        ctx.save();
        ctx.translate(wrist.x, wrist.y);
        ctx.fillStyle = primary;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.8;
        ctx.fillRect(-6, -1.6, 12, 3.2);
        ctx.fillRect(-7.5, -4.2, 2.6, 8.4);
        ctx.strokeRect(-7.5, -4.2, 2.6, 8.4);
        ctx.fillRect(4.9, -4.2, 2.6, 8.4);
        ctx.strokeRect(4.9, -4.2, 2.6, 8.4);
        ctx.restore();
    }

    function drawHeadNode(ctx, head, shoulder, primary, isGold, pulse) {
        drawMuscleCapsule(ctx, shoulder, head, 4.0, 3.0, false, isGold, pulse);
        if (!head) return;
        ctx.save();
        ctx.fillStyle = isGold ? 'rgba(253, 230, 138, 0.28)' : 'rgba(125, 211, 252, 0.28)';
        ctx.strokeStyle = primary;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 6.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    function drawScanline(ctx, isGold, nowMs) {
        const scanY = 12 + ((nowMs * 0.045) % 116);
        const scanGrad = ctx.createLinearGradient(0, scanY - 6, 0, scanY + 2);
        scanGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        scanGrad.addColorStop(1, isGold ? 'rgba(253, 230, 138, 0.25)' : 'rgba(56, 189, 248, 0.25)');
        ctx.fillStyle = scanGrad;
        ctx.fillRect(14, scanY - 6, 172, 8);
    }

    function drawTorsoSegments(ctx, p, hotSet, isGold, pulse) {
        const upperHot = hotSet.has('chest') || hotSet.has('upper_back');
        const lowerHot = hotSet.has('abs') || hotSet.has('lower_back');

        if (p.spineMid) {
            drawMuscleCapsule(ctx, p.shoulder, p.spineMid, 9.8, 7.2, upperHot, isGold, pulse);
            drawMuscleCapsule(ctx, p.spineMid, p.hip, 7.2, 8.2, lowerHot, isGold, pulse);
            return;
        }
        const mid = pt(lerp(p.shoulder.x, p.hip.x, 0.48), lerp(p.shoulder.y, p.hip.y, 0.48));
        drawMuscleCapsule(ctx, p.shoulder, mid, 10.2, 8.4, upperHot, isGold, pulse);
        drawMuscleCapsule(ctx, mid, p.hip, 8.4, 8.0, lowerHot, isGold, pulse);
    }

    function drawHologramFrame(canvas, config, bio, isGold, nowMs) {
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        ctx.save();
        ctx.scale(w / 200, h / 140);

        const primary = isGold ? '#fde68a' : '#7dd3fc';
        const pulse = bio.s;

        // Сетка и пол
        ctx.strokeStyle = isGold ? 'rgba(253, 230, 138, 0.11)' : 'rgba(125, 211, 252, 0.11)';
        ctx.lineWidth = 0.6;
        for (let gx = 16; gx <= 184; gx += 16) {
            ctx.beginPath(); ctx.moveTo(gx, 8); ctx.lineTo(gx, 132); ctx.stroke();
        }
        for (let gy = 16; gy <= 128; gy += 16) {
            ctx.beginPath(); ctx.moveTo(12, gy); ctx.lineTo(188, gy); ctx.stroke();
        }
        ctx.strokeStyle = isGold ? 'rgba(253, 230, 138, 0.55)' : 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(14, 128); ctx.lineTo(186, 128); ctx.stroke();

        const p = getPoseAtPhase(config.pattern, bio.s);
        const hotSet = new Set(config.muscles || []);

        if (p.wallX) {
            ctx.strokeStyle = primary;
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(p.wallX, 14); ctx.lineTo(p.wallX, 128); ctx.stroke();
        }
        if (p.bench) {
            ctx.fillStyle = isGold ? 'rgba(253,230,138,0.14)' : 'rgba(125,211,252,0.14)';
            ctx.strokeStyle = primary;
            ctx.lineWidth = 1.3;
            ctx.fillRect(p.bench.x, p.bench.y, p.bench.w, p.bench.h);
            ctx.strokeRect(p.bench.x, p.bench.y, p.bench.w, p.bench.h);
        }

        if (p.frontView) {
            drawTorsoSegments(ctx, p, hotSet, isGold, pulse);
            const thighHot = hotSet.has('quad') || hotSet.has('glute');
            drawMuscleCapsule(ctx, p.hipL, p.kneeL, 6.2, 4.4, thighHot, isGold, pulse);
            drawMuscleCapsule(ctx, p.kneeL, p.ankleL, 4.2, 2.5, hotSet.has('calf'), isGold, pulse);
            drawMuscleCapsule(ctx, p.hipR, p.knee, 6.2, 4.4, thighHot, isGold, pulse);
            drawMuscleCapsule(ctx, p.knee, p.ankle, 4.2, 2.5, hotSet.has('calf'), isGold, pulse);

            const armHot = hotSet.has('shoulders') || hotSet.has('biceps') || hotSet.has('triceps');
            drawMuscleCapsule(ctx, p.shoulderL, p.elbowL, 5.2, 3.6, armHot, isGold, pulse);
            drawMuscleCapsule(ctx, p.elbowL, p.wristL, 3.5, 2.1, false, isGold, pulse);
            drawMuscleCapsule(ctx, p.shoulderR, p.elbow, 5.2, 3.6, armHot, isGold, pulse);
            drawMuscleCapsule(ctx, p.elbow, p.wrist, 3.5, 2.1, false, isGold, pulse);

            if (p.dumbbell) {
                drawDumbbellIcon(ctx, p.wristL, primary);
                drawDumbbellIcon(ctx, p.wrist, primary);
            }
            drawHeadNode(ctx, p.head, p.shoulder, primary, isGold, pulse);

            [p.shoulderL, p.shoulderR, p.elbowL, p.elbow, p.wristL, p.wrist, p.hipL, p.hipR].forEach((jPt) => {
                if (!jPt) return;
                ctx.fillStyle = primary;
                ctx.beginPath(); ctx.arc(jPt.x, jPt.y, 1.9, 0, Math.PI * 2); ctx.fill();
            });
            drawScanline(ctx, isGold, nowMs);
            ctx.restore();
            return;
        }

        if (p.kneeBack && p.ankleBack) {
            ctx.save();
            ctx.globalAlpha = hotSet.has('hamstring') ? 0.92 : 0.42;
            drawMuscleCapsule(ctx, p.hip, p.kneeBack, 7.5, 4.6, hotSet.has('hamstring'), isGold, pulse);
            drawMuscleCapsule(ctx, p.kneeBack, p.ankleBack, 4.5, 2.6, hotSet.has('hamstring'), isGold, pulse);
            ctx.restore();
        }

        if (!p.lockBackArm) {
            ctx.save();
            ctx.globalAlpha = 0.35;
            drawMuscleCapsule(ctx, { x: p.shoulder.x - 2, y: p.shoulder.y }, { x: p.elbow.x - 3, y: p.elbow.y }, 5.0, 3.5, false, isGold, pulse);
            ctx.restore();
        }

        drawTorsoSegments(ctx, p, hotSet, isGold, pulse);

        if (hotSet.has('glute')) {
            const gluteEnd = pt(lerp(p.hip.x, p.knee.x, 0.32), lerp(p.hip.y, p.knee.y, 0.32));
            drawMuscleCapsule(ctx, p.hip, gluteEnd, 8.8, 7.4, true, isGold, pulse);
        }

        const thighHot = hotSet.has('quad') || hotSet.has('hamstring');
        drawMuscleCapsule(ctx, p.hip, p.knee, 8.4, 4.8, thighHot, isGold, pulse);
        drawMuscleCapsule(ctx, p.knee, p.ankle, 4.7, 2.6, hotSet.has('calf'), isGold, pulse);
        if (p.toe) {
            drawMuscleCapsule(ctx, p.ankle, p.toe, 2.7, 1.6, hotSet.has('calf'), isGold, pulse);
        }

        const upperArmHot = hotSet.has('biceps') || hotSet.has('triceps') || hotSet.has('shoulders');
        drawMuscleCapsule(ctx, p.shoulder, p.elbow, 5.4, 3.6, upperArmHot, isGold, pulse);
        drawMuscleCapsule(ctx, p.elbow, p.wrist, 3.6, 2.1, false, isGold, pulse);

        const handTip = {
            x: p.wrist.x + (p.wrist.x - p.elbow.x) * 0.24,
            y: p.wrist.y + (p.wrist.y - p.elbow.y) * 0.24
        };
        drawMuscleCapsule(ctx, p.wrist, handTip, 2.2, 1.3, false, isGold, pulse);

        if (p.dumbbell && p.wrist) drawDumbbellIcon(ctx, p.wrist, primary);
        drawHeadNode(ctx, p.head, p.shoulder, primary, isGold, pulse);

        [p.shoulder, p.hip, p.knee, p.ankle, p.elbow, p.wrist].forEach((jPt) => {
            if (!jPt) return;
            ctx.fillStyle = primary;
            ctx.beginPath(); ctx.arc(jPt.x, jPt.y, 2.0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(jPt.x, jPt.y, 0.9, 0, Math.PI * 2); ctx.fill();
        });

              drawScanline(ctx, isGold, nowMs);
        ctx.restore();
    }

// ==================== ЧАСТЬ 5: ЦИКЛ АНИМАЦИИ, ТВ-РЕЖИМ И АВТОВСТРАИВАНИЕ ====================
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

    function startCanvasLoop(canvas, config, phaseEl) {
        cleanupDetachedAnimations();
        const startTs = performance.now();
        const cycleMs = 3600;
        const st = { rafId: null, canvas: canvas };
        activeAnimations.push(st);

        function step(now) {
            if (!document.body.contains(canvas)) return;
            const t = ((now - startTs) % cycleMs) / cycleMs;
            const bio = getBioPhase(t);

            if (phaseEl) {
                const label = getPhaseLabel(config.pattern, bio);
                if (phaseEl.textContent !== label) phaseEl.textContent = label;
            }

            const isGold = document.body.classList.contains('theme-royal-gold');
            drawHologramFrame(canvas, config, bio, isGold, now);
            st.rafId = requestAnimationFrame(step);
        }
        st.rafId = requestAnimationFrame(step);
    }

    function openTvFullscreen(exTitle, exDetails, config) {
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

        startCanvasLoop(tvCanvas, config, tvPhase);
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
            const match = txt.match(/^(?:(\d+)[\.\)]|[•\-\*])\s*\**\s*([^—–\-:\*]+?)\**\s*(?:[—–\-:]\s*(.+))?$/);
            if (!match) return;

            const rawTitle = match[2].trim();
            const rest = (match[3] || '').trim();
            if (rawTitle.length < 3 || rawTitle.length > 80) return;
            if (!rest && !/подход|повтор|раз|сек|мин|отдых/i.test(txt)) return;

            if (el.dataset.btHoloAttached === '1') return;
            if (el.nextElementSibling && el.nextElementSibling.classList.contains('bt-holo-card')) return;
            el.dataset.btHoloAttached = '1';

            const config = detectExerciseConfig(rawTitle);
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
            tvBtn.addEventListener('click', () => openTvFullscreen(rawTitle, techText, config));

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
            startCanvasLoop(canvas, config, phaseBar);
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

