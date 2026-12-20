/* Модуль непрерывной 3D-разминки «Баланс Тела» */
(function (w) {
  'use strict';

  const WARMUP_EXERCISES = [
    {
      title: 'Разминка шеи и круговые движения головой',
      sets: 1,
      meta: 'Разминка · 1 / 8',
      workSec: 120,
      restSec: 0,
      technique: 'Плавные наклоны и вращения головой без резких движений.',
      propRaw: '',
      muscleRaw: 'Шея',
      isWarmup: true
    },
    {
      title: 'Разминка талии и скручивания корпуса',
      sets: 1,
      meta: 'Разминка · 2 / 8',
      workSec: 45,
      restSec: 0,
      technique: 'Пружинящие повороты корпуса и разминка талии в обе стороны.',
      propRaw: '',
      muscleRaw: 'Талия и кор',
      isWarmup: true
    },
    {
      title: 'Разминка рук и плечевых суставов',
      sets: 1,
      meta: 'Разминка · 3 / 8',
      workSec: 45,
      restSec: 0,
      technique: 'Растяжка и круговой разогрев рук и плеч.',
      propRaw: '',
      muscleRaw: 'Руки и плечи',
      isWarmup: true
    },
    {
      title: 'Разминка ног и приставные шаги',
      sets: 1,
      meta: 'Разминка · 4 / 8',
      workSec: 45,
      restSec: 0,
      technique: 'Разогрев голеностопа, коленей и бёдер в движении.',
      propRaw: '',
      muscleRaw: 'Ноги',
      isWarmup: true
    },
    {
      title: 'Лёгкий бег на месте',
      sets: 1,
      meta: 'Разминка · 5 / 8',
      workSec: 45,
      restSec: 0,
      technique: 'Мягкий бег на месте в спокойном темпе.',
      propRaw: '',
      muscleRaw: 'Кардио',
      isWarmup: true
    },
    {
      title: 'Ходьба с подниманием рук над головой',
      sets: 1,
      meta: 'Разминка · 6 / 8',
      workSec: 40,
      restSec: 0,
      technique: 'Глубокий вдох с вытяжением рук вверх над головой.',
      propRaw: '',
      muscleRaw: 'Дыхание и спина',
      isWarmup: true
    },
    {
      title: 'Бег с высоким подниманием бедра',
      sets: 1,
      meta: 'Разминка · 7 / 8',
      workSec: 45,
      restSec: 0,
      technique: 'Поочерёдный высокий подъём правого и левого бедра на месте.',
      propRaw: '',
      muscleRaw: 'Ноги и пульс',
      isWarmup: true
    },
    {
      title: 'Спокойная ходьба и восстановление дыхания',
      sets: 1,
      meta: 'Разминка · 8 / 8',
      workSec: 30,
      restSec: 120,
      technique: 'Восстанавливаем пульс, затем 2 минуты отдыха перед основной тренировкой.',
      propRaw: '',
      muscleRaw: 'Восстановление',
      isWarmup: true
    }
  ];

  w.BtWarmupPreset = {
    getExercises() {
      return WARMUP_EXERCISES.map((ex) => ({ ...ex }));
    },
    prependToPlan(mainExercises) {
      const list = Array.isArray(mainExercises) ? mainExercises : [];
      if (list.some((it) => it && it.isWarmup)) return list;
      return [...this.getExercises(), ...list];
    }
  };
})(window);
