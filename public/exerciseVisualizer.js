
/* Модуль непрерывной 3D-разминки «Баланс Тела» */
(function (w) {
  'use strict';

  const WARMUP_FINAL_REST_SEC = 120;

  const WARMUP_CARDIO = [
    { title: 'Ходьба на месте', sets: 1, workSec: 60, restSec: 0, technique: 'Спокойная ходьба, дыхание ровное.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Walking.fbx', isWarmup: true },
    { title: 'Лёгкий бег на месте', sets: 1, workSec: 600, restSec: 0, technique: 'Лёгкий бег в спокойном темпе.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Jog Forward.fbx', isWarmup: true },
    { title: 'Ходьба на месте', sets: 1, workSec: 60, restSec: 0, technique: 'Спокойная ходьба, восстановление дыхания.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Walking.fbx', isWarmup: true },
    { title: 'Лёгкий бег на месте', sets: 1, workSec: 120, restSec: 0, technique: 'Лёгкий бег на месте.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Jog Forward.fbx', isWarmup: true },
    { title: 'Бег с захлёстом назад', sets: 1, workSec: 40, restSec: 0, technique: 'Бег на месте, пятки тянутся к ягодицам.', propRaw: '', muscleRaw: 'Кардио и ноги', animFile: 'Jog Forward.fbx', isWarmup: true, voiceHint: 'Бег с захлёстом назад, тянем пятки к ягодицам.' },
    { title: 'Лёгкий бег на месте', sets: 1, workSec: 60, restSec: 0, technique: 'Лёгкий бег в спокойном темпе.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Jog Forward.fbx', isWarmup: true },
    { title: 'Боковой бег', sets: 1, workSec: 40, restSec: 0, technique: 'Бег приставными шагами в сторону.', propRaw: '', muscleRaw: 'Кардио', animFile: 'goalkeeper sidestep.fbx', isWarmup: true },
    { title: 'Ходьба на месте', sets: 1, workSec: 20, restSec: 0, technique: 'Короткая спокойная ходьба.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Walking.fbx', isWarmup: true },
    { title: 'Поднимание колен', sets: 1, workSec: 30, restSec: 0, technique: 'Поочерёдный высокий подъём колен.', propRaw: '', muscleRaw: 'Ноги и пульс', animFile: 'Does_high_knees.fbx', isWarmup: true },
    { title: 'Ходьба на месте', sets: 1, workSec: 20, restSec: 0, technique: 'Короткая спокойная ходьба.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Walking.fbx', isWarmup: true },
    { title: 'Поднимание колен', sets: 1, workSec: 30, restSec: 0, technique: 'Поочерёдный высокий подъём колен.', propRaw: '', muscleRaw: 'Ноги и пульс', animFile: 'Does_high_knees.fbx', isWarmup: true },
    { title: 'Ходьба на месте', sets: 1, workSec: 20, restSec: 0, technique: 'Короткая спокойная ходьба.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Walking.fbx', isWarmup: true },
    { title: 'Перекрёстный шаг', sets: 1, workSec: 40, restSec: 0, technique: 'Боковые пробежки, одна нога заходит за другую.', propRaw: '', muscleRaw: 'Ноги', animFile: 'jog strafe left.fbx', isWarmup: true },
    { title: 'Ходьба на месте', sets: 1, workSec: 20, restSec: 0, technique: 'Короткая спокойная ходьба.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Walking.fbx', isWarmup: true },
    { title: 'Боковой бег', sets: 1, workSec: 40, restSec: 0, technique: 'Бег приставными шагами в сторону.', propRaw: '', muscleRaw: 'Кардио', animFile: 'goalkeeper sidestep.fbx', isWarmup: true },
    { title: 'Ходьба на месте', sets: 1, workSec: 20, restSec: 0, technique: 'Короткая спокойная ходьба.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Walking.fbx', isWarmup: true },
    { title: 'Повороты корпуса', sets: 1, workSec: 40, restSec: 0, technique: 'Пружинящие повороты корпуса.', propRaw: '', muscleRaw: 'Талия и кор', animFile: 'Cross Jumps Rotation.fbx', isWarmup: true, hasEasyOption: true, voiceHint: 'Прыжки можно заменить на лёгкий шаг или бег.' },
    { title: 'Ходьба на месте', sets: 1, workSec: 20, restSec: 0, technique: 'Спокойная ходьба перед круговым блоком.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Walking.fbx', isWarmup: true }
  ];

  const WARMUP_CIRCUIT = [
    { title: 'Прыжки на носках', sets: 1, workSec: 30, restSec: 20, technique: 'Лёгкие прыжки на носках, ноги вместе.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Cross Jumps.fbx', isWarmup: true, hasEasyOption: true, voiceHint: 'Прыжки можно заменить на лёгкий шаг или бег.' },
    { title: 'Прыжки на месте', sets: 1, workSec: 30, restSec: 20, technique: 'Прыжки с вытяжением вверх.', propRaw: '', muscleRaw: 'Кардио', animFile: 'Jump.fbx', isWarmup: true, hasEasyOption: true, voiceHint: 'Прыжки можно заменить на лёгкий шаг или бег.' },
    { title: 'Разминка шеи', sets: 1, workSec: 30, restSec: 20, technique: 'Плавные наклоны и вращения головой.', propRaw: '', muscleRaw: 'Шея', animFile: 'Neck Stretching.fbx', speed: 0.6, isWarmup: true },
    { title: 'Разминка рук и плеч', sets: 1, workSec: 30, restSec: 20, technique: 'Круговой разогрев и растягивание рук и плеч.', propRaw: '', muscleRaw: 'Руки и плечи', animFile: 'Arm Stretching 2.fbx', isWarmup: true },
    { title: 'Приседания', sets: 1, workSec: 30, restSec: 20, technique: 'Воздушные приседания в спокойном темпе.', propRaw: '', muscleRaw: 'Ноги', animFile: 'Air Squat.fbx', isWarmup: true },
    { title: 'Планка-паук', sets: 1, workSec: 30, restSec: 20, technique: 'Динамическая планка, шаги ногами.', propRaw: 'mat', muscleRaw: 'Кор', animFile: 'Pike Walk.fbx', isWarmup: true },
    { title: 'Приседания', sets: 1, workSec: 30, restSec: 20, technique: 'Воздушные приседания в спокойном темпе.', propRaw: '', muscleRaw: 'Ноги', animFile: 'Air Squat.fbx', isWarmup: true },
    { title: 'Планка-паук', sets: 1, workSec: 30, restSec: 20, technique: 'Динамическая планка, шаги ногами.', propRaw: 'mat', muscleRaw: 'Кор', animFile: 'Pike Walk.fbx', isWarmup: true },
    { title: 'Классические выпады', sets: 1, workSec: 30, restSec: 20, technique: 'Поочерёдные выпады с прямым углом в колене.', propRaw: '', muscleRaw: 'Ноги', animFile: 'Does_lunges.fbx', isWarmup: true },
    { title: 'Глубокие выпады', sets: 1, workSec: 30, restSec: 20, technique: 'Глубокий выпад на ногу с чередованием.', propRaw: '', muscleRaw: 'Ноги', animFile: 'esquiva 3.fbx', isWarmup: true },
    { title: 'Отжимания', sets: 1, workSec: 30, restSec: 20, technique: 'Отжимания в комфортном темпе.', propRaw: 'mat', muscleRaw: 'Грудь и руки', animFile: 'Push Up.fbx', isWarmup: true, voiceHint: 'Можно выполнять отжимания с колен или держать планку.' },
    { title: 'Берпи', sets: 1, workSec: 30, restSec: 20, technique: 'Упор лёжа, отжимание и выпрыгивание вверх.', propRaw: '', muscleRaw: 'Всё тело', animFile: 'Burpee.fbx', isWarmup: true, hasEasyOption: true, voiceHint: 'Прыжки можно заменить на лёгкий шаг или бег.' },
    { title: 'Отжимания', sets: 1, workSec: 30, restSec: 20, technique: 'Отжимания в комфортном темпе.', propRaw: 'mat', muscleRaw: 'Грудь и руки', animFile: 'Push Up.fbx', isWarmup: true, voiceHint: 'Можно выполнять отжимания с колен или держать планку.' },
    { title: 'Берпи', sets: 1, workSec: 30, restSec: 20, technique: 'Упор лёжа, отжимание и выпрыгивание вверх.', propRaw: '', muscleRaw: 'Всё тело', animFile: 'Burpee.fbx', isWarmup: true, hasEasyOption: true, voiceHint: 'Прыжки можно заменить на лёгкий шаг или бег.' },
    { title: 'Скручивания локоть к колену', sets: 1, workSec: 30, restSec: 20, technique: 'Скручивания лёжа, тянем локоть к противоположному колену.', propRaw: 'mat', muscleRaw: 'Пресс', animFile: 'Start Bicycle Sit Up.fbx', isWarmup: true },
    { title: 'Пресс лёжа', sets: 1, workSec: 30, restSec: 20, technique: 'Подъёмы корпуса из положения лёжа.', propRaw: 'mat', muscleRaw: 'Пресс', animFile: 'Situps.fbx', isWarmup: true }
  ];

  w.BtWarmupPreset = {
    getCircuitTemplate() {
      return WARMUP_CIRCUIT.map((ex) => ({ ...ex }));
    },
    getExercises(rounds = 1) {
      const totalRounds = Math.max(1, Number(rounds) || 1);
      const queue = WARMUP_CARDIO.map((ex, i) => ({
        ...ex,
        warmupRound: 0,
        warmupTotalRounds: totalRounds,
        meta: `Разминка · Кардио ${i + 1}/${WARMUP_CARDIO.length}`
      }));
      for (let r = 1; r <= totalRounds; r++) {
        WARMUP_CIRCUIT.forEach((ex, idx) => {
          const isLastInRound = idx === WARMUP_CIRCUIT.length - 1;
          const isVeryLast = r === totalRounds && isLastInRound;
          queue.push({
            ...ex,
            restSec: isVeryLast ? WARMUP_FINAL_REST_SEC : 20,
            warmupRound: r,
            warmupTotalRounds: totalRounds,
            isEndOfRound: isLastInRound,
            isLastWarmup: isVeryLast,
            meta: `Разминка · Круг ${r}/${totalRounds} · ${idx + 1}/${WARMUP_CIRCUIT.length}`
          });
        });
      }
      return queue;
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
    prependToPlan(mainExercises, rounds = 1) {
      const list = Array.isArray(mainExercises) ? mainExercises : [];
      if (list.some((it) => it && it.isWarmup)) return list;

      const warmQueue = this.getExercises(rounds);

      const mainWith4Sets = list.map((it) => ({
        ...it,
        sets: Math.max(4, Number(it.sets) || 4)
      }));

      return [...warmQueue, ...mainWith4Sets];
    }

  };
})(window);
