// ==================== BT PLAYER V2: ИНТЕРПРЕТАТОР УПРАЖНЕНИЙ ИИ ====================
// Читает текст упражнения от ИИ, строит скелет, рисует SVG-манекена.
// Никакого каталога поз. Всё — из текста.
(function () {
    'use strict';

    const STYLE_ID = 'bt-neon-player-styles-v2';
    const LOG_PREFIX = '[bt-player]';

    // ==================== ЧАСТЬ 1: СТИЛИ ====================
    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const st = document.createElement('style');
        st.id = STYLE_ID;
        st.textContent = `
.bt-player-wrap {
  margin: 10px 0 14px 0; border-radius: 16px; overflow: hidden;
  background: radial-gradient(circle at 50% 35%, rgba(14,165,233,.24) 0%, rgba(2,8,23,.98) 85%);
  border: 1px solid rgba(56,189,248,.5);
  box-shadow: inset 0 0 32px rgba(14,165,233,.2), 0 8px 24px rgba(0,0,0,.55);
  color: #fff;
}
body.theme-royal-gold .bt-player-wrap {
  background: radial-gradient(circle at 50% 35%, rgba(245,158,11,.25) 0%, rgba(28,10,4,.98) 85%);
  border: 1px solid rgba(253,230,138,.55);
  box-shadow: inset 0 0 32px rgba(245,158,11,.22), 0 8px 24px rgba(0,0,0,.55);
}
.bt-player-header { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:10px 12px; background:rgba(0,0,0,.35); border-bottom:1px solid rgba(255,255,255,.1); }
.bt-player-badge { background:rgba(239,68,68,.28); border:1px solid rgba(248,113,113,.6); color:#fecaca; border-radius:8px; padding:4px 9px; font-size:11px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:70%; }
.bt-player-step { font-size:12px; font-weight:800; color:#38bdf8; white-space:nowrap; }
body.theme-royal-gold .bt-player-step { color:#fde68a; }
.bt-player-stage { position:relative; width:100%; height:250px; }
.bt-player-stage svg { width:100%; height:100%; display:block; }
.bt-player-timer-box { position:absolute; top:10px; right:12px; text-align:right; pointer-events:none; }
.bt-player-timer { font-size:26px; font-weight:900; font-variant-numeric:tabular-nums; line-height:1; text-shadow:0 0 14px rgba(56,189,248,.75); }
body.theme-royal-gold .bt-player-timer { text-shadow:0 0 14px rgba(251,191,36,.75); }
.bt-player-phase { margin-top:4px; font-size:10.5px; font-weight:700; color:rgba(255,255,255,.88); }
.bt-player-info { padding:8px 12px; text-align:center; background:rgba(0,0,0,.25); border-top:1px solid rgba(255,255,255,.08); }
.bt-player-title { font-size:15px; font-weight:800; margin-bottom:3px; }
.bt-player-meta { font-size:12px; color:rgba(255,255,255,.78); }
.bt-player-controls { display:flex; align-items:center; justify-content:center; gap:8px; padding:10px 12px 12px; background:rgba(0,0,0,.38); }
.bt-p-btn { border:1px solid rgba(255,255,255,.28)!important; background:rgba(255,255,255,.12)!important; color:#fff!important; border-radius:10px; padding:8px 13px; font-size:12.5px; font-weight:700; cursor:pointer; }
.bt-p-btn-main { background:linear-gradient(135deg,#0284c7,#0ea5e9)!important; border-color:#7dd3fc!important; min-width:118px; }
body.theme-royal-gold .bt-p-btn-main { background:linear-gradient(135deg,#b45309,#f59e0b)!important; border-color:#fde68a!important; }
.bt-player-queue { display:flex; flex-direction:column; gap:5px; padding:8px 10px 10px; border-top:1px solid rgba(255,255,255,.1); max-height:155px; overflow-y:auto; }
.bt-q-item { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 10px; border-radius:8px; background:rgba(255,255,255,.05); font-size:12px; cursor:pointer; border:1px solid transparent; }
.bt-q-item.active { background:rgba(56,189,248,.18); border-color:rgba(56,189,248,.55); font-weight:700; }
body.theme-royal-gold .bt-q-item.active { background:rgba(245,158,11,.2); border-color:rgba(253,230,138,.6); }
.bt-q-item .bt-q-sub { opacity:.65; font-size:11px; }
`;
        document.head.appendChild(st);
    }

    // ==================== ЧАСТЬ 2: СЛОВАРЬ БИОМЕХАНИКИ ====================
    // То, что ИИ пишет в технике — читаем здесь.

    // Базовые положения тела
    const BASE_RULES = [
        { re: /встаньте\s+на\s+четвереньки|на\s+четвереньки|четвереньк/i, base: 'quadruped' },
        { re: /лягте\s+на\s+спину|на\s+спине|лёжа\s+на\s+спине/i, base: 'lying_supine' },
        { re: /лягте\s+на\s+живот|на\s+животе|упор\s+лёжа\s+на\s+предплечь|планк.*предплеч/i, base: 'plank_forearm' },
        { re: /упор\s+лёжа|планк/i, base: 'plank_high' },
        { re: /сядьте\s+на\s+край|сядьте\s+на\s+стул|сидя\s+на\s+стуле/i, base: 'seated_edge' },
        { re: /встаньте\s+лицом\s+к\s+стене|лицом\s+к\s+стене|опор.*стен/i, base: 'standing', facing: 'wall' },
        { re: /встаньте\s+прямо|встаньте\s+ровно|и\.п\.\s*стойка/i, base: 'standing' },
        { re: /вис\s+на\s+перекладин|вис\s+на\s+турник/i, base: 'hanging' },
        { re: /присед|таз\s+назад|сесть\s+на\s+стул/i, base: 'standing' },
    ];

    // Что делают руки / ноги / корпус
    const LIMB_RULES = [
        // Руки
        { re: /ладони\s+под\s+плеч|руки\s+под\s+плеч/i, arms: 'under_shoulders' },
        { re: /ладони\s+на\s+стен|руки\s+на\s+стен/i, arms: 'on_wall' },
        { re: /руки\s+вытянут\w*\s+вперёд|руки\s+перед\s+собой/i, arms: 'forward' },
        { re: /руки\s+вдоль\s+тела/i, arms: 'along_body' },
        { re: /руки\s+за\s+голов|руки\s+на\s+груд/i, arms: 'behind_head' },
        { re: /ладони\s+по\s+бокам|упритесь\s+ладонями\s+по\s+бокам/i, arms: 'by_sides' },
        { re: /вытяните\s+(правую|одну)\s+руку\s+вперёд/i, arms: 'one_forward', armSide: 'right' },
        { re: /локти\s+строго\s+под\s+плеч|локти\s+под\s+плеч/i, elbows: 'under_shoulders' },
        { re: /согните\s+локти|сгибайте\s+локти|сгибание\s+локтей/i, elbows: 'flex' },
        { re: /выпрямите\s+руки|разогните\s+локти/i, elbows: 'extend' },
        { re: /не\s+разводите\s+локти|локти\s+вдоль\s+тела/i, elbows: 'narrow' },

        // Ноги
        { re: /колени\s+под\s+тазобедрен|колени\s+под\s+тазом/i, legs: 'knees_under_hips' },
        { re: /ноги\s+на\s+ширине\s+плеч|стопы\s+на\s+ширине\s+таза|на\s+ширине\s+таза/i, legs: 'hip_width' },
        { re: /ноги\s+согнуты\s+в\s+коленях|согните\s+ноги\s+в\s+коленях|колени\s+согнут/i, legs: 'knees_bent' },
        { re: /стопы\s+на\s+полу|стопы\s+параллельн/i, legs: 'feet_flat' },
        { re: /вытяните\s+(левую|одну)\s+ногу\s+назад/i, legs: 'one_back', legSide: 'left' },
        { re: /поднимите\s+таз|таз\s+вверх|ягодичн.*мост/i, hips: 'lift' },
        { re: /опустите\s+таз/i, hips: 'lower' },
        { re: /поднимитесь\s+на\s+носки|подъём\s+на\s+носки/i, ankles: 'plantarflex' },
        { re: /коснитесь\s+ягодицами\s+сидень|таз\s+назад/i, hips: 'back' },

        // Корпус
        { re: /спина\s+прямая|нейтральн\w*\s+положени/i, torso: 'neutral' },
        { re: /прогиб\w*\s+в\s+поясниц|избегайте\s+прогиба/i, torso: 'neutral' },
        { re: /скручива\w*\s+корпус|оторвите\s+лопатки/i, torso: 'crunch' },
        { re: /наклон\w*\s+вперёд|наклонитесь\s+вперёд/i, torso: 'forward' },
        { re: /наклон\w*\s+в\s+сторон/i, torso: 'side' },
        { re: /тело\s+прямым\s+от\s+головы|прямая\s+линия\s+от\s+головы/i, torso: 'straight' },
    ];

    // Определение пропса по инвентарю
    const PROP_MAP = [
        { re: /стен/i, prop: 'wall' },
        { re: /стул|диван|табурет|скамь/i, prop: 'chair' },
        { re: /коврик|мат/i, prop: 'mat' },
        { re: /гантел/i, prop: 'dumbbell' },
        { re: /штанга|гриф|блин/i, prop: 'barbell' },
        { re: /турник|перекладин/i, prop: 'pullup_bar' },
        { re: /брус/i, prop: 'dip_bars' },
        { re: /блок|трос/i, prop: 'cable' },
        { re: /резинк|эспандер/i, prop: 'band' },
        { re: /нет|без\s+инвентар|без\s+оборудован/i, prop: 'none' },
    ];

    // Мышцы по группе
    const MUSCLE_MAP = [
        { re: /груд/i, key: 'chest' },
        { re: /трицепс/i, key: 'triceps' },
        { re: /бицепс|сгибател/i, key: 'biceps' },
        { re: /передн\w*\s+дельт/i, key: 'front_delts' },
        { re: /дельт|плеч/i, key: 'shoulders' },
        { re: /широчайш|спин/i, key: 'back' },
        { re: /пресс|живот|кор/i, key: 'core' },
        { re: /ягодиц/i, key: 'glutes' },
        { re: /бицепс\s+бедра|задн\w*\s+бедр/i, key: 'hamstrings' },
        { re: /квадрицепс|передн\w*\s+бедр/i, key: 'quads' },
        { re: /икронож|голен/i, key: 'calves' },
        { re: /стабилизатор/i, key: 'core' },
    ];

    // ==================== ЧАСТЬ 3: ПАРСЕР СТРОКИ ИИ ====================
    function parseExerciseLine(text) {
        const t = String(text || '').replace(/\s+/g, ' ').trim();
        // "1. Название — 3 подхода по 10-12 повторений | Отдых: 60-90 секунд | Инвентарь: Стена | Группа: Грудные мышцы, трицепсы"
        const m = t.match(
            /^(?:(\d+)[\.\)]\s*)?(.+?)\s*[—–-]\s*(\d+)\s*подход\w*\s*по\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*(?:повтор\w*|сек\w*|удержан\w*)?.*?(?:\|\s*Отдых:\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*сек\w*)?.*?(?:\|\s*Инвентарь:\s*(.+?))?(?:\s*\|\s*Группа:\s*(.+))?$/i
        );
        if (!m) return null;

        const num = m[1] ? +m[1] : null;
        const title = m[2].trim();
        const sets = +m[3];
        const repsMin = +m[4];
        const repsMax = m[5] ? +m[5] : repsMin;
        const restMin = m[6] ? +m[6] : 60;
        const restMax = m[7] ? +m[7] : restMin;
        const propRaw = (m[8] || '').trim();
        const muscleRaw = (m[9] || '').trim();

        // Если это удержание (сек), а не повторения — workSec = repsMax
        const isHold = /сек|удержан/i.test(t.split('|')[0] || '');
        const workSec = isHold ? repsMax : repsMax * 3; // 3 сек на повтор (негативная фаза)
        const restSec = Math.round((restMin + restMax) / 2);

        return {
            num, title, sets, repsMin, repsMax,
            workSec: Math.max(15, Math.min(300, workSec)),
            restSec: Math.max(15, Math.min(180, restSec)),
            propRaw, muscleRaw,
            technique: '',
        };
    }

    // Извлекаем технику из следующей строки (обычно "Техника и дыхание: ...")
    function extractTechnique(el) {
        // Ищем следующий элемент-сосед с "техникой"
        let next = el.nextElementSibling;
        let tech = '';
        let guard = 0;
        while (next && guard < 4) {
            const t = (next.textContent || '').replace(/\s+/g, ' ').trim();
            if (/техника|дыхание|выполнен/i.test(t)) {
                tech = t.replace(/^[^:]*:\s*/, '');
                next.dataset.btTechAttached = '1';
                break;
            }
            next = next.nextElementSibling;
            guard++;
        }
        return tech;
    }

    // ==================== ЧАСТЬ 4: СКЕЛЕТ ИЗ ТЕКСТА ====================
    // Строим позу (углы) из названия + техники.
    function buildPoseFromText(title, technique, propRaw, muscleRaw) {
        const all = (title + ' ' + technique + ' ' + propRaw + ' ' + muscleRaw).toLowerCase();

        // 1. База
        let base = 'standing';
        let facing = null;
        for (const r of BASE_RULES) {
            if (r.re.test(all)) {
                base = r.base;
                if (r.facing) facing = r.facing;
                break;
            }
        }

        // 2. Признаки конечностей
        const flags = { arms: null, legs: null, elbows: null, hips: null, ankles: null, torso: null, armSide: null, legSide: null };
        for (const r of LIMB_RULES) {
            if (r.re.test(all)) {
                if (r.arms) flags.arms = r.arms;
                if (r.legs) flags.legs = r.legs;
                if (r.elbows) flags.elbows = r.elbows;
                if (r.hips) flags.hips = r.hips;
                if (r.ankles) flags.ankles = r.ankles;
                if (r.torso) flags.torso = r.torso;
                if (r.armSide) flags.armSide = r.armSide;
                if (r.legSide) flags.legSide = r.legSide;
            }
        }

        // 3. Проп
        let prop = 'none';
        const propSrc = propRaw || all;
        for (const p of PROP_MAP) {
            if (p.re.test(propSrc)) { prop = p.prop; break; }
        }

        // 4. Мышцы
        const muscles = [];
        const muscleSrc = muscleRaw || all;
        for (const mm of MUSCLE_MAP) {
            if (mm.re.test(muscleSrc) && !muscles.includes(mm.key)) muscles.push(mm.key);
        }
        if (!muscles.length) muscles.push('core');

        // 5. Строим углы из базы + флагов
        const pose = basePose(base, facing);
        applyFlags(pose, flags, base);

        return { base, facing, flags, prop, muscles, angles: pose.angles, movement: pose.movement, altAngles: pose.altAngles };
    }

    // Базовые позы: углы в градусах. 0° = вправо (ось X), 90° = вниз (ось Y).
    // Мы используем "вниз" как положительное Y (SVG).
    function basePose(base, facing) {
        // Углы суставов: torso (наклон корпуса от вертикали), shL/shR (плечо), elL/elR (локоть),
        // hipL/hipR (бедро), knL/knR (колено), anL/anR (стопа).
        // Позиция таза — в координатах SVG (viewBox 0 0 320 220).
        const P = {
            standing: {
                pelvis: { x: 160, y: 120 },
                angles: { torso: 0, neck: 0, shL: 175, shR: 185, elL: 178, elR: 182, hipL: 92, hipR: 88, knL: 92, knR: 88, anL: 90, anR: 90 },
                altAngles: null,
            },
            seated_edge: {
                pelvis: { x: 160, y: 150 },
                angles: { torso: -6, neck: 0, shL: 200, shR: 160, elL: 95, elR: 85, hipL: 88, hipR: 92, knL: 88, knR: 92, anL: 90, anR: 90 },
                altAngles: null,
            },
            lying_supine: {
                pelvis: { x: 160, y: 170 },
                angles: { torso: 90, neck: 90, shL: 100, shR: 80, elL: 100, elR: 80, hipL: 95, hipR: 85, knL: 100, knR: 80, anL: 90, anR: 90 },
                altAngles: {
                    torso: 90, neck: 90, shL: 100, shR: 80, elL: 100, elR: 80, hipL: 70, hipR: 70, knL: 100, knR: 100, anL: 90, anR: 90,
                },
            },
            quadruped: {
                pelvis: { x: 170, y: 140 },
                angles: { torso: 90, neck: 90, shL: 90, shR: 90, elL: 90, elR: 90, hipL: 90, hipR: 90, knL: 90, knR: 90, anL: 90, anR: 90 },
                altAngles: {
                    torso: 90, neck: 90, shL: 180, shR: 90, elL: 180, elR: 90, hipL: 90, hipR: 180, knL: 90, knR: 180, anL: 90, anR: 180,
                },
            },
            plank_forearm: {
                pelvis: { x: 160, y: 155 },
                angles: { torso: 85, neck: 85, shL: 100, shR: 80, elL: 60, elR: 60, hipL: 92, hipR: 88, knL: 95, knR: 85, anL: 90, anR: 90 },
                altAngles: {
                    torso: 85, neck: 85, shL: 100, shR: 80, elL: 80, elR: 80, hipL: 92, hipR: 88, knL: 95, knR: 85, anL: 90, anR: 90,
                },
            },
            plank_high: {
                pelvis: { x: 160, y: 150 },
                angles: { torso: 80, neck: 80, shL: 100, shR: 80, elL: 95, elR: 95, hipL: 92, hipR: 88, knL: 95, knR: 85, anL: 90, anR: 90 },
                altAngles: {
                    torso: 80, neck: 80, shL: 100, shR: 80, elL: 140, elR: 140, hipL: 92, hipR: 88, knL: 95, knR: 85, anL: 90, anR: 90,
                },
            },
            hanging: {
                pelvis: { x: 160, y: 110 },
                angles: { torso: 0, neck: 0, shL: 175, shR: 185, elL: 175, elR: 185, hipL: 92, hipR: 88, knL: 92, knR: 88, anL: 90, anR: 90 },
                altAngles: {
                    torso: 0, neck: 0, shL: 175, shR: 185, elL: 60, elR: 60, hipL: 92, hipR: 88, knL: 92, knR: 88, anL: 90, anR: 90,
                },
            },
        };
        const p = P[base] || P.standing;
        return { angles: { ...p.angles }, altAngles: p.altAngles ? { ...p.altAngles } : null, pelvis: { ...p.pelvis } };
    }

    function applyFlags(pose, flags, base) {
        // Движение: если есть altAngles — это переход a→b.
        // Иначе — строим alt из флагов (например, "сгибайте локти" → elL/elR на 90°).
        const a = pose.angles;
        let b = pose.altAngles ? { ...pose.altAngles } : { ...a };

        if (flags.elbows === 'flex') {
            b.elL = base === 'plank_forearm' ? 80 : 95;
            b.elR = b.elL;
        }
        if (flags.hips === 'lift') {
            // Ягодичный мостик: таз вверх, колени 90
            b.hipL = 60; b.hipR = 60;
            b.knL = 90; b.knR = 90;
            b.torso = 0;
        }
        if (flags.hips === 'back') {
            // Присед: таз назад, колени согнуты
            b.hipL = 95; b.hipR = 85;
            b.knL = 95; b.knR = 85;
            b.torso = -10;
        }
        if (flags.ankles === 'plantarflex') {
            b.anL = 60; b.anR = 60;
        }
        if (flags.torso === 'crunch') {
            // Скручивание: корпус поднимается
            b.torso = 60; b.neck = 60;
        }
        if (flags.arms === 'one_forward' && flags.legs === 'one_back') {
            // Птица-собака: правая рука вперёд, левая нога назад
            b.shL = 180; b.elL = 180;
            b.hipR = 180; b.knR = 180;
        }
        if (flags.arms === 'under_shoulders') {
            b.shL = 90; b.shR = 90; b.elL = 90; b.elR = 90;
        }

        pose.altAngles = b;
        pose.movement = (JSON.stringify(a) !== JSON.stringify(b)) ? 'repeat' : 'hold';
    }

    // ==================== ЧАСТЬ 5: FK-СКЕЛЕТ ====================
    // Длины сегментов (в единицах viewBox)
    const BONE = {
        torso: 52, neck: 12, head: 11,
        upperArm: 30, foreArm: 28,
        thigh: 44, shin: 42,
        foot: 14,
    };

    function degToRad(d) { return d * Math.PI / 180; }
    function polar(angleDeg, len) {
        const r = degToRad(angleDeg);
        return { x: Math.cos(r) * len, y: Math.sin(r) * len };
    }
    function add(p, v) { return { x: p.x + v.x, y: p.y + v.y }; }

    // FK: из углов и позиции таза получаем точки суставов.
    function solveFK(pose, factor, sex) {
        const s = sex === 'f' ? { sh: 0.82, hip: 1.1, thigh: 1.15 } : { sh: 1.0, hip: 0.85, thigh: 1.0 };
        const a = pose.angles;
        const b = pose.altAngles || a;
        const L = (k) => a[k] + (b[k] - a[k]) * factor;

        const pelvis = { ...(pose.pelvis || { x: 160, y: 120 }) };

        // Торс: угол от вертикали (0 = вверх). В SVG Y вниз, поэтому "вверх" = -90°.
        const torsoAngle = -90 + L('torso');
        const sh = add(pelvis, polar(torsoAngle, BONE.torso));
        const neck = add(sh, polar(torsoAngle, BONE.neck));
        const head = add(neck, polar(torsoAngle, BONE.head * 1.2));

        // Руки: плечо → локоть → кисть
        const shL = add(sh, polar(L('shL'), BONE.upperArm * s.sh));
        const elL = add(shL, polar(L('elL'), BONE.foreArm * s.sh));
        const shR = add(sh, polar(L('shR'), BONE.upperArm * s.sh));
        const elR = add(shR, polar(L('elR'), BONE.foreArm * s.sh));

        // Ноги: таз → колено → стопа
        const hipL = add(pelvis, polar(L('hipL'), BONE.thigh * s.thigh));
        const knL = add(hipL, polar(L('knL'), BONE.shin * s.thigh));
        const anL = add(knL, polar(L('anL'), BONE.foot));
        const hipR = add(pelvis, polar(L('hipR'), BONE.thigh * s.thigh));
        const knR = add(hipR, polar(L('knR'), BONE.shin * s.thigh));
        const anR = add(knR, polar(L('anR'), BONE.foot));

        return { pelvis, sh, neck, head, shL, elL, shR, elR, hipL, knL, anL, hipR, knR, anR };
    }

    // ==================== ЧАСТЬ 6: SVG-РЕНДЕР ====================
    // Один раз создаём SVG-шелл, в кадре обновляем атрибуты (без innerHTML).

    const NS = 'http://www.w3.org/2000/svg';
    function svgEl(tag, attrs) {
        const el = document.createElementNS(NS, tag);
        if (attrs) for (const k in attrs) el.setAttribute(k, attrs[k]);
        return el;
    }

    function buildSvgShell() {
        const svg = svgEl('svg', { viewBox: '0 0 320 220', xmlns: NS });
        const defs = svgEl('defs');
        const glow = svgEl('filter', { id: 'bt-glow', x: '-40%', y: '-40%', width: '180%', height: '180%' });
        glow.appendChild(svgEl('feGaussianBlur', { stdDeviation: '6' }));
        defs.appendChild(glow);

        const grad = svgEl('linearGradient', { id: 'bt-body-grad', x1: '0', y1: '0', x2: '1', y2: '1' });
        grad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': 'rgba(14,165,233,0.28)' }));
        grad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': 'rgba(7,25,48,0.85)' }));
        defs.appendChild(grad);
        svg.appendChild(defs);

        // Пол
        const floor = svgEl('line', { x1: '24', y1: '195', x2: '296', y2: '195', stroke: '#38bdf8', 'stroke-opacity': '0.35', 'stroke-width': '2', 'stroke-dasharray': '6 4' });
        svg.appendChild(floor);

        // Тень
        const shadow = svgEl('ellipse', { cx: '160', cy: '196', rx: '70', ry: '5', fill: 'rgba(0,0,0,0.45)' });
        svg.appendChild(shadow);

        // Пропсы (стена, стул, коврик)
        const propGroup = svgEl('g', { id: 'bt-props' });
        svg.appendChild(propGroup);

        // Тело
        const body = svgEl('g', { fill: 'url(#bt-body-grad)', stroke: '#38bdf8', 'stroke-width': '1.9', 'stroke-linejoin': 'round' });
        // Капсулы: линия + два круга. Кружки-суставы поверх.
        const parts = {};
        const mkCapsule = (id) => {
            const g = svgEl('g');
            const line = svgEl('line', { 'stroke-linecap': 'round' });
            const c1 = svgEl('circle');
            const c2 = svgEl('circle');
            g.appendChild(line); g.appendChild(c1); g.appendChild(c2);
            body.appendChild(g);
            parts[id] = { line, c1, c2 };
        };
        ['torso', 'neck', 'upperArmL', 'foreArmL', 'upperArmR', 'foreArmR', 'thighL', 'shinL', 'thighR', 'shinR'].forEach(mkCapsule);

        // Голова
        const head = svgEl('ellipse', { rx: '9.5', ry: '11.5' });
        body.appendChild(head);
        parts.head = head;

        // Хвостик (Ж)
        const ponytail = svgEl('path', { fill: 'rgba(14,165,233,0.28)', stroke: '#38bdf8', 'stroke-width': '2.2', 'stroke-linecap': 'round' });
        body.appendChild(ponytail);
        parts.ponytail = ponytail;

        // Свечение мышц
        const muscleGlow = svgEl('g', { id: 'bt-muscle-glow' });
        body.appendChild(muscleGlow);
        parts.muscleGlow = muscleGlow;

        svg.appendChild(body);
        return { svg, parts, propGroup, shadow, floor, muscleGlow };
    }

    function setCapsule(part, p1, p2, r1, r2, color) {
        part.line.setAttribute('x1', p1.x.toFixed(1));
        part.line.setAttribute('y1', p1.y.toFixed(1));
        part.line.setAttribute('x2', p2.x.toFixed(1));
        part.line.setAttribute('y2', p2.y.toFixed(1));
        part.line.setAttribute('stroke-width', ((r1 + r2) * 0.9).toFixed(1));
        part.line.setAttribute('stroke', color);
        part.c1.setAttribute('cx', p1.x.toFixed(1));
        part.c1.setAttribute('cy', p1.y.toFixed(1));
        part.c1.setAttribute('r', r1.toFixed(1));
        part.c1.setAttribute('fill', color);
        part.c2.setAttribute('cx', p2.x.toFixed(1));
        part.c2.setAttribute('cy', p2.y.toFixed(1));
        part.c2.setAttribute('r', r2.toFixed(1));
        part.c2.setAttribute('fill', color);
    }

    function updateRig(refs, pose, factor, sex, isGold, effort) {
        const J = solveFK(pose, factor, sex);
        const neon = isGold ? '#fbbf24' : '#38bdf8';
        const fillCore = isGold ? 'rgba(245,158,11,0.28)' : 'rgba(14,165,233,0.28)';
        const strokeColor = neon;

        // Пропсы
        updateProps(refs.propGroup, pose.prop, J, neon, fillCore);

        // Тень
        const minX = Math.min(J.anL.x, J.anR.x, J.hipL.x, J.hipR.x, J.sh.x) - 10;
        const maxX = Math.max(J.anL.x, J.anR.x, J.hipL.x, J.hipR.x, J.sh.x) + 10;
        refs.shadow.setAttribute('cx', ((minX + maxX) / 2).toFixed(1));
        refs.shadow.setAttribute('rx', Math.max(30, (maxX - minX) / 2).toFixed(1));

        // Капсулы
        setCapsule(refs.parts.torso, J.pelvis, J.sh, sex === 'f' ? 10.5 : 13.5, sex === 'f' ? 8.5 : 10.5, strokeColor);
        setCapsule(refs.parts.neck, J.sh, J.neck, 4.2, 4.2, strokeColor);
        setCapsule(refs.parts.upperArmL, J.sh, J.shL, sex === 'f' ? 6.2 : 7.2, sex === 'f' ? 4.6 : 5.2, strokeColor);
        setCapsule(refs.parts.foreArmL, J.shL, J.elL, sex === 'f' ? 4.2 : 4.6, sex === 'f' ? 3.0 : 3.4, strokeColor);
        setCapsule(refs.parts.upperArmR, J.sh, J.shR, sex === 'f' ? 6.2 : 7.2, sex === 'f' ? 4.6 : 5.2, strokeColor);
        setCapsule(refs.parts.foreArmR, J.shR, J.elR, sex === 'f' ? 4.2 : 4.6, sex === 'f' ? 3.0 : 3.4, strokeColor);
        setCapsule(refs.parts.thighL, J.pelvis, J.hipL, sex === 'f' ? 10.5 : 10.5, sex === 'f' ? 6.0 : 5.2, strokeColor);
        setCapsule(refs.parts.shinL, J.hipL, J.knL, sex === 'f' ? 5.8 : 5.2, sex === 'f' ? 3.8 : 3.5, strokeColor);
        setCapsule(refs.parts.thighR, J.pelvis, J.hipR, sex === 'f' ? 10.5 : 10.5, sex === 'f' ? 6.0 : 5.2, strokeColor);
        setCapsule(refs.parts.shinR, J.hipR, J.knR, sex === 'f' ? 5.8 : 5.2, sex === 'f' ? 3.8 : 3.5, strokeColor);

        // Голова
        refs.parts.head.setAttribute('cx', J.head.x.toFixed(1));
        refs.parts.head.setAttribute('cy', J.head.y.toFixed(1));
        refs.parts.head.setAttribute('fill', fillCore);
        refs.parts.head.setAttribute('stroke', strokeColor);
        refs.parts.head.setAttribute('stroke-width', '1.9');

        // Хвостик
        if (sex === 'f') {
            const hx = J.head.x, hy = J.head.y;
            refs.parts.ponytail.setAttribute('d',
                `M${(hx - 8).toFixed(1)},${(hy - 4).toFixed(1)} Q${(hx - 22).toFixed(1)},${(hy + 4).toFixed(1)} ${(hx - 16).toFixed(1)},${(hy + 20).toFixed(1)}`);
            refs.parts.ponytail.setAttribute('stroke', strokeColor);
        } else {
            refs.parts.ponytail.setAttribute('d', '');
        }

        // Свечение мышц по фазе усилия
        updateMuscleGlow(refs.muscleGlow, pose, J, effort, isGold);
    }

    function updateProps(propGroup, prop, J, neon, fillCore) {
        while (propGroup.firstChild) propGroup.removeChild(propGroup.firstChild);
        if (prop === 'wall') {
            propGroup.appendChild(svgEl('line', { x1: '292', y1: '22', x2: '292', y2: '195', stroke: neon, 'stroke-width': '4', 'stroke-linecap': 'round' }));
            propGroup.appendChild(svgEl('line', { x1: '292', y1: '22', x2: '292', y2: '195', stroke: fillCore, 'stroke-width': '12' }));
        } else if (prop === 'chair') {
            const cx = 220, cy = 170;
            propGroup.appendChild(svgEl('rect', { x: cx, y: cy, width: '56', height: '8', rx: '2', fill: 'rgba(15,23,42,0.9)', stroke: neon, 'stroke-width': '1.6' }));
            propGroup.appendChild(svgEl('line', { x1: cx + 8, y1: cy + 8, x2: cx + 8, y2: cy + 30, stroke: neon, 'stroke-width': '2' }));
            propGroup.appendChild(svgEl('line', { x1: cx + 48, y1: cy + 8, x2: cx + 48, y2: cy + 30, stroke: neon, 'stroke-width': '2' }));
        } else if (prop === 'mat') {
            propGroup.appendChild(svgEl('rect', { x: '80', y: '196', width: '160', height: '6', rx: '3', fill: fillCore, stroke: neon, 'stroke-width': '1' }));
        } else if (prop === 'dumbbell') {
            const w = J.elR;
            propGroup.appendChild(svgEl('rect', { x: w.x - 10, y: w.y - 4, width: '20', height: '8', rx: '3', fill: '#0f172a', stroke: neon, 'stroke-width': '1.6' }));
            propGroup.appendChild(svgEl('rect', { x: w.x - 12, y: w.y - 8, width: '5', height: '16', rx: '2', fill: '#1e293b', stroke: neon, 'stroke-width': '1.6' }));
            propGroup.appendChild(svgEl('rect', { x: w.x + 7, y: w.y - 8, width: '5', height: '16', rx: '2', fill: '#1e293b', stroke: neon, 'stroke-width': '1.6' }));
        } else if (prop === 'barbell') {
            const w = J.elR;
            propGroup.appendChild(svgEl('line', { x1: w.x - 26, y1: w.y, x2: w.x + 26, y2: w.y, stroke: '#e2e8f0', 'stroke-width': '3', 'stroke-linecap': 'round' }));
        }
    }

    function updateMuscleGlow(glowGroup, pose, J, effort, isGold) {
        while (glowGroup.firstChild) glowGroup.removeChild(glowGroup.firstChild);
        const op = 0.2 + effort * 0.6;
        const muscleCenters = {
            chest: { x: (J.sh.x + J.pelvis.x) / 2, y: (J.sh.y + J.pelvis.y) / 2, rx: 16, ry: 12 },
            back: { x: (J.sh.x + J.pelvis.x) / 2, y: (J.sh.y + J.pelvis.y) / 2, rx: 17, ry: 13 },
            core: { x: (J.sh.x + J.pelvis.x) / 2, y: (J.sh.y + J.pelvis.y) / 2 + 8, rx: 14, ry: 15 },
            shoulders: { x: J.sh.x, y: J.sh.y, rx: 13, ry: 13 },
            triceps: { x: J.shL.x, y: J.shL.y, rx: 8, ry: 10 },
            biceps: { x: J.shL.x, y: J.shL.y, rx: 8, ry: 10 },
            front_delts: { x: J.sh.x, y: J.sh.y, rx: 10, ry: 10 },
            glutes: { x: J.pelvis.x, y: J.pelvis.y, rx: 14, ry: 12 },
            quads: { x: (J.pelvis.x + J.hipL.x) / 2, y: (J.pelvis.y + J.hipL.y) / 2, rx: 12, ry: 18 },
            hamstrings: { x: (J.pelvis.x + J.hipL.x) / 2, y: (J.pelvis.y + J.hipL.y) / 2, rx: 12, ry: 18 },
            calves: { x: (J.hipL.x + J.knL.x) / 2, y: (J.hipL.y + J.knL.y) / 2, rx: 8, ry: 12 },
        };
        for (const m of pose.muscles) {
            const c = muscleCenters[m];
            if (!c) continue;
            glowGroup.appendChild(svgEl('ellipse', {
                cx: c.x.toFixed(1), cy: c.y.toFixed(1), rx: c.rx, ry: c.ry,
                fill: `rgba(255,30,56,${op.toFixed(2)})`, filter: 'url(#bt-glow)',
            }));
            glowGroup.appendChild(svgEl('ellipse', {
                cx: c.x.toFixed(1), cy: c.y.toFixed(1), rx: (c.rx * 0.5).toFixed(1), ry: (c.ry * 0.5).toFixed(1),
                fill: 'rgba(255,120,130,0.85)',
            }));
        }
    }

    // ==================== ЧАСТЬ 7: ПЛЕЕР ====================
    function formatSec(sec) {
        const s = Math.max(0, Math.ceil(sec));
        const m = Math.floor(s / 60);
        const r = s % 60;
        return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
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

    function createWorkoutPlayer(containerEl, items, sex) {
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

        // Создаём SVG-шелл один раз
        const refs = buildSvgShell();
        svgHost.appendChild(refs.svg);

        let idx = 0;
        let isRest = false;
        let paused = false;
        let remaining = items[0].workSec;
        let lastTick = performance.now();
        let animClock = 0;

        items.forEach((it, i) => {
            const q = document.createElement('div');
            q.className = 'bt-q-item' + (i === 0 ? ' active' : '');
            q.innerHTML = '<span>' + (i + 1) + '. ' + it.title + '</span><span class="bt-q-sub">' + it.workSec + 'с</span>';
            q.addEventListener('click', () => selectExercise(i, false));
            queueEl.appendChild(q);
        });

        function updateHeaderAndInfo() {
            const cur = items[idx];
            const pose = isRest
                ? buildPoseFromText('Отдых', 'лягте на спину, руки вдоль тела, ровное дыхание', 'Коврик', 'Диафрагма')
                : cur.pose;

            badgeEl.textContent = isRest ? '😮‍💨 Восстановление' : ('🔥 ' + cur.title);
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

        wrap.querySelector('[data-act="prev"]').addEventListener('click', () => selectExercise(idx - 1, false));
        wrap.querySelector('[data-act="next"]').addEventListener('click', () => selectExercise(idx + 1, false));
        toggleBtn.addEventListener('click', () => {
            paused = !paused;
            toggleBtn.textContent = paused ? '▶ Продолжить' : '⏸ Пауза';
            lastTick = performance.now();
        });

        updateHeaderAndInfo();

        let rafId = null;
        function frame(now) {
            if (!document.body.contains(wrap)) {
                if (rafId) cancelAnimationFrame(rafId);
                return;
            }
            const dt = (now - lastTick) * 0.001;
            lastTick = now;

            if (!paused) {
                animClock += dt;
                remaining -= dt;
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
            const curPose = isRest
                ? buildPoseFromText('Отдых', 'лягте на спину, руки вдоль тела', 'Коврик', 'Диафрагма')
                : items[idx].pose;

            phaseEl.textContent = paused
                ? '⏸ На паузе'
                : isRest
                    ? 'Ровный глубокий вдох и выдох'
                    : (wave > 0.5 ? 'Выдох · Рабочая фаза' : 'Вдох · Возврат в исходное');

            updateRig(refs, curPose, wave, sex, isGold, effort);
            rafId = requestAnimationFrame(frame);
        }

        rafId = requestAnimationFrame(frame);
        return wrap;
    }

    // ==================== ЧАСТЬ 8: ПЕРЕХВАТ ПЛАНА ИИ ====================
    function parsePlanFromDom(root) {
        const candidates = Array.from(root.querySelectorAll('p, li, div'));
        const matched = [];

        candidates.forEach((el) => {
            if (el.closest('.bt-player-wrap')) return;
            if (el.children.length > 3) return;
            const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
            if (!/—|–/.test(txt)) return;
            if (!/подход/i.test(txt)) return;

            const parsed = parseExerciseLine(txt);
            if (!parsed) return;
            if (parsed.title.length < 3 || parsed.title.length > 120) return;

            const tech = extractTechnique(el);
            const pose = buildPoseFromText(parsed.title, tech, parsed.propRaw, parsed.muscleRaw);

            matched.push({
                el,
                title: parsed.title,
                meta: `${parsed.sets} × ${parsed.repsMin}${parsed.repsMax !== parsed.repsMin ? '–' + parsed.repsMax : ''} · отдых ${parsed.restSec}с`,
                workSec: parsed.workSec,
                restSec: parsed.restSec,
                pose,
                technique: tech,
            });
        });

        return matched;
    }

    function attachHologramsToContainer(containerEl, sex) {
        const root = containerEl || document.body;
        if (!root) return;
        injectStyles();

        const items = parsePlanFromDom(root);
        if (!items.length) {
            console.info(LOG_PREFIX, 'упражнений не найдено. Формат строки должен быть: "1. Название — 3 подхода по 10-12 повторений | Отдых: 60-90 секунд | Инвентарь: ... | Группа: ..."');
            return;
        }

        // Группируем подряд идущие упражнения в один плеер (по родителю)
        const groups = [];
        let cur = [items[0]];
        for (let i = 1; i < items.length; i++) {
            if (items[i - 1].el.parentElement === items[i].el.parentElement) {
                cur.push(items[i]);
            } else {
                groups.push(cur);
                cur = [items[i]];
            }
        }
        groups.push(cur);

        groups.forEach((grp) => {
            const firstEl = grp[0].el;
            if (firstEl.dataset.btPlayerAttached === '1') return;
            if (firstEl.previousElementSibling && firstEl.previousElementSibling.classList.contains('bt-player-wrap')) return;

            grp.forEach((g) => {
                g.el.dataset.btPlayerAttached = '1';
                g.el.style.display = 'none';
                let next = g.el.nextElementSibling;
                let guard = 0;
                while (next && guard < 4) {
                    const t = (next.textContent || '').replace(/\s+/g, ' ').trim();
                    if (/техника|дыхание|выполнен/i.test(t)) {
                        next.style.display = 'none';
                    }
                    next = next.nextElementSibling;
                    guard++;
                }
            });

            const playerItems = grp.map((g) => ({
                title: g.title,
                meta: g.meta,
                workSec: g.workSec,
                restSec: g.restSec,
                pose: g.pose,
            }));

            const playerEl = createWorkoutPlayer(firstEl.parentElement, playerItems, sex || 'm');
            firstEl.insertAdjacentElement('beforebegin', playerEl);
        });

        // Логируем пропуски, чтобы видеть, что не распарсилось
        const allLines = Array.from(root.querySelectorAll('p, li, div')).filter((el) => {
            if (el.closest('.bt-player-wrap')) return false;
            if (el.children.length > 3) return false;
            const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
            return /подход/i.test(t) && /—|–/.test(t);
        });
        allLines.forEach((el) => {
            if (el.dataset.btPlayerAttached !== '1') {
                console.warn(LOG_PREFIX, 'не распознано:', (el.textContent || '').slice(0, 120));
            }
        });
    }

    window.btAttachExerciseHolograms = attachHologramsToContainer;
    window.btParseExerciseLine = parseExerciseLine;
    window.btBuildPoseFromText = buildPoseFromText;

    let autoTimer = null;
    function scheduleAutoAttach() {
        if (autoTimer) clearTimeout(autoTimer);
        autoTimer = setTimeout(() => {
            // Определяем пол по тексту профиля (если есть)
            const bodyText = (document.body.textContent || '').toLowerCase();
            const sex = /женск|галя|галина|девушк/i.test(bodyText) ? 'f' : 'm';
            attachHologramsToContainer(document.body, sex);
        }, 400);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', scheduleAutoAttach);
    } else {
        scheduleAutoAttach();
    }

    const observer = new MutationObserver((muts) => {
        // Игнорируем мутации внутри плеера
        for (const m of muts) {
            if (m.target && m.target.closest && m.target.closest('.bt-player-wrap')) return;
        }
        scheduleAutoAttach();
    });
    if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
    } else {
        document.addEventListener('DOMContentLoaded', () => {
            observer.observe(document.body, { childList: true, subtree: true });
        });
    }
})();
