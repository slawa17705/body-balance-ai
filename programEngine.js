// ==================== МОДУЛЬ 1: МЕДИЦИНСКАЯ БЕЗОПАСНОСТЬ И РАСЧЁТЫ ====================
function evaluateHealthAndTargets(userData) {
    const w = Number(userData?.weight);
    const h = Number(userData?.height);
    const a = Number(userData?.age);

    if (!Number.isFinite(w) || !Number.isFinite(h) || !Number.isFinite(a) || w < 25 || w > 350 || h < 100 || h > 250 || a < 18 || a > 110) {
        return { ok: false, error: 'Некорректные антропометрические показатели (рост, вес или возраст).' };
    }
    if (!['male', 'female'].includes(userData?.gender)) {
        return { ok: false, error: 'Необходимо указать пол для расчёта программы.' };
    }

    const info = String(userData?.additionalInfo || '').toLowerCase();

    const safety = {
        pregnancyOrNursing: Boolean(userData?.pregnancy) || /(беремен|гв\b|грудн\w*\s+вскармл|кормлю\s+грудь)/i.test(info),
        diabetes: /(диабет|сахар\s+в\s+крови|инсулин|гликеми)/i.test(info),
        kidneyOrLiver: /(почк|почечн|печен|гепатит|цирроз|пиелонефрит)/i.test(info),
        heartOrPressure: /(сердц|инфаркт|стенокард|аритм|гипертон|давлен|обморок)/i.test(info),
        giDisease: /(гастрит|язв|панкреатит|срк|жкт|желуд|кишечник|колит)/i.test(info),
        eatingDisorder: Boolean(userData?.eatingDisorder) || /(рпп|анорекси|булими|компульсивн)/i.test(info),
        varicose: /(варикоз|тромбофлебит|вены\s+на\s+ногах)/i.test(info),
        spineOrJoints: Boolean(userData?.has_back_pain) || /(грыж|протруз|радикулит|спин|позвоноч|сустав|колен|остеохондроз|травм)/i.test(info),
        underweight: (w / Math.pow(h / 100, 2)) < 18.5,
        obesity: (w / Math.pow(h / 100, 2)) >= 30
    };

    const blockAutoDeficit = safety.pregnancyOrNursing || safety.diabetes || safety.kidneyOrLiver ||
        safety.heartOrPressure || safety.giDisease || safety.eatingDisorder || safety.underweight;

    const activityMap = { low: 1.25, sedentary: 1.2, light: 1.375, medium: 1.45, high: 1.65, veryHigh: 1.85 };
    const activityMult = activityMap[userData?.activity] || 1.3;

    const bmr = Math.round(10 * w + 6.25 * h - 5 * a + (userData.gender === 'female' ? -161 : 5));
    const tdee = Math.round(bmr * activityMult);
    const bmi = Number((w / Math.pow(h / 100, 2)).toFixed(1));

    let adjustment = 0;
    if (!blockAutoDeficit) {
        if (userData?.goal === 'weight-loss') adjustment = -0.15;
        else if (userData?.goal === 'muscle-gain') adjustment = 0.10;
    }
    const targetKcal = Math.round(tdee * (1 + adjustment));

    let accessTrack = 'home_no_equipment';
    if (/(тренажерн|тренажёрн|в зал|фитнес[- ]?клуб|штанга|тренажер)/i.test(info)) accessTrack = 'gym';
    else if (/(гантел|резинк|эспандер|гир|турник|брусь)/i.test(info)) accessTrack = 'home_with_gear';

    return {
        ok: true,
        safety: { ...safety, blockAutoDeficit },
        calculations: { bmr, tdee, targetKcal, bmi, activityMult, adjustmentPercent: Math.round(adjustment * 100), accessTrack }
    };
}
// ==================== МОДУЛЬ 2: НЕЗАВИСИМЫЕ JSON-ВАЛИДАТОРЫ ====================
function validateTrainerJson(tr, safety) {
    if (!tr || !Array.isArray(tr.workoutDays) || tr.workoutDays.length < 3) {
        return 'В разделе тренировок должно быть минимум 3 тренировочных дня.';
    }
    for (const day of tr.workoutDays) {
        if (!Array.isArray(day.exercises) || day.exercises.length < 3) {
            return `В тренировочном дне "${day.dayTitle || ''}" недостаточно упражнений.`;
        }
        for (const ex of day.exercises) {
            const name = String(ex.name || '').toLowerCase();
            if (/тяга\s+полотенц|имитаци/i.test(name)) return 'Обнаружено запрещённое имитационное упражнение с полотенцем.';
            if ((safety.varicose || safety.spineOrJoints || safety.obesity) &&
                /(прыжк|берпи|джампинг|становая\s+тяга\s+с\s+пола|приседания\s+со\s+штангой\s+на\s+плечах)/i.test(name)) {
                return `Обнаружено травмоопасное упражнение (${ex.name}) при медицинских ограничениях.`;
            }
            if (!ex.technique || String(ex.technique).length < 40) {
                return `Не расписана подробная техника для упражнения: ${ex.name}`;
            }
        }
    }
    if (!Array.isArray(tr.periodization60Days) || tr.periodization60Days.length < 8) {
        return 'Отсутствует полная периодизация на 60 дней (8 недель + 4 дня).';
    }
    return null;
}

function validateDietAndEnergyJson(de, safety) {
    if (!de || !Array.isArray(de.mealPlan) || de.mealPlan.length < 7) {
        return 'Меню должно содержать все 7 дней недели (Понедельник — Воскресенье).';
    }
    for (const day of de.mealPlan) {
        const str = JSON.stringify(day).toLowerCase();
        if (/(свинин|бекон|сало|свиной)/i.test(str)) return 'В меню обнаружены продукты из свинины.';
        if (!day.breakfast || !day.lunch || !day.dinner) return `В дне "${day.day || ''}" не хватает приёмов пищи.`;
    }
    if (!Array.isArray(de.shoppingList) || de.shoppingList.length < 6) {
        return 'Продуктовая корзина пуста или неполная.';
    }
    if (safety.blockAutoDeficit && /дефицит\s+калорий\s+\d+/i.test(JSON.stringify(de.diet || {}))) {
        return 'Назначен дефицит калорий при наличии медицинских противопоказаний.';
    }
    if (!de.energy || !de.energy.eveningSleepProtocol || !de.energy.anchorRoutine) {
        return 'Неполный раздел сна и восстановления.';
    }
    return null;
}
// ==================== МОДУЛЬ 3: РЕНДЕР ПРОВЕРЕННОГО JSON В 3 ТЕКСТА ====================
function formatValidatedProgram(tr, de, disclaimer) {
    const tLines = [
        `1) Спортивный расчёт профиля и стратегия:\n${tr.profileAnalysis}\n${tr.strategyExplanation}`,
        `2) Тренировочный график:\n${tr.weeklySchedule}`,
        `3) Разминка (5–10 мин):\n${tr.warmup}`,
        `4) Каркас тренировочного цикла и техника упражнений:`
    ];
    tr.workoutDays.forEach((d, idx) => {
        tLines.push(`\n🔹 ${d.dayTitle || `День ${idx + 1}`}:`);
        d.exercises.forEach((ex, i) => {
            tLines.push(
                `${i + 1}. ${ex.name} — ${ex.setsAndReps} | Отдых: ${ex.rest} | Инвентарь: ${ex.equipment} | Группа: ${ex.targetMuscle}\n` +
                `   Техника и дыхание: ${ex.technique}`
            );
        });
    });
    tLines.push(`\n5) Прогрессия и периодизация на 60 дней (8 недель + 4 дня):`);
    tr.periodization60Days.forEach((w) => {
        tLines.push(`• ${w.period}: ${w.focus} | Нагрузка: ${w.trainingLoad}`);
    });
    tLines.push(`\n6) Кардио и повседневная активность:\n${tr.cardioProtocol}`);
    if (tr.progressTracking) tLines.push(`7) Контроль прогресса:\n${tr.progressTracking}`);
    if (tr.linkToDietAndSleep) tLines.push(`8) Связка с питанием и восстановлением:\n${tr.linkToDietAndSleep}`);

    const dt = de.diet || {};
    const dLines = [
        `1) 🎯 Индивидуальная оценка и норма на день:\n${dt.nutritionAssessment}\n${dt.dailyCaloriesAndMacros}`,
        `2) 💧 Вода и питьевой режим:\n${dt.hydrationProtocol}`,
        `3) 🛒 Продуктовая корзина на 7 дней:`
    ];
    de.shoppingList.forEach((item) => {
        dLines.push(`• ${item.product} — ${item.amount}${item.note ? ` (${item.note})` : ''}`);
    });
    dLines.push(`\n4) 🍽️ Меню на 7 дней:`);
    de.mealPlan.forEach((m) => {
        dLines.push(
            `\n📅 ${m.day}:\n` +
            `• Завтрак: ${m.breakfast}\n` +
            `• Обед: ${m.lunch}\n` +
            `• Ужин: ${m.dinner}\n` +
            `• Перекус: ${m.snack || 'По голоду'}`
        );
    });
    if (dt.cookingGuidelines) dLines.push(`\n5) 🍳 Щадящее приготовление:\n${dt.cookingGuidelines}`);
    if (dt.week5Protocol) dLines.push(`6) 🔄 Протокол 5-й недели:\n${dt.week5Protocol}`);
    if (dt.linkToTraining) dLines.push(`7) 🔗 Связка с тренировками:\n${dt.linkToTraining}`);

    const en = de.energy || {};
    const eLines = [
        `1) Оценка биоритмов:\n${en.biorhythmAssessment}`,
        `2) Якорный распорядок дня:\n${en.anchorRoutine}`,
        `3) Окна тренировок и кофеина:\n${en.trainingAndCaffeine}`,
        `4) Вечерний протокол сна:\n${en.eveningSleepProtocol}`,
        `5) Техники восстановления:\n${en.recoveryTechniques}`,
        `6) Связка с питанием и тренировками:\n${en.linkToDietAndTraining}`
    ];

    return {
        trainer: tLines.join('\n\n') + disclaimer,
        diet: dLines.join('\n\n') + disclaimer,
        energy: eLines.join('\n\n') + disclaimer
    };
}

// ==================== МОДУЛЬ 4: ПАРАЛЛЕЛЬНАЯ ГЕНЕРАЦИЯ С АВТОПОВТОРОМ ====================
async function generateValidatedProgram({ askJsonAI, userData, userContext, langInstruction, disclaimer }) {
    const evalRes = evaluateHealthAndTargets(userData);
    if (!evalRes.ok) throw new Error(evalRes.error);

    const { safety, calculations } = evalRes;
    const systemDataSummary = JSON.stringify({ safety, calculations });

    const trainerSys = [
        'Ты — персональный тренер системы «Баланс тела». Не упоминай фамилии авторов методик, не ставь диагнозы. Верни СТРОГО валидный JSON-объект без markdown-обёртки.',
        langInstruction,
        `Проверенные расчёты и медицинские флаги: ${systemDataSummary}`,
        'Правила: Для женщин (без противопоказаний) приоритет Full Body 3 раза в неделю (ноги, ягодицы, спина, грудь, руки, кор — без танцев и аэробики). Для мужчин — 3-дневный сплит. Дорожка строго по accessTrack (home_no_equipment = без снарядов и без имитаций с полотенцем). При varicose, spineOrJoints или obesity исключить прыжки, становую с пола и приседания со штангой на плечах.',
        'JSON-схема: { "profileAnalysis": "string", "strategyExplanation": "string", "weeklySchedule": "string", "warmup": "string", "workoutDays": [ { "dayTitle": "string", "exercises": [ { "name": "string", "setsAndReps": "string", "rest": "string", "equipment": "string", "targetMuscle": "string", "technique": "подробно: исходное положение, траектория, плавный темп, дыхание, частые ошибки" } ] } ], "periodization60Days": [ { "period": "Неделя 1 ... Неделя 8 + дни 57–60", "focus": "string", "trainingLoad": "string" } ], "cardioProtocol": "string", "progressTracking": "string", "linkToDietAndSleep": "string" }'
    ].join('\n');

    const dietEnergySys = [
        'Ты — специалист по доказательному питанию и восстановлению системы «Баланс тела». Не упоминай фамилии авторов. Верни СТРОГО валидный JSON-объект без markdown-обёртки.',
        langInstruction,
        `Проверенные расчёты и медицинские флаги: ${systemDataSummary}`,
        'Правила: Используй targetKcal из расчётов; если blockAutoDeficit=true — не назначай дефицит калорий. Исключи свинину, бекон, сало и деликатесы (киноа, кейл). Меню на все 7 дней (Понедельник — Воскресенье) из вкусных домашних блюд (омлеты, сырники, супы, запечённая птица/рыба, тефтели, плов, салаты — не сухая грудка с гречкой каждый день), вес строго «продукт — X г/мл/шт.» с указанием сырой/готовый. ShoppingList должен точно покрывать все 7 дней меню. В energy — якорный распорядок дня без жёстких часов.',
        'JSON-схема: { "diet": { "nutritionAssessment": "string", "dailyCaloriesAndMacros": "string", "hydrationProtocol": "string", "cookingGuidelines": "string", "week5Protocol": "string", "linkToTraining": "string" }, "shoppingList": [ { "product": "string", "amount": "string", "note": "string" } ], "mealPlan": [ { "day": "Понедельник ... Воскресенье", "breakfast": "string", "lunch": "string", "dinner": "string", "snack": "string" } ], "energy": { "biorhythmAssessment": "string", "anchorRoutine": "string", "trainingAndCaffeine": "string", "eveningSleepProtocol": "string", "recoveryTechniques": "string", "linkToDietAndTraining": "string" } }'
    ].join('\n');

    const userPrompt = `Составь индивидуальную программу на 60 дней строго по JSON-схеме для профиля:\n\n${userContext}`;

    async function runStage(sys, validatorFn) {
        let lastErr = null;
        for (let attempt = 1; attempt <= 2; attempt++) {
            const promptWithFix = lastErr ? `${userPrompt}\n\nИСПРАВЬ ОШИБКУ ПРЕДЫДУЩЕЙ ПОПЫТКИ: ${lastErr}` : userPrompt;
            const raw = await askJsonAI(sys, promptWithFix);
            const parsed = JSON.parse(raw);
            lastErr = validatorFn(parsed, safety);
            if (!lastErr) return parsed;
        }
        throw new Error(`Ошибка валидации программы: ${lastErr}`);
    }

    const [trainerJson, dietEnergyJson] = await Promise.all([
        runStage(trainerSys, validateTrainerJson),
        runStage(dietEnergySys, validateDietAndEnergyJson)
    ]);

    return {
        plans: formatValidatedProgram(trainerJson, dietEnergyJson, disclaimer),
        calculations,
        safety
    };
}

module.exports = { generateValidatedProgram, evaluateHealthAndTargets };

