/* Модуль непрерывной 3D-разминки «Баланс Тела» */
(function (w) {
  'use strict';

  const WARMUP_EXERCISES = [
    {
      title: 'Ходьба на месте',
      sets: 1, meta: 'Разминка · 1 / 16', workSec: 60, restSec: 0,
      technique: 'Спокойная ходьба, дыхание ровное.',
      propRaw: '', muscleRaw: 'Кардио',
      animFile: 'Walking.fbx', isWarmup: true
    },
    {
      title: 'Жонглирование ногами',
      sets: 1, meta: 'Разминка · 2 / 16', workSec: 60, restSec: 0,
      technique: 'Поочерёдный подъём колен, как жонглирование мячом.',
      propRaw: '', muscleRaw: 'Ноги',
      animFile: 'Kneeing Soccerball.fbx', isWarmup: true
    },
    {
      title: 'Приставные шаги в стороны',
      sets: 1, meta: 'Разминка · 3 / 16', workSec: 60, restSec: 0,
      technique: 'Прыжки в стороны приставными шагами.',
      propRaw: '', muscleRaw: 'Кардио',
      animFile: 'Quick Steps.fbx', isWarmup: true
    },
    {
      title: 'Перекрёстный шаг',
      sets: 1, meta: 'Разминка · 4 / 16', workSec: 60, restSec: 0,
      technique: 'Боковые пробежки, одна нога заходит за другую.',
      propRaw: '', muscleRaw: 'Ноги',
      animFile: 'jog strafe left.fbx', isWarmup: true
    },
    {
      title: 'Разминка шеи',
      sets: 1, meta: 'Разминка · 5 / 16', workSec: 120, restSec: 0,
      technique: 'Плавные наклоны и вращения головой.',
      propRaw: '', muscleRaw: 'Шея',
      animFile: 'Neck Stretching.fbx', isWarmup: true
    },
    {
      title: 'Разминка рук и плеч',
      sets: 1, meta: 'Разминка · 6 / 16', workSec: 60, restSec: 0,
      technique: 'Круговой разогрев рук и плеч.',
      propRaw: '', muscleRaw: 'Руки и плечи',
      animFile: 'Arm Stretching.fbx', isWarmup: true
    },
    {
      title: 'Повороты корпуса',
      sets: 1, meta: 'Разминка · 7 / 16', workSec: 60, restSec: 0,
      technique: 'Пружинящие повороты корпуса.',
      propRaw: '', muscleRaw: 'Талия и кор',
      animFile: 'Cross Jumps Rotation.fbx', isWarmup: true
    },
    {
      title: 'Прыжки на носках',
      sets: 1, meta: 'Разминка · 8 / 16', workSec: 60, restSec: 0,
      technique: 'Лёгкие прыжки на носках, ноги вместе.',
      propRaw: '', muscleRaw: 'Кардио',
      animFile: 'Cross Jumps.fbx', isWarmup: true
    },
    {
      title: 'Прыжки на месте',
      sets: 1, meta: 'Разминка · 9 / 16', workSec: 60, restSec: 0,
      technique: 'Прыжки с вытяжением вверх.',
      propRaw: '', muscleRaw: 'Кардио',
      animFile: 'Jump.fbx', isWarmup: true
    },
    {
      title: 'Планка-паук',
      sets: 1, meta: 'Разминка · 10 / 16', workSec: 45, restSec: 0,
      technique: 'Динамическая планка, шаги ногами.',
      propRaw: '', muscleRaw: 'Кор',
      animFile: 'Pike Walk.fbx', isWarmup: true
    },
    {
      title: 'Отжимания',
      sets: 1, meta: 'Разминка · 11 / 16', workSec: 30, restSec: 0,
      technique: '10 отжиманий, корпус ровный.',
      propRaw: '', muscleRaw: 'Грудь и руки',
      animFile: 'Push Up.fbx', isWarmup: true
    },
    {
      title: 'Бег с высоким подниманием бедра',
      sets: 1, meta: 'Разминка · 12 / 16', workSec: 60, restSec: 0,
      technique: 'Поочерёдный высокий подъём колен.',
      propRaw: '', muscleRaw: 'Ноги и пульс',
      animFile: 'Does_high_knees.fbx', isWarmup: true
    },
    {
      title: 'Глубокие выпады',
      sets: 1, meta: 'Разминка · 13 / 16', workSec: 60, restSec: 0,
      technique: 'Глубокий выпад на ногу, чередование.',
      propRaw: '', muscleRaw: 'Ноги',
      animFile: 'esquiva 3.fbx', isWarmup: true
    },
    {
      title: 'Боковой бег',
      sets: 1, meta: 'Разминка · 14 / 16', workSec: 60, restSec: 0,
      technique: 'Бег приставными шагами в сторону.',
      propRaw: '', muscleRaw: 'Кардио',
      animFile: 'goalkeeper sidestep.fbx', isWarmup: true
    },
    {
      title: 'Пресс лёжа',
      sets: 1, meta: 'Разминка · 15 / 16', workSec: 60, restSec: 0,
      technique: 'Скручивания лёжа, локоть к колену, чередование.',
      propRaw: '', muscleRaw: 'Пресс',
      animFile: 'Start Bicycle Sit Up.fbx', isWarmup: true
    },
    {
      title: 'Подъёмы корпуса',
      sets: 1, meta: 'Разминка · 16 / 16', workSec: 60, restSec: 30,
      technique: 'Подъёмы корпуса из положения лёжа.',
      propRaw: '', muscleRaw: 'Пресс',
      animFile: 'Situps.fbx', isWarmup: true
    }
  ];

  w.BtWarmupPreset = {
    getExercises() {
      return WARMUP_EXERCISES.map((ex) => ({ ...ex }));
    },
    prependToPlan(mainExercises) {
      const list = Array.isArray(mainExercises) ? mainExercises : [];
      if (list.some((it) => it && it.isWarmup)) return list;

      const mainFiles = new Set(
        list.map((it) => (it && it.animFile ? String(it.animFile).toLowerCase() : '')).filter(Boolean)
      );
      const mainTitles = list.map((it) => String((it && it.title) || '').toLowerCase()).join(' ');

      const skipByTitle = (warm) => {
        const t = String(warm.title || '').toLowerCase();
        if (/пресс|скручиван|сит-?ап/.test(t) && /пресс|скручиван|сит-?ап/.test(mainTitles)) return true;
        if (/отжиман/.test(t) && /отжиман/.test(mainTitles)) return true;
        if (/присед/.test(t) && /присед/.test(mainTitles)) return true;
        if (/планк/.test(t) && /планк/.test(mainTitles)) return true;
        return false;
      };

      const filtered = this.getExercises().filter((warm) => {
        const f = String(warm.animFile || '').toLowerCase();
        if (f && mainFiles.has(f)) return false;
        if (skipByTitle(warm)) return false;
        return true;
      });

      return [...filtered, ...list];
    }
  };
})(window);
