(function () {
    'use strict';

    const PLAN_KEY = 'bb_workout_plan';
    const STATE_KEY = 'bb_workout_state';
    const NS = 'http://www.' + 'w3.org/2000/svg';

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
    function svgEl(tag, attrs) {
        const el = document.createElementNS(NS, tag);
        if (attrs) for (const k in attrs) el.setAttribute(k, attrs[k]);
        return el;
    }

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
        else if (/доброе\s+утро|наклон\w*\s+вперёд/.test(text)) id = 'good_morning';
        else if (/подтягиван/.test(text)) id = 'pullup';

        const base = KEY_POSES[id] || KEY_POSES.standing;
        return {
            templateId: id,
            muscles: base.muscles,
            prop: base.prop
        };
    }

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

    function footShape(ankle, foot) {
        const dx = foot.x - ankle.x, dy = foot.y - ankle.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len, uy = dy / len;
        const nx = -uy, ny = ux;
        const heelX = ankle.x - ux * 4, heelY = ankle.y - uy * 4;
        const toeX = ankle.x + ux * 15, toeY = ankle.y + uy * 15;
        return (
            'M' + (heelX - nx * 2).toFixed(1) + ',' + (heelY - ny * 2).toFixed(1) +
            ' L' + (toeX - nx * 1.5).toFixed(1) + ',' + (toeY - ny * 1.5).toFixed(1) +
            ' Q' + (toeX + ux * 3 + nx * 1.5).toFixed(1) + ',' + (toeY + uy * 3 + ny * 1.5).toFixed(1) +
            ' ' + (toeX + nx * 3.5).toFixed(1) + ',' + (toeY + ny * 3.5).toFixed(1) +
            ' L' + (heelX + nx * 3.5).toFixed(1) + ',' + (heelY + ny * 3.5).toFixed(1) + ' Z'
        );
    }

    function segCapsule(p1, p2, r, offsetN, scaleLen) {
        const dx = p2.x - p1.x, dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const cx = (p1.x + p2.x) * 0.5 + nx * (offsetN || 0);
        const cy = (p1.y + p2.y) * 0.5 + ny * (offsetN || 0);
        const ang = (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1);
        return { cx, cy, w: len * (scaleLen || 0.72), h: r * 2, ang };
    }
    function buildTvSvgShell() {
        const svg = svgEl('svg', { viewBox: '0 0 320 220', xmlns: NS });
        const defs = svgEl('defs');
        const glow = svgEl('filter', { id: 'tv-glow', x: '-40%', y: '-40%', width: '180%', height: '180%' });
        glow.appendChild(svgEl('feGaussianBlur', { stdDeviation: '5.5' }));
        defs.appendChild(glow);
        svg.appendChild(defs);

        const floor = svgEl('line', { x1: '20', y1: '196', x2: '300', y2: '196', stroke: '#38bdf8', 'stroke-opacity': '0.35', 'stroke-width': '2', 'stroke-dasharray': '6 4' });
        const shadow = svgEl('ellipse', { cx: '160', cy: '197', rx: '60', ry: '4', fill: 'rgba(0,0,0,0.5)' });
        svg.appendChild(floor); svg.appendChild(shadow);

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

        const body = svgEl('g', { fill: '#06152d', stroke: '#38bdf8', 'stroke-width': '1.9', 'stroke-linejoin': 'round', 'paint-order': 'stroke fill' });
        const farGroup = svgEl('g', { opacity: '0.45' });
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

        const glowGroup = svgEl('g', { stroke: 'none' });
        const glowSlots = [];
        for (let i = 0; i < 8; i++) {
            const e1 = svgEl('rect', { rx: '7', filter: 'url(#tv-glow)', display: 'none' });
            const e2 = svgEl('rect', { rx: '3.5', fill: 'rgba(255,140,150,0.92)', display: 'none' });
            glowGroup.appendChild(e1); glowGroup.appendChild(e2);
            glowSlots.push({ e1, e2 });
        }

        body.appendChild(farGroup);
        body.appendChild(nearGroup);
        body.appendChild(glowGroup);
        svg.appendChild(body);
        return { svg, body, parts, props, glowSlots, shadow, floor };
    }
    function parsePts(str) {
        const keys = ['head', 'neck', 'sh', 'el', 'wr', 'hip', 'kn', 'an'];
        const out = {};
        str.split(' ').forEach((pair, i) => {
            const p = pair.split(',');
            out[keys[i]] = { x: Number(p[0]), y: Number(p[1]) };
        });
        return out;
    }

    function lerpP(p1, p2, f) {
        return { x: p1.x + (p2.x - p1.x) * f, y: p1.y + (p2.y - p1.y) * f };
    }

    function updateTvRig(refs, pose, factor, sex, isGold, effort) {
        const tplId = (pose && pose.templateId && KEY_POSES[pose.templateId]) ? pose.templateId : 'standing';
        const raw = KEY_POSES[tplId];
        const a = parsePts(raw.a), b = parsePts(raw.b);
        const J = {};
        Object.keys(a).forEach(k => { J[k] = lerpP(a[k], b[k], factor); });

        const knR_b = raw.knR_b ? parsePts('0,0 0,0 0,0 0,0 0,0 0,0 ' + raw.knR_b + ' 0,0').kn : b.kn;
        const anR_b = raw.anR_b ? parsePts('0,0 0,0 0,0 0,0 0,0 0,0 0,0 ' + raw.anR_b).an : b.an;
        const knR = lerpP(a.kn, knR_b, factor);
        const anR = lerpP(a.an, anR_b, factor);

        const neon = isGold ? '#fbbf24' : '#38bdf8';
        const solidFill = isGold ? '#291204' : '#06152d';
        const f = sex === 'f';

        refs.body.setAttribute('stroke', neon);
        refs.body.setAttribute('fill', solidFill);
        refs.floor.setAttribute('stroke', neon);

        for (const k in refs.props) refs.props[k].setAttribute('display', 'none');
        if (pose.prop && refs.props[pose.prop]) {
            refs.props[pose.prop].setAttribute('display', 'inline');
            if (pose.prop === 'dumbbell') {
                refs.props[pose.prop].setAttribute('transform', 'translate(' + J.wr.x.toFixed(1) + ',' + J.wr.y.toFixed(1) + ')');
            }
        }

        const minX = Math.min(J.an.x, anR.x, J.hip.x, J.sh.x, J.head.x) - 12;
        const maxX = Math.max(J.an.x, anR.x, J.hip.x, J.sh.x, J.head.x) + 16;
        refs.shadow.setAttribute('cx', ((minX + maxX) / 2).toFixed(1));
        refs.shadow.setAttribute('rx', Math.max(28, (maxX - minX) / 2).toFixed(1));

        const off = { x: -4, y: -2 };
        const shR = { x: J.sh.x + off.x, y: J.sh.y + off.y };
        const elRs = { x: J.el.x + off.x, y: J.el.y + off.y };
        const wrRs = { x: J.wr.x + off.x, y: J.wr.y + off.y };
        const hipR = { x: J.hip.x + off.x, y: J.hip.y + off.y };
        const knRs = { x: knR.x + off.x, y: knR.y + off.y };
        const anRs = { x: anR.x + off.x, y: anR.y + off.y };

        refs.parts.thighR.setAttribute('d', limbPath(hipR, knRs, f ? 10.2 : 9.8, f ? 5.8 : 5.4, 2.0));
        refs.parts.shinR.setAttribute('d', limbPath(knRs, anRs, f ? 5.6 : 5.2, 3.4, -1.8));
        refs.parts.footR.setAttribute('d', footShape(anRs, { x: anRs.x + 14, y: anRs.y }));
        refs.parts.upperArmR.setAttribute('d', limbPath(shR, elRs, f ? 5.2 : 6.6, f ? 3.8 : 4.4, 1.2));
        refs.parts.foreArmR.setAttribute('d', limbPath(elRs, wrRs, f ? 3.6 : 4.2, 2.6, 0.8));

        refs.parts.neck.setAttribute('d', limbPath(J.sh, J.neck, 4.8, 3.8, 0));
        refs.parts.torso.setAttribute('d', limbPath(J.sh, J.hip, f ? 9.0 : 12.8, f ? 11.8 : 9.6, f ? -2.0 : 1.8));
        refs.parts.thighL.setAttribute('d', limbPath(J.hip, J.kn, f ? 10.4 : 10.0, f ? 5.8 : 5.4, 2.2));
        refs.parts.shinL.setAttribute('d', limbPath(J.kn, J.an, f ? 5.6 : 5.4, 3.4, -1.8));
        refs.parts.footL.setAttribute('d', footShape(J.an, { x: J.an.x + 14, y: J.an.y }));
        refs.parts.upperArmL.setAttribute('d', limbPath(J.sh, J.el, f ? 5.4 : 6.8, f ? 3.8 : 4.4, 1.4));
        refs.parts.foreArmL.setAttribute('d', limbPath(J.el, J.wr, f ? 3.6 : 4.2, 2.6, 0.8));

        refs.parts.head.setAttribute('cx', J.head.x.toFixed(1));
        refs.parts.head.setAttribute('cy', J.head.y.toFixed(1));
        if (f) {
            const hx = J.head.x, hy = J.head.y;
            refs.parts.ponytail.setAttribute('d', 'M' + (hx - 7).toFixed(1) + ',' + (hy - 3).toFixed(1) + ' Q' + (hx - 20).toFixed(1) + ',' + (hy + 4).toFixed(1) + ' ' + (hx - 14).toFixed(1) + ',' + (hy + 19).toFixed(1));
        } else {
            refs.parts.ponytail.setAttribute('d', '');
        }

        const midBack = lerpP(J.sh, J.hip, 0.35);
        const segs = {
            chest: [segCapsule(J.sh, J.hip, 7, 4.5, 0.65)],
            back: [segCapsule(J.sh, J.hip, 7.5, -5.5, 0.78)],
            upper_back: [segCapsule(J.sh, midBack, 6.5, -5, 0.85)],
            core: [segCapsule(J.sh, J.hip, 6.5, 2, 0.62)],
            shoulders: [segCapsule(J.sh, J.el, 5.5, 0, 0.5)],
            triceps: [segCapsule(J.sh, J.el, 4.8, -3.2, 0.72)],
            biceps: [segCapsule(J.sh, J.el, 4.8, 3.2, 0.72)],
            glutes: [segCapsule(J.hip, J.kn, 7.8, -4.5, 0.55)],
            quads: [segCapsule(J.hip, J.kn, 7.0, 3.8, 0.74)],
            hamstrings: [segCapsule(J.hip, J.kn, 7.0, -3.8, 0.74)],
            calves: [segCapsule(J.kn, J.an, 4.8, -2.8, 0.68)]
        };

        const op = (0.45 + effort * 0.5).toFixed(2);
        let slot = 0;
        (pose.muscles || []).forEach(m => {
            (segs[m] || []).forEach(c => {
                if (slot >= refs.glowSlots.length) return;
                const s = refs.glowSlots[slot++];
                const tr = 'rotate(' + c.ang + ' ' + c.cx.toFixed(1) + ' ' + c.cy.toFixed(1) + ')';
                s.e1.setAttribute('display', 'inline');
                s.e1.setAttribute('x', (c.cx - c.w * 0.5).toFixed(1)); s.e1.setAttribute('y', (c.cy - c.h * 0.5).toFixed(1));
                s.e1.setAttribute('width', c.w.toFixed(1)); s.e1.setAttribute('height', c.h.toFixed(1));
                s.e1.setAttribute('fill', 'rgba(255,30,56,' + op + ')'); s.e1.setAttribute('transform', tr);

                s.e2.setAttribute('display', 'inline');
                s.e2.setAttribute('x', (c.cx - c.w * 0.35).toFixed(1)); s.e2.setAttribute('y', (c.cy - c.h * 0.25).toFixed(1));
                s.e2.setAttribute('width', (c.w * 0.7).toFixed(1)); s.e2.setAttribute('height', (c.h * 0.5).toFixed(1));
                s.e2.setAttribute('transform', tr);
            });
        });
        for (let i = slot; i < refs.glowSlots.length; i++) {
            refs.glowSlots[i].e1.setAttribute('display', 'none');
            refs.glowSlots[i].e2.setAttribute('display', 'none');
        }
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

        const refs = buildTvSvgShell();
        svgHost.appendChild(refs.svg);

        const restPose = KEY_POSES.rest;
        exercises.forEach(ex => { ex.pose = resolveExerciseSpec(ex); });

        const saved = loadJson(STATE_KEY);
        let exIdx = (saved && Number.isInteger(saved.exIdx) && exercises[saved.exIdx]) ? saved.exIdx : 0;
        let setNum = (saved && saved.setNum >= 1) ? saved.setNum : 1;
        let isRest = Boolean(saved && saved.isRest);
        let remaining = (saved && saved.remaining > 0) ? saved.remaining : exercises[exIdx].workSec;
        let paused = false, finished = false, lastSpokenSec = -1, animClock = 0, lastTick = performance.now();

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
            const curPose = (isRest || finished) ? restPose : (exercises[exIdx].pose || restPose);
            phaseEl.textContent = finished ? '🏆 Завершено' : paused ? '⏸ Пауза' : isRest ? 'Вдох и выдох · Отдых' : (wave > 0.5 ? 'Выдох · Усилие' : 'Вдох · Возврат');
            updateTvRig(refs, curPose, wave, isGold ? 'f' : 'm', isGold, effort);
            requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initWorkoutSession);
    else initWorkoutSession();
})();
