// ==================== BT WORKOUT SESSION V3: ТВ-ЭКРАН ====================
// 1) Фаза ПОДГОТОВКИ перед каждым упражнением: озвучка ДО начала выполнения.
// 2) Профессиональный манекен: объёмная фигура с градиентами, суставами,
//    пульсирующей подсветкой работающих мышц и подписями групп мышц.
// Совместим с player-v2.js и workout.html: те же ключи localStorage и id элементов.
(function () {
    'use strict';

        const PLAN_KEY = 'bb_workout_plan';
    const STATE_KEY = 'bb_workout_state_v2';

     const NS = 'http://www.w3.org/2000/svg';
    const STYLE_ID = 'bt-session-extra-styles';
    const PREP_SEC = 9;

    const PH_PREP = 'prep', PH_WORK = 'work', PH_REST = 'rest', PH_DONE = 'done';

    function loadJson(key) {
        try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
    }
    function saveJson(key, val) {
        try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { }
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
        _ttsAudio: new Audio(),
        speakFallback(clean) {
            if (!('speechSynthesis' in window)) {
                if (window._btTvMusicDuck) window._btTvMusicDuck(false);
                return;
            }
            try {
                window.speechSynthesis.cancel();
                const u = new SpeechSynthesisUtterance(clean);
                const v = this.pickVoice();
                if (v) u.voice = v;
                u.lang = 'ru-RU';
                u.rate = 1.02;
                u.onstart = () => { if (window._btTvMusicDuck) window._btTvMusicDuck(true); };
                const restore = () => { if (window._btTvMusicDuck) window._btTvMusicDuck(false); };
                u.onend = restore;
                u.onerror = restore;
                window.speechSynthesis.speak(u);
            } catch (e) {
                if (window._btTvMusicDuck) window._btTvMusicDuck(false);
            }
        },
        speak(text) {
            if (this.muted || !text) return;
            const clean = String(text).trim();
            if (!clean) return;
            try {
                const a = this._ttsAudio;
                a.pause();
                a.playsInline = true;
                a.volume = 1.0;
                if (window._btTvMusicDuck) window._btTvMusicDuck(true);
                const restore = () => { if (window._btTvMusicDuck) window._btTvMusicDuck(false); };
                a.onplay = () => { if (window._btTvMusicDuck) window._btTvMusicDuck(true); };
                a.onended = restore;
                a.onerror = () => this.speakFallback(clean);
                a.src = `/api/tts?gender=${encodeURIComponent(this.gender)}&text=${encodeURIComponent(clean)}`;
                a.play().catch(() => this.speakFallback(clean));
            } catch (e) {
                this.speakFallback(clean);
            }
        },


        stop() {
            try {
                if (this._ttsAudio) {
                    this._ttsAudio.pause();
                    this._ttsAudio.removeAttribute('src');
                }
                if (window._btTvMusicDuck) window._btTvMusicDuck(false);
            } catch (e) { }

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
        } catch (e) { }
    }

    function svgEl(tag, attrs) {
        const el = document.createElementNS(NS, tag);
        if (attrs) for (const k in attrs) el.setAttribute(k, attrs[k]);
        return el;
    }

    // ==================== ПОЗЫ (формат V2 сохранён) ====================
    const KEY_POSES = {
        standing: {
            a: '158,34 156,50 155,60 154,94 154,126 155,114 156,154 155,194',
            b: '158,36 156,52 155,62 154,96 154,128 155,114 156,154 155,194',
            muscles: ['core'], prop: 'none'
        },
        wall_pushup: {
            a: '176,38 171,52 168,62 201,68 234,74 156,120 150,157 144,194',
            b: '198,44 191,58 186,68 172,88 234,74 166,124 155,159 144,194',
            muscles: ['triceps', 'upper_back'], prop: 'wall'
        },
        pushup: {
            a: '228,116 214,126 200,132 200,163 200,194 120,162 80,178 42,194',
            b: '236,162 220,170 204,176 174,178 200,194 120,184 80,189 42,194',
            muscles: ['triceps', 'back', 'chest'], prop: 'mat'
        },
        squat: {
            a: '158,34 156,50 154,60 184,66 212,70 152,114 156,154 154,194',
            b: '174,78 166,92 160,102 192,104 220,104 124,148 176,152 154,194',
            muscles: ['quads', 'glutes'], prop: 'none'
        },
        chair_squat: {
            a: '158,34 156,50 154,60 184,66 212,70 152,114 156,154 154,194',
            b: '168,58 162,74 157,84 188,88 216,90 132,134 170,154 154,194',
            muscles: ['quads', 'glutes'], prop: 'chair'
        },
        single_leg_squat: {
            a: '158,34 156,50 154,60 184,66 212,70 152,114 156,154 154,194',
            b: '172,72 164,86 158,96 190,100 218,100 128,144 174,150 154,194',
            knR_b: '172,144', anR_b: '214,148',
            muscles: ['quads', 'glutes'], prop: 'none'
        },
        lunge: {
            a: '158,34 156,50 154,60 152,94 150,124 154,114 155,154 154,194',
            b: '166,56 164,72 162,82 160,114 158,142 156,136 192,152 190,194',
            knR_b: '124,172', anR_b: '94,194',
            muscles: ['quads', 'glutes'], prop: 'none'
        },
        glute_bridge: {
            a: '82,182 96,182 110,182 134,186 162,188 164,184 198,148 228,194',
            b: '82,182 96,180 110,178 134,186 162,188 160,148 198,148 228,194',
            muscles: ['glutes', 'hamstrings'], prop: 'mat'
        },
        plank_forearm: {
            a: '228,144 214,150 198,154 196,188 226,188 120,170 80,182 42,194',
            b: '228,142 214,148 198,152 196,188 226,188 120,168 80,181 42,194',
            muscles: ['core'], prop: 'mat'
        },
        plank_high: {
            a: '228,116 214,126 200,132 200,163 200,194 120,162 80,178 42,194',
            b: '228,114 214,124 200,130 200,163 200,194 120,160 80,177 42,194',
            muscles: ['core', 'shoulders'], prop: 'mat'
        }
    };
    Object.assign(KEY_POSES, {
        chair_dips: {
            a: '174,78 172,94 170,104 146,126 124,148 172,152 212,154 214,194',
            b: '174,104 172,120 170,130 138,136 124,148 172,174 212,156 214,194',
            muscles: ['triceps', 'shoulders'], prop: 'chair'
        },
        bird_dog: {
            a: '216,126 204,132 192,136 192,165 192,194 132,136 132,165 132,194',
            b: '216,126 204,132 192,136 226,136 260,136 132,136 132,165 132,194',
            knR_b: '94,136', anR_b: '56,136',
            muscles: ['back', 'glutes'], prop: 'mat'
        },
        crunch: {
            a: '82,176 96,178 108,180 102,160 88,156 154,184 198,148 234,194',
            b: '116,136 124,148 132,156 152,146 168,138 154,184 198,148 234,194',
            muscles: ['core'], prop: 'mat'
        },
        calf_raise: {
            a: '158,34 156,50 155,60 154,94 154,126 155,114 156,154 155,194',
            b: '158,24 156,40 155,50 154,84 154,116 155,104 156,144 155,184',
            muscles: ['calves'], prop: 'none'
        },
        curl: {
            a: '158,34 156,50 155,60 158,94 162,126 154,114 155,154 155,194',
            b: '158,34 156,50 155,60 160,94 178,66 154,114 155,154 155,194',
            muscles: ['biceps'], prop: 'dumbbell'
        },
        extension: {
            a: '158,34 156,50 155,60 162,28 144,48 154,114 155,154 155,194',
            b: '158,34 156,50 155,60 162,28 164,4 154,114 155,154 155,194',
            muscles: ['triceps'], prop: 'dumbbell'
        },
        press: {
            a: '158,34 156,50 155,60 176,68 172,44 154,114 155,154 155,194',
            b: '158,34 156,50 155,60 164,34 162,10 154,114 155,154 155,194',
            muscles: ['shoulders', 'triceps'], prop: 'dumbbell'
        },
        raise: {
            a: '158,34 156,50 155,60 156,94 158,126 154,114 155,154 155,194',
            b: '158,34 156,50 155,60 186,60 216,60 154,114 155,154 155,194',
            muscles: ['shoulders'], prop: 'dumbbell'
        },
        row: {
            a: '204,76 192,86 182,94 184,126 186,156 138,116 146,154 146,194',
            b: '204,76 192,86 182,94 152,96 164,120 138,116 146,154 146,194',
            muscles: ['back', 'biceps'], prop: 'dumbbell'
        },
        good_morning: {
            a: '158,34 156,50 155,60 152,92 150,122 154,114 155,154 155,194',
            b: '214,108 198,110 186,112 186,144 186,174 146,114 152,154 155,194',
            muscles: ['back', 'hamstrings', 'glutes'], prop: 'none'
        },
        pullup: {
            a: '158,52 156,68 155,78 164,46 166,18 154,132 155,168 155,196',
            b: '158,24 156,40 155,50 136,52 166,18 154,104 155,140 155,172',
            muscles: ['back', 'biceps'], prop: 'none'
        },
        rest: {
            a: '158,34 156,50 155,60 152,92 150,122 154,114 155,154 155,194',
            b: '158,36 156,52 155,62 152,94 150,124 154,114 155,154 155,194',
            muscles: [], prop: 'none'
        }
    });
    KEY_POSES.plank_knee = KEY_POSES.plank_forearm;
    KEY_POSES.side_plank = KEY_POSES.plank_forearm;
    KEY_POSES.fly = KEY_POSES.raise;
    KEY_POSES.shrug = KEY_POSES.standing;
    KEY_POSES.hyperextension = KEY_POSES.glute_bridge;
    KEY_POSES.pullover = KEY_POSES.extension;
    KEY_POSES.vacuum = KEY_POSES.standing;
    KEY_POSES.side_bend = {
        front: true,
        a: '160,34 160,50 160,62 136,94 134,126 160,114 146,154 146,194',
        b: '184,42 178,56 174,66 144,94 140,124 160,114 146,154 146,194',
        elR_a: '184,94', wrR_a: '186,126', knR_a: '174,154', anR_a: '174,194',
        elR_b: '192,98', wrR_b: '190,132', knR_b: '174,154', anR_b: '174,194',
        muscles: ['core', 'back'], prop: 'none'
    };


    function resolveExerciseSpec(ex) {
        const text = ((ex.title || '') + ' ' + (ex.technique || '') + ' ' + (ex.propRaw || '')).toLowerCase();
        let id = 'standing';
        if (/отдых|восстановлен|дыхани/.test(text)) id = 'rest';
        else if (/стен/.test(text)) id = 'wall_pushup';
        else if (/обратн\w*\s+отжиман|от\s+стул|от\s+диван/.test(text)) id = 'chair_dips';
        else if (/отжиман/.test(text)) id = 'pushup';
        else if (/одной\s+ног|пистолет/.test(text)) id = 'single_leg_squat';
        else if (/присед.*стул|присед.*опор/.test(text)) id = 'chair_squat';
        else if (/присед/.test(text)) id = 'squat';
        else if (/выпад|зашагиван/.test(text)) id = 'lunge';
        else if (/ягодичн\w*\s+мост|мостик/.test(text)) id = 'glute_bridge';
        else if (/птиц\w*[- ]собак/.test(text)) id = 'bird_dog';
        else if (/планк.*предплеч|планк.*колен/.test(text)) id = 'plank_forearm';
        else if (/планк/.test(text)) id = 'plank_high';
        else if (/скручиван|пресс|велосипед/.test(text)) id = 'crunch';
        else if (/на\s+носк|икронож/.test(text)) id = 'calf_raise';
        else if (/бицепс|молотк|сгибан\w*\s+рук/.test(text)) id = 'curl';
        else if (/французск|разгибан\w*\s+рук|трицепс/.test(text)) id = 'extension';
        else if (/жим/.test(text)) id = 'press';
        else if (/махи|разведен\w*\s+в\s+сторон|разводк/.test(text)) id = 'raise';
        else if (/тяг|румынск|станов/.test(text)) id = 'row';
        else if (/боков\w*\s+наклон|наклон\w*\s+в\s+сторон/.test(text)) id = 'side_bend';
        else if (/доброе\s+утро|наклон\w*\s+вперёд/.test(text)) id = 'good_morning';

        else if (/подтягиван/.test(text)) id = 'pullup';

        const base = KEY_POSES[id] || KEY_POSES.standing;
        return { templateId: id, muscles: base.muscles, prop: base.prop };
    }

    const MUSCLE_LABELS = {
        quads: 'Квадрицепсы', glutes: 'Ягодицы', core: 'Пресс и кор', chest: 'Грудные',
        back: 'Спина', upper_back: 'Верх спины', shoulders: 'Плечи', triceps: 'Трицепс',
        biceps: 'Бицепс', hamstrings: 'Бицепс бедра', calves: 'Икры', front_delts: 'Дельты'
    };

    // ==================== ГЕОМЕТРИЯ ====================
    const PTS_KEYS = ['head', 'neck', 'sh', 'el', 'wr', 'hip', 'kn', 'an'];
    function parsePts(str) {
        const out = {};
        String(str).split(' ').forEach((pair, i) => {
            const p = pair.split(',');
            if (PTS_KEYS[i]) out[PTS_KEYS[i]] = { x: Number(p[0]), y: Number(p[1]) };
        });
        return out;
    }
    function parsePair(str) {
        const p = String(str).split(',');
        return { x: Number(p[0]), y: Number(p[1]) };
    }
    function lerpP(p1, p2, f) {
        return { x: p1.x + (p2.x - p1.x) * f, y: p1.y + (p2.y - p1.y) * f };
    }
    function addP(p, o) { return { x: p.x + o.x, y: p.y + o.y }; }

    function limbPath(p1, p2, r1, r2, bulge) {
        const dx = p2.x - p1.x, dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const mx = (p1.x + p2.x) * 0.5 + nx * (bulge || 0);
        const my = (p1.y + p2.y) * 0.5 + ny * (bulge || 0);
        const rm = (r1 + r2) * 0.54;
        return (
            'M' + (p1.x + nx * r1).toFixed(1) + ',' + (p1.y + ny * r1).toFixed(1) +
            ' Q' + (mx + nx * rm).toFixed(1) + ',' + (my + ny * rm).toFixed(1) + ' ' + (p2.x + nx * r2).toFixed(1) + ',' + (p2.y + ny * r2).toFixed(1) +
            ' A' + r2 + ',' + r2 + ' 0 1,1 ' + (p2.x - nx * r2).toFixed(1) + ',' + (p2.y - ny * r2).toFixed(1) +
            ' Q' + (mx - nx * rm).toFixed(1) + ',' + (my - ny * rm).toFixed(1) + ' ' + (p1.x - nx * r1).toFixed(1) + ',' + (p1.y - ny * r1).toFixed(1) +
            ' A' + r1 + ',' + r1 + ' 0 1,1 ' + (p1.x + nx * r1).toFixed(1) + ',' + (p1.y + ny * r1).toFixed(1) + ' Z'
        );
    }

    function segCapsule(p1, p2, w, shift, fo) {
        const dx = p2.x - p1.x, dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len, uy = dy / len;
        const cx = p1.x + dx * (fo || 0.5) + uy * (shift || 0);
        const cy = p1.y + dy * (fo || 0.5) - ux * (shift || 0);
        return { cx: cx, cy: cy, w: w, h: len * 0.85 + 4, ang: Math.atan2(dy, dx) * 180 / Math.PI };
    }

    function footDir(kn, an, facing) {
        const dx = an.x - kn.x, dy = an.y - kn.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len, uy = dy / len;
        return facing === 1 ? { x: uy, y: -ux } : { x: -uy, y: ux };
    }

    // ==================== СТИЛИ ОВЕРЛЕЕВ ====================
    function injectExtraStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const st = document.createElement('style');
        st.id = STYLE_ID;
        st.textContent = [
            '.bt-tv-extra{position:absolute;inset:0;pointer-events:none;z-index:4;font-family:inherit}',
            '.bt-chips{position:absolute;right:10px;bottom:10px;display:flex;flex-direction:column;align-items:flex-end;gap:5px;max-width:56%}',
            '.bt-chip{padding:4px 10px;border-radius:999px;font-size:11px;font-weight:800;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.28);color:rgba(255,255,255,.82);white-space:nowrap}',
            '.bt-chip--primary{background:rgba(255,42,84,.22);border-color:rgba(255,96,128,.6);color:#ffd9df}',
            'body.theme-royal-gold .bt-chip--primary{background:rgba(245,158,11,.24);border-color:rgba(253,230,138,.6);color:#fde68a}',
             '.bt-next{position:absolute;left:12px;bottom:12px;display:flex;flex-direction:column;gap:2px;pointer-events:none;transition:opacity .3s;max-width:52%}',
            '.bt-next.hidden{opacity:0;visibility:hidden}',
            '.bt-next-label{font-size:10.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#34d399}',
            '.bt-next-title{font-size:13.5px;font-weight:800}',
            '.tv-badge.prep{background:rgba(56,189,248,.22);border-color:rgba(56,189,248,.55);color:#bae6fd}',
            'body.theme-royal-gold .tv-badge.prep{background:rgba(245,158,11,.22);border-color:rgba(253,230,138,.55);color:#fde68a}'
        ].join('\n');
        document.head.appendChild(st);
    }

    // ==================== SVG-СЦЕНА ====================
    function buildTvSvgShell() {
        const svg = svgEl('svg', { viewBox: '0 0 320 220', xmlns: NS });
        const defs = svgEl('defs');

        const grad = svgEl('linearGradient', { id: 'tv-body-grad', x1: '0', y1: '0', x2: '0', y2: '1' });
        grad.appendChild(svgEl('stop', { offset: '0', 'stop-color': '#16406e' }));
        grad.appendChild(svgEl('stop', { offset: '0.55', 'stop-color': '#0a2340' }));
        grad.appendChild(svgEl('stop', { offset: '1', 'stop-color': '#061529' }));
        defs.appendChild(grad);

        const holo = svgEl('filter', { id: 'tv-holo', x: '-45%', y: '-45%', width: '190%', height: '190%' });
        holo.appendChild(svgEl('feDropShadow', { dx: '0', dy: '0', stdDeviation: '3', 'flood-color': '#38bdf8', 'flood-opacity': '0.5' }));
        defs.appendChild(holo);

        const glow = svgEl('filter', { id: 'tv-glow', x: '-60%', y: '-60%', width: '220%', height: '220%' });
        glow.appendChild(svgEl('feGaussianBlur', { stdDeviation: '4.2' }));
        defs.appendChild(glow);
        svg.appendChild(defs);

        const floor = svgEl('line', { x1: '20', y1: '196', x2: '300', y2: '196', stroke: '#38bdf8', 'stroke-opacity': '0.35', 'stroke-width': '2', 'stroke-dasharray': '6 4' });
        const shadow = svgEl('ellipse', { cx: '160', cy: '197', rx: '60', ry: '4', fill: 'rgba(0,0,0,0.5)' });
        svg.appendChild(floor);
        svg.appendChild(shadow);

        const propGroup = svgEl('g');
        const props = {
            wall: svgEl('g', { display: 'none' }),
            chair: svgEl('g', { display: 'none' }),
            mat: svgEl('g', { display: 'none' }),
            dumbbell: svgEl('g', { display: 'none' })
        };
        props.wall.appendChild(svgEl('line', { x1: '238', y1: '20', x2: '238', y2: '196', stroke: '#38bdf8', 'stroke-width': '12', 'stroke-opacity': '0.25' }));
        props.wall.appendChild(svgEl('line', { x1: '238', y1: '20', x2: '238', y2: '196', stroke: '#38bdf8', 'stroke-width': '3.5', 'stroke-linecap': 'round' }));
        props.chair.appendChild(svgEl('rect', { x: '116', y: '142', width: '44', height: '6', rx: '2', fill: '#081832', stroke: '#38bdf8', 'stroke-width': '1.6' }));
        props.chair.appendChild(svgEl('line', { x1: '122', y1: '148', x2: '122', y2: '196', stroke: '#38bdf8', 'stroke-width': '2' }));
        props.chair.appendChild(svgEl('line', { x1: '154', y1: '148', x2: '154', y2: '196', stroke: '#38bdf8', 'stroke-width': '2' }));
        props.mat.appendChild(svgEl('rect', { x: '34', y: '196', width: '215', height: '5', rx: '2.5', fill: 'rgba(14,165,233,0.28)', stroke: '#38bdf8', 'stroke-width': '1' }));
        props.dumbbell.appendChild(svgEl('rect', { x: '-9', y: '-3.5', width: '18', height: '7', rx: '2', fill: '#081832', stroke: '#38bdf8', 'stroke-width': '1.6' }));
        Object.values(props).forEach(g => propGroup.appendChild(g));
        svg.appendChild(propGroup);

        const body = svgEl('g', {
            fill: 'url(#tv-body-grad)', stroke: '#38bdf8', 'stroke-width': '1.8',
            'stroke-linejoin': 'round', 'stroke-linecap': 'round',
            'paint-order': 'stroke fill', filter: 'url(#tv-holo)'
        });
        const farGroup = svgEl('g', { opacity: '0.42' });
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
        parts.head = svgEl('ellipse', { rx: '8.2', ry: '10.2' });
        nearGroup.appendChild(parts.head);

        const mkJoint = (parent) => { const c = svgEl('circle', { r: '1.7', fill: '#38bdf8', stroke: 'none' }); parent.appendChild(c); return c; };
        const jointsFar = [mkJoint(farGroup), mkJoint(farGroup), mkJoint(farGroup), mkJoint(farGroup)];
        const jointsNear = [mkJoint(nearGroup), mkJoint(nearGroup), mkJoint(nearGroup), mkJoint(nearGroup)];
        const jointSh = mkJoint(nearGroup);

        const glowGroup = svgEl('g', { stroke: 'none' });
        const glowSlots = [];
        for (let i = 0; i < 10; i++) {
            const e1 = svgEl('rect', { rx: '8', filter: 'url(#tv-glow)', display: 'none' });
            const e2 = svgEl('rect', { rx: '4', fill: 'rgba(255,168,120,0.92)', display: 'none' });
            glowGroup.appendChild(e1); glowGroup.appendChild(e2);
            glowSlots.push({ e1: e1, e2: e2 });
        }

        body.appendChild(farGroup);
        body.appendChild(nearGroup);
        body.appendChild(glowGroup);
        svg.appendChild(body);
        return { svg: svg, body: body, parts: parts, props: props, glowSlots: glowSlots, shadow: shadow, floor: floor, jointsFar: jointsFar, jointsNear: jointsNear, jointSh: jointSh };
    }

    function setLimb(part, p1, p2, r1, r2, bulge) {
        part.setAttribute('d', limbPath(p1, p2, r1, r2, bulge));
    }
    function setFoot(part, heel, toe) {
        part.setAttribute('d', limbPath(heel, toe, 2.6, 3.6, 0.4));
    }

    function muscleSegs(J) {
        const midBack = lerpP(J.sh, J.hip, 0.35);
        return {
            chest: [segCapsule(J.sh, J.hip, 12, 4.5, 0.62)],
            back: [segCapsule(J.sh, J.hip, 13, -5.5, 0.78)],
            upper_back: [segCapsule(J.sh, midBack, 11.5, -5, 0.85)],
            core: [segCapsule(J.sh, J.hip, 11, 2, 0.62)],
            shoulders: [segCapsule(J.sh, J.el, 9.5, 0, 0.5)],
            front_delts: [segCapsule(J.sh, J.el, 9.5, 0, 0.5)],
            triceps: [segCapsule(J.sh, J.el, 8.5, -3.2, 0.72)],
            biceps: [segCapsule(J.sh, J.el, 8.5, 3.2, 0.72)],
            glutes: [segCapsule(J.hip, J.kn, 13, -4.5, 0.5)],
            quads: [segCapsule(J.hip, J.kn, 12, 3.8, 0.7)],
            hamstrings: [segCapsule(J.hip, J.kn, 11, -3.8, 0.7)],
            calves: [segCapsule(J.kn, J.an, 8, -2.8, 0.65)]
        };
    }

    function updateTvRig(refs, tplId, factor, sex, isGold, alpha) {
        const raw = KEY_POSES[tplId] || KEY_POSES.standing;
        const a = parsePts(raw.a), b = parsePts(raw.b);
        const J = {};
        Object.keys(a).forEach(k => { J[k] = lerpP(a[k], b[k], factor); });

        const knR = raw.knR_b ? lerpP(a.kn, parsePair(raw.knR_b), factor) : null;
        const anR = raw.anR_b ? lerpP(a.an, parsePair(raw.anR_b), factor) : null;

        const neon = isGold ? '#fbbf24' : '#38bdf8';
        refs.body.setAttribute('stroke', neon);
        refs.floor.setAttribute('stroke', neon);
        const jointColor = isGold ? '#fde68a' : '#7dd3fc';
        refs.jointsNear.forEach(c => c.setAttribute('fill', jointColor));
        refs.jointsFar.forEach(c => c.setAttribute('fill', jointColor));
        refs.jointSh.setAttribute('fill', jointColor);

        for (const k in refs.props) refs.props[k].setAttribute('display', 'none');
        if (raw.prop && refs.props[raw.prop]) {
            refs.props[raw.prop].setAttribute('display', 'inline');
            if (raw.prop === 'dumbbell') {
                refs.props[raw.prop].setAttribute('transform', 'translate(' + J.wr.x.toFixed(1) + ',' + J.wr.y.toFixed(1) + ')');
            }
        }

        const dT = { x: J.hip.x - J.sh.x, y: J.hip.y - J.sh.y };
        const off = raw.front ? { x: 24, y: 0 } : (Math.abs(dT.y) >= Math.abs(dT.x) ? { x: -11, y: 0 } : { x: 0, y: -8 });
        const rKn = knR || addP(J.kn, off);
        const rAn = anR || addP(J.an, off);
        const rEl = raw.elR_a ? lerpP(parsePair(raw.elR_a), parsePair(raw.elR_b || raw.elR_a), factor) : addP(J.el, off);
        const rWr = raw.wrR_a ? lerpP(parsePair(raw.wrR_a), parsePair(raw.wrR_b || raw.wrR_a), factor) : addP(J.wr, off);


        const facing = (J.head.x >= J.hip.x) ? 1 : -1;
        const dirL = footDir(J.kn, J.an, facing);
        const dirR = footDir(rKn, rAn, facing);
        const heelL = { x: J.an.x - dirL.x * 4, y: J.an.y - dirL.y * 4 };
        const toeL = { x: J.an.x + dirL.x * 10, y: J.an.y + dirL.y * 10 };
        const heelR = { x: rAn.x - dirR.x * 4, y: rAn.y - dirR.y * 4 };
        const toeR = { x: rAn.x + dirR.x * 10, y: rAn.y + dirR.y * 10 };

        setLimb(refs.parts.foreArmR, rEl, rWr, 3.6, 2.8, 0.7);
        setLimb(refs.parts.upperArmR, J.sh, rEl, 4.8, 4.0, 1.2);
        setLimb(refs.parts.shinR, rKn, rAn, 4.6, 3.1, 0.6);
        setLimb(refs.parts.thighR, J.hip, rKn, 7.2, 5.0, 1.6);
        setFoot(refs.parts.footR, heelR, toeR);
        setLimb(refs.parts.neck, J.neck, J.sh, 3.6, 4.4, 0.3);
        setLimb(refs.parts.torso, J.sh, J.hip, 10.6, 8.8, 2.3);
        setLimb(refs.parts.thighL, J.hip, J.kn, 7.6, 5.4, 1.8);
        setLimb(refs.parts.shinL, J.kn, J.an, 4.8, 3.2, 0.6);
        setFoot(refs.parts.footL, heelL, toeL);
        setLimb(refs.parts.upperArmL, J.sh, J.el, 5.0, 4.2, 1.4);
        setLimb(refs.parts.foreArmL, J.el, J.wr, 3.8, 2.9, 0.8);

        const torsoAng = Math.atan2(dT.y, dT.x) * 180 / Math.PI;
        let headRot = torsoAng - 90;
        if (headRot > 50) headRot = 50;
        if (headRot < -50) headRot = -50;
        const hx = J.head.x, hy = J.head.y;
        refs.parts.head.setAttribute('cx', hx.toFixed(1));
        refs.parts.head.setAttribute('cy', hy.toFixed(1));
        refs.parts.head.setAttribute('transform', 'rotate(' + headRot.toFixed(1) + ' ' + hx.toFixed(1) + ' ' + hy.toFixed(1) + ')');
        if (sex === 'f') {
            const s = facing;
            refs.parts.ponytail.setAttribute('d',
                'M' + (hx - 7 * s).toFixed(1) + ',' + (hy - 3).toFixed(1) +
                ' Q' + (hx - 20 * s).toFixed(1) + ',' + (hy + 4).toFixed(1) +
                ' ' + (hx - 14 * s).toFixed(1) + ',' + (hy + 19).toFixed(1));
        } else {
            refs.parts.ponytail.setAttribute('d', '');
        }

        const jL = [J.el, J.wr, J.kn, J.an];
        const jR = [rEl, rWr, rKn, rAn];
        refs.jointsFar.forEach((c, i) => {
            c.setAttribute('cx', jR[i].x.toFixed(1));
            c.setAttribute('cy', jR[i].y.toFixed(1));
        });
        refs.jointsNear.forEach((c, i) => {
            c.setAttribute('cx', jL[i].x.toFixed(1));
            c.setAttribute('cy', jL[i].y.toFixed(1));
        });
        refs.jointSh.setAttribute('cx', J.sh.x.toFixed(1));
        refs.jointSh.setAttribute('cy', J.sh.y.toFixed(1));

        const xs = [J.an.x, rAn.x, J.hip.x, J.sh.x, J.head.x];
        const minX = Math.min.apply(null, xs) - 12;
        const maxX = Math.max.apply(null, xs) + 16;
        refs.shadow.setAttribute('cx', ((minX + maxX) / 2).toFixed(1));
        refs.shadow.setAttribute('rx', Math.max(30, (maxX - minX) / 2).toFixed(1));

        const segs = muscleSegs(J);
        let slot = 0;
        (raw.muscles || []).forEach((m, mi) => {
            (segs[m] || []).forEach(c => {
                if (slot >= refs.glowSlots.length) return;
                const s = refs.glowSlots[slot++];
                const op = Math.max(0, alpha) * (mi === 0 ? 1 : 0.72);
                const tr = 'rotate(' + c.ang.toFixed(1) + ' ' + c.cx.toFixed(1) + ' ' + c.cy.toFixed(1) + ')';
                s.e1.setAttribute('display', 'inline');
                s.e1.setAttribute('x', (c.cx - c.w * 0.5).toFixed(1));
                s.e1.setAttribute('y', (c.cy - c.h * 0.5).toFixed(1));
                s.e1.setAttribute('width', c.w.toFixed(1));
                s.e1.setAttribute('height', c.h.toFixed(1));
                s.e1.setAttribute('transform', tr);
                s.e1.setAttribute('fill', 'rgba(255,52,64,' + op.toFixed(2) + ')');

                s.e2.setAttribute('display', 'inline');
                s.e2.setAttribute('x', (c.cx - c.w * 0.3).toFixed(1));
                s.e2.setAttribute('y', (c.cy - c.h * 0.26).toFixed(1));
                s.e2.setAttribute('width', (c.w * 0.6).toFixed(1));
                s.e2.setAttribute('height', (c.h * 0.52).toFixed(1));
                s.e2.setAttribute('transform', tr);
                s.e2.setAttribute('fill', 'rgba(255,178,120,' + (op * 0.9).toFixed(2) + ')');
            });
        });
        for (let i = slot; i < refs.glowSlots.length; i++) {
            refs.glowSlots[i].e1.setAttribute('display', 'none');
            refs.glowSlots[i].e2.setAttribute('display', 'none');
        }
    }

    // ==================== СЕССИЯ ====================
    function initWorkoutSession() {
        const planData = loadJson(PLAN_KEY);
let exercises = (planData && Array.isArray(planData.exercises)) ? planData.exercises : [];
if (exercises.length && window.BtWarmupPreset) {
  exercises = window.BtWarmupPreset.prependToPlan(exercises);

        
           }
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

        injectExtraStyles();

                VoiceCoach.init(isGold ? 'female' : 'male');


        const use3D = Boolean(window.BtMannequin3D && window.BtMannequin3D.mount(svgHost, isGold));
        const refs = use3D ? null : buildTvSvgShell();
        if (refs) svgHost.appendChild(refs.svg);


        const stageEl = svgHost.closest('.tv-stage') || document.querySelector('.tv-stage');
        const extra = document.createElement('div');
        extra.className = 'bt-tv-extra';
                const nextEl = document.createElement('div');
        nextEl.className = 'bt-next hidden';
        const nextLabel = document.createElement('span');
        nextLabel.className = 'bt-next-label';
        nextLabel.textContent = 'Далее';
        const nextTitle = document.createElement('span');
        nextTitle.className = 'bt-next-title';
        nextEl.appendChild(nextLabel);
        nextEl.appendChild(nextTitle);
        extra.appendChild(nextEl);

        if (stageEl) stageEl.appendChild(extra);

         exercises.forEach(ex => { ex.pose = resolveExerciseSpec(ex); });

           const rawSaved = loadJson(STATE_KEY);
    const saved = (rawSaved && rawSaved.totalCount === exercises.length) ? rawSaved : null;
    let exIdx = (saved && Number.isInteger(saved.exIdx) && exercises[saved.exIdx]) ? saved.exIdx : 0;
 
         let setNum = (saved && saved.setNum >= 1) ? Math.min(saved.setNum, exercises[exIdx].sets) : 1;
        let phase = PH_PREP;
        if (saved && (saved.phase === PH_PREP || saved.phase === PH_WORK || saved.phase === PH_REST)) {
            phase = saved.phase;
        } else if (saved && saved.isRest) {
            phase = PH_REST;
        } else if (saved && saved.exIdx !== undefined) {
            phase = PH_WORK;
        }
        let remaining = (saved && saved.remaining > 0)
            ? saved.remaining
            : (phase === PH_PREP ? PREP_SEC : exercises[exIdx].workSec);
        let paused = false, finished = false, lastSpokenSec = -1, preAnnounced = false, preWarmed = false, startSpoken = false, animClock = 0, lastTick = performance.now();

        function persistProgress() {
            if (finished) { localStorage.removeItem(STATE_KEY); return; }
            saveJson(STATE_KEY, { exIdx: exIdx, setNum: setNum, phase: phase, remaining: Math.ceil(remaining), totalCount: exercises.length, savedAt: Date.now() });
        }


                                function getFirstMainIdx() {
            const idx = exercises.findIndex(e => !e.isWarmup);
            return idx >= 0 ? idx : 0;
        }

        function startPrep(fullAnnounce) {

            finished = false;
            paused = false;
            phase = PH_PREP;
            remaining = PREP_SEC;
            lastSpokenSec = -1;
            if (use3D && window.BtMannequin3D && typeof window.BtMannequin3D.resetView === 'function') {
                window.BtMannequin3D.resetView();
            }

            const cur = exercises[exIdx];
            const ms = ((cur.pose && cur.pose.muscles) || []).map(m => MUSCLE_LABELS[m]).filter(Boolean);
            let text;
            const fullSpec = [cur.title, cur.technique, cur.propRaw].filter(Boolean).join(' ');
            const has3DAnim = !use3D || (window.BtMannequin3D && window.BtMannequin3D.hasAnimation(cur.animFile ? cur : fullSpec));

                      if (cur.isWarmup) {
                text = '';
            } else if (fullAnnounce || setNum === 1) {


                const mainNum = Math.max(1, exIdx - getFirstMainIdx() + 1);
                text = 'Упражнение ' + mainNum + ': ' + cur.title + '. '

                    + (ms.length ? 'Рабочие мышцы: ' + ms.join(', ') + '. ' : '')
                    + (!has3DAnim && cur.technique ? cur.technique + '. ' : '')
                    + 'Подход ' + setNum + ' из ' + cur.sets + '. Приготовьтесь.';
            } else {
                text = 'Подход ' + setNum + ' из ' + cur.sets + '. Приготовьтесь.';
            }
            VoiceCoach.speak(text);
            syncUi();
            persistProgress();
        }

        function startRest() {
            phase = PH_REST;
            remaining = exercises[exIdx].restSec || 60;
            VoiceCoach.speak('Отдых ' + remaining + ' секунд. Восстановите дыхание.');
        }

        function startWork() {
            const cur = exercises[exIdx];
            const wasPreAnnounced = preAnnounced;
            const wasStartSpoken = startSpoken;
            preAnnounced = false;
            preWarmed = false;
            startSpoken = false;
            phase = PH_WORK;
            remaining = cur.workSec;

            if (cur.isWarmup) {
                if (wasPreAnnounced) {
                    if (!wasStartSpoken) VoiceCoach.speak('Начали!');
                } else {

                    const cleanTitle = String(cur.title || '')
                        .replace(/\s*\/\s*/g, ' или ')
                        .replace(/Ходьба на месте/gi, 'Спокойный шаг на месте');
                    const voiceParts = (cur.workSec === 20 && /шаг/i.test(cleanTitle))
                        ? ['Спокойный шаг — двадцать секунд.']
                        : [cleanTitle + '. Начали!'];

                    if (cur.voiceHint) voiceParts.push(cur.voiceHint);
                    VoiceCoach.speak(voiceParts.join(' '));
                }
            } else {
                playBeep(980);
                VoiceCoach.speak('Начали!');
            }
            lastSpokenSec = -1;
            syncUi();
            persistProgress();
        }





        function advancePhase() {
            const cur = exercises[exIdx];
            if (phase === PH_PREP) { startWork(); return; }
            if (phase === PH_WORK) {
                if (setNum < cur.sets) { setNum += 1; startRest(); }
                else if (exIdx < exercises.length - 1) {
                    const nextEx = exercises[exIdx + 1];
                    const curRest = Number(cur.restSec) || 0;
                    exIdx += 1;
                    setNum = 1;
                    if (cur.isWarmup && !nextEx.isWarmup) {
                        phase = PH_REST;
                        remaining = curRest || 120;
                        VoiceCoach.speak('Отдых, и приступим к выполнению основных упражнений.');
                    } else if (cur.isWarmup) {
                        if (curRest > 0) {
                            phase = PH_REST;
                            remaining = curRest;
                            VoiceCoach.speak('Отдых.');
                        } else {
                            startWork();
                            return;
                        }

                    } else {


                        phase = PH_REST;
                        remaining = curRest || 60;
                        VoiceCoach.speak('Отдых ' + remaining + ' секунд. Далее: ' + nextEx.title);
                    }
                } else {
                    phase = PH_DONE;
                    finished = true;
                    VoiceCoach.speak('Тренировка завершена! Отличная работа!');
                }
            } else if (phase === PH_REST) {
                if (exercises[exIdx] && exercises[exIdx].isWarmup) {

                    startWork();
                } else {
                    startPrep(true);
                }
            }

            lastSpokenSec = -1;
            syncUi();
            persistProgress();
        }




                function renderChips() {}


                function updateMainBtn() {
            const pPlay = document.getElementById('tv-icon-play');
            const pPause = document.getElementById('tv-icon-pause');
            const showPlay = Boolean(finished || paused || phase === PH_PREP || phase === PH_REST);
            if (pPlay) pPlay.style.display = showPlay ? 'block' : 'none';
            if (pPause) pPause.style.display = showPlay ? 'none' : 'block';
        }

            function isAdminWorkoutMode() {
            return Boolean(localStorage.getItem('bt_papa_key') || localStorage.getItem('bt_mentor_pass'));
        }


    function syncUi() {
      const cur = exercises[exIdx];
      const isWarmupPhase = Boolean(cur && (cur.isWarmup || (phase === PH_REST && exIdx > 0 && exercises[exIdx - 1]?.isWarmup)) && phase !== 'done');
      if (document.body) {
        document.body.classList.toggle('bt-is-admin', isAdminWorkoutMode());
      }
      if (window.BtWarmupPreset && window.BtWarmupPreset.syncUi) {
        window.BtWarmupPreset.syncUi(isWarmupPhase);
      }

      badgeEl.classList.toggle('rest', phase === PH_REST);

         badgeEl.classList.toggle('prep', phase === PH_PREP);
            if (phase === PH_DONE) {
                badgeEl.textContent = '🏆 Готово!';
                setPillEl.textContent = 'Тренировка завершена';
                titleEl.textContent = 'Все упражнения выполнены';
                metaEl.textContent = 'Прогресс очищен. Можно вернуться в приложение.';
                timerEl.textContent = '00:00';
                updateMainBtn();
                return;
            }
            
                                    const fIdx = getFirstMainIdx();
            const mainTotal = Math.max(1, exercises.length - fIdx);
            const mainNum = Math.max(1, exIdx - fIdx + 1);
            badgeEl.textContent = phase === PH_PREP ? '⚡ Подготовка' : phase === PH_REST ? '😮‍💨 Отдых' : ('🔥 ' + cur.title);
            setPillEl.textContent = cur.isWarmup
                ? (cur.meta || 'Разминка')
                : ('Упр. ' + mainNum + '/' + mainTotal + ' · Подход ' + setNum + '/' + cur.sets);
                        titleEl.textContent = cur.isWarmup ? '' : (mainNum + '. ' + cur.title);
            metaEl.textContent = cur.isWarmup ? '' : (phase === PH_REST ? ('Отдых · далее: ' + cur.title) : (cur.meta || ''));

            renderChips((cur.pose && cur.pose.muscles) || []);
            if (phase === PH_REST && !cur.isWarmup) {


                nextTitle.textContent = cur.title;
                nextEl.classList.remove('hidden');
            } else {
                nextEl.classList.add('hidden');
            }
                                 const fullSpec = [cur.title, cur.technique, cur.propRaw].filter(Boolean).join(' ');
            const has3DAnim = !use3D || (window.BtMannequin3D && window.BtMannequin3D.hasAnimation(cur.animFile ? cur : fullSpec));

            let techCard = document.getElementById('tv-tech-fallback');
            if (!techCard && stageEl) {
   
                          
                        techCard = document.createElement('div');
                techCard.id = 'tv-tech-fallback';
                techCard.style.cssText = 'display:none;max-width:540px;margin:auto;padding:22px 24px;border-radius:18px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.45);text-align:left;line-height:1.6;box-shadow:0 12px 32px rgba(0,0,0,0.5);z-index:3;';
                stageEl.appendChild(techCard);
            }

            if ((phase === PH_WORK || phase === PH_PREP) && !has3DAnim) {
                svgHost.style.display = 'none';
                if (techCard) {
                    techCard.style.display = 'block';
                    techCard.innerHTML =
                        '<div style="font-size:12px;font-weight:800;color:#38bdf8;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">📋 Техника выполнения и дыхание</div>' +
                        '<div style="font-size:clamp(15px,2.8vw,19px);color:#f8fafc;">' + (cur.technique || 'Выполняйте движение плавно, подконтрольно, с выдохом на усилии.') + '</div>';
                }
            } else {
                svgHost.style.display = 'flex';
                if (techCard) techCard.style.display = 'none';
            }

            updateMainBtn();
        }


                if (voiceBtn) {
            voiceBtn.onclick = () => {
                VoiceCoach.muted = !VoiceCoach.muted;
                if (VoiceCoach.muted) VoiceCoach.stop();
            };
        }

                        let pseudoFs = false;
        function syncFsIcon() {
            const root = document.getElementById('tv-app-root');
            const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement || pseudoFs);
            const exp = document.getElementById('tv-fs-icon-expand');
            const cmp = document.getElementById('tv-fs-icon-compress');
            if (exp) exp.style.display = isFs ? 'none' : 'block';
            if (cmp) cmp.style.display = isFs ? 'block' : 'none';
            if (root) root.classList.toggle('is-fs-mode', isFs);
            window.dispatchEvent(new Event('resize'));
        }
        document.addEventListener('fullscreenchange', syncFsIcon);
        document.addEventListener('webkitfullscreenchange', syncFsIcon);

        fsBtn.onclick = () => {
            const el = document.documentElement;
            const isNativeFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
            const req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
            const exit = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;

            if (!isNativeFs && !pseudoFs) {
                pseudoFs = true;
                syncFsIcon();
                if (req) req.call(el).catch(() => {});
            } else {
                pseudoFs = false;
                if (isNativeFs && exit) exit.call(document).catch(() => {});
                syncFsIcon();
            }
        };


                (function initTvBgMusic() {
            const mPrev = document.getElementById('tv-music-prev');
            const mToggle = document.getElementById('tv-music-toggle');
            const mNext = document.getElementById('tv-music-next');
            if (!mToggle) return;

            const tracks = Array.from({ length: 14 }, (_, i) => `/audio/track-${i + 1}.mp3`);
            let tIdx = Math.max(0, Math.min(tracks.length - 1, Number(localStorage.getItem('bt_wp_idx') || 0)));
            const bgAudio = new Audio();
            bgAudio.preload = 'none';
            bgAudio.playsInline = true;
            let baseVol = 0.75;
            bgAudio.volume = baseVol;

            window._btTvMusicDuck = (duck) => {
                bgAudio.volume = duck ? 0.10 : baseVol;
            };


                                    const fsPrev = document.getElementById('tv-fs-m-prev');
            const fsToggle = document.getElementById('tv-fs-m-toggle');
            const fsNext = document.getElementById('tv-fs-m-next');
            const fsRepeat = document.getElementById('tv-fs-m-repeat');
            const fsStop = document.getElementById('tv-fs-m-stop');
            let repeatOne = localStorage.getItem('bt_wp_repeat_one') === '1';

            function syncMusicBtn() {
                const playing = !bgAudio.paused && Boolean(bgAudio.getAttribute('src'));
                mToggle.textContent = playing ? `⏸ Трек ${tIdx + 1}` : `🎵 Трек ${tIdx + 1}`;
                mToggle.style.borderColor = playing ? '#38bdf8' : '';
                const fsPlayIc = document.getElementById('tv-fs-m-icon-play');
                const fsPauseIc = document.getElementById('tv-fs-m-icon-pause');
                if (fsPlayIc) fsPlayIc.style.display = playing ? 'none' : 'block';
                if (fsPauseIc) fsPauseIc.style.display = playing ? 'block' : 'none';
                if (fsRepeat) {
                    fsRepeat.style.color = repeatOne ? '#38bdf8' : 'rgba(255,255,255,0.45)';
                    fsRepeat.style.filter = repeatOne
                        ? 'drop-shadow(0 0 6px #38bdf8)'
                        : 'drop-shadow(0 1px 3px rgba(0,0,0,0.9))';
                }
            }

            function playTrack(idx) {
                tIdx = (idx + tracks.length) % tracks.length;
                localStorage.setItem('bt_wp_idx', String(tIdx));
                bgAudio.src = tracks[tIdx];
                bgAudio.currentTime = 0;
                bgAudio.play().then(syncMusicBtn).catch(syncMusicBtn);
            }

            function stopMusic() {
                bgAudio.pause();
                bgAudio.currentTime = 0;
                bgAudio.removeAttribute('src');
                syncMusicBtn();
            }

            bgAudio.addEventListener('ended', () => {
                if (repeatOne) {
                    bgAudio.currentTime = 0;
                    bgAudio.play().catch(() => {});
                } else {
                    playTrack(tIdx + 1);
                }
            });
            bgAudio.addEventListener('error', () => playTrack(tIdx + 1));
            bgAudio.addEventListener('play', syncMusicBtn);
            bgAudio.addEventListener('pause', syncMusicBtn);

            mToggle.onclick = () => {
                if (!bgAudio.getAttribute('src')) playTrack(tIdx);
                else if (bgAudio.paused) bgAudio.play().catch(() => playTrack(tIdx));
                else bgAudio.pause();
            };
            mPrev.onclick = () => playTrack(bgAudio.currentTime > 4 ? tIdx : tIdx - 1);
            mNext.onclick = () => playTrack(tIdx + 1);

            if (fsToggle) fsToggle.onclick = mToggle.onclick;
            if (fsPrev) fsPrev.onclick = mPrev.onclick;
            if (fsNext) fsNext.onclick = mNext.onclick;
            if (fsRepeat) {
                fsRepeat.onclick = () => {
                    repeatOne = !repeatOne;
                    localStorage.setItem('bt_wp_repeat_one', repeatOne ? '1' : '0');
                    syncMusicBtn();
                };
            }
            if (fsStop) fsStop.onclick = stopMusic;

            syncMusicBtn();

        })();


        exitBtn.onclick = () => { VoiceCoach.stop(); persistProgress(); window.location.href = '/'; };

        toggleBtn.onclick = () => {
            if (finished) return;
            if (phase === PH_PREP) { startWork(); return; }
            if (phase === PH_REST) { startPrep(false); return; }
            paused = !paused;
            updateMainBtn();
            if (paused) { VoiceCoach.stop(); persistProgress(); } else { lastTick = performance.now(); }
        };
        document.getElementById('tv-prev-btn').onclick = () => {
            exIdx = (exIdx - 1 + exercises.length) % exercises.length;
            setNum = 1;
            preAnnounced = false; preWarmed = false; startSpoken = false;
            if (exercises[exIdx] && exercises[exIdx].isWarmup) { startWork(); } else { startPrep(true); }
        };
        document.getElementById('tv-next-btn').onclick = () => {
            exIdx = (exIdx + 1) % exercises.length;
            setNum = 1;
            preAnnounced = false; preWarmed = false; startSpoken = false;
            if (exercises[exIdx] && exercises[exIdx].isWarmup) { startWork(); } else { startPrep(true); }
        };



        let touchStartX = 0, touchStartY = 0, touchStartTime = 0;
        svgHost.addEventListener('pointerdown', (e) => {
            touchStartX = e.clientX;
            touchStartY = e.clientY;
            touchStartTime = Date.now();
        });
        svgHost.addEventListener('pointerup', (e) => {
            const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement || pseudoFs);
            if (!isFs) return;
            const dx = e.clientX - touchStartX;
            const dy = e.clientY - touchStartY;
            const dist = Math.hypot(dx, dy);
            if (dist < 12 && (Date.now() - touchStartTime) < 350) {
                toggleBtn.onclick();
                return;
            }
            if (Math.abs(dy) > 55 && Math.abs(dy) > Math.abs(dx) * 1.4) {
                const curEx = exercises[exIdx];
                if (curEx && curEx.isWarmup && !isAdminWorkoutMode()) return;
                if (dy < 0) document.getElementById('tv-next-btn').onclick();
                else document.getElementById('tv-prev-btn').onclick();
            }

        });


        function unlockSpeech() {
            try {
                if (VoiceCoach._ttsAudio && !VoiceCoach._ttsAudio.src) {
                    VoiceCoach._ttsAudio.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
                    VoiceCoach._ttsAudio.play().then(() => VoiceCoach._ttsAudio.pause()).catch(() => {});
                }
            } catch (e) { }
            if ('speechSynthesis' in window) {
                try {
                    const u = new SpeechSynthesisUtterance(' ');
                    u.volume = 0;
                    window.speechSynthesis.speak(u);
                } catch (e) { }
            }
            document.removeEventListener('pointerdown', unlockSpeech);
            document.removeEventListener('keydown', unlockSpeech);
        }

        document.addEventListener('pointerdown', unlockSpeech);
        document.addEventListener('keydown', unlockSpeech);

        window.addEventListener('beforeunload', persistProgress);
        syncUi();
        setTimeout(() => startPrep(true), 450);

        function frame(now) {
            const dt = (now - lastTick) * 0.001;
            lastTick = now;
            if (!paused && !finished) {
                animClock += dt;
                remaining -= dt;
                if (remaining <= 0) {
                    advancePhase();
                } else {
                    timerEl.textContent = formatSec(remaining);
                    const ceilSec = Math.ceil(remaining);
                    const cur = exercises[exIdx] || {};
                    const nextEx = exercises[exIdx + 1];
                    const noRestNext = phase === PH_WORK && cur.isWarmup && nextEx && (Number(cur.restSec) || 0) === 0;

                    if (noRestNext) {
                        const nextTitle = String(nextEx.title || '').replace(/\s*\/\s*/g, ' или ');
                        const hint = nextEx.voiceHint ? (' ' + nextEx.voiceHint) : '';
                        const announceText = 'Следующее: ' + nextTitle + '.' + hint;

                        // Тихо прогреваем кэш аудио на сервере заранее, чтобы не было сетевой задержки
                        if (!preWarmed && remaining <= 14.0 && remaining > 9.0) {
                            preWarmed = true;
                            fetch(`/api/tts?gender=${encodeURIComponent(VoiceCoach.gender)}&text=${encodeURIComponent(announceText)}`).catch(() => {});
                            fetch(`/api/tts?gender=${encodeURIComponent(VoiceCoach.gender)}&text=${encodeURIComponent('Начали!')}`).catch(() => {});
                        }

                        if (!preAnnounced && remaining <= 8.5 && remaining > 3.8) {
                            preAnnounced = true;
                            VoiceCoach.speak(announceText);
                        }
                    }

                    if ((phase === PH_REST || phase === PH_PREP || noRestNext) && ceilSec <= 3 && ceilSec >= 1 && ceilSec !== lastSpokenSec) {
                        lastSpokenSec = ceilSec;
                        playBeep(620);
                        const ruDigits = { 3: 'три', 2: 'два', 1: 'один' };
                        VoiceCoach.speak(ruDigits[ceilSec] || String(ceilSec));
                    }


                    if ((phase === PH_REST || phase === PH_PREP || noRestNext) && !startSpoken && remaining <= 0.45 && remaining > 0.05) {
                        startSpoken = true;
                        VoiceCoach.speak('Начали!');
                    }

                }

            }
                        
                           phaseEl.textContent = '';
             
                 let tplId = 'standing', factor = 0, alpha = 0;
            if (phase === PH_REST || finished) {
                tplId = 'rest';
                factor = 0.5 - 0.5 * Math.cos(animClock * 1.4);
                alpha = 0;
            } else {
                const cur = exercises[exIdx];
                tplId = (cur.pose && cur.pose.templateId) || 'standing';
                if (phase === PH_PREP) {
                    factor = (0.5 - 0.5 * Math.cos(animClock * 1.2)) * 0.5;
                    alpha = 0.55 + 0.25 * Math.max(0, Math.sin(animClock * 2.2));
                } else {
                    const wave = 0.5 - 0.5 * Math.cos(animClock * 2.5);
                    factor = wave;
                    alpha = 0.34 + 0.56 * Math.max(0, Math.sin(animClock * 2.5));
                    if (!paused) phaseEl.textContent = wave > 0.5 ? 'Выдох · Усилие' : 'Вдох · Возврат';
                }
            }
            


            if (use3D) {
                const curEx = exercises[exIdx] || {};
                const remMs = (phase === PH_WORK) ? Math.max(0, remaining * 1000) : 0;
                const fullSpec = [curEx.title, curEx.technique, curEx.propRaw].filter(Boolean).join(' ');
                const activeTitle = (phase === PH_WORK) ? (curEx.animFile ? curEx : (fullSpec || '')) : '__idle__';
                window.BtMannequin3D.update(activeTitle, factor, alpha, remMs, paused);
            }
 else {



                updateTvRig(refs, tplId, factor, isGold ? 'f' : 'm', isGold, alpha);
            }
            requestAnimationFrame(frame);

        }
        requestAnimationFrame(frame);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initWorkoutSession);
    else initWorkoutSession();
})();
