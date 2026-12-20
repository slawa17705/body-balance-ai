/* Модуль непрерывной 3D-разминки «Баланс Тела» */
(function (w) {
  'use strict';

  const WARMUP_EXERCISES = [
    {
      title: 'Ходьба на месте',
      sets: 1, meta: 'Разминка · 1 / 17', workSec: 60, restSec: 0,
      technique: 'Спокойная ходьба, дыхание ровное.',
      propRaw: '', muscleRaw: 'Кардио',
      animFile: 'Walking.fbx', isWarmup: true
    },
    {
      title: 'Жонглирование ногами',
      sets: 1, meta: 'Разминка · 2 / 17', workSec: 60, restSec: 0,
      technique: 'Поочерёдный подъём колен, как жонглирование мячом.',
      propRaw: '', muscleRaw: 'Ноги',
      animFile: 'Kneeing Soccerball.fbx', isWarmup: true
    },
    {
      title: 'Приставные шаги в стороны',
      sets: 1, meta: 'Разминка · 3 / 17', workSec: 60, restSec: 0,
      technique: 'Прыжки в стороны приставными шагами.',
      propRaw: '', muscleRaw: 'Кардио',
      animFile: 'Quick Steps.fbx', isWarmup: true
    },
    {
      title: 'Перекрёстный шаг',
      sets: 1, meta: 'Разминка · 4 / 17', workSec: 60, restSec: 0,
      technique: 'Боковые пробежки, одна нога заходит за другую.',
      propRaw: '', muscleRaw: 'Ноги',
      animFile: 'jog strafe left.fbx', isWarmup: true
    },

    {
      title: 'Разминка шеи',
      sets: 1, meta: 'Разминка · 5 / 17', workSec: 90, restSec: 0,
      technique: 'Плавные наклоны и вращения головой.',
      propRaw: '', muscleRaw: 'Шея',
      animFile: 'Neck Stretching.fbx', speed: 0.6, isWarmup: true
    },

    {
      title: 'Разминка рук и плеч',
      sets: 1, meta: 'Разминка · 6 / 17', workSec: 60, restSec: 0,
      technique: 'Круговой разогрев и растягивание рук и плеч.',
      propRaw: '', muscleRaw: 'Руки и плечи',
      animFile: 'Arm Stretching 2.fbx', isWarmup: true
    },
    {
      title: 'Повороты корпуса',
      sets: 1, meta: 'Разминка · 7 / 17', workSec: 60, restSec: 0,
      technique: 'Пружинящие повороты корпуса.',
      propRaw: '', muscleRaw: 'Талия и кор',
      animFile: 'Cross Jumps Rotation.fbx', isWarmup: true
    },
    {
      title: 'Прыжки на носках',
      sets: 1, meta: 'Разминка · 8 / 17', workSec: 60, restSec: 0,
      technique: 'Лёгкие прыжки на носках, ноги вместе.',
      propRaw: '', muscleRaw: 'Кардио',
      animFile: 'Cross Jumps.fbx', isWarmup: true
    },
    {
      title: 'Прыжки на месте',
      sets: 1, meta: 'Разминка · 9 / 17', workSec: 60, restSec: 0,
      technique: 'Прыжки с вытяжением вверх.',
      propRaw: '', muscleRaw: 'Кардио',
      animFile: 'Jump.fbx', isWarmup: true
    },

    {
      title: 'Планка-паук',
      sets: 1, meta: 'Разминка · 10 / 17', workSec: 45, restSec: 0,
      technique: 'Динамическая планка, шаги ногами.',
      propRaw: 'mat', muscleRaw: 'Кор',
      animFile: 'Pike Walk.fbx', isWarmup: true
    },
    {
      title: 'Отжимания',
      sets: 1, meta: 'Разминка · 11 / 17', workSec: 30, restSec: 0,
      technique: '10 отжиманий, корпус ровный.',
      propRaw: 'mat', muscleRaw: 'Грудь и руки',
      animFile: 'Push Up.fbx', isWarmup: true
    },

    {
      title: 'Бег с высоким подниманием бедра',
      sets: 1, meta: 'Разминка · 12 / 17', workSec: 60, restSec: 0,
      technique: 'Поочерёдный высокий подъём колен.',
      propRaw: '', muscleRaw: 'Ноги и пульс',
      animFile: 'Jog Forward.fbx', speed: 1.35, isWarmup: true
    },
    {
      title: 'Глубокие выпады',
      sets: 1, meta: 'Разминка · 13 / 17', workSec: 60, restSec: 0,
      technique: 'Глубокий выпад на ногу, чередование.',
      propRaw: '', muscleRaw: 'Ноги',
      animFile: 'esquiva 3.fbx', isWarmup: true
    },
    {
      title: 'Боковой бег',
      sets: 1, meta: 'Разминка · 14 / 17', workSec: 60, restSec: 0,
      technique: 'Бег приставными шагами в сторону.',
      propRaw: '', muscleRaw: 'Кардио',
      animFile: 'goalkeeper sidestep.fbx', isWarmup: true
    },

    {
      title: 'Скручивания локоть к колену',
      sets: 1, meta: 'Разминка · 15 / 17', workSec: 60, restSec: 0,
      technique: 'Скручивания лёжа, локоть к колену, чередование.',
      propRaw: 'mat', muscleRaw: 'Пресс',
      animFile: 'Start Bicycle Sit Up.fbx', isWarmup: true
    },
    {
      title: 'Пресс лёжа',
      sets: 1, meta: 'Разминка · 16 / 17', workSec: 60, restSec: 0,
      technique: 'Подъёмы корпуса из положения лёжа.',
      propRaw: 'mat', muscleRaw: 'Пресс',
      animFile: 'Situps.fbx', isWarmup: true
    },
    {
      title: 'Берпи',
      sets: 1, meta: 'Разминка · 17 / 17', workSec: 45, restSec: 30,
      technique: 'Упор лёжа, отжимание и выпрыгивание вверх.',
      propRaw: '', muscleRaw: 'Всё тело',
      animFile: 'Burpee.fbx', isWarmup: true
    }
  ];


  w.BtWarmupPreset = {
    getExercises() {
      return WARMUP_EXERCISES.map((ex) => ({ ...ex }));
    },
    syncUi(isWarmup) {
      if (!document.getElementById('bt-warmup-hide-css')) {
        const s = document.createElement('style');
        s.id = 'bt-warmup-hide-css';
        s.textContent = 'body.bt-is-warmup [data-bt-ex-title], body.bt-is-warmup [data-bt-ex-meta], body.bt-is-warmup [data-bt-ex-technique], body.bt-is-warmup .bt-ex-title, body.bt-is-warmup .bt-ex-meta, body.bt-is-warmup .bt-ex-technique, body.bt-is-warmup .trainer-caption { display: none !important; }';
        document.head.appendChild(s);
      }
      if (document.body) document.body.classList.toggle('bt-is-warmup', Boolean(isWarmup));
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
        if (/локоть.*колен/.test(t) && /локоть.*колен|велосипед/.test(mainTitles)) return true;
        if (/пресс|подъ[её]м\w*\s+корпус|сит-?ап/.test(t) && /пресс|подъ[её]м\w*\s+корпус|сит-?ап/.test(mainTitles)) return true;
        if (/отжиман/.test(t) && /отжиман/.test(mainTitles)) return true;
        if (/присед/.test(t) && /присед/.test(mainTitles)) return true;
        if (/планк/.test(t) && /планк/.test(mainTitles)) return true;
        if (/бурпи|берпи/.test(t) && /бурпи|берпи/.test(mainTitles)) return true;
        return false;
      };

      const filtered = this.getExercises().filter((warm) => {
        const f = String(warm.animFile || '').toLowerCase();
        if (f && mainFiles.has(f)) return false;
        if (skipByTitle(warm)) return false;
        return true;
      });

      const total = filtered.length;
      const reindexed = filtered.map((ex, idx) => ({
        ...ex,
        meta: `Разминка · ${idx + 1} / ${total}`
      }));

      return [...reindexed, ...list];

    }
  };

})(window);
