
/* Модуль непрерывной 3D-разминки «Баланс Тела» */
(function (w) {
  'use strict';

  const WARMUP_FINAL_REST_SEC = 120;

  const WARMUP_EXERCISES = [
    { title: 'Ходьба на месте', sets: 1, workSec: 300, restSec: 0, technique: 'Спокойная ходьба, дыхание ровное.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Walking.fbx', isWarmup: true },
    { title: 'Лёгкий бег на месте', sets: 1, workSec: 600, restSec: 0, technique: 'Лёгкий бег в спокойном темпе.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Jog Forward.fbx', isWarmup: true },
    { title: 'Ходьба на месте', sets: 1, workSec: 300, restSec: 0, technique: 'Спокойная ходьба, восстановление дыхания.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Walking.fbx', isWarmup: true },
    { title: 'Лёгкий бег на месте', sets: 1, workSec: 600, restSec: 0, technique: 'Лёгкий бег на месте.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Jog Forward.fbx', isWarmup: true },
    { title: 'Перекрёстный шаг', sets: 1, workSec: 31, restSec: 0, technique: 'Боковые пробежки, одна нога заходит за другую.', propRaw: '', muscleRaw: 'Ноги', animFile: 'jog strafe left.fbx', isWarmup: true },
    { title: 'Ходьба на месте', sets: 1, workSec: 300, restSec: 0, technique: 'Спокойная ходьба на месте.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Walking.fbx', isWarmup: true },
    { title: 'Боковой бег', sets: 1, workSec: 31, restSec: 0, technique: 'Бег приставными шагами в сторону.', propRaw: '', muscleRaw: 'Кардио', animFile: 'goalkeeper sidestep.fbx', isWarmup: true },
    { title: 'Повороты корпуса', sets: 1, workSec: 31, restSec: 0, technique: 'Пружинящие повороты корпуса.', propRaw: '', muscleRaw: 'Талия и кор', animFile: 'Cross Jumps Rotation.fbx', isWarmup: true, hasEasyOption: true, voiceHint: 'Прыжки можно заменить на лёгкий шаг или бег.' },
    { title: 'Ходьба на месте', sets: 1, workSec: 60, restSec: 0, technique: 'Спокойная ходьба 1 минуту.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Walking.fbx', isWarmup: true },
    { title: 'Поднимание колен', sets: 1, workSec: 31, restSec: 0, technique: 'Поочерёдный высокий подъём колен.', propRaw: '', muscleRaw: 'Ноги и пульс', animFile: 'Does_high_knees.fbx', isWarmup: true },
    { title: 'Прыжки на носках', sets: 1, workSec: 31, restSec: 0, technique: 'Лёгкие прыжки на носках, ноги вместе.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Cross Jumps.fbx', isWarmup: true, hasEasyOption: true, voiceHint: 'Прыжки можно заменить на лёгкий шаг или бег.' },
    { title: 'Прыжки на месте', sets: 1, workSec: 31, restSec: 0, technique: 'Прыжки с вытяжением вверх.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Jump.fbx', isWarmup: true, hasEasyOption: true, voiceHint: 'Прыжки можно заменить на лёгкий шаг или бег.' },
    { title: 'Разминка шеи', sets: 1, workSec: 60, restSec: 0, technique: 'Плавные наклоны и вращения головой.', propRaw: '', muscleRaw: 'Шея', animFile: 'Neck Stretching.fbx', speed: 0.6, isWarmup: true },
    { title: 'Разминка рук и плеч', sets: 1, workSec: 60, restSec: 0, technique: 'Круговой разогрев и растягивание рук и плеч.', propRaw: '', muscleRaw: 'Руки и плечи', animFile: 'Arm Stretching 2.fbx', isWarmup: true },
    { title: 'Воздушные приседания (10–30 раз)', sets: 1, workSec: 45, restSec: 20, technique: 'Воздушные приседания, 10–30 повторений.', propRaw: '', muscleRaw: 'Ноги', animFile: 'Air Squat.fbx', isWarmup: true },
    { title: 'Планка-паук', sets: 1, workSec: 60, restSec: 0, technique: 'Динамическая планка, шаги ногами, 1 минута.', propRaw: 'mat', muscleRaw: 'Кор', animFile: 'Pike Walk.fbx', isWarmup: true },
    { title: 'Глубокие выпады', sets: 1, workSec: 60, restSec: 20, technique: 'Глубокий выпад на ногу, чередование, 1 минута.', propRaw: '', muscleRaw: 'Ноги', animFile: 'esquiva 3.fbx', isWarmup: true },
    { title: 'Отжимания (10–30 по возможности)', sets: 1, workSec: 45, restSec: 40, technique: 'Отжимания, 10–30 повторений по возможности.', propRaw: 'mat', muscleRaw: 'Грудь и руки', animFile: 'Push Up.fbx', isWarmup: true, voiceHint: 'Можно выполнять отжимания с колен, или стойку на руках, или стойку на локтях.' },
    { title: 'Берпи', sets: 1, workSec: 60, restSec: 40, technique: 'Упор лёжа, отжимание и выпрыгивание вверх, 1 минута.', propRaw: '', muscleRaw: 'Всё тело', animFile: 'Burpee.fbx', isWarmup: true, hasEasyOption: true, voiceHint: 'Прыжки можно заменить на лёгкий шаг или бег.' },
    { title: 'Отжимания (10–30 по возможности)', sets: 1, workSec: 45, restSec: 40, technique: 'Отжимания, 10–30 повторений по возможности.', propRaw: 'mat', muscleRaw: 'Грудь и руки', animFile: 'Push Up.fbx', isWarmup: true, voiceHint: 'Можно выполнять отжимания с колен, или стойку на руках, или стойку на локтях.' },
    { title: 'Берпи', sets: 1, workSec: 60, restSec: 20, technique: 'Упор лёжа, отжимание и выпрыгивание вверх, 1 минута.', propRaw: '', muscleRaw: 'Всё тело', animFile: 'Burpee.fbx', isWarmup: true, hasEasyOption: true, voiceHint: 'Прыжки можно заменить на лёгкий шаг или бег.' },
        { title: 'Скручивания локоть к колену (10 раз)', sets: 1, workSec: 31, restSec: 0, technique: 'Скручивания лёжа, локоть к колену, 10 повторений.', propRaw: 'mat', muscleRaw: 'Пресс', animFile: 'Start Bicycle Sit Up.fbx', isWarmup: true },
     { title: 'Пресс лёжа (10–30 раз)', sets: 1, workSec: 45, restSec: WARMUP_FINAL_REST_SEC, technique: 'Подъёмы корпуса из положения лёжа, 10–30 повторений.', propRaw: 'mat', muscleRaw: 'Пресс', animFile: 'Situps.fbx', isWarmup: true }
  ];

  w.BtWarmupPreset = {
    getExercises() {
      return WARMUP_EXERCISES.map((ex) => ({ ...ex }));
    },
    syncUi(isWarmup) {
      if (!document.getElementById('bt-warmup-hide-css')) {
        const s = document.createElement('style');
        s.id = 'bt-warmup-hide-css';
        s.textContent = [
          'body.bt-is-warmup #tv-title, body.bt-is-warmup #tv-meta, body.bt-is-warmup #tv-set-pill, body.bt-is-warmup .bt-next { display: none !important; }',
          'body.bt-is-warmup:not(.bt-is-admin) #tv-prev-btn, body.bt-is-warmup:not(.bt-is-admin) #tv-next-btn { display: none !important; }',
          'body.bt-is-warmup .tv-info { display: none !important; }',
          'body.bt-is-warmup .tv-bottom { gap: 0 !important; justify-content: center !important; }'
        ].join('\n');
        document.head.appendChild(s);
      }
      if (document.body) {
        document.body.classList.toggle('bt-is-warmup', Boolean(isWarmup));
      }
    },
    prependToPlan(mainExercises) {
      const list = Array.isArray(mainExercises) ? mainExercises : [];
      if (list.some((it) => it && it.isWarmup)) return list;

      const base = this.getExercises();
      const totalItems = base.length;
      const warmQueue = base.map((ex, idx) => {
        const isLast = idx === totalItems - 1;
        return {
          ...ex,
          restSec: isLast ? WARMUP_FINAL_REST_SEC : (Number(ex.restSec) || 0),
          warmupRound: 1,
          warmupTotalRounds: 1,
          isEndOfRound: isLast,
          meta: `Разминка · ${idx + 1}/${totalItems}`,
          isLastWarmup: isLast
        };
      });

      const mainWith4Sets = list.map((it) => ({
        ...it,
        sets: Math.max(4, Number(it.sets) || 4)
      }));

      return [...warmQueue, ...mainWith4Sets];
    }
  };
})(window);
