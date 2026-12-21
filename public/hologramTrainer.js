/* Модуль непрерывной 3D-разминки «Баланс Тела» */
(function (w) {
  'use strict';

    const WARMUP_ROUNDS = 4;
  const WARMUP_WORK_SEC = 31;
  const WARMUP_REST_SEC = 20;
  const WARMUP_ROUND_REST_SEC = 60;

  const WARMUP_EXERCISES = [
    {
      title: 'Ходьба на месте',
      sets: 1, workSec: WARMUP_WORK_SEC, restSec: WARMUP_REST_SEC,
      technique: 'Спокойная ходьба, дыхание ровное.',
      propRaw: '', muscleRaw: 'Кардио',
      animFile: 'Walking.fbx', isWarmup: true
    },
    {
      title: 'Жонглирование ногами',
      sets: 1, workSec: WARMUP_WORK_SEC, restSec: WARMUP_REST_SEC,
      technique: 'Поочерёдный подъём колен, как жонглирование мячом.',
      propRaw: '', muscleRaw: 'Ноги',
      animFile: 'Kneeing Soccerball.fbx', isWarmup: true
    },
    {
      title: 'Приставные шаги в стороны',
      sets: 1, workSec: WARMUP_WORK_SEC, restSec: WARMUP_REST_SEC,
      technique: 'Прыжки в стороны приставными шагами.',
      propRaw: '', muscleRaw: 'Кардио',
      animFile: 'Quick Steps.fbx', isWarmup: true, hasEasyOption: true
    },
    {
      title: 'Перекрёстный шаг',
      sets: 1, workSec: WARMUP_WORK_SEC, restSec: WARMUP_REST_SEC,
      technique: 'Боковые пробежки, одна нога заходит за другую.',
      propRaw: '', muscleRaw: 'Ноги',
      animFile: 'jog strafe left.fbx', isWarmup: true
    },
    {
      title: 'Разминка шеи',
      sets: 1, workSec: WARMUP_WORK_SEC, restSec: WARMUP_REST_SEC,
      technique: 'Плавные наклоны и вращения головой.',
      propRaw: '', muscleRaw: 'Шея',
      animFile: 'Neck Stretching.fbx', speed: 0.6, isWarmup: true
    },
    {
      title: 'Разминка рук и плеч',
      sets: 1, workSec: WARMUP_WORK_SEC, restSec: WARMUP_REST_SEC,
      technique: 'Круговой разогрев и растягивание рук и плеч.',
      propRaw: '', muscleRaw: 'Руки и плечи',
      animFile: 'Arm Stretching 2.fbx', isWarmup: true
    },
    {
      title: 'Повороты корпуса',
      sets: 1, workSec: WARMUP_WORK_SEC, restSec: WARMUP_REST_SEC,
      technique: 'Пружинящие повороты корпуса.',
      propRaw: '', muscleRaw: 'Талия и кор',
      animFile: 'Cross Jumps Rotation.fbx', isWarmup: true, hasEasyOption: true
    },
    {
      title: 'Прыжки на носках',
      sets: 1, workSec: WARMUP_WORK_SEC, restSec: WARMUP_REST_SEC,
      technique: 'Лёгкие прыжки на носках, ноги вместе.',
      propRaw: '', muscleRaw: 'Кардио',
      animFile: 'Cross Jumps.fbx', isWarmup: true, hasEasyOption: true
    },
    {
      title: 'Прыжки на месте',
      sets: 1, workSec: WARMUP_WORK_SEC, restSec: WARMUP_REST_SEC,
      technique: 'Прыжки с вытяжением вверх.',
      propRaw: '', muscleRaw: 'Кардио',
      animFile: 'Jump.fbx', isWarmup: true, hasEasyOption: true
    },
    {
      title: 'Планка-паук',
      sets: 1, workSec: WARMUP_WORK_SEC, restSec: WARMUP_REST_SEC,
      technique: 'Динамическая планка, шаги ногами.',
      propRaw: 'mat', muscleRaw: 'Кор',
      animFile: 'Pike Walk.fbx', isWarmup: true
    },
    {
      title: 'Отжимания',
      sets: 1, workSec: WARMUP_WORK_SEC, restSec: WARMUP_REST_SEC,
      technique: 'Отжимания, корпус ровный.',
      propRaw: 'mat', muscleRaw: 'Грудь и руки',
      animFile: 'Push Up.fbx', isWarmup: true
    },
    {
      title: 'Поднимание колен',
      sets: 1, workSec: WARMUP_WORK_SEC, restSec: WARMUP_REST_SEC,
      technique: 'Поочерёдный высокий подъём колен.',
      propRaw: '', muscleRaw: 'Ноги и пульс',
      animFile: 'Does_high_knees.fbx', isWarmup: true
    },
    {
      title: 'Глубокие выпады',
      sets: 1, workSec: WARMUP_WORK_SEC, restSec: WARMUP_REST_SEC,
      technique: 'Глубокий выпад на ногу, чередование.',
      propRaw: '', muscleRaw: 'Ноги',
      animFile: 'esquiva 3.fbx', isWarmup: true
    },
    {
      title: 'Боковой бег',
      sets: 1, workSec: WARMUP_WORK_SEC, restSec: WARMUP_REST_SEC,
      technique: 'Бег приставными шагами в сторону.',
      propRaw: '', muscleRaw: 'Кардио',
      animFile: 'goalkeeper sidestep.fbx', isWarmup: true
    },
    {
      title: 'Скручивания локоть к колену',
      sets: 1, workSec: WARMUP_WORK_SEC, restSec: WARMUP_REST_SEC,
      technique: 'Скручивания лёжа, локоть к колену, чередование.',
      propRaw: 'mat', muscleRaw: 'Пресс',
      animFile: 'Start Bicycle Sit Up.fbx', isWarmup: true
    },
    {
      title: 'Пресс лёжа',
      sets: 1, workSec: WARMUP_WORK_SEC, restSec: WARMUP_REST_SEC,
      technique: 'Подъёмы корпуса из положения лёжа.',
      propRaw: 'mat', muscleRaw: 'Пресс',
      animFile: 'Situps.fbx', isWarmup: true
    },
    {
      title: 'Берпи',
      sets: 1, workSec: WARMUP_WORK_SEC, restSec: WARMUP_ROUND_REST_SEC,
      technique: 'Упор лёжа, отжимание и выпрыгивание вверх.',
      propRaw: '', muscleRaw: 'Всё тело',
      animFile: 'Burpee.fbx', isWarmup: true, hasEasyOption: true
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
      const perRound = base.length;
      const totalItems = perRound * WARMUP_ROUNDS;
      const warmQueue = [];

      for (let r = 1; r <= WARMUP_ROUNDS; r++) {
        base.forEach((ex, idx) => {
          const stepNum = (r - 1) * perRound + idx + 1;
          const isEndOfRound = idx === perRound - 1;
          warmQueue.push({
            ...ex,
            restSec: isEndOfRound ? WARMUP_ROUND_REST_SEC : WARMUP_REST_SEC,
            warmupRound: r,
            warmupTotalRounds: WARMUP_ROUNDS,
            isEndOfRound,
            meta: `Разминка · Круг ${r}/${WARMUP_ROUNDS} · ${idx + 1}/${perRound}`,
            isLastWarmup: stepNum === totalItems
          });
        });
      }

      const mainWith4Sets = list.map((it) => ({
        ...it,
        sets: Math.max(4, Number(it.sets) || 4)
      }));

      return [...warmQueue, ...mainWith4Sets];
    }
  };


})(window);
