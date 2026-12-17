const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluateHealthAndTargets, generateValidatedProgram, calculatePulseZone } = require('./programEngine');

const validUser = {
    age: 30,
    gender: 'male',
    weight: 80,
    height: 180,
    activity: 'medium',
    goal: 'health',
    additionalInfo: '',
    lang: 'ru'
};

function trainerFixture(periodCount = 3) {
    return {
        profileAnalysis: 'Профиль пользователя оценён с учётом исходных данных и уровня подготовки.',
        strategyExplanation: 'Нагрузка увеличивается постепенно с контролем самочувствия и техники.',
        weeklySchedule: 'Пять дней активности в неделю и два дня отдыха с чередованием силовой и восстановительной нагрузки.',
        warmup: 'Перед занятием выполняйте лёгкую разминку и подвижность суставов.',
        workoutDays: [1, 2, 3, 4, 5].map((n) => ({
            dayTitle: `День ${n}`,
            exercises: [1, 2, 3].map((i) => ({
                name: `Упражнение ${i}`,
                setsAndReps: '2 подхода по 10 повторений',
                rest: '90 секунд',
                equipment: 'Без оборудования',
                targetMuscle: 'Основные мышцы',
                technique: 'Сохраняйте устойчивое положение корпуса и выполняйте движение плавно, без рывков.'
            }))
        })),
        periodization60Days: Array.from({ length: periodCount }, (_, i) => ({
            period: ['Дни 1–7', 'Дни 8–14', 'Дни 15–21', 'Дни 22–28', 'Дни 29–35', 'Дни 36–42', 'Дни 43–49', 'Дни 50–60'][i],
            focus: 'Освоение техники и постепенная адаптация.',
            trainingLoad: 'Умеренная нагрузка с запасом повторений.'
        })),
        cardioProtocol: 'Используйте умеренную ходьбу с постепенным увеличением продолжительности.',
        progressTracking: 'Отслеживайте переносимость нагрузки, технику упражнений и динамику восстановления.',
        linkToDietAndSleep: 'Согласуйте тренировочную нагрузку с достаточным питанием, сном и днями восстановления.'
    };
}

function dietFixture() {
    const days = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
    return {
        diet: {
            nutritionAssessment: 'Ориентиры питания рассчитаны по исходным данным и общей цели пользователя.',
            dailyCaloriesAndMacros: 'Ориентир — 2530 ккал в день с корректировкой по динамике и самочувствию.',
            hydrationProtocol: 'Пейте регулярно в течение дня с учётом жажды, активности и ограничений врача.',
            cookingGuidelines: 'Чаще используйте варку, тушение и запекание, соблюдайте безопасную обработку продуктов.',
            week5Protocol: 'На пятой неделе оцените динамику и корректируйте порции постепенно, без резких ограничений.',
            linkToTraining: 'Питание должно поддерживать восстановление и переносимость запланированных тренировок.'
        },
        shoppingList: Array.from({ length: 6 }, (_, i) => ({ product: `Продукт ${i + 1}`, amount: '500 г' })),
        mealPlan: days.map((day) => ({
            day,
            breakfast: 'Овсяная каша и яйца',
            lunch: 'Рис с курицей и овощами',
            dinner: 'Рыба с картофелем и салатом',
            snack: 'Йогурт и фрукт'
        })),
        energy: {
            biorhythmAssessment: 'Оцените привычное время подъёма, сна и периоды дневной активности.',
            anchorRoutine: 'Начинайте день с естественного света и спокойного запуска активности.',
            trainingAndCaffeine: 'Планируйте нагрузку с учётом восстановления и индивидуальной переносимости кофеина.',
            eveningSleepProtocol: 'Перед сном уменьшайте освещение и избегайте интенсивной активности.',
            recoveryTechniques: 'Используйте короткие перерывы, спокойное дыхание и прогулки.',
            linkToDietAndTraining: 'Регулярное питание и восстановление поддерживают переносимость тренировок.'
        }
    };
}

test('rejects profiles below the supported age and invalid anthropometric values', () => {
    assert.equal(evaluateHealthAndTargets({ ...validUser, age: 15 }).ok, false);
    assert.equal(evaluateHealthAndTargets({ ...validUser, age: 16 }).ok, true);
    assert.equal(evaluateHealthAndTargets({ ...validUser, weight: 0 }).ok, false);
});

test('rejects invalid profile choices and out-of-range anthropometrics', () => {
    assert.equal(evaluateHealthAndTargets({ ...validUser, gender: 'unknown' }).ok, false);
    assert.equal(evaluateHealthAndTargets({ ...validUser, goal: 'unknown' }).ok, false);
    assert.equal(evaluateHealthAndTargets({ ...validUser, activity: 'unknown' }).ok, false);
    assert.equal(evaluateHealthAndTargets({ ...validUser, age: 111 }).ok, false);
    assert.equal(evaluateHealthAndTargets({ ...validUser, height: 99 }).ok, false);
    assert.equal(evaluateHealthAndTargets({ ...validUser, weight: 24 }).ok, false);
});

test('uses activity multipliers consistent with the three form levels', () => {
    const expected = { low: 1.2, medium: 1.375, high: 1.55 };
    for (const [activity, multiplier] of Object.entries(expected)) {
        const result = evaluateHealthAndTargets({ ...validUser, activity });
        assert.equal(result.ok, true);
        assert.equal(result.calculations.activityMult, multiplier);
    }
});

test('uses the authoritative activity multiplier for every supported activity value', () => {
    const expected = {
        low: 1.2,
        sedentary: 1.2,
        light: 1.375,
        medium: 1.375,
        high: 1.55,
        veryHigh: 1.725
    };
    for (const [activity, multiplier] of Object.entries(expected)) {
        const result = evaluateHealthAndTargets({ ...validUser, activity });
        assert.equal(result.ok, true);
        assert.equal(result.calculations.activityMult, multiplier);
    }
});

test('prevents automatic calorie deficit for underweight users', () => {
    const result = evaluateHealthAndTargets({ ...validUser, weight: 50 });
    assert.equal(result.ok, true);
    assert.equal(result.safety.underweight, true);
    assert.equal(result.safety.blockAutoDeficit, true);
    assert.equal(result.calculations.adjustmentPercent, 0);
});

test('calculates Karvonen zone only from measured resting and maximum heart rates', () => {
    assert.equal(calculatePulseZone(60, 180), '132–144 уд/мин (зона умеренной интенсивности 60–70%, по Карвонену)');
    assert.equal(calculatePulseZone(60, 110), '90–95 уд/мин (зона умеренной интенсивности 60–70%, по Карвонену)');
    assert.equal(calculatePulseZone(undefined, 180), null);
    assert.equal(calculatePulseZone(60, undefined), null);
    assert.equal(calculatePulseZone(60, 70), null);
    assert.equal(calculatePulseZone(35, 180), null);
});

test('rejects medical conditions and treats string false as false', () => {
    assert.equal(evaluateHealthAndTargets({ ...validUser, pregnancy: 'false' }).ok, true);
    const result = evaluateHealthAndTargets({ ...validUser, additionalInfo: 'Диабет 2 типа' });
    assert.equal(result.ok, false);
    assert.ok(result.safety.requiresClinicalReview.includes('diabetes'));
});

test('rejects an invalid training structure after the allowed retry', async () => {
    const invalidTrainer = { ...trainerFixture(), workoutDays: [] };
    await assert.rejects(
        generateValidatedProgram({
            userData: validUser,
            userContext: 'Тестовый профиль',
            langInstruction: 'Отвечай на русском языке.',
            disclaimer: '',
            askJsonAI: async (systemPrompt) => systemPrompt.includes('АНАТОМИЧЕСКАЯ РАЗМЕТКА ДЛЯ БРАУЗЕРНОГО ВИЗУАЛИЗАТОРА')
                ? JSON.stringify(invalidTrainer)
                : JSON.stringify(dietFixture())
        }),
        /ровно 5 тренировочных дней/
    );
});

test('validates unsafe training before requesting the paid nutrition stage', async () => {
    const invalidTrainer = { ...trainerFixture(), workoutDays: [] };
    let dietCalls = 0;
    await assert.rejects(generateValidatedProgram({
        userData: validUser,
        userContext: 'Тестовый профиль',
        langInstruction: 'Отвечай на русском языке.',
        disclaimer: '',
        askJsonAI: async (systemPrompt) => {
            if (systemPrompt.includes('АНАТОМИЧЕСКАЯ РАЗМЕТКА ДЛЯ БРАУЗЕРНОГО ВИЗУАЛИЗАТОРА')) return JSON.stringify(invalidTrainer);
            dietCalls += 1;
            return JSON.stringify(dietFixture());
        }
    }), /ровно 5 тренировочных дней/);
    assert.equal(dietCalls, 0, 'nutrition/sleep AI stage must not run when training validation fails');
});

test('retries a lunge rejected for an obesity profile before generating nutrition', async () => {
    const obesityUser = { ...validUser, age: 50, weight: 110, height: 180, activity: 'low', goal: 'weight-loss' };
    const evaluation = evaluateHealthAndTargets(obesityUser);
    assert.equal(evaluation.ok, true);
    assert.equal(evaluation.safety.obesity, true);

    const unsafeTrainer = trainerFixture();
    unsafeTrainer.workoutDays[0].exercises[0].name = 'Выпады на месте (без прыжков)';
    const safeTrainer = trainerFixture();
    safeTrainer.workoutDays[0].exercises[0].name = 'Жим от стены стоя';

    let trainerCalls = 0;
    let dietCalls = 0;
    const validDiet = dietFixture();
    validDiet.diet.dailyCaloriesAndMacros = `Ориентир — ${evaluation.calculations.targetKcal} ккал в сутки. Поддерживайте сбалансированное распределение белков, жиров и углеводов.`;

    await generateValidatedProgram({
        userData: obesityUser,
        userContext: 'Возраст 50 лет; вес 110 кг; рост 180 см; новичок; низкая активность.',
        langInstruction: 'Отвечай на русском языке.',
        disclaimer: '',
        askJsonAI: async (systemPrompt, userPrompt) => {
            if (systemPrompt.includes('АНАТОМИЧЕСКАЯ РАЗМЕТКА ДЛЯ БРАУЗЕРНОГО ВИЗУАЛИЗАТОРА')) {
                trainerCalls += 1;
                assert.match(systemPrompt, /любые выпады.*даже без прыжка/i);
                if (trainerCalls === 1) return JSON.stringify(unsafeTrainer);
                assert.match(userPrompt, /ПРЕДЫДУЩИЙ ПЛАН НЕ ПРОШЁЛ ПРОВЕРКУ БЕЗОПАСНОСТИ/);
                return JSON.stringify(safeTrainer);
            }
            dietCalls += 1;
            return JSON.stringify(validDiet);
        }
    });

    assert.equal(trainerCalls, 2);
    assert.equal(dietCalls, 1);
});

test('normalizes six generated days to five and preserves the five-day limit', async () => {
    const extraDayTrainer = trainerFixture();
    extraDayTrainer.workoutDays[1].dayTitle = 'День 2 (Кардио)';
    extraDayTrainer.workoutDays[1].exercises = extraDayTrainer.workoutDays[1].exercises.slice(0, 2);
    extraDayTrainer.workoutDays[1].exercises[0].name = 'Ходьба в умеренном темпе';
    extraDayTrainer.workoutDays[1].exercises[1].name = 'Велотренажёр в лёгком темпе';
    extraDayTrainer.workoutDays.push({
        dayTitle: 'День 6 (Кардио)',
        exercises: [{
            name: 'Спокойная ходьба',
            setsAndReps: '10 минут',
            rest: 'По самочувствию',
            equipment: 'Без оборудования',
            targetMuscle: 'Сердечно-сосудистая система',
            technique: 'Идите в комфортном темпе, сохраняйте естественное дыхание и прекращайте нагрузку при головокружении или боли.'
        }]
    });
    let trainerPrompt = '';
    let trainerUserPrompt = '';
    const result = await generateValidatedProgram({
        userData: { ...validUser, goal: 'endurance' },
        userContext: 'Цель: Кардио и выносливость',
        langInstruction: 'Отвечай на русском языке.',
        disclaimer: '',
        askJsonAI: async (systemPrompt, userPrompt) => {
            if (systemPrompt.includes('АНАТОМИЧЕСКАЯ РАЗМЕТКА ДЛЯ БРАУЗЕРНОГО ВИЗУАЛИЗАТОРА')) {
                trainerPrompt = systemPrompt;
                trainerUserPrompt = userPrompt;
                return JSON.stringify(extraDayTrainer);
            }
            return JSON.stringify(dietFixture());
        }
    });
    assert.match(trainerPrompt, /под анкету пользователя \(пол, возраст, стаж/i);
    assert.match(trainerPrompt, /ровно 5 тренировочных дней/i);
    assert.match(trainerPrompt, /setsAndReps.*rest.*equipment.*targetMuscle.*technique/s);
    assert.match(trainerUserPrompt, /Кардио и выносливость/);
    assert.match(result.plans.trainer, /День 2 \(Кардио\)/);
    assert.match(result.plans.trainer, /Ходьба в умеренном темпе/);
    assert.doesNotMatch(result.plans.trainer, /День 6 \(Кардио\)/);
    assert.equal((result.plans.trainer.match(/🔹 День /g) || []).length, 5);
    assert.match(result.plans.trainer, /Кардио и повседневная активность/);
    assert.match(result.plans.trainer, /умеренную ходьбу/);
});

test('rejects duplicated periods in the 60-day training cycle', async () => {
    const duplicatedTrainer = trainerFixture(8);
    duplicatedTrainer.periodization60Days[1].period = duplicatedTrainer.periodization60Days[0].period;
    await assert.rejects(
        generateValidatedProgram({
            userData: validUser,
            userContext: 'Тестовый профиль',
            langInstruction: 'Отвечай на русском языке.',
            disclaimer: '',
            tier: 'vip',
            askJsonAI: async (systemPrompt) => systemPrompt.includes('АНАТОМИЧЕСКАЯ РАЗМЕТКА ДЛЯ БРАУЗЕРНОГО ВИЗУАЛИЗАТОРА')
                ? JSON.stringify(duplicatedTrainer)
                : JSON.stringify(dietFixture())
        }),
        /Периоды 60-дневного цикла не должны повторяться/
    );
});

test('rejects a numeric calorie reduction for an underweight profile', async () => {
    const underweightUser = { ...validUser, weight: 50 };
    const evaluation = evaluateHealthAndTargets(underweightUser);
    assert.equal(evaluation.ok, true);
    assert.equal(evaluation.safety.blockAutoDeficit, true);
    const unsafeDiet = dietFixture();
    unsafeDiet.diet.dailyCaloriesAndMacros =
        `${evaluation.calculations.targetKcal} ккал/день; уменьшить рацион на 300 калорий`;

    await assert.rejects(
        generateValidatedProgram({
            userData: underweightUser,
            userContext: 'Профиль с недостаточной массой тела',
            langInstruction: 'Отвечай на русском языке.',
            disclaimer: '',
            askJsonAI: async (systemPrompt) => systemPrompt.includes('АНАТОМИЧЕСКАЯ РАЗМЕТКА ДЛЯ БРАУЗЕРНОГО ВИЗУАЛИЗАТОРА')
                ? JSON.stringify(trainerFixture())
                : JSON.stringify(unsafeDiet)
        }),
        /дефицит калорий при недостаточной массе тела/
    );
});

test('rejects a 60-day periodization that omits days 57 to 60', async () => {
    const incompleteTrainer = trainerFixture(8);
    incompleteTrainer.periodization60Days[7].period = 'Неделя 8';
    await assert.rejects(
        generateValidatedProgram({
            userData: validUser,
            userContext: 'Тестовый профиль',
            langInstruction: 'Отвечай на русском языке.',
            disclaimer: '',
            tier: 'vip',
            askJsonAI: async (systemPrompt) => systemPrompt.includes('АНАТОМИЧЕСКАЯ РАЗМЕТКА ДЛЯ БРАУЗЕРНОГО ВИЗУАЛИЗАТОРА')
                ? JSON.stringify(incompleteTrainer)
                : JSON.stringify(dietFixture())
        }),
        /дни 1–60/
    );
});

test('retries malformed trainer JSON once and then validates the complete response', async () => {
    let trainerCalls = 0;
    const result = await generateValidatedProgram({
        userData: validUser,
        userContext: 'Тестовый профиль',
        langInstruction: 'Отвечай на русском языке.',
        disclaimer: '',
        askJsonAI: async (systemPrompt, userPrompt) => {
            if (systemPrompt.includes('АНАТОМИЧЕСКАЯ РАЗМЕТКА ДЛЯ БРАУЗЕРНОГО ВИЗУАЛИЗАТОРА')) {
                trainerCalls += 1;
                if (trainerCalls === 1) return '{"workoutDays":[{"name":"broken"}';
                assert.match(userPrompt, /ПРЕДЫДУЩИЙ ОТВЕТ НЕ БЫЛ ВАЛИДНЫМ JSON/);
                return JSON.stringify(trainerFixture());
            }
            return JSON.stringify(dietFixture());
        }
    });
    assert.equal(trainerCalls, 2);
    assert.match(result.plans.trainer, /День 1/);
});

test('fails clearly after two malformed JSON responses', async () => {
    let trainerCalls = 0;
    await assert.rejects(generateValidatedProgram({
        userData: validUser,
        userContext: 'Тестовый профиль',
        langInstruction: 'Отвечай на русском языке.',
        disclaimer: '',
        askJsonAI: async (systemPrompt) => {
            if (systemPrompt.includes('АНАТОМИЧЕСКАЯ РАЗМЕТКА ДЛЯ БРАУЗЕРНОГО ВИЗУАЛИЗАТОРА')) {
                trainerCalls += 1;
                return '{"broken":';
            }
            return JSON.stringify(dietFixture());
        }
    }), /после повторных попыток/);
    assert.equal(trainerCalls, 2);
});

test('propagates a transient AI transport failure without a second generation attempt', async () => {
    let trainerCalls = 0;
    await assert.rejects(generateValidatedProgram({
        userData: validUser,
        userContext: 'Тестовый профиль',
        langInstruction: 'Отвечай на русском языке.',
        disclaimer: '',
        askJsonAI: async (systemPrompt) => {
            if (systemPrompt.includes('АНАТОМИЧЕСКАЯ РАЗМЕТКА ДЛЯ БРАУЗЕРНОГО ВИЗУАЛИЗАТОРА')) {
                trainerCalls += 1;
                throw new Error('temporary upstream failure');
            }
            return JSON.stringify(dietFixture());
        }
    }), /temporary upstream failure/);
    assert.equal(trainerCalls, 1);
});

test('rejects a seven-entry VIP menu that does not contain the seven weekdays', async () => {
    const invalidDiet = dietFixture();
    invalidDiet.mealPlan.forEach((day, index) => { day.day = `День ${index + 1}`; });
    await assert.rejects(
        generateValidatedProgram({
            userData: validUser,
            userContext: 'Тестовый профиль',
            langInstruction: 'Отвечай на русском языке.',
            disclaimer: '',
            tier: 'vip',
            askJsonAI: async (systemPrompt) => systemPrompt.includes('АНАТОМИЧЕСКАЯ РАЗМЕТКА ДЛЯ БРАУЗЕРНОГО ВИЗУАЛИЗАТОРА')
                ? JSON.stringify(trainerFixture(8))
                : JSON.stringify(invalidDiet)
        }),
        /каждый день недели ровно один раз/
    );
});

test('rejects conflicting calorie figures in the nutrition target', async () => {
    const invalidDiet = dietFixture();
    invalidDiet.diet.dailyCaloriesAndMacros = 'Целевой ориентир — 2530 ккал; не опускайтесь ниже 1500 ккал.';
    await assert.rejects(
        generateValidatedProgram({
            userData: validUser,
            userContext: 'Тестовый профиль',
            langInstruction: 'Отвечай на русском языке.',
            disclaimer: '',
            askJsonAI: async (systemPrompt) => systemPrompt.includes('АНАТОМИЧЕСКАЯ РАЗМЕТКА ДЛЯ БРАУЗЕРНОГО ВИЗУАЛИЗАТОРА')
                ? JSON.stringify(trainerFixture())
                : JSON.stringify(invalidDiet)
        }),
        /расходятся с серверным расчётом targetKcal/
    );
});

test('retries a server calorie-target mismatch once with the exact target', async () => {
    const targetKcal = evaluateHealthAndTargets(validUser).calculations.targetKcal;
    const invalidDiet = dietFixture();
    invalidDiet.diet.dailyCaloriesAndMacros = 'Целевой ориентир — 1500 ккал в сутки.';
    const correctedDiet = dietFixture();
    correctedDiet.diet.dailyCaloriesAndMacros = `Целевой ориентир — ${targetKcal} ккал в сутки. Поддерживайте сбалансированное распределение белков, жиров и углеводов.`;
    let dietCalls = 0;

    const result = await generateValidatedProgram({
        userData: validUser,
        userContext: 'Тестовый профиль',
        langInstruction: 'Отвечай на русском языке.',
        disclaimer: '',
        askJsonAI: async (systemPrompt, userPrompt) => {
            if (systemPrompt.includes('АНАТОМИЧЕСКАЯ РАЗМЕТКА ДЛЯ БРАУЗЕРНОГО ВИЗУАЛИЗАТОРА')) {
                return JSON.stringify(trainerFixture());
            }
            dietCalls += 1;
            assert.match(systemPrompt, new RegExp(`\\"targetKcal\\":\\s*${targetKcal}`));
            if (dietCalls === 1) return JSON.stringify(invalidDiet);
            assert.match(userPrompt, new RegExp(`РОВНО ${targetKcal} ккал в сутки`));
            return JSON.stringify(correctedDiet);
        }
    });

    assert.equal(dietCalls, 2);
    assert.match(result.plans.diet, new RegExp(`${targetKcal} ккал в сутки`));
});
