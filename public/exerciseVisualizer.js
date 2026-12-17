/* Shared browser-side exercise interpreter and FK renderer v2.0 */
(function (w) {
  'use strict';

  const NS = 'http://' + 'www.w3.org' + '/2000/svg';
  const L = { torso: 46, neck: 14, headR: 10, upperArm: 26, foreArm: 24, thigh: 34, shin: 34 };

  const RULES = [
    ['rest', /отдых|восстановлен|дыхательн[а-яёa-z0-9_]+\s+пауза/, 1],
    ['wall_squat', /присед.{0,30}стен|стен.{0,30}присед/, 0.97],
    ['wall_pushup', /отжиман.{0,30}(?:стен|вертикальн)|(?:стен|вертикальн).{0,30}отжиман/, 0.96],
    ['chair_dip', /обратн[а-яёa-z0-9_]*\s+отжиман|отжиман.{0,20}(?:стул|диван)/, 0.95],
    ['side_plank', /боков[а-яёa-z0-9_]*\s+планк/, 0.96],
    ['knee_plank', /планк.{0,30}колен/, 0.96],
    ['forearm_plank', /планк.{0,30}(?:предплеч|локт)/, 0.96],
    ['pushup', /отжиман/, 0.91],
    ['plank', /планк/, 0.85],
    ['bridge', /ягодичн[а-яёa-z0-9_]*\s+мост|мостик|подъ[её]м\s+таза\s+л[её]жа/, 0.96],
    ['bird_dog', /птиц[а-яёa-z0-9_]*[- ]собак|разноим[её]нн[а-яёa-z0-9_]+\s+рук.{0,20}ног/, 0.94],
    ['crunch', /скручиван|подъ[её]м.{0,20}(?:корпус|лопат)|велосипед/, 0.9],
    ['lunge', /выпад|зашагиван/, 0.92],
    ['squat', /присед/, 0.93],
    ['calf_raise', /подъ[её]м.{0,20}на\s+носк|икронож|ходьб.{0,15}(?:пятках|носках)/, 0.88],
    ['march_arms', /ходьб.{0,30}разведен.{0,20}рук|марш.{0,20}рук/, 0.93],
    ['march', /ходьб.{0,30}(?:месте|колен)|высок[а-яёa-z0-9_]+\s+колен|марширов/, 0.91],
    ['burpee', /бурпи|берпи/, 0.9],
    ['seated_knee', /колен.{0,20}к\s+груд.{0,20}сидя|подтягиван.{0,20}колен.{0,20}сидя/, 0.92],
    ['cat_cow', /кошач|кошка[- ]корова|прогиб.{0,20}четвереньк/, 0.92],
    ['lateral_bend', /боков[а-яёa-z0-9_]+\s+наклон|наклон.{0,20}в\s+сторон/, 0.88],
    ['row', /тяг.{0,30}(?:эспандер|резинк|гантел|к\s+живот)|гребл/, 0.88],
    ['curl', /бицепс|сгибан.{0,20}рук/, 0.85],
    ['overhead_press', /жим.{0,20}(?:над\s+голов|плеч)|армейск[а-яёa-z0-9_]+\s+жим/, 0.85],
    ['arm_raise', /разведен.{0,20}рук|подъ[её]м.{0,20}рук|махи.{0,20}рук/, 0.84],
    ['hinge', /доброе\s+утро|румынск|станов[а-яёa-z0-9_]+\s+тяг|наклон.{0,20}впер[её]д/, 0.84]
  ];

  const DEFAULT_MUSCLES = {
    wall_squat: ['quads', 'glutes'],
    squat: ['quads', 'glutes', 'hamstrings'],
    wall_pushup: ['chest', 'front_shoulder', 'triceps'],
    pushup: ['chest', 'front_shoulder', 'triceps', 'abs'],
    chair_dip: ['triceps', 'front_shoulder'],
    side_plank: ['obliques', 'abs', 'lower_back'],
    knee_plank: ['abs', 'lower_back', 'front_shoulder'],
    forearm_plank: ['abs', 'lower_back', 'glutes'],
    plank: ['abs', 'lower_back', 'front_shoulder'],
    bridge: ['glutes', 'hamstrings', 'lower_back'],
    bird_dog: ['lower_back', 'glutes', 'abs'],
    crunch: ['abs', 'obliques'],
    lunge: ['quads', 'glutes', 'hamstrings'],
    calf_raise: ['calves'],
    march_arms: ['quads', 'side_shoulder', 'front_shoulder'],
    march: ['quads', 'calves', 'abs'],
    burpee: ['quads', 'chest', 'abs', 'front_shoulder'],
    seated_knee: ['abs', 'quads'],
    cat_cow: ['lower_back', 'upper_back', 'abs'],
    lateral_bend: ['obliques', 'lower_back'],
    row: ['upper_back', 'lats', 'rear_shoulder', 'biceps'],
    curl: ['biceps', 'forearms'],
    overhead_press: ['front_shoulder', 'side_shoulder', 'triceps'],
    arm_raise: ['side_shoulder', 'front_shoulder'],
    hinge: ['hamstrings', 'glutes', 'lower_back']
  };
  const FK_POSES = {
    standing: {
      start: { px: 160, py: 120, torso: 180, shF: -5, elF: 10, shB: 5, elB: 10, hipF: 0, kneeF: 0, hipB: 0, kneeB: 0 },
      end:   { px: 160, py: 120, torso: 180, shF: -5, elF: 10, shB: 5, elB: 10, hipF: 0, kneeF: 0, hipB: 0, kneeB: 0 }
    },
    wall_squat: {
      prop: 'wall_left',
      start: { px: 128, py: 124, torso: 180, shF: 10, elF: 15, shB: 10, elB: 15, hipF: 15, kneeF: -15, hipB: 15, kneeB: -15 },
      end:   { px: 128, py: 158, torso: 180, shF: 25, elF: 15, shB: 25, elB: 15, hipF: 85, kneeF: -85, hipB: 85, kneeB: -85 }
    },
    squat: {
      start: { px: 160, py: 120, torso: 180, shF: 5, elF: 10, shB: 5, elB: 10, hipF: 0, kneeF: 0, hipB: 0, kneeB: 0 },
      end:   { px: 145, py: 155, torso: 155, shF: 75, elF: 15, shB: 75, elB: 15, hipF: 85, kneeF: -95, hipB: 85, kneeB: -95 }
    },
    wall_pushup: {
      prop: 'wall_right',
      start: { px: 152, py: 122, torso: 165, shF: 75, elF: 10, shB: 75, elB: 10, hipF: -15, kneeF: 0, hipB: -15, kneeB: 0 },
      end:   { px: 168, py: 126, torso: 150, shF: 12, elF: 112, shB: 12, elB: 112, hipF: -30, kneeF: 0, hipB: -30, kneeB: 0 }
    },
    pushup: {
      prop: 'mat',
      start: { px: 145, py: 152, torso: 105, shF: 15, elF: 5, shB: 15, elB: 5, hipF: -75, kneeF: 0, hipB: -75, kneeB: 0 },
      end:   { px: 145, py: 172, torso: 96, shF: -25, elF: 90, shB: -25, elB: 90, hipF: -84, kneeF: 0, hipB: -84, kneeB: 0 }
    },
    knee_plank: {
      prop: 'mat',
      start: { px: 145, py: 160, torso: 102, shF: 10, elF: 85, shB: 10, elB: 85, hipF: -50, kneeF: -85, hipB: -50, kneeB: -85 },
      end:   { px: 145, py: 158, torso: 104, shF: 10, elF: 85, shB: 10, elB: 85, hipF: -48, kneeF: -85, hipB: -48, kneeB: -85 }
    },
    forearm_plank: {
      prop: 'mat',
      start: { px: 145, py: 162, torso: 98, shF: 10, elF: 85, shB: 10, elB: 85, hipF: -82, kneeF: 0, hipB: -82, kneeB: 0 },
      end:   { px: 145, py: 160, torso: 100, shF: 10, elF: 85, shB: 10, elB: 85, hipF: -80, kneeF: 0, hipB: -80, kneeB: 0 }
    },
    side_plank: {
      prop: 'mat',
      start: { px: 145, py: 166, torso: 105, shF: -15, elF: 10, shB: 10, elB: 85, hipF: -45, kneeF: -85, hipB: -45, kneeB: -85 },
      end:   { px: 145, py: 156, torso: 108, shF: -15, elF: 10, shB: 10, elB: 85, hipF: -42, kneeF: -85, hipB: -42, kneeB: -85 }
    },
    plank: {
      prop: 'mat',
      start: { px: 145, py: 152, torso: 105, shF: 15, elF: 5, shB: 15, elB: 5, hipF: -75, kneeF: 0, hipB: -75, kneeB: 0 },
      end:   { px: 145, py: 150, torso: 106, shF: 15, elF: 5, shB: 15, elB: 5, hipF: -74, kneeF: 0, hipB: -74, kneeB: 0 }
    },
    bridge: {
      prop: 'mat',
      start: { px: 145, py: 186, torso: -90, shF: 85, elF: 5, shB: 85, elB: 5, hipF: 125, kneeF: -95, hipB: 125, kneeB: -95 },
      end:   { px: 145, py: 164, torso: -115, shF: 85, elF: 5, shB: 85, elB: 5, hipF: 95, kneeF: -85, hipB: 95, kneeB: -85 }
    },
    lunge: {
      prop: 'chair_left',
      start: { px: 155, py: 122, torso: 180, shF: -25, elF: 30, shB: 10, elB: 15, hipF: 15, kneeF: -10, hipB: -15, kneeB: -10 },
      end:   { px: 155, py: 145, torso: 178, shF: -35, elF: 45, shB: 15, elB: 20, hipF: 75, kneeF: -80, hipB: -25, kneeB: -75 }
    },
    march: {
      start: { px: 160, py: 120, torso: 180, shF: -20, elF: 35, shB: 25, elB: 35, hipF: -15, kneeF: -10, hipB: 10, kneeB: -15 },
      end:   { px: 160, py: 120, torso: 180, shF: 35, elF: 45, shB: -25, elB: 35, hipF: 80, kneeF: -95, hipB: -5, kneeB: 0 }
    },
    march_arms: {
      start: { px: 160, py: 120, torso: 180, shF: 75, elF: 15, shB: 75, elB: 15, hipF: -10, kneeF: -5, hipB: 10, kneeB: -10 },
      end:   { px: 160, py: 120, torso: 180, shF: 15, elF: 10, shB: -15, elB: 10, hipF: 65, kneeF: -80, hipB: 0, kneeB: 0 }
    }
  };
  Object.assign(FK_POSES, {
    seated_knee: {
      prop: 'chair_seat',
      start: { px: 145, py: 145, torso: 182, shF: -10, elF: 25, shB: -10, elB: 25, hipF: 85, kneeF: -85, hipB: 85, kneeB: -85 },
      end:   { px: 145, py: 145, torso: 175, shF: -10, elF: 25, shB: -10, elB: 25, hipF: 125, kneeF: -115, hipB: 85, kneeB: -85 }
    },
    row: {
      prop: 'chair_seat',
      start: { px: 145, py: 145, torso: 180, shF: 75, elF: 10, shB: 75, elB: 10, hipF: 85, kneeF: -85, hipB: 85, kneeB: -85 },
      end:   { px: 145, py: 145, torso: 185, shF: -20, elF: 95, shB: -20, elB: 95, hipF: 85, kneeF: -85, hipB: 85, kneeB: -85 }
    },
    cat_cow: {
      prop: 'mat',
      start: { px: 130, py: 155, torso: 96, shF: 0, elF: 0, shB: 0, elB: 0, hipF: 0, kneeF: -90, hipB: 0, kneeB: -90 },
      end:   { px: 130, py: 158, torso: 82, shF: 5, elF: 0, shB: 5, elB: 0, hipF: -5, kneeF: -90, hipB: -5, kneeB: -90 }
    },
    lateral_bend: {
      start: { px: 160, py: 120, torso: 180, shF: 0, elF: 5, shB: 0, elB: 5, hipF: 0, kneeF: 0, hipB: 0, kneeB: 0 },
      end:   { px: 160, py: 120, torso: 164, shF: -12, elF: 10, shB: 15, elB: 15, hipF: 0, kneeF: 0, hipB: 0, kneeB: 0 }
    },
    calf_raise: {
      start: { px: 160, py: 120, torso: 180, shF: 0, elF: 10, shB: 0, elB: 10, hipF: 0, kneeF: 0, hipB: 0, kneeB: 0 },
      end:   { px: 160, py: 112, torso: 180, shF: 5, elF: 10, shB: 5, elB: 10, hipF: 0, kneeF: 0, hipB: 0, kneeB: 0 }
    },
    burpee: {
      start: { px: 160, py: 120, torso: 180, shF: 0, elF: 10, shB: 0, elB: 10, hipF: 0, kneeF: 0, hipB: 0, kneeB: 0 },
      end:   { px: 145, py: 160, torso: 108, shF: 15, elF: 5, shB: 15, elB: 5, hipF: -52, kneeF: -85, hipB: -52, kneeB: -85 }
    },
    curl: {
      start: { px: 160, py: 120, torso: 180, shF: 0, elF: 10, shB: 0, elB: 10, hipF: 0, kneeF: 0, hipB: 0, kneeB: 0 },
      end:   { px: 160, py: 120, torso: 180, shF: 5, elF: 125, shB: 5, elB: 125, hipF: 0, kneeF: 0, hipB: 0, kneeB: 0 }
    },
    overhead_press: {
      start: { px: 160, py: 120, torso: 180, shF: 35, elF: 120, shB: 35, elB: 120, hipF: 0, kneeF: 0, hipB: 0, kneeB: 0 },
      end:   { px: 160, py: 120, torso: 180, shF: 170, elF: 10, shB: 170, elB: 10, hipF: 0, kneeF: 0, hipB: 0, kneeB: 0 }
    },
    arm_raise: {
      start: { px: 160, py: 120, torso: 180, shF: 5, elF: 10, shB: 5, elB: 10, hipF: 0, kneeF: 0, hipB: 0, kneeB: 0 },
      end:   { px: 160, py: 120, torso: 180, shF: 85, elF: 12, shB: 85, elB: 12, hipF: 0, kneeF: 0, hipB: 0, kneeB: 0 }
    },
    hinge: {
      start: { px: 160, py: 120, torso: 180, shF: 0, elF: 10, shB: 0, elB: 10, hipF: 0, kneeF: 0, hipB: 0, kneeB: 0 },
      end:   { px: 145, py: 124, torso: 115, shF: 10, elF: 10, shB: 10, elB: 10, hipF: 20, kneeF: -20, hipB: 20, kneeB: -20 }
    },
    chair_dip: {
      prop: 'chair_left',
      start: { px: 155, py: 142, torso: 175, shF: -25, elF: 15, shB: -25, elB: 15, hipF: 75, kneeF: -75, hipB: 75, kneeB: -75 },
      end:   { px: 160, py: 162, torso: 175, shF: -45, elF: 85, shB: -45, elB: 85, hipF: 85, kneeF: -75, hipB: 85, kneeB: -75 }
    },
    bird_dog: {
      prop: 'mat',
      start: { px: 130, py: 155, torso: 92, shF: 0, elF: 0, shB: 0, elB: 0, hipF: 0, kneeF: -90, hipB: 0, kneeB: -90 },
      end:   { px: 130, py: 155, torso: 92, shF: 95, elF: 5, shB: 0, elB: 0, hipF: 0, kneeF: -90, hipB: -88, kneeB: 0 }
    },
    crunch: {
      prop: 'mat',
      start: { px: 145, py: 186, torso: -90, shF: 120, elF: 90, shB: 120, elB: 90, hipF: 125, kneeF: -95, hipB: 125, kneeB: -95 },
      end:   { px: 145, py: 186, torso: -125, shF: 95, elF: 80, shB: 95, elB: 80, hipF: 125, kneeF: -95, hipB: 125, kneeB: -95 }
    }
  });

  function parseMuscleRegions(text) {
    const t = String(text || '').toLocaleLowerCase('ru'), found = [];
    const rules = [
      ['chest', /грудн|грудь|большая грудн/],
      ['front_shoulder', /передн.{0,18}дельт|передн.{0,18}плеч|плечев.{0,10}пояс/],
      ['side_shoulder', /средн.{0,18}дельт|боков.{0,18}плеч|средн.{0,18}пуч|плечи/],
      ['rear_shoulder', /задн.{0,18}(?:дельт|пуч|част.{0,8}плеч)/],
      ['upper_back', /трапец|ромбовид|верхн.{0,18}спин|спина\s*\(верх/],
      ['lats', /широчайш|боков.{0,18}спин|середин.{0,15}спин/],
      ['lower_back', /разгибател.{0,18}позвоноч|поясничн|нижн.{0,18}спин|стабилизатор.{0,15}спин|позвоночник/],
      ['abs', /прям.{0,18}мышц.{0,18}живот|пресс|передн.{0,18}поверхност.{0,18}живот|кор/],
      ['obliques', /кос.{0,18}мышц|боков.{0,18}(?:поверхност|област).{0,18}корпус/],
      ['biceps', /бицепс|передн.{0,18}поверхност.{0,18}плеча/],
      ['triceps', /трицепс|задн.{0,18}поверхност.{0,18}плеча/],
      ['forearms', /предплеч/], ['glutes', /ягодич/],
      ['quads', /квадрицепс|передн.{0,18}поверхност.{0,18}бедра|бедр|ноги/],
      ['hamstrings', /бицепс.{0,10}бедра|задн.{0,18}поверхност.{0,18}бедра|полусухожил|полуперепончат/],
      ['adductors', /приводящ|внутренн.{0,18}поверхност.{0,18}бедра/],
      ['abductors', /отводящ|наружн.{0,18}поверхност.{0,18}бедра/],
      ['calves', /икронож|камбаловид|задн.{0,18}поверхност.{0,18}голени|икр/],
      ['tibialis', /передн.{0,18}поверхност.{0,18}голени|передн.{0,18}большеберц/]
    ];
    rules.forEach(([id, re]) => { if (re.test(t)) found.push(id); });
    return found;
  }
  function normalize(ex) {
    ex = typeof ex === 'string' ? { title: ex } : (ex || {});
    const title = String(ex.title || ex.name || ex.exercise || '').trim();
    const technique = String(ex.technique || ex.instructions || ex.description || '').trim();
    const equipment = String(ex.propRaw || ex.equipment || ex.inventory || '').trim();
    const muscles = String(ex.targetMuscle || ex.muscleRaw || ex.muscles || ex.targetMuscles || '').trim();
    const titleText = title.toLocaleLowerCase('ru');
    const all = (title + ' ' + technique + ' ' + equipment).toLocaleLowerCase('ru');

    let hit = RULES.find(r => r[1].test(titleText)) || RULES.find(r => r[1].test(all));
    const family = hit && FK_POSES[hit[0]] ? hit[0] : null;
    const isStatic = /удержан|статич|планк/i.test(all);
    const props = [['wall', /стен/], ['chair', /стул|диван/], ['band', /эспандер|резинк/], ['dumbbell', /гантел/], ['mat', /коврик|пол/]];
    const groups = [['chest', /груд/], ['back', /спин|широчайш/], ['core', /пресс|кор|живот/], ['shoulders', /плеч/], ['arms', /бицепс|трицепс|рук/], ['glutes', /ягодиц/], ['legs', /бедр|квадрицепс|ног/], ['calves', /икр|голен/]];

    let muscleRegions = parseMuscleRegions(muscles);
    if (!muscleRegions.length && family && DEFAULT_MUSCLES[family]) {
      muscleRegions = DEFAULT_MUSCLES[family].slice();
    }

    return {
      title, technique, equipment, targetMuscle: muscles, family, isStatic,
      confidence: hit ? hit[2] : 0,
      supported: Boolean(family),
      prop: (props.find(x => x[1].test(equipment || all)) || ['none'])[0],
      muscles: groups.filter(x => x[1].test(muscles || all)).map(x => x[0]),
      muscleRegions
    };
  }

  function el(tag, attrs) {
    const n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(k => n.setAttribute(k, attrs[k]));
    return n;
  }
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  const boneEnd = (s, len, deg) => [s[0] + Math.sin(deg * Math.PI / 180) * len, s[1] + Math.cos(deg * Math.PI / 180) * len];

  function computeJoints(p) {
    const pelvis = [p.px, p.py];
    const sh = boneEnd(pelvis, L.torso, p.torso);
    const neck = boneEnd(sh, L.neck, p.torso);
    const head = boneEnd(neck, L.headR, p.torso);
    const elbowF = boneEnd(sh, L.upperArm, p.shF);
    const wristF = boneEnd(elbowF, L.foreArm, p.shF + p.elF);
    const elbowB = boneEnd(sh, L.upperArm, p.shB);
    const wristB = boneEnd(elbowB, L.foreArm, p.shB + p.elB);
    const kneeF = boneEnd(pelvis, L.thigh, p.hipF);
    const ankleF = boneEnd(kneeF, L.shin, p.hipF + p.kneeF);
    const kneeB = boneEnd(pelvis, L.thigh, p.hipB);
    const ankleB = boneEnd(kneeB, L.shin, p.hipB + p.kneeB);
    return { pelvis, sh, neck, head, elbowF, wristF, elbowB, wristB, kneeF, ankleF, kneeB, ankleB };
  }

  function renderProp(layer, type, front, color) {
    layer.innerHTML = '';
    const st = { stroke: color, 'stroke-opacity': '0.6', 'stroke-width': '2.2', fill: color, 'fill-opacity': '0.12' };
    if (type === 'wall_left' && !front) layer.appendChild(el('rect', { x: 106, y: 24, width: 8, height: 178, rx: 2, ...st }));
    else if (type === 'wall_right' && !front) layer.appendChild(el('rect', { x: 206, y: 24, width: 8, height: 178, rx: 2, ...st }));
    else if (type === 'mat') layer.appendChild(el('rect', { x: front ? 90 : 38, y: 198, width: front ? 140 : 244, height: 5, rx: 2, ...st }));
    else if (type === 'chair_seat' && !front) layer.appendChild(el('path', { d: 'M122,92 L122,154 L166,154 M126,154 L126,200 M162,154 L162,200', fill: 'none', ...st }));
    else if (type === 'chair_left' && !front) layer.appendChild(el('path', { d: 'M102,102 L102,156 L134,156 M106,156 L106,200 M130,156 L130,200', fill: 'none', ...st }));
  }

  function capsule(a, b, r1, r2) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len, mx = (a[0] + b[0]) * 0.5, my = (a[1] + b[1]) * 0.5, rm = (r1 + r2) * 0.55;
    const f = (x, y) => Number(x).toFixed(1) + ',' + Number(y).toFixed(1);
    return 'M' + f(a[0] + nx * r1, a[1] + ny * r1) + ' Q' + f(mx + nx * rm, my + ny * rm) + ' ' + f(b[0] + nx * r2, b[1] + ny * r2) +
      ' A' + r2 + ',' + r2 + ' 0 0 1 ' + f(b[0] - nx * r2, b[1] - ny * r2) + ' Q' + f(mx - nx * rm, my - ny * rm) + ' ' + f(a[0] - nx * r1, a[1] - ny * r1) +
      ' A' + r1 + ',' + r1 + ' 0 0 1 ' + f(a[0] + nx * r1, a[1] + ny * r1) + ' Z';
  }

  function offsetSeg(a, b, off) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    return [[a[0] - dy / len * off, a[1] + dx / len * off], [b[0] - dy / len * off, b[1] + dx / len * off]];
  }

  const ellipsePath = (cx, cy, rx, ry) => 'M' + (cx - rx) + ',' + cy + ' a' + rx + ',' + ry + ' 0 1 0 ' + (2 * rx) + ',0 a' + rx + ',' + ry + ' 0 1 0 ' + (-2 * rx) + ',0 Z';

  function makeSvg(label, front, color, propType) {
    const s = el('svg', { viewBox: '0 0 320 220', role: 'img', 'aria-label': label });
    s.appendChild(el('line', { x1: 14, y1: 202, x2: 306, y2: 202, stroke: color, 'stroke-opacity': '.35', 'stroke-dasharray': '5 5', 'stroke-width': 2 }));
    s.appendChild(el('ellipse', { cx: 160, cy: 202, rx: 55, ry: 4, fill: '#000', 'fill-opacity': '.35' }));
    const propsLayer = el('g', {}); renderProp(propsLayer, propType, front, color); s.appendChild(propsLayer);
    const far = el('g', { fill: color, 'fill-opacity': '.18', stroke: color, 'stroke-width': 1.2, 'stroke-linejoin': 'round', opacity: '.48' });
    const near = el('g', { fill: color, 'fill-opacity': '.42', stroke: color, 'stroke-width': 1.6, 'stroke-linejoin': 'round' });
    s.appendChild(far); s.appendChild(near);
    const f = {}, b = {};
    ['torso', 'neck', 'upperArm', 'foreArm', 'thigh', 'shin'].forEach(k => { f[k] = el('path', {}); near.appendChild(f[k]); });
    ['upperArm', 'foreArm', 'thigh', 'shin'].forEach(k => { b[k] = el('path', {}); far.appendChild(b[k]); });
    const head = el('circle', { r: L.headR, fill: color, 'fill-opacity': '.22', stroke: color, 'stroke-width': 2 }); near.appendChild(head);
    const dots = Array.from({ length: 6 }, () => { const d = el('circle', { r: 3.1, fill: color, stroke: '#06152d', 'stroke-width': 1.2 }); near.appendChild(d); return d; });
    const zones = {};
    ['chest', 'front_shoulder', 'side_shoulder', 'rear_shoulder', 'upper_back', 'lats', 'lower_back', 'abs', 'obliques', 'biceps', 'triceps', 'forearms', 'glutes', 'quads', 'hamstrings', 'adductors', 'abductors', 'calves', 'tibialis'].forEach(id => {
      zones[id] = el('path', { 'data-region': id, fill: '#fb923c', 'fill-opacity': '0', stroke: '#fde68a', 'stroke-opacity': '0', 'stroke-width': '.8' });
      s.appendChild(zones[id]);
    });
    return { s, front, f, b, head, dots, zones };
  }

  function draw(v, j) {
    let { pelvis, sh, neck, head, elbowF, wristF, elbowB, wristB, kneeF, ankleF, kneeB, ankleB } = j;
    if (v.front) {
      const mf = (pt, sign, sp) => [160 + sign * (sp + Math.abs(pt[0] - 155) * 0.45), pt[1]];
      pelvis = [160, pelvis[1]]; sh = [160, sh[1]]; neck = [160, neck[1]]; head = [160, head[1]];
      elbowF = mf(elbowF, -1, 15); wristF = mf(wristF, -1, 20); elbowB = mf(elbowB, 1, 15); wristB = mf(wristB, 1, 20);
      kneeF = mf(kneeF, -1, 12); ankleF = mf(ankleF, -1, 13); kneeB = mf(kneeB, 1, 12); ankleB = mf(ankleB, 1, 13);
    }
    const hipF = v.front ? [150, pelvis[1] + 2] : pelvis, hipB = v.front ? [170, pelvis[1] + 2] : pelvis;
    const shF = v.front ? [147, sh[1]] : sh, shB = v.front ? [173, sh[1]] : sh;
    v.f.torso.setAttribute('d', capsule(pelvis, sh, v.front ? 15 : 11, v.front ? 13 : 9));
    v.f.neck.setAttribute('d', capsule(sh, neck, 5, 4));
    v.f.upperArm.setAttribute('d', capsule(shF, elbowF, 6.5, 4.8)); v.f.foreArm.setAttribute('d', capsule(elbowF, wristF, 4.8, 3.6));
    v.f.thigh.setAttribute('d', capsule(hipF, kneeF, v.front ? 9.5 : 8.5, 5.8)); v.f.shin.setAttribute('d', capsule(kneeF, ankleF, 5.8, 3.8));
    v.b.upperArm.setAttribute('d', capsule(shB, elbowB, 6.5, 4.8)); v.b.foreArm.setAttribute('d', capsule(elbowB, wristB, 4.8, 3.6));
    v.b.thigh.setAttribute('d', capsule(hipB, kneeB, v.front ? 9.5 : 8.5, 5.8)); v.b.shin.setAttribute('d', capsule(kneeB, ankleB, 5.8, 3.8));
    v.head.setAttribute('cx', head[0]); v.head.setAttribute('cy', head[1]);
    [shF, elbowF, wristF, hipF, kneeF, ankleF].forEach((pt, i) => { v.dots[i].setAttribute('cx', pt[0]); v.dots[i].setAttribute('cy', pt[1]); });
    drawZones(v, pelvis, sh, shF, elbowF, wristF, hipF, kneeF, ankleF);
  }
  function drawZones(v, pelvis, sh, shF, elbowF, wristF, hipF, kneeF, ankleF) {
    const m = a => [320 - a[0], a[1]], mid = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
    const zone = (id, a, b, r1, r2, off = 0) => {
      const s = off ? offsetSeg(a, b, off) : [a, b];
      v.zones[id].setAttribute('d', capsule(s[0], s[1], r1, r2) + (v.front ? ' ' + capsule(m(s[0]), m(s[1]), r1, r2) : ''));
    };
    const patch = (id, cx, cy, rx, ry) => v.zones[id].setAttribute('d', ellipsePath(cx, cy, rx, ry) + (v.front ? ' ' + ellipsePath(320 - cx, cy, rx, ry) : ''));
    if (v.front) {
      const midY = mix(sh[1], pelvis[1], 0.5);
      patch('chest', 152, mix(sh[1], pelvis[1], 0.25), 5.2, 6.8); patch('abs', 160, midY + 4, 4.8, 10.5);
      patch('obliques', 146, midY + 3, 2.3, 8.5); patch('front_shoulder', 150, sh[1] + 2, 4.0, 5.8); patch('side_shoulder', 145, sh[1] + 5, 2.8, 4.4);
      zone('biceps', shF, elbowF, 2.8, 2.1, -2.2); zone('forearms', elbowF, wristF, 2.4, 1.8, -1.2);
      zone('quads', hipF, kneeF, 5.2, 3.6, -1.2); zone('adductors', hipF, kneeF, 2.1, 1.6, -3.4); zone('abductors', hipF, kneeF, 2.0, 1.5, 3.2);
      zone('calves', kneeF, ankleF, 2.8, 2, -1.1); zone('tibialis', kneeF, ankleF, 1.8, 1.3, 2.1);
    } else {
      zone('chest', mid(sh, pelvis, 0.13), mid(sh, pelvis, 0.39), 3.2, 4, -4.2); zone('upper_back', mid(sh, pelvis, 0.08), mid(sh, pelvis, 0.47), 3.8, 4.8, 3.4);
      zone('lats', mid(sh, pelvis, 0.36), mid(sh, pelvis, 0.76), 3.7, 3.1, 5.2); zone('lower_back', mid(sh, pelvis, 0.57), pelvis, 2.6, 2.2, 2.5);
      zone('glutes', pelvis, mid(pelvis, kneeF, 0.28), 5.4, 4.0, 2.2); zone('quads', hipF, kneeF, 3.6, 2.8, -2.2); zone('hamstrings', hipF, kneeF, 3.6, 2.8, 2.2);
      zone('calves', kneeF, ankleF, 2.5, 1.8, 2.0); zone('biceps', shF, elbowF, 2.5, 1.8, -2.1); zone('triceps', shF, elbowF, 2.6, 1.9, 2.2);
      zone('forearms', elbowF, wristF, 2, 1.5, -1.4); zone('front_shoulder', shF, mid(shF, elbowF, 0.45), 3.2, 2.4, -2.2);
      zone('rear_shoulder', shF, mid(shF, elbowF, 0.45), 3.2, 2.4, 2.2); zone('obliques', mid(sh, pelvis, 0.48), mid(sh, pelvis, 0.82), 2.1, 1.9, -2.2);
    }
  }

  function create(ex, opts) {
    const model = normalize(ex), host = opts && opts.host; if (!host) throw Error('ExerciseVisualizer.create requires host');
    const color = opts && opts.theme === 'gold' ? '#fbbf24' : '#38bdf8'; host.innerHTML = '';
    const poseSpec = model.supported ? FK_POSES[model.family] : FK_POSES.standing;
    const propType = poseSpec.prop || model.prop;
    const wrap = document.createElement('div'); wrap.className = 'bb-ev-views';
    const views = [makeSvg('Вид сбоку', false, color, propType), makeSvg('Вид спереди', true, color, propType)];
    views.forEach((v, i) => {
      const p = document.createElement('div'); p.className = 'bb-ev-panel';
      const c = document.createElement('span'); c.className = 'bb-ev-caption'; c.textContent = i ? 'СПЕРЕДИ' : 'СБОКУ';
      p.appendChild(c); p.appendChild(v.s); wrap.appendChild(p);
    });
      end:   { px: 1    const names = { chest: 'Грудь', front_shoulder: 'Передняя дельта', side_shoulder: 'Средняя дельта', rear_shoulder: 'Задняя дельта', upper_back: 'Верх спины', lats: 'Широчайшие', lower_back: 'Поясница', abs: 'Пресс', obliques: 'Косые мышцы', biceps: 'Бицепс', triceps: 'Трицепс', forearms: 'Предплечья', glutes: 'Ягодичные', quads: 'Квадрицепс', hamstrings: 'Задняя поверхность бедра', adductors: 'Внутренняя поверхность бедра', abductors: 'Наружная поверхность бедра', calves: 'Икроножные', tibialis: 'Передняя поверхность голени' };68, py: 126, torso: 150, shF: 12, elF: 112, shB: 12, elB: 112, hipF: -30, kneeF: 0, hipB: -30, kneeB: 0 }
    if (model.muscleRegions.length) {
      const leg = document.createElement('div'); leg.className = 'bb-ev-legend';
      leg.textContent = 'Работающие зоны: ' + model.muscleRegions.map(id => names[id]).filter(Boolean).join(' · ');
      wrap.appendChild(leg);
    }

    const style = document.createElement('style');
    style.textContent = '.bb-ev-views{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;height:100%;min-height:180px}' +
      '.bb-ev-panel{position:relative;min-width:0;min-height:0;border:1px solid rgba(125,211,252,.2);border-radius:12px;background:linear-gradient(160deg,rgba(8,28,52,.9),rgba(2,8,23,.7));overflow:hidden}' +
      '.bb-ev-panel svg{width:100%;height:100%;display:block}.bb-ev-caption{position:absolute;top:7px;left:8px;z-index:1;font:700 10px system-ui;letter-spacing:.12em;color:rgba(226,242,255,.7)}' +
      '.bb-ev-legend{grid-column:1/-1;margin-top:6px;padding:7px 10px;border:1px solid rgba(251,146,60,.35);border-radius:8px;color:#fed7aa;background:rgba(124,45,18,.18);font:600 11px/1.45 system-ui}' +
      '.bb-ev-status{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;color:#fecaca;font:600 13px/1.45 system-ui;background:rgba(2,8,23,.82);z-index:3}';
    host.appendChild(wrap); host.appendChild(style);
    let status = null;
    if (!model.supported || model.confidence < 0.72) {
      status = document.createElement('div'); status.className = 'bb-ev-status';
      status.textContent = 'Движение не распознано с достаточной уверенностью.'; host.appendChild(status);
    }
    const lerpPose = (a, b, t) => Object.keys(a).reduce((acc, k) => (acc[k] = mix(a[k], b[k], t), acc), {});
    function update(progress, effort, resting) {
      if (status) return;
      let t = resting ? 0 : smooth(Math.max(0, Math.min(1, progress || 0)));
      if (!resting && model.isStatic) t = 0.88 + 0.12 * t;
      const joints = computeJoints(lerpPose(poseSpec.start, poseSpec.end, t));
      views.forEach(v => {
        draw(v, joints);
        Object.entries(v.zones).forEach(([id, node]) => {
          const act = model.muscleRegions.includes(id);
          node.setAttribute('fill-opacity', act ? (0.45 + 0.35 * t).toFixed(2) : '0');
          node.setAttribute('stroke-opacity', act ? '0.95' : '0');
        });
      });
    }
    if (!status) update(0, 0, false);
    return { model, update, destroy() { host.innerHTML = ''; } };
  }
  w.ExerciseVisualizer = { version: '2.0.0', normalize, classify: normalize, create, parseMuscleRegions };
})(window);
