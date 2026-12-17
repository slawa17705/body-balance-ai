// ==================== BT PLAYER V2.1: ИНТЕРПРЕТАТОР УПРАЖНЕНИЙ ИИ ====================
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
    // Поддерживает: "3 подхода по 10-12 повторений", "3х12", "3 x 12",
    // "Отдых: 60-90 секунд", "(отдых 60 сек)", "| Инвентарь: ...", "| Группа: ..."
    function parseExerciseLine(text) {
        const t = String(text || '').replace(/\s+/g, ' ').trim();
        if (!t) return null;

        // Номер
        const numMatch = t.match(/^(\d+)[\.\)]\s*/);
        const num = numMatch ? +numMatch[1] : null;
        let rest = t.replace(/^(\d+)[\.\)]\s*/, '');

        // Название до разделителя — или до "подход/х"
        let title = rest;
        let afterTitle = '';
        const dashMatch = rest.match(/^(.+?)\s*[—–-]\s*(.+)$/);
        if (dashMatch) {
            title = dashMatch[1].trim();
            afterTitle = dashMatch[2];
        } else {
            // без тире: ищем "3 подхода" или "3х12"
            const m = rest.match(/^(.+?)\s+(?=\d+\s*(?:подход|х|x|×))/i);
            if (m) { title = m[1].trim(); afterTitle = rest.slice(m[0].length); }
        }
        if (!title || title.length < 2) return null;

        // Подходы и повторения: "3 подхода по 10-12 повторений" или "3х12" или "3 x 12"
        let sets = 1, repsMin = 10, repsMax = 10;
        let m = afterTitle.match(/(\d+)\s*подход\w*\s*по\s*(\d+)(?:\s*[-–]\s*(\d+))?/i);
        if (m) {
            sets = +m[1]; repsMin = +m[2]; repsMax = m[3] ? +m[3] : repsMin;
        } else {
            m = afterTitle.match(/(\d+)\s*[хx×]\s*(\d+)(?:\s*[-–]\s*(\d+))?/i);
            if (m) { sets = +m[1]; repsMin = +m[2]; repsMax = m[3] ? +m[3] : repsMin; }
        }

        // Отдых
        let restMin = 60, restMax = 60;
        m = afterTitle.match(/отдых[^\d]*(\d+)(?:\s*[-–]\s*(\d+))?\s*сек/i);
        if (m) { restMin = +m[1]; restMax = m[2] ? +m[2] : restMin; }

        // Инвентарь
        let propRaw = '';
        m = afterTitle.match(/инвентар\w*\s*:\s*([^|]+)/i);
        if (m) propRaw = m[1].trim();

        // Группа мышц
        let muscleRaw = '';
        m = afterTitle.match(/группа\s*:\s*([^|]+)/i);
        if (m) muscleRaw = m[1].trim();

        // Удержание (сек) вместо повторений
        const isHold = /сек|удержан/i.test(afterTitle.split('|')[0] || '');
        const workSec = isHold ? repsMax : Math.max(15, repsMax * 3);
        const restSec = Math.round((restMin + restMax) / 2);

        return {
            num, title, sets, repsMin, repsMax,
            workSec: Math.min(300, workSec),
            restSec: Math.max(15, Math.min(180, restSec)),
            propRaw, muscleRaw,
        };
    }

    // Техника — из следующего элемента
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

    // ==================== ЧАСТЬ 3: СЛОВАРЬ БИОМЕХАНИКИ ====================
    // Шаблоны (паттерны движения) — не упражнения.
    // Каждый шаблон: база + локальные углы a/b.
    // Углы ЛОКАЛЬНЫЕ: сустав относительно родителя.
    //   0° = вдоль родителя "вперёд" (для руки — вниз от плеча, для ноги — вниз от таза)
    //   Положительный угол = отклонение в сторону "сгибания".
    // Это избавляет от путаницы глобальных углов.

    // Длины сегментов
    const BONE = {
        torso: 52, neck: 12, head: 11,
        upperArm: 30, foreArm: 28,
        thigh: 44, shin: 42,
        foot: 12,
    };

    // Базовые позы: pelvis (точка таза), torsoAngle (наклон корпуса от вертикали),
    // и локальные углы суставов. 0 = прямо вдоль родителя.
    // Для руки: 0 = вниз вдоль тела, + = вперёд/сгибание.
    // Для ноги: 0 = вниз, + = вперёд/сгибание.
    const TEMPLATES = {
        standing: {
            pelvis: { x: 160, y: 118 },
            torso: 0,
            a: { shL: 5, elL: 5, shR: 5, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: null,
        },
        // Отжимание от стены: стоя лицом к стене, руки вперёд, локти сгибаются
        wall_pushup: {
            pelvis: { x: 150, y: 118 },
            torso: -4,
            a: { shL: 85, elL: 5, shR: 85, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: { shL: 85, elL: 70, shR: 85, elR: 70, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
        },
        // Присед: таз назад-вниз, колени сгибаются, корпус наклоняется
        squat: {
            pelvis: { x: 160, y: 118 },
            torso: 0,
            a: { shL: 85, elL: 5, shR: 85, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: { shL: 85, elL: 5, shR: 85, elR: 5, hipL: 55, knL: 75, hipR: 55, knR: 75, anL: 0, anR: 0 },
            pelvisDrop: 34, // таз опускается на 34 px в фазе b
        },
        // Присед с опорой на стул — то же, но таз не опускается ниже сиденья
        chair_squat: {
            pelvis: { x: 160, y: 118 },
            torso: 0,
            a: { shL: 85, elL: 5, shR: 85, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: { shL: 85, elL: 5, shR: 85, elR: 5, hipL: 50, knL: 70, hipR: 50, knR: 70, anL: 0, anR: 0 },
            pelvisDrop: 28,
        },
        // Выпад
        lunge: {
            pelvis: { x: 160, y: 118 },
            torso: 0,
            a: { shL: 5, elL: 5, shR: 5, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: { shL: 5, elL: 5, shR: 5, elR: 5, hipL: 55, knL: 70, hipR: -25, knR: 5, anL: 0, anR: 0 },
            pelvisDrop: 26,
        },
        // Ягодичный мостик: лёжа на спине, таз поднимается
        glute_bridge: {
            pelvis: { x: 160, y: 168 },
            torso: 0, // корпус горизонтально (специальная обработка для lying)
            lying: true,
            a: { shL: 5, elL: 5, shR: 5, elR: 5, hipL: 0, knL: 75, hipR: 0, knR: 75, anL: 0, anR: 0 },
            b: { shL: 5, elL: 5, shR: 5, elR: 5, hipL: 55, knL: 85, hipR: 55, knR: 85, anL: 0, anR: 0 },
            pelvisLift: 22, // таз поднимается на 22 px в фазе b
        },
        // Планка на предплечьях
        plank_forearm: {
            pelvis: { x: 160, y: 160 },
            torso: 0,
            lying: true,
            a: { shL: 85, elL: 90, shR: 85, elR: 90, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: null,
        },
        // Планка на коленях (укороченная)
        plank_knee: {
            pelvis: { x: 160, y: 160 },
            torso: 0,
            lying: true,
            a: { shL: 85, elL: 90, shR: 85, elR: 90, hipL: 0, knL: 90, hipR: 0, knR: 90, anL: 0, anR: 0 },
            b: null,
        },
        // Планка на прямых руках
        plank_high: {
            pelvis: { x: 160, y: 158 },
            torso: 0,
            lying: true,
            a: { shL: 85, elL: 5, shR: 85, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: { shL: 85, elL: 70, shR: 85, elR: 70, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
        },
        // Отжимание от пола — как plank_high, но локти сгибаются глубже
        pushup: {
            pelvis: { x: 160, y: 158 },
            torso: 0,
            lying: true,
            a: { shL: 85, elL: 5, shR: 85, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: { shL: 85, elL: 85, shR: 85, elR: 85, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            pelvisDrop: 8,
        },
        // Обратные отжимания от стула: сидя на краю, таз вниз
        chair_dips: {
            pelvis: { x: 160, y: 150 },
            torso: -6,
            seated: true,
            a: { shL: 40, elL: 5, shR: 40, elR: 5, hipL: 80, knL: 80, hipR: 80, knR: 80, anL: 0, anR: 0 },
            b: { shL: 40, elL: 75, shR: 40, elR: 75, hipL: 80, knL: 80, hipR: 80, knR: 80, anL: 0, anR: 0 },
            pelvisDrop: 18,
        },
        // Птица-собака: на четвереньках, противоположные рука/нога
        bird_dog: {
            pelvis: { x: 160, y: 140 },
            torso: 0,
            quadruped: true,
            a: { shL: 90, elL: 5, shR: 90, elR: 5, hipL: 90, knL: 90, hipR: 90, knR: 90, anL: 0, anR: 0 },
            b: { shL: 170, elL: 5, shR: 90, elR: 5, hipL: 90, knL: 90, hipR: 170, knR: 5, anL: 0, anR: 0 },
        },
        // Скручивание лёжа
        crunch: {
            pelvis: { x: 160, y: 168 },
            torso: 0,
            lying: true,
            a: { shL: 80, elL: 60, shR: 80, elR: 60, hipL: 0, knL: 75, hipR: 0, knR: 75, anL: 0, anR: 0 },
            b: { shL: 80, elL: 60, shR: 80, elR: 60, hipL: 0, knL: 75, hipR: 0, knR: 75, anL: 0, anR: 0 },
            torsoCrunch: 35, // корпус поднимается на 35° в фазе b
        },
        // Подъём на носки
        calf_raise: {
            pelvis: { x: 160, y: 118 },
            torso: 0,
            a: { shL: 5, elL: 5, shR: 5, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: { shL: 5, elL: 5, shR: 5, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: -25, anR: -25 },
            pelvisLift: 8,
        },
        // Бицепс (сгибание рук)
        curl: {
            pelvis: { x: 160, y: 118 },
            torso: 0,
            a: { shL: 5, elL: 5, shR: 5, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: { shL: 5, elL: 130, shR: 5, elR: 130, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
        },
        // Разгибание на трицепс (французский жим сидя/лёжа)
        extension: {
            pelvis: { x: 160, y: 118 },
            torso: 0,
            a: { shL: 170, elL: 70, shR: 170, elR: 70, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: { shL: 170, elL: 5, shR: 170, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
        },
        // Разводка (fly)
        fly: {
            pelvis: { x: 160, y: 118 },
            torso: 0,
            a: { shL: 85, elL: 5, shR: 85, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: { shL: 85, elL: 5, shR: 85, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            armSwing: true, // руки расходятся в стороны (специальная обработка)
        },
        // Махи / подъём рук
        raise: {
            pelvis: { x: 160, y: 118 },
            torso: 0,
            a: { shL: 5, elL: 5, shR: 5, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: { shL: 90, elL: 5, shR: 90, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
        },
        // Жим (от плеча вверх)
        press: {
            pelvis: { x: 160, y: 118 },
            torso: 0,
            a: { shL: 170, elL: 70, shR: 170, elR: 70, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: { shL: 170, elL: 5, shR: 170, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
        },
        // Тяга в наклоне
        row: {
            pelvis: { x: 160, y: 118 },
            torso: 0,
            a: { shL: 85, elL: 5, shR: 85, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: { shL: 85, elL: 100, shR: 85, elR: 100, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            torsoHinge: 35, // корпус наклоняется вперёд
        },
        // Шраги
        shrug: {
            pelvis: { x: 160, y: 118 },
            torso: 0,
            a: { shL: 5, elL: 5, shR: 5, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: { shL: 5, elL: 5, shR: 5, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            shoulderShrug: 12,
        },
        // «Доброе утро» / наклон вперёд
        good_morning: {
            pelvis: { x: 160, y: 118 },
            torso: 0,
            a: { shL: 5, elL: 5, shR: 5, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: { shL: 5, elL: 5, shR: 5, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            torsoHinge: 55,
        },
        // Гиперэкстензия
        hyperextension: {
            pelvis: { x: 160, y: 168 },
            torso: 0,
            lying: true,
            a: { shL: 80, elL: 60, shR: 80, elR: 60, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: { shL: 80, elL: 60, shR: 80, elR: 60, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            torsoCrunch: 30,
        },
        // Подтягивание
        pullup: {
            pelvis: { x: 160, y: 110 },
            torso: 0,
            hanging: true,
            a: { shL: 170, elL: 5, shR: 170, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: { shL: 170, elL: 100, shR: 170, elR: 100, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
        },
        // Пуловер
        pullover: {
            pelvis: { x: 160, y: 168 },
            torso: 0,
            lying: true,
            a: { shL: 170, elL: 5, shR: 170, elR: 5, hipL: 0, knL: 60, hipR: 0, knR: 60, anL: 0, anR: 0 },
            b: { shL: 170, elL: 5, shR: 170, elR: 5, hipL: 0, knL: 60, hipR: 0, knR: 60, anL: 0, anR: 0 },
            armSwing: true,
        },
        // Вакуум
        vacuum: {
            pelvis: { x: 160, y: 118 },
            torso: 0,
            a: { shL: 5, elL: 5, shR: 5, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: { shL: 5, elL: 5, shR: 5, elR: 5, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            vacuum: true,
        },
        // Боковая планка
        side_plank: {
            pelvis: { x: 160, y: 160 },
            torso: 0,
            lying: true,
            a: { shL: 85, elL: 90, shR: 85, elR: 90, hipL: 0, knL: 0, hipR: 0, knR: 0, anL: 0, anR: 0 },
            b: null,
        },
        // Отдых
        rest: {
            pelvis: { x: 160, y: 168 },
            torso: 0,
            lying: true,
            a: { shL: 80, elL: 60, shR: 80, elR: 60, hipL: 0, knL: 60, hipR: 0, knR: 60, anL: 0, anR: 0 },
            b: null,
        },
    };

    // Правила выбора шаблона по названию (порядок важен — сначала специфичные)
    const TEMPLATE_RULES = [
        { re: /обратн\w*\s+отжиман|отжиман\w*\s+от\s+ступ|отжиман\w*\s+от\s+диван/i, id: 'chair_dips' },
        { re: /птиц\w*[- ]собак|bird.?dog/i, id: 'bird_dog' },
        { re: /ягодичн\w*\s+мост|мостик\s+лёжа|glute.?bridge/i, id: 'glute_bridge' },
        { re: /подъ[её]м\w*\s+на\s+нос|икронож|calf.?raise/i, id: 'calf_raise' },
        { re: /планк\w*.*колен|планк\w*\s+укороч|plank.?knee/i, id: 'plank_knee' },
        { re: /планк\w*.*предплеч|планк\w*\s+статич|plank.?forearm/i, id: 'plank_forearm' },
        { re: /боков\w*\s+планк|side.?plank/i, id: 'side_plank' },
        { re: /отжиман\w*\s+от\s+стен|wall.?pushup/i, id: 'wall_pushup' },
        { re: /отжиман/i, id: 'pushup' },
        { re: /присед\w*.*опор|присед\w*.*стул|chair.?squat/i, id: 'chair_squat' },
        { re: /присед|squat/i, id: 'squat' },
        { re: /выпад|lunge|зашагиван/i, id: 'lunge' },
        { re: /скручиван|crunch|велосипед|ножниц/i, id: 'crunch' },
        { re: /бицепс|сгибан\w*\s+рук|молотк|curl/i, id: 'curl' },
        { re: /разгибан\w*\s+рук|французск|трицепс.*разгиб|extension/i, id: 'extension' },
        { re: /разводк|fly|бабочк/i, id: 'fly' },
        { re: /махи|подъ[её]м\w*\s+рук|разведен\w*\s+в\s+сторон|raise/i, id: 'raise' },
        { re: /жим|press|делт/i, id: 'press' },
        { re: /тяг|row|румынск|станов/i, id: 'row' },
        { re: /шраг|shrug/i, id: 'shrug' },
        { re: /доброе\s+утро|наклон\w*\s+вперёд|good.?morning/i, id: 'good_morning' },
        { re: /гиперэкстенз|hyperextension/i, id: 'hyperextension' },
        { re: /подтягиван|pull.?up/i, id: 'pullup' },
        { re: /пуловер|pullover/i, id: 'pullover' },
        { re: /вакуум|vacuum/i, id: 'vacuum' },
        { re: /отдых|восстановлен|дыхани/i, id: 'rest' },
    ];

    // Инвентарь
    const PROP_RULES = [
        { re: /стен/i, id: 'wall' },
        { re: /стул|диван|табурет|скамь/i, id: 'chair' },
        { re: /коврик|мат/i, id: 'mat' },
        { re: /гантел/i, id: 'dumbbell' },
        { re: /штанга|гриф|блин/i, id: 'barbell' },
        { re: /турник|перекладин/i, id: 'pullup_bar' },
        { re: /брус/i, id: 'dip_bars' },
        { re: /блок|трос/i, id: 'cable' },
        { re: /резинк|эспандер/i, id: 'band' },
    ];

    // Мышцы
    const MUSCLE_RULES = [
        { re: /груд/i, id: 'chest' },
        { re: /трицепс/i, id: 'triceps' },
        { re: /бицепс(?!\s+бедра)/i, id: 'biceps' },
        { re: /бицепс\s+бедра|задн\w*\s+бедр/i, id: 'hamstrings' },
        { re: /передн\w*\s+дельт/i, id: 'front_delts' },
        { re: /дельт|плеч/i, id: 'shoulders' },
        { re: /широчайш|спин/i, id: 'back' },
        { re: /пресс|живот|кор/i, id: 'core' },
        { re: /ягодиц/i, id: 'glutes' },
        { re: /квадрицепс|передн\w*\s+бедр/i, id: 'quads' },
        { re: /икронож|голен/i, id: 'calves' },
        { re: /стабилизатор/i, id: 'core' },
    ];

    // Модификаторы из техники
    const MOD_RULES = [
        { re: /встаньте\s+лицом\s+к\s+стен|лицом\s+к\s+стене/i, mod: 'facing_wall' },
        { re: /ладони\s+на\s+стен|руки\s+на\s+стен/i, mod: 'arms_on_wall' },
        { re: /вытяните\s+правую\s+руку\s+вперёд/i, mod: 'right_arm_forward' },
        { re: /вытяните\s+левую\s+ногу\s+назад/i, mod: 'left_leg_back' },
        { re: /коснитесь\s+ягодицами\s+сидень|таз\s+назад/i, mod: 'hips_back' },
        { re: /поднимите\s+таз/i, mod: 'hips_up' },
        { re: /согните\s+локти|сгибайте\s+локти/i, mod: 'elbows_flex' },
        { re: /выпрямите\s+руки|разогните\s+локти/i, mod: 'elbows_extend' },
        { re: /согните\s+ноги\s+в\s+коленях/i, mod: 'knees_flex' },
        { re: /поднимитесь\s+на\s+носки/i, mod: 'ankles_plantarflex' },
        { re: /скручива\w*\s+корпус|оторвите\s+лопатки/i, mod: 'torso_crunch' },
    ];

    function detectTemplate(title, technique) {
        const all = (title + ' ' + technique).toLowerCase();
        for (const r of TEMPLATE_RULES) {
            if (r.re.test(title.toLowerCase())) return r.id;
        }
        for (const r of TEMPLATE_RULES) {
            if (r.re.test(all)) return r.id;
        }
        return 'standing';
    }

    function detectProp(propRaw, all) {
        const src = propRaw || all;
        for (const p of PROP_RULES) if (p.re.test(src)) return p.id;
        return 'none';
    }

    function detectMuscles(muscleRaw, all) {
        const src = muscleRaw || all;
        const out = [];
        for (const m of MUSCLE_RULES) {
            if (m.re.test(src) && !out.includes(m.id)) out.push(m.id);
        }
        if (!out.length) out.push('core');
        return out;
    }

    function detectMods(technique) {
        const out = [];
        for (const r of MOD_RULES) if (r.re.test(technique)) out.push(r.mod);
        return out;
    }

    // ==================== ЧАСТЬ 4: ПОЗА ИЗ ТЕКСТА ====================
    function buildPose(title, technique, propRaw, muscleRaw) {
        const all = title + ' ' + technique + ' ' + propRaw + ' ' + muscleRaw;
        const templateId = detectTemplate(title, technique);
        const template = TEMPLATES[templateId] || TEMPLATES.standing;
        const prop = detectProp(propRaw, all);
        const muscles = detectMuscles(muscleRaw, all);
        const mods = detectMods(technique);

        // Копия шаблона с модификаторами
        const pose = {
            templateId,
            pelvis: { ...template.pelvis },
            torso: template.torso || 0,
            lying: !!template.lying,
            seated: !!template.seated,
            quadruped: !!template.quadruped,
            hanging: !!template.hanging,
            a: { ...template.a },
            b: template.b ? { ...template.b } : { ...template.a },
            pelvisDrop: template.pelvisDrop || 0,
            pelvisLift: template.pelvisLift || 0,
            torsoCrunch: template.torsoCrunch || 0,
            torsoHinge: template.torsoHinge || 0,
            shoulderShrug: template.shoulderShrug || 0,
            armSwing: !!template.armSwing,
            vacuum: !!template.vacuum,
            prop,
            muscles,
            mods,
            technique,
            title,
        };

        // Применяем модификаторы к b-фазе
        for (const mod of mods) {
            if (mod === 'elbows_flex') { pose.b.elL = 70; pose.b.elR = 70; }
            if (mod === 'elbows_extend') { pose.b.elL = 5; pose.b.elR = 5; }
            if (mod === 'knees_flex') { pose.b.knL = 80; pose.b.knR = 80; }
            if (mod === 'ankles_plantarflex') { pose.b.anL = -25; pose.b.anR = -25; pose.pelvisLift = Math.max(pose.pelvisLift, 8); }
            if (mod === 'hips_up') { pose.b.hipL = 55; pose.b.hipR = 55; pose.pelvisLift = Math.max(pose.pelvisLift, 22); }
            if (mod === 'torso_crunch') { pose.torsoCrunch = Math.max(pose.torsoCrunch, 35); }
            if (mod === 'right_arm_forward') { pose.b.shL = 170; pose.b.elL = 5; }
            if (mod === 'left_leg_back') { pose.b.hipR = 170; pose.b.knR = 5; }
            if (mod === 'arms_on_wall') { pose.b.shL = 85; pose.b.shR = 85; }
            if (mod === 'facing_wall') { pose.prop = pose.prop === 'none' ? 'wall' : pose.prop; }
        }

        return pose;
    }

    // ==================== ЧАСТЬ 5: FK — ЛОКАЛЬНЫЕ УГЛЫ ====================
    // Локальный угол: 0 = вдоль родителя "вниз" (для руки/ноги), + = сгибание вперёд.
    // Торс: угол от вертикали (0 = вверх, + = наклон вперёд).
    // В SVG Y вниз, поэтому "вверх" = -Y, "вниз" = +Y.

    function deg(d) { return d * Math.PI / 180; }
    function vAdd(a, b) { return { x: a.x + b.x, y: a.y + b.y }; }
    function vFromAngle(degAngle, len) {
        // degAngle: 0 = вправо (+X), 90 = вниз (+Y)
        const r = deg(degAngle);
        return { x: Math.cos(r) * len, y: Math.sin(r) * len };
    }

    // Переводим локальные углы в глобальные для FK.
    // Торс: глобальный угол = -90 + torso (вверх при 0).
    // Рука: глобальный угол плеча = torsoGlobal + 90 + shLocal (вниз при 0, вперёд при +).
    // Локоть: глобальный = плечоGlobal + elLocal (сгибание вперёд).
    // Нога: глобальный угол бедра = 90 + hipLocal (вниз при 0, вперёд при +).
    // Колено: глобальный = бедроGlobal - knLocal (колено сгибается назад, если бедро вперёд).
    // Стопа: глобальный = коленоGlobal + 90 + anLocal.

    function solveFK(pose, factor, sex) {
        const s = sex === 'f' ? { sh: 0.85, hip: 1.1, thigh: 1.12 } : { sh: 1.0, hip: 0.9, thigh: 1.0 };
        const A = pose.a, B = pose.b;
        const L = (k) => (A[k] || 0) + ((B[k] || 0) - (A[k] || 0)) * factor;

        // Таз
        let pelvisY = pose.pelvis.y;
        if (pose.pelvisDrop) pelvisY += pose.pelvisDrop * factor;
        if (pose.pelvisLift) pelvisY -= pose.pelvisLift * factor;
        const pelvis = { x: pose.pelvis.x, y: pelvisY };

        // Торс: наклон
        let torsoLocal = pose.torso + (pose.torsoHinge || 0) * factor + (pose.torsoCrunch || 0) * factor;
        if (pose.lying) {
            // Лёжа: корпус горизонтально. torso = 90 (вправо).
            // При crunch корпус поднимается: 90 - torsoCrunch*factor.
            // При bridge корпус остаётся горизонтально (torsoCrunch=0).
            torsoLocal = 90 - (pose.torsoCrunch || 0) * factor;
        }
        // Глобальный угол торса: 0 = вверх (-Y). В SVG: -90 + local.
        const torsoGlobal = pose.lying ? torsoLocal : (-90 + torsoLocal);

        const sh = vAdd(pelvis, vFromAngle(torsoGlobal, BONE.torso));
        const neck = vAdd(sh, vFromAngle(torsoGlobal, BONE.neck));
        const head = vAdd(neck, vFromAngle(torsoGlobal, BONE.head * 1.15));

      
        // Руки: плечо (sh) → локоть (elbow) → запястье (wrist)
        const shGlobalL = torsoGlobal + 90 + L('shL');
        const elGlobalL = shGlobalL + L('elL');
        const elbowL = vAdd(sh, vFromAngle(shGlobalL, BONE.upperArm * s.sh));
        const wristL = vAdd(elbowL, vFromAngle(elGlobalL, BONE.foreArm * s.sh));
        const shGlobalR = torsoGlobal + 90 + L('shR');
        const elGlobalR = shGlobalR + L('elR');
        const elbowR = vAdd(sh, vFromAngle(shGlobalR, BONE.upperArm * s.sh));
        const wristR = vAdd(elbowR, vFromAngle(elGlobalR, BONE.foreArm * s.sh));


        // Ноги: таз → колено → щиколотка
        const hipGlobalL = 90 + L('hipL');
        const knGlobalL = hipGlobalL - L('knL');
        const kneeL = vAdd(pelvis, vFromAngle(hipGlobalL, BONE.thigh * s.thigh));
        const ankleL = vAdd(kneeL, vFromAngle(knGlobalL, BONE.shin * s.thigh));
        const hipGlobalR = 90 + L('hipR');
        const knGlobalR = hipGlobalR - L('knR');
        const kneeR = vAdd(pelvis, vFromAngle(hipGlobalR, BONE.thigh * s.thigh));
        const ankleR = vAdd(kneeR, vFromAngle(knGlobalR, BONE.shin * s.thigh));

        // Стопы: от щиколотки вперёд
        const footGlobalL = knGlobalL + 90 + L('anL');
        const footL = vAdd(ankleL, vFromAngle(footGlobalL, BONE.foot));
        const footGlobalR = knGlobalR + 90 + L('anR');
        const footR = vAdd(ankleR, vFromAngle(footGlobalR, BONE.foot));

        return {
            pelvis, sh, neck, head,
            shoulderL, elbowL, shoulderR, elbowR,
            kneeL, ankleL, footL,
            kneeR, ankleR, footR,
        };
    }

    // ==================== ЧАСТЬ 6: SVG-ШЕЛЛ + ПУЛ ЭЛЕМЕНТОВ ====================
    const NS = 'http://www.w3.org/2000/svg';
    function svgEl(tag, attrs) {
        const el = document.createElementNS(NS, tag);
        if (attrs) for (const k in attrs) el.setAttribute(k, attrs[k]);
        return el;
    }

    const CAPSULE_IDS = ['torso', 'neck', 'upperArmL', 'foreArmL', 'upperArmR', 'foreArmR', 'thighL', 'shinL', 'thighR', 'shinR'];

    function buildSvgShell() {
        const svg = svgEl('svg', { viewBox: '0 0 320 220', xmlns: NS });
        const defs = svgEl('defs');
        const glow = svgEl('filter', { id: 'bt-glow', x: '-40%', y: '-40%', width: '180%', height: '180%' });
        glow.appendChild(svgEl('feGaussianBlur', { stdDeviation: '6' }));
        defs.appendChild(glow);
        svg.appendChild(defs);

        // Пол
        const floor = svgEl('line', { x1: '20', y1: '196', x2: '300', y2: '196', stroke: '#38bdf8', 'stroke-opacity': '0.35', 'stroke-width': '2', 'stroke-dasharray': '6 4' });
        svg.appendChild(floor);

        // Тень
        const shadow = svgEl('ellipse', { cx: '160', cy: '197', rx: '60', ry: '4', fill: 'rgba(0,0,0,0.45)' });
        svg.appendChild(shadow);

        // Пропсы — пул: стена, стул, коврик, гантели, штанга (скрыты по умолчанию)
        const propGroup = svgEl('g', { id: 'bt-props' });
        const props = {
            wall: svgEl('g', { display: 'none' }),
            chair: svgEl('g', { display: 'none' }),
            mat: svgEl('g', { display: 'none' }),
            dumbbell: svgEl('g', { display: 'none' }),
            barbell: svgEl('g', { display: 'none' }),
        };
        // Стена: 2 линии
        props.wall.appendChild(svgEl('line', { x1: '290', y1: '20', x2: '290', y2: '196', stroke: '#38bdf8', 'stroke-width': '12', 'stroke-opacity': '0.28' }));
        props.wall.appendChild(svgEl('line', { x1: '290', y1: '20', x2: '290', y2: '196', stroke: '#38bdf8', 'stroke-width': '4', 'stroke-linecap': 'round' }));
        // Стул: сиденье + 2 ножки + спинка
        const chair = props.chair;
        chair.appendChild(svgEl('rect', { x: '214', y: '170', width: '54', height: '7', rx: '2', fill: 'rgba(15,23,42,0.9)', stroke: '#38bdf8', 'stroke-width': '1.6' }));
        chair.appendChild(svgEl('line', { x1: '220', y1: '177', x2: '220', y2: '196', stroke: '#38bdf8', 'stroke-width': '2' }));
        chair.appendChild(svgEl('line', { x1: '262', y1: '177', x2: '262', y2: '196', stroke: '#38bdf8', 'stroke-width': '2' }));
        chair.appendChild(svgEl('line', { x1: '264', y1: '120', x2: '264', y2: '170', stroke: '#38bdf8', 'stroke-width': '2' }));
        // Коврик
        props.mat.appendChild(svgEl('rect', { x: '70', y: '196', width: '180', height: '6', rx: '3', fill: 'rgba(14,165,233,0.28)', stroke: '#38bdf8', 'stroke-width': '1' }));
        // Гантель
        props.dumbbell.appendChild(svgEl('rect', { x: '-10', y: '-4', width: '20', height: '8', rx: '3', fill: '#0f172a', stroke: '#38bdf8', 'stroke-width': '1.6' }));
        props.dumbbell.appendChild(svgEl('rect', { x: '-12', y: '-8', width: '5', height: '16', rx: '2', fill: '#1e293b', stroke: '#38bdf8', 'stroke-width': '1.6' }));
        props.dumbbell.appendChild(svgEl('rect', { x: '7', y: '-8', width: '5', height: '16', rx: '2', fill: '#1e293b', stroke: '#38bdf8', 'stroke-width': '1.6' }));
        // Штанга
        props.barbell.appendChild(svgEl('line', { x1: '-26', y1: '0', x2: '26', y2: '0', stroke: '#e2e8f0', 'stroke-width': '3', 'stroke-linecap': 'round' }));
        Object.values(props).forEach((g) => propGroup.appendChild(g));
        svg.appendChild(propGroup);

        // Тело
        const body = svgEl('g', { fill: 'rgba(14,165,233,0.28)', stroke: '#38bdf8', 'stroke-width': '1.9', 'stroke-linejoin': 'round' });
        const parts = {};
        CAPSULE_IDS.forEach((id) => {
            const g = svgEl('g');
            const line = svgEl('line', { 'stroke-linecap': 'round', stroke: '#38bdf8' });
            const c1 = svgEl('circle', { fill: '#38bdf8' });
            const c2 = svgEl('circle', { fill: '#38bdf8' });
            g.appendChild(line); g.appendChild(c1); g.appendChild(c2);
            body.appendChild(g);
            parts[id] = { line, c1, c2 };
        });
        // Голова
        const head = svgEl('ellipse', { rx: '9.5', ry: '11.5', fill: 'rgba(14,165,233,0.28)', stroke: '#38bdf8', 'stroke-width': '1.9' });
        body.appendChild(head);
        parts.head = head;
        // Хвостик
        const ponytail = svgEl('path', { fill: 'rgba(14,165,233,0.28)', stroke: '#38bdf8', 'stroke-width': '2.2', 'stroke-linecap': 'round' });
        body.appendChild(ponytail);
        parts.ponytail = ponytail;

        // Свечение мышц — пул из 12 эллипсов (по 2 на каждую возможную мышцу)
        const glowGroup = svgEl('g', { id: 'bt-muscle-glow' });
        const glowSlots = [];
        for (let i = 0; i < 12; i++) {
            const e1 = svgEl('ellipse', { fill: 'rgba(255,30,56,0.4)', filter: 'url(#bt-glow)', display: 'none' });
            const e2 = svgEl('ellipse', { fill: 'rgba(255,120,130,0.85)', display: 'none' });
            glowGroup.appendChild(e1); glowGroup.appendChild(e2);
            glowSlots.push({ e1, e2 });
        }
        body.appendChild(glowGroup);
        svg.appendChild(body);

        return { svg, parts, props, glowSlots, shadow };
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

    function updateProps(refs, pose, J, neon) {
        // Сначала скрыть все
        for (const k in refs.props) refs.props[k].setAttribute('display', 'none');
        const p = pose.prop;
        if (p && refs.props[p]) {
            refs.props[p].setAttribute('display', 'inline');
            // Позиционирование
            if (p === 'dumbbell' || p === 'barbell') {
                const w = J.wristR;
                refs.props[p].setAttribute('transform', `translate(${w.x.toFixed(1)},${w.y.toFixed(1)})`);
            }

        }
    }

    // Центры мышц (с учётом поворота и обеих сторон)
    function muscleCenters(J) {
        return {
            chest: [
                { x: (J.sh.x + J.pelvis.x) / 2, y: (J.sh.y + J.pelvis.y) / 2, rx: 14, ry: 11 },
            ],
            back: [
                { x: (J.sh.x + J.pelvis.x) / 2, y: (J.sh.y + J.pelvis.y) / 2, rx: 15, ry: 12 },
            ],
            core: [
                { x: (J.sh.x + J.pelvis.x) / 2, y: (J.sh.y + J.pelvis.y) / 2 + 8, rx: 13, ry: 14 },
            ],
            shoulders: [
                { x: J.sh.x, y: J.sh.y, rx: 12, ry: 12 },
            ],
            front_delts: [
                { x: J.sh.x, y: J.sh.y, rx: 9, ry: 9 },
            ],
            triceps: [
            triceps: [
                { x: (J.sh.x + J.elbowL.x) / 2, y: (J.sh.y + J.elbowL.y) / 2, rx: 7, ry: 9 },
                { x: (J.sh.x + J.elbowR.x) / 2, y: (J.sh.y + J.elbowR.y) / 2, rx: 7, ry: 9 },
            ],
            biceps: [
                { x: (J.sh.x + J.elbowL.x) / 2, y: (J.sh.y + J.elbowL.y) / 2, rx: 7, ry: 9 },
                { x: (J.sh.x + J.elbowR.x) / 2, y: (J.sh.y + J.elbowR.y) / 2, rx: 7, ry: 9 },
            ],

            glutes: [
                { x: J.pelvis.x, y: J.pelvis.y, rx: 13, ry: 11 },
            ],
            quads: [
                { x: (J.pelvis.x + J.kneeL.x) / 2, y: (J.pelvis.y + J.kneeL.y) / 2, rx: 10, ry: 16 },
                { x: (J.pelvis.x + J.kneeR.x) / 2, y: (J.pelvis.y + J.kneeR.y) / 2, rx: 10, ry: 16 },
            ],
            hamstrings: [
                { x: (J.pelvis.x + J.kneeL.x) / 2, y: (J.pelvis.y + J.kneeL.y) / 2, rx: 10, ry: 16 },
                { x: (J.pelvis.x + J.kneeR.x) / 2, y: (J.pelvis.y + J.kneeR.y) / 2, rx: 10, ry: 16 },
            ],
            calves: [
                { x: (J.kneeL.x + J.ankleL.x) / 2, y: (J.kneeL.y + J.ankleL.y) / 2, rx: 7, ry: 10 },
                { x: (J.kneeR.x + J.ankleR.x) / 2, y: (J.kneeR.y + J.ankleR.y) / 2, rx: 7, ry: 10 },
            ],
        };
    }

    function updateRig(refs, pose, factor, sex, isGold, effort) {
        const J = solveFK(pose, factor, sex);
        const neon = isGold ? '#fbbf24' : '#38bdf8';
        const fill = isGold ? 'rgba(245,158,11,0.28)' : 'rgba(14,165,233,0.28)';

        updateProps(refs, pose, J, neon);

        // Тень
        const xs = [J.ankleL.x, J.ankleR.x, J.pelvis.x, J.sh.x, J.head.x];
        const minX = Math.min(...xs) - 10, maxX = Math.max(...xs) + 10;
        refs.shadow.setAttribute('cx', ((minX + maxX) / 2).toFixed(1));
        refs.shadow.setAttribute('rx', Math.max(30, (maxX - minX) / 2).toFixed(1));

        // Капсулы
        const f = sex === 'f';
        setCapsule(refs.parts.torso, J.pelvis, J.sh, f ? 10.5 : 13.5, f ? 8.5 : 10.5, neon);
        setCapsule(refs.parts.neck, J.sh, J.neck, 4.0, 4.0, neon);
        setCapsule(refs.parts.upperArmL, J.sh, J.elbowL, f ? 6.0 : 7.2, f ? 4.4 : 5.2, neon);
        setCapsule(refs.parts.foreArmL, J.elbowL, J.wristL, f ? 4.0 : 4.6, f ? 2.8 : 3.4, neon);
        setCapsule(refs.parts.upperArmR, J.sh, J.elbowR, f ? 6.0 : 7.2, f ? 4.4 : 5.2, neon);
        setCapsule(refs.parts.foreArmR, J.elbowR, J.wristR, f ? 4.0 : 4.6, f ? 2.8 : 3.4, neon);

        setCapsule(refs.parts.thighL, J.pelvis, J.kneeL, f ? 10.5 : 10.5, f ? 5.8 : 5.2, neon);
        setCapsule(refs.parts.shinL, J.kneeL, J.ankleL, f ? 5.6 : 5.2, f ? 3.6 : 3.4, neon);
        setCapsule(refs.parts.thighR, J.pelvis, J.kneeR, f ? 10.5 : 10.5, f ? 5.8 : 5.2, neon);
        setCapsule(refs.parts.shinR, J.kneeR, J.ankleR, f ? 5.6 : 5.2, f ? 3.6 : 3.4, neon);

        // Голова
        refs.parts.head.setAttribute('cx', J.head.x.toFixed(1));
        refs.parts.head.setAttribute('cy', J.head.y.toFixed(1));
        refs.parts.head.setAttribute('fill', fill);
        refs.parts.head.setAttribute('stroke', neon);

        // Хвостик
        if (f) {
            const hx = J.head.x, hy = J.head.y;
            refs.parts.ponytail.setAttribute('d',
                `M${(hx - 8).toFixed(1)},${(hy - 4).toFixed(1)} Q${(hx - 22).toFixed(1)},${(hy + 4).toFixed(1)} ${(hx - 16).toFixed(1)},${(hy + 20).toFixed(1)}`);
            refs.parts.ponytail.setAttribute('stroke', neon);
            refs.parts.ponytail.setAttribute('fill', fill);
        } else {
            refs.parts.ponytail.setAttribute('d', '');
        }

        // Свечение мышц — по пулу
        const centers = muscleCenters(J);
        const op = 0.2 + effort * 0.6;
        let slot = 0;
        for (const m of pose.muscles) {
            const list = centers[m];
            if (!list) continue;
            for (const c of list) {
                if (slot >= refs.glowSlots.length) break;
                const s = refs.glowSlots[slot++];
                s.e1.setAttribute('display', 'inline');
                s.e1.setAttribute('cx', c.x.toFixed(1));
                s.e1.setAttribute('cy', c.y.toFixed(1));
                s.e1.setAttribute('rx', c.rx);
                s.e1.setAttribute('ry', c.ry);
                s.e1.setAttribute('fill', `rgba(255,30,56,${op.toFixed(2)})`);
                s.e2.setAttribute('display', 'inline');
                s.e2.setAttribute('cx', c.x.toFixed(1));
                s.e2.setAttribute('cy', c.y.toFixed(1));
                s.e2.setAttribute('rx', (c.rx * 0.5).toFixed(1));
                s.e2.setAttribute('ry', (c.ry * 0.5).toFixed(1));
            }
        }
        // Скрыть неиспользованные
        for (let i = slot; i < refs.glowSlots.length; i++) {
            refs.glowSlots[i].e1.setAttribute('display', 'none');
            refs.glowSlots[i].e2.setAttribute('display', 'none');
        }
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

        const refs = buildSvgShell();
        svgHost.appendChild(refs.svg);

        let idx = 0, isRest = false, paused = false;
        let remaining = items[0].workSec;
        let lastTick = performance.now();
        let animClock = 0;
        let rafId = null;

        const restPose = buildPose('Отдых', 'лягте на спину, руки вдоль тела, ровное дыхание', 'Коврик', 'Диафрагма');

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
            const curPose = isRest ? restPose : items[idx].pose;
            phaseEl.textContent = paused ? '⏸ На паузе' : isRest ? 'Ровный глубокий вдох и выдох' : (wave > 0.5 ? 'Выдох · Рабочая фаза' : 'Вдох · Возврат');
            updateRig(refs, curPose, wave, sex, isGold, effort);
            rafId = requestAnimationFrame(frame);
        }
        rafId = requestAnimationFrame(frame);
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
            if (!/подход|повтор|х\s*\d/i.test(txt)) return;
            if (!/—|–|-/.test(txt)) return;
            const parsed = parseExerciseLine(txt);
            if (!parsed || parsed.title.length < 3 || parsed.title.length > 140) return;
            const tech = extractTechnique(el);
            const pose = buildPose(parsed.title, tech, parsed.propRaw, parsed.muscleRaw);
            matched.push({
                el, title: parsed.title,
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
        sex = sex || window.btPlayerSex || root.getAttribute && root.getAttribute('data-sex') || 'm';

        const items = parsePlanFromDom(root);
        if (!items.length) {
            console.info(LOG, 'упражнений не найдено. Формат строки: "1. Название — 3 подхода по 10-12 повторений | Отдых: 60-90 секунд | Инвентарь: ... | Группа: ..."');
            return;
        }

        // Группировка по "День N" — ищем ближайший заголовок с "День"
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
                workSec: g.workSec, restSec: g.restSec,
                pose: g.pose,
            }));
            const playerEl = createWorkoutPlayer(playerItems, sex);
            firstEl.insertAdjacentElement('beforebegin', playerEl);
        });

        // Лог пропусков
        const allLines = Array.from(root.querySelectorAll('p, li, div')).filter((el) => {
            if (el.closest('.bt-player-wrap')) return false;
            if (el.children.length > 3) return false;
            const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
            return /подход|повтор/i.test(t) && /—|–|-/.test(t);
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
    window.btSolveFK = solveFK;
    window.btTemplates = TEMPLATES;

    // Диагностика в консоли
    window.btDebug = function (title, technique, propRaw, muscleRaw) {
        const p = buildPose(title || '', technique || '', propRaw || '', muscleRaw || '');
        console.log(LOG, 'template:', p.templateId, '| prop:', p.prop, '| muscles:', p.muscles, '| mods:', p.mods);
        console.log(LOG, 'pose a:', p.a, '| b:', p.b);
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
