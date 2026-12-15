// ==================== МОДУЛЬ 1: МЕДИЦИНСКАЯ БЕЗОПАСНОСТЬ И РАСЧЁТЫ ====================
function evaluateHealthAndTargets(userData) {
    const w = Number(userData?.weight);
    const h = Number(userData?.height);
    const a = Number(userData?.age);

    if (!Number.isFinite(w) || !Number.isFinite(h) || !Number.isFinite(a) || w < 25 || w > 350 || h < 100 || h > 250 || a > 110) {
        return { ok: false, error: 'Некорректные антропометрические показатели (рост, вес или возраст).' };
    }
    if (a < 16) {
        return { ok: false, error: 'Автоматическая персональная программа доступна пользователям от 16 лет.' };
    }

    if (!['male', 'female'].includes(userData?.gender)) {
        return { ok: false, error: 'Необходимо указать пол для расчёта программы.' };
    }
    if (!['weight-loss', 'muscle-gain', 'endurance', 'health'].includes(userData?.goal)) {
        return { ok: false, error: 'Необходимо выбрать корректную цель программы.' };
    }
    const allowedActivities = ['low', 'sedentary', 'light', 'medium', 'high', 'veryHigh'];
    if (!allowedActivities.includes(userData?.activity)) {
        return { ok: false, error: 'Необходимо выбрать корректный уровень активности.' };
    }

    const rawInfo = String(userData?.additionalInfo || '').toLowerCase();
    const info = rawInfo
        .replace(/(?:^|[,.;]\s*|\s+)(?:нет|без|отсутству\w+|не\s+беспоко\w+|не\s+боле\w+|здоров\w*|в\s+прошлом|вылечил\w*)\s+[^.;!\n]+?(?=(?:[.;!\n]|\s+(?:но|однако|зато|кроме|только|есть|имеется)\b|$))/gi, ' ')
        .replace(/[а-яёa-z-]{3,20}\s+(?:нет|отсутству\w+|не\s+беспоко\w+|в\s+ремиссии)/gi, ' ');

    const isAffirmative = (value) => value === true || value === 1 || value === '1' ||
        (typeof value === 'string' && ['true', 'yes', 'да', 'есть'].includes(value.trim().toLowerCase()));

    const safety = {
        pregnancyOrNursing: isAffirmative(userData?.pregnancy) || /(беремен|гв\b|грудн\w*\s+вскармл|кормлю\s+грудь|pregnan|breastfeed|nurs(?:ing)?)/i.test(info),
        diabetes: /(диабет|инсулин|гликеми|diabet|insulin)/i.test(info),
        kidneyOrLiver: /(почечн\w*\s+недостаточн|гепатит|цирроз|пиелонефрит|камни\s+в\s+почках|renal\s+failure|hepatitis|cirrhosis)/i.test(info),
        severeHeart: /(инфаркт|стенокард|порок\s+сердц|сердечн\w*\s+недостаточн|аритм|обморок|гипертоническ\w*\s+криз|heart\s+disease|arrhythmia)/i.test(info),
        acuteGi: /(остр\w*\s+гастрит|язв\w*\s+желуд|язв\w*\s+двенадцатиперст|панкреатит|болезнь\s+крона|неспецифическ\w*\s+язвенн|ulcer|pancreatitis|crohn)/i.test(info),
        severeOther: /(онкологи|рак\b|опухол|химиотерап|эпилепс|после\s+операц|недавн\w*\s+операц|cancer|epilepsy|recent\s+surgery)/i.test(info),
        eatingDisorder: isAffirmative(userData?.eatingDisorder) || /(рпп|анорекси|булими|компульсивн|eating disorder|anorexia|bulimia)/i.test(info),
        varicose: /(варикоз|тромбофлебит|вены\s+на\s+ногах|varicose|thrombophlebitis)/i.test(info),
        spineOrJoints: isAffirmative(userData?.has_back_pain) || /(грыж|протруз|радикулит|спин|позвоноч|сустав|колен|мениск|артроз|остеохондроз|остеопороз|травм|перелом|hernia|back pain|spine|joint|knee|meniscus|arthrosis)/i.test(info),
        gentleGi: /(гастрит|изжог|рефлюкс|срк|желуд|кишечник|gastritis|ibs)/i.test(info),
        mildPressure: /(гипертон|повышенн\w*\s+давлен|скачет\s+давлен|hypertension|blood pressure)/i.test(info),
        underweight: (w / Math.pow(h / 100, 2)) < 18.5,
        obesity: (w / Math.pow(h / 100, 2)) >= 30
    };

    const clinicalFlags = ['pregnancyOrNursing', 'diabetes', 'kidneyOrLiver', 'severeHeart', 'acuteGi', 'severeOther', 'eatingDisorder'];

    const requiresClinicalReview = clinicalFlags.filter((flag) => safety[flag]);
    if (requiresClinicalReview.length) {
        return {
            ok: false,
            error: 'Автоматическая персональная программа при указанных медицинских состояниях не формируется. Согласуйте питание и физическую нагрузку с лечащим врачом.',
            safety: { ...safety, requiresClinicalReview }
        };
    }

    const blockAutoDeficit = safety.underweight;

    const activityMap = { low: 1.2, sedentary: 1.2, light: 1.375, medium: 1.375, high: 1.55, veryHigh: 1.725 };
    const activityMult = activityMap[userData?.activity] || 1.2;

    const bmr = Math.round(10 * w + 6.25 * h - 5 * a + (userData.gender === 'female' ? -161 : 5));
    const tdee = Math.round(bmr * activityMult);
    const bmi = Number((w / Math.pow(h / 100, 2)).toFixed(1));

    let adjustment = 0;
    if (!blockAutoDeficit) {
        if (userData?.goal === 'weight-loss') {
            adjustment = userData?.dietHistory === 'yo-yo' ? -0.10 : -0.15;
        } else if (userData?.goal === 'muscle-gain') {
            adjustment = 0.10;
        }
    }

    const targetKcal = Math.round(tdee * (1 + adjustment));
    const idealWeight = Math.max(45, Math.min(w, h - (userData.gender === 'female' ? 105 : 100)));
    const waterLiters = Number(Math.min(3.0, Math.max(1.5, (idealWeight * 0.032))).toFixed(1));

    let accessTrack = 'home_no_equipment';

    const accessType = String(userData?.access_type || '').toLowerCase();
    if (/(gym|зал|тренажер|тренажёр|фитнес)/i.test(accessType) ||
        /(тренажерн|тренажёрн|в зал|фитнес[- ]?клуб|штанга|тренажер)/i.test(info)) accessTrack = 'gym';
    else if (/(home_with_gear|гантел|резинк|эспандер|гир|турник|брусь|инвентар)/i.test(accessType) ||
        /(гантел|резинк|эспандер|гир|турник|брусь)/i.test(info)) accessTrack = 'home_with_gear';

    return {
        ok: true,
        safety: { ...safety, blockAutoDeficit, requiresClinicalReview: [] },
        calculations: { bmr, tdee, targetKcal, bmi, activityMult, adjustmentPercent: Math.round(adjustment * 100), accessTrack }
    };
}
// ==================== МОДУЛЬ 2: НЕЗАВИСИМЫЕ JSON-ВАЛИДАТОРЫ ====================
function validateTrainerJson(tr, safety) {
    if (!tr || !Array.isArray(tr.workoutDays) || tr.workoutDays.length !== 5) {
        return 'В разделе тренировок должно быть ровно 5 тренировочных дней.';
    }
    for (const field of ['profileAnalysis', 'strategyExplanation', 'weeklySchedule', 'warmup', 'cardioProtocol', 'progressTracking', 'linkToDietAndSleep']) {
        if (typeof tr[field] !== 'string' || tr[field].trim().length < 20) return `В разделе тренировок отсутствует или слишком кратко заполнено поле: ${field}.`;
    }
    for (const day of tr.workoutDays) {
        const isCardioOrRecoveryDay = /кардио|вынослив|восстанов|мобилит|растяжк|отдых/i.test(String(day?.dayTitle || '')) ||
            (Array.isArray(day?.exercises) && day.exercises.some((ex) => /кардио|ходьб|велотренаж|эллипс|плаван|дыхательн|мобилит|растяжк|восстанов/i.test(String(ex?.name || ''))));
        const minExercises = isCardioOrRecoveryDay ? 2 : 3;
        const maxExercises = isCardioOrRecoveryDay ? 6 : 8;
        if (!day || typeof day.dayTitle !== 'string' || !Array.isArray(day.exercises) ||
            day.exercises.length < minExercises || day.exercises.length > maxExercises) {
            return `Некорректная структура тренировочного дня "${day?.dayTitle || ''}".`;
        }
        for (const ex of day.exercises) {
            if (!ex || ['name', 'setsAndReps', 'rest', 'equipment', 'targetMuscle'].some((key) => typeof ex[key] !== 'string' || !ex[key].trim())) {
                return 'В упражнении отсутствуют обязательные параметры нагрузки или инвентаря.';
            }
            const name = String(ex.name || '').toLowerCase();
            if (/тяга\s+полотенц|полотенц\w*\s+к\s+груди/i.test(name)) return 'Обнаружено запрещённое имитационное упражнение с полотенцем.';
            if ((safety.varicose || safety.spineOrJoints || safety.obesity) &&
                /(прыжк|берпи|джампинг|плиометр|выпад|становая|приседания?\s+со\s+штангой|прыжков|jump|burpee|lunge|deadlift)/i.test(name)) {
                return `Обнаружено потенциально рискованное упражнение (${ex.name}) при заявленных ограничениях.`;
            }
            if (typeof ex.technique !== 'string' || ex.technique.trim().length < 40) {
                return `Не расписана подробная техника для упражнения: ${ex.name}`;
            }
        }
    }
    const isTrial = tr._tier !== 'vip';
    const expectedLen = isTrial ? 3 : 8;
    if (!Array.isArray(tr.periodization60Days) || tr.periodization60Days.length !== expectedLen ||
        tr.periodization60Days.some((period) => !period ||
            ['period', 'focus', 'trainingLoad'].some((key) => typeof period[key] !== 'string' || !period[key].trim()))) {
        return isTrial
            ? 'Тестовый план должен содержать ровно 3 стартовых дня (День 1, День 2, День 3).'
            : 'Периодизация VIP-программы должна содержать ровно 8 периодов на 60 дней.';
    }
    const normalizedPeriodLabels = tr.periodization60Days.map((period) =>
        String(period.period).toLowerCase().replace(/[–—−]/g, '-').replace(/\s+/g, ' ').trim()
    );
    if (new Set(normalizedPeriodLabels).size !== expectedLen) {
        return 'Периоды 60-дневного цикла не должны повторяться.';
    }
    if (!isTrial) {
        const requiredRanges = [[1, 7], [8, 14], [15, 21], [22, 28], [29, 35], [36, 42], [43, 49], [50, 60]];
        const coversRange = ([start, end]) => tr.periodization60Days.some((period) => {
            const values = String(period.period).match(/\d+/g)?.map(Number) || [];
            return values.includes(start) && values.includes(end);
        });
        if (!requiredRanges.every(coversRange)) {
            return 'Периодизация VIP-программы должна охватывать все дни 1–60, включая дни 57–60.';
        }
    }
    return null;
}


function validateDietAndEnergyJson(de, safety, calculations) {
    const isTrial = de?._tier !== 'vip';
    const expectedDays = isTrial ? 3 : 7;
    if (!de || !Array.isArray(de.mealPlan) || de.mealPlan.length !== expectedDays) {
        return isTrial
            ? 'Стартовое меню должно содержать ровно 3 дня (День 1, День 2, День 3).'
            : 'Меню должно содержать все 7 дней недели (Понедельник — Воскресенье).';
    }
    const seenDays = new Set();
    for (const day of de.mealPlan) {
        if (!day || typeof day.day !== 'string' || !day.day.trim()) return 'У одного из дней меню отсутствует название.';
        const dayKey = day.day.trim().toLowerCase();
        if (seenDays.has(dayKey)) return `День меню "${day.day}" повторяется.`;
        seenDays.add(dayKey);
        const str = JSON.stringify(day).toLowerCase();
        if (/(свинин|бекон|сало|свиной|pork|bacon)/i.test(str)) return 'В меню обнаружены продукты из свинины.';
        if (['breakfast', 'lunch', 'dinner', 'snack'].some((key) => typeof day[key] !== 'string' || !day[key].trim())) {
            return `В дне "${day.day}" не хватает приёмов пищи.`;
        }
    }
    if (!isTrial) {
        const russianWeek = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
        const englishWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
        if (![russianWeek, englishWeek].some((week) => week.every((day) => seenDays.has(day)))) {
            return 'Меню должно содержать каждый день недели ровно один раз.';
        }
    }

    if (!Array.isArray(de.shoppingList) || de.shoppingList.length < 6 ||
        de.shoppingList.some((item) => !item || typeof item.product !== 'string' || !item.product.trim() || typeof item.amount !== 'string' || !item.amount.trim())) {
        return 'Продуктовая корзина пуста или содержит неполные позиции.';
    }
    if (/(свинин|бекон|сало|свиной|pork|bacon)/i.test(JSON.stringify(de.shoppingList))) {
        return 'В продуктовой корзине обнаружены продукты из свинины.';
    }
    if (safety.blockAutoDeficit) {
        const dietText = JSON.stringify(de.diet || {});
        const assignedDeficit = /(?:дефицит|снизить|снижение|сократить|сокращение|уменьшить|уменьшение)[^.\n]{0,50}\d+\s*(?:ккал|kcal|калори[йи])/i.test(dietText);
        if (assignedDeficit) return 'Назначен дефицит калорий при недостаточной массе тела.';
    }
    if (!de.energy || ['biorhythmAssessment', 'anchorRoutine', 'trainingAndCaffeine', 'eveningSleepProtocol', 'recoveryTechniques', 'linkToDietAndTraining'].some((key) => typeof de.energy[key] !== 'string' || de.energy[key].trim().length < 8)) {
        return 'Неполный раздел сна и восстановления.';
    }

    const stripClockTimes = (txt) => String(txt || '')
        .replace(/(?:в|с|до|около|после)\s*\d{1,2}[:.]\d{2}(?:\s*[-–—]\s*\d{1,2}[:.]\d{2})?/gi, 'в комфортное время')
        .replace(/\b\d{1,2}[:.]\d{2}(?:\s*[-–—]\s*\d{1,2}[:.]\d{2})?\b/g, 'по якорям дня');
    for (const k of Object.keys(de.energy)) {
        if (typeof de.energy[k] === 'string') de.energy[k] = stripClockTimes(de.energy[k]);
    }


    if (!de.diet || typeof de.diet !== 'object') de.diet = {};
    for (const k of ['cookingGuidelines', 'week5Protocol', 'linkToTraining', 'hydrationProtocol']) {
        if (typeof de.diet[k] !== 'string' && typeof de[k] === 'string') de.diet[k] = de[k];
    }
    if (typeof de.diet.nutritionAssessment !== 'string' || de.diet.nutritionAssessment.trim().length < 10 ||
        typeof de.diet.dailyCaloriesAndMacros !== 'string' || de.diet.dailyCaloriesAndMacros.trim().length < 10) {
        return 'Неполный раздел питания: отсутствует оценка или суточные ориентиры калорийности.';
    }

    const calorieValues = [...String(de.diet.dailyCaloriesAndMacros).matchAll(/(\d{3,4})\s*(?:ккал|kcal)/gi)]
        .map((match) => Number(match[1]));
    if (!calorieValues.length) return 'В рационе не указана проверяемая целевая калорийность.';
    if (calculations?.targetKcal && calorieValues.some((value) => Math.abs(value - calculations.targetKcal) > 200)) {
        return 'Одна или несколько указанных калорийностей расходятся с серверным расчётом targetKcal.';
    }
    return null;
}

// ==================== МОДУЛЬ 3: РЕНДЕР ПРОВЕРЕННОГО JSON В 3 ТЕКСТА ====================
function buildProgramHeaderBanner(userData, calculations) {
    if (!userData || typeof userData !== 'object') return '';
    const isRu = String(userData.lang || 'ru').toLowerCase() === 'ru';
    const nameStr = String(userData.name || '').trim() || (isRu ? 'Участник' : 'Participant');
    const genderStr = userData.gender === 'female'
        ? (isRu ? 'Женский' : 'Female')
        : (isRu ? 'Мужской' : 'Male');
    const ageStr = userData.age ? `${userData.age} ${isRu ? 'лет' : 'y.o.'}` : '—';
    const hStr = userData.height ? `${userData.height} ${isRu ? 'см' : 'cm'}` : '—';
    const wStr = userData.weight ? `${userData.weight} ${isRu ? 'кг' : 'kg'}` : '—';
    const bmiStr = calculations?.bmi ? ` (${isRu ? 'ИМТ' : 'BMI'}: ${calculations.bmi})` : '';
    const goalLabelsRu = {
        'weight-loss': 'Снижение веса',
        'muscle-gain': 'Набор мышечной массы',
        'endurance': 'Кардио и выносливость',
        'health': 'Оздоровление и тонус'
    };
    const goalLabelsEn = {
        'weight-loss': 'Weight Loss',
        'muscle-gain': 'Muscle Gain',
        'endurance': 'Cardio & Endurance',
        'health': 'General Health'
    };
    const goalStr = (isRu ? goalLabelsRu[userData.goal] : goalLabelsEn[userData.goal]) || userData.goal || '—';

    return isRu
        ? `👤 **Персональный расчёт для:** ${nameStr} • ${genderStr}, ${ageStr} • Рост: ${hStr} • Стартовый вес: ${wStr}${bmiStr} • Цель: ${goalStr}`
        : `👤 **Personal calculation for:** ${nameStr} • ${genderStr}, ${ageStr} • Height: ${hStr} • Starting weight: ${wStr}${bmiStr} • Goal: ${goalStr}`;
}

function formatValidatedProgram(tr, de, disclaimer, userData, calculations, tier = 'trial') {
    const isVipTier = tier === 'vip';
    const tierTag = isVipTier ? '👑 [VIP-КУРС • 60 ДНЕЙ]' : '🔴 [ТЕСТОВЫЙ СТАРТ • 3 ДНЯ]';
    const rawBanner = buildProgramHeaderBanner(userData, calculations);
    const headerBanner = rawBanner ? `${tierTag}\n${rawBanner}` : tierTag;

    const tLines = [
        ...(headerBanner ? [headerBanner] : []),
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
       tLines.push(isVipTier
        ? `\n5) Прогрессия и периодизация на 60 дней (8 недель + 4 дня):`
        : `\n5) Стартовый план на 3 дня теста (День 1 — День 3):`);

    tr.periodization60Days.forEach((w) => {
        tLines.push(`• ${w.period}: ${w.focus} | Нагрузка: ${w.trainingLoad}`);
    });
    tLines.push(`\n6) Кардио и повседневная активность:\n${tr.cardioProtocol}`);
    if (tr.progressTracking) tLines.push(`7) Контроль прогресса:\n${tr.progressTracking}`);
    if (tr.linkToDietAndSleep) tLines.push(`8) Связка с питанием и восстановлением:\n${tr.linkToDietAndSleep}`);

    const dt = de.diet || {};
    const dLines = [
        ...(headerBanner ? [headerBanner] : []),
        `1) 🎯 Индивидуальная оценка и норма на день:\n${dt.nutritionAssessment}\n${dt.dailyCaloriesAndMacros}`,

        `2) 💧 Вода и питьевой режим:\n${dt.hydrationProtocol}`,
        isVipTier ? `3) 🛒 Продуктовая корзина на 7 дней:` : `3) 🛒 Продуктовая корзина на 3 стартовых дня:`
    ];
    de.shoppingList.forEach((item) => {
        dLines.push(`• ${item.product} — ${item.amount}${item.note ? ` (${item.note})` : ''}`);
    });
    dLines.push(isVipTier ? `\n4) 🍽️ Меню на 7 дней:` : `\n4) 🍽️ Меню на 3 стартовых дня:`);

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
        ...(headerBanner ? [headerBanner] : []),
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

// ==================== МОДУЛЬ 4: ГЕНЕРАЦИЯ С ОГРАНИЧЕННЫМ ПОВТОРОМ ====================
async function generateValidatedProgram({ askJsonAI, userData, userContext, langInstruction, disclaimer, tier = 'trial' }) {
    const evalRes = evaluateHealthAndTargets(userData);
    if (!evalRes.ok) {
        if (evalRes.safety?.requiresClinicalReview?.length) {
            const w = Number(userData?.weight) || 70;
            const h = Number(userData?.height) || 170;
            const a = Number(userData?.age) || 35;
            const safeBmr = Math.round(10 * w + 6.25 * h - 5 * a + (userData?.gender === 'female' ? -161 : 5));
            const safeKcal = Math.round(safeBmr * 1.25);
            const safeWater = Number(Math.min(2.8, Math.max(1.5, w * 0.03)).toFixed(1));
            const banner = buildProgramHeaderBanner(userData, { bmi: Number((w / Math.pow(h / 100, 2)).toFixed(1)) });
            const hasDiabetes = Boolean(evalRes.safety?.diabetes);

            return {
                tier: tier === 'vip' ? 'vip' : 'trial',
                calculations: { targetKcal: safeKcal, waterLiters: safeWater },
                safety: evalRes.safety,
                plans: {
                    trainer: `${banner ? banner + '\n\n' : ''}⚠️ **Важное медицинское ограничение**\n\n` +
                        `При указанных в анкете особенностях здоровья автоматическая программа интенсивных тренировок не формируется — нагрузку должен согласовать ваш лечащий врач.\n\n` +
                        `**Что безопасно делать сейчас:**\n` +
                        `1. Обратитесь к профильному врачу (эндокринологу, кардиологу или терапевту) для определения допустимого пульса и режима нагрузок.\n` +
                        `2. До консультации с врачом единственной безопасной активностью являются **спокойные пешие прогулки на свежем воздухе** в комфортном темпе (20–40 минут в день без одышки и резких скачков пульса).` + disclaimer,
                    diet: `${banner ? banner + '\n\n' : ''}🥗 **Базовые ориентиры по питанию**\n\n` +
                        (hasDiabetes
                            ? `При сахарном диабете распределение углеводов, хлебных единиц и гликемической нагрузки напрямую зависит от вашей терапии и уровня глюкозы, поэтому меню подбирается индивидуально с врачом-эндокринологом.\n\n`
                            : `При указанных особенностях здоровья жёсткие диеты и дефицит калорий запрещены. Согласуйте лечебный стол с вашим врачом.\n\n`) +
                        `• **Поддерживающий ориентир калорийности (без дефицита):** около **${safeKcal} ккал** в сутки.\n` +
                        `• **Питьевой режим:** около **${safeWater} л** чистой воды в день (если врач не ограничил жидкость).\n` +
                        `• **Общий принцип:** регулярные приёмы пищи без длительного голодания, отказ от сахара, сладких напитков, фастфуда и жареной пищи.` + disclaimer,
                    energy: `${banner ? banner + '\n\n' : ''}🌙 **Режим восстановления и сна**\n\n` +
                        `1. Соблюдайте стабильный режим сна (7,5–8,5 часов в прохладной тёмной комнате) — недосып повышает уровень кортизола и сахара в крови.\n` +
                        `2. Исключите кофеин во второй половине дня и лёгкий ужин планируйте за 3 часа до сна.` + disclaimer
                }
            };
        }
        throw new Error(evalRes.error);
    }


    const isVipTier = tier === 'vip';
    const { safety, calculations } = evalRes;
    const systemDataSummary = JSON.stringify({ safety, calculations, tier: isVipTier ? 'vip' : 'trial' });


    const trainerSys = [
        'Ты — главный методист и спортивный физиолог, работающий строго по фундаментальной системе физического развития Джо Вейдера. Не говори «Я Джо Вейдер» от первого лица — выступай как эксперт-методист его системы, обращаясь к клиенту по имени и на «вы». Строй программу исключительно по принципам системы Вейдера (индивидуальный подбор под пол, возраст, стаж от новичка до профи, принцип приоритета, прогрессивная перегрузка, контроль негативной фазы, нейромышечная связь, женские или мужские методики), учитывая инвентарь (accessTrack) и медицинские ограничения клиента. Канцеляризм «ОДА» не используй (пиши «спина и суставы»).',
        langInstruction,
        `Данные клиента и медицинские флаги: ${systemDataSummary}`,
        'Технические требования сайта для отображения программы: верни СТРОГО валидный JSON без markdown и текста вокруг. В массиве workoutDays должно быть ровно 5 тренировочных дней (по 3–6 упражнений в каждом), распределённых на 5 дней недели; оставь 2 дня для полного отдыха и восстановления, не добавляй их в workoutDays. Распредели мышечные группы так, чтобы не перегружать одни и те же мышцы подряд, и адаптируй объём под стаж и медицинские ограничения. При флагах varicose, spineOrJoints или obesity полностью исключи прыжки, любые выпады (в том числе назад и на месте, даже без прыжка), становую тягу, приседания со штангой на плечах и подъёмы прямых ног лёжа; используй низкоударные альтернативы с опорой и контролируемой амплитудой. При mildPressure исключи задержку дыхания и натуживание. В linkToDietAndSleep опирайся на целевую норму калорий targetKcal и воды waterLiters из расчётов. В strategyExplanation и progressTracking объясни логику прогрессии и восстановления в рамках 60-дневного курса без обещаний гарантированной перестройки тела.',
        'Схема JSON: {"profileAnalysis":"5–7 предложений","strategyExplanation":"5–7 предложений","weeklySchedule":"4–5 предложений","warmup":"4–5 предложений","workoutDays":[{"dayTitle":"День 1","exercises":[{"name":"string","setsAndReps":"string","rest":"string","equipment":"string","targetMuscle":"string","technique":"подробная техника от 70 символов"}]},{"dayTitle":"День 2","exercises":[...]},{"dayTitle":"День 3","exercises":[...]},{"dayTitle":"День 4","exercises":[...]},{"dayTitle":"День 5","exercises":[...]}],"periodization60Days":[{"period":"...","focus":"...","trainingLoad":"..."}],"cardioProtocol":"4–5 предложений","progressTracking":"4–5 предложений","linkToDietAndSleep":"4–5 предложений"}. Для теста periodization60Days — ровно 3 элемента (День 1, День 2, День 3); для VIP — ровно 8 («Дни 1–7», «Дни 8–14», «Дни 15–21», «Дни 22–28», «Дни 29–35», «Дни 36–42», «Дни 43–49», «Дни 50–60»).'
    ].join('\n');




    const regionHint = detectUserRegion(userData);
    const dietEnergySys = [
        'Ты — главный методист по спортивному питанию и восстановлению, работающий строго по фундаментальной системе Джо Вейдера. Не говори «Я Джо Вейдер» от первого лица — выступай как эксперт-методист его системы, обращаясь к клиенту по имени и на «вы». Строй рацион и режим восстановления исключительно по принципам системы Вейдера (сбалансированное питание натуральными продуктами, дробность приёмов пищи для разгона обмена веществ и стабильного сахара, адаптация под пол, возраст и тренировочные цели, глубокий сон как главный фактор суперкомпенсации и роста). Канцеляризм «ОДА» не используй (пиши «спина и суставы»).',
        langInstruction,
        `Данные клиента и медицинские флаги: ${systemDataSummary}`,
        `СЕРВЕРНАЯ ЦЕЛЕВАЯ КАЛОРИЙНОСТЬ: строго ${calculations.targetKcal} ккал в сутки. Это единственное числовое значение калорийности, которое разрешено указывать в dailyCaloriesAndMacros.`,
        regionHint,
        'Технические требования сайта для проверки: верни СТРОГО валидный JSON без markdown. 1) Калорийность: в dailyCaloriesAndMacros укажи ровно targetKcal в формате «X ккал» (других чисел со словом «ккал» не пиши; при blockAutoDeficit=true дефицит запрещён). Сумма калорий блюд за каждый день должна реально закрывать targetKcal — включай полноценные порции круп (70–90 г сухой), белка (150–180 г) и полезные жиры (оливковое/растительное масло 10–15 г в салаты, орехи 20–30 г, сыр, жирная рыба). 2) Меню и корзина: в каждом блюде mealPlan пиши точный вес в г/мл/шт. Не повторяй один ужин (творог — не чаще 2 раз в неделю, чередуй рыбу, птицу, говядину, омлеты). Список покупок shoppingList должен на 100% совпадать с продуктами из mealPlan (если в меню есть треска, говядина или индейка — они обязаны быть в shoppingList с суммарным весом на период и заменой 1:1 в note). 3) Ограничения: исключи свинину, бекон, сало, колбасы и деликатесы (киноа, кейл, спаржа); при gentleGi исключи острое, жареное и грубую сырую клетчатку. 4) Часы (7:00, 19:00) запрещены. В week5Protocol покажи перспективу: первые 3 дня снимают отёки и запускают метаболизм, а за 60 дней система Вейдера закрепляет результат без откатов.',
        'Схема JSON: {"diet":{"nutritionAssessment":"5–6 предложений","dailyCaloriesAndMacros":"4–5 предложений","hydrationProtocol":"4–5 предложений","cookingGuidelines":"4–5 предложений","week5Protocol":"4–5 предложений","linkToTraining":"4–5 предложений"},"shoppingList":[{"product":"string","amount":"string","note":"string"}],"mealPlan":[{"day":"string","breakfast":"Блюдо (продукт — X г, продукт — X г/шт.)","lunch":"Блюдо (продукт — X г, продукт — X г)","dinner":"Блюдо (продукт — X г, продукт — X г)","snack":"Блюдо (продукт — X г/мл/шт.)"}],"energy":{"biorhythmAssessment":"5–6 предложений","anchorRoutine":"4–5 предложений","trainingAndCaffeine":"4–5 предложений","eveningSleepProtocol":"4–5 предложений","recoveryTechniques":"4–5 предложений","linkToDietAndTraining":"4–5 предложений"}}. Для старта (3 дня) в mealPlan укажи ровно 3 элемента: «День 1», «День 2», «День 3» (и корзину продуктов строго на 3 дня); для VIP — ровно 7 дней: Понедельник, Вторник, Среда, Четверг, Пятница, Суббота, Воскресенье. В linkToTraining опирайся на targetKcal и waterLiters.'
    ].join('\n');





        const userPrompt = isVipTier
        ? `Составь индивидуальный курс на 60 дней по системе Джо Вейдера строго по JSON-схеме. Тренировочная неделя должна содержать 5 тренировочных дней и 2 дня отдыха. В поле periodization60Days распиши ровно 8 последовательных периодов (дни 1–7, 8–14, 15–21, 22–28, 29–35, 36–42, 43–49 и 50–60). Профиль клиента:\n\n${userContext}`
        : `Составь индивидуальный стартовый план по системе Джо Вейдера строго по JSON-схеме: недельный тренировочный график — 5 тренировочных дней и 2 дня отдыха. В поле periodization60Days распиши ровно 3 элемента стартового этапа (День 1, День 2, День 3); это не ограничивает количество тренировочных дней в недельном графике. Профиль клиента:\n\n${userContext}`;
    // Длинные структурированные ответы часто превышают прежний лимит 4 800 токенов.
    // Две попытки разрешены только для синтаксически повреждённого JSON;
    // ошибки транспорта и содержательной валидации не запускают повторную генерацию.
    const maxTokensForTier = 7000;
    const MAX_JSON_ATTEMPTS = 2;

    async function runStage(sys, validatorFn) {
        let retryInstruction = '';
        for (let attempt = 1; attempt <= MAX_JSON_ATTEMPTS; attempt += 1) {
            const raw = await askJsonAI(sys, userPrompt + retryInstruction, maxTokensForTier);
            if (typeof raw !== 'string' || !raw.trim()) {
                throw new Error('Модель вернула пустой ответ.');
            }
            const cleaned = raw.trim()
                .replace(/^\uFEFF/, '')
                .replace(/^\x60{3}(?:json)?\s*/i, '')
                .replace(/\s*\x60{3}$/, '');
            const firstBrace = cleaned.indexOf('{');
            const lastBrace = cleaned.lastIndexOf('}');
            let parsed;
            try {
                if (firstBrace < 0 || lastBrace <= firstBrace) {
                    throw new SyntaxError('Ответ модели не содержит JSON-объект.');
                }
                parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
            } catch (error) {
                if (attempt === MAX_JSON_ATTEMPTS) {
                    throw new Error(`Не удалось разобрать JSON модели после ${MAX_JSON_ATTEMPTS} попыток: ${error.message}`);
                }
                retryInstruction = '\n\nПРЕДЫДУЩИЙ ОТВЕТ НЕ УДАЛОСЬ РАЗОБРАТЬ КАК JSON: ' +
                    String(error.message || 'синтаксическая ошибка').slice(0, 300) +
                    '. Сгенерируй ответ заново целиком. Верни один полный, строго валидный JSON-объект; ' +
                    'не обрезай массивы, не добавляй Markdown и пояснения.';
                continue;
            }

            parsed._tier = isVipTier ? 'vip' : 'trial';
            if (validatorFn === validateTrainerJson && Array.isArray(parsed.workoutDays) && parsed.workoutDays.length > 5) {
                parsed.workoutDays = parsed.workoutDays.slice(0, 5);
            }
            if (validatorFn === validateDietAndEnergyJson && !isVipTier && Array.isArray(parsed.mealPlan) && parsed.mealPlan.length > 3) {
                parsed.mealPlan = parsed.mealPlan.slice(0, 3);
            }
            const err = validatorFn(parsed, safety, calculations);
            if (err) {
                const isCalorieTargetMismatch = validatorFn === validateDietAndEnergyJson &&
                    /расходятся с серверным расчётом targetKcal/.test(err);
                const isUnsafeTrainerExercise = validatorFn === validateTrainerJson &&
                    /потенциально рискованное упражнение/.test(err);
                if ((isCalorieTargetMismatch || isUnsafeTrainerExercise) && attempt < MAX_JSON_ATTEMPTS) {
                    retryInstruction = isCalorieTargetMismatch
                        ? `\n\nПРЕДЫДУЩИЙ JSON НЕ ПРОШЁЛ СЕРВЕРНУЮ ПРОВЕРКУ: ${err}. Исправь только содержимое JSON и верни полный объект заново. Серверная целевая калорийность — РОВНО ${calculations.targetKcal} ккал в сутки. В поле diet.dailyCaloriesAndMacros укажи это значение; не указывай там другие числа с единицей «ккал» или «kcal». Не меняй целевую норму самостоятельно и не ослабляй ограничения безопасности.`
                        : `\n\nПРЕДЫДУЩИЙ ПЛАН НЕ ПРОШЁЛ ПРОВЕРКУ БЕЗОПАСНОСТИ: ${err}. Замени указанное упражнение и любые аналогичные движения на низкоударные альтернативы, строго соблюдая медицинские флаги в системной инструкции. Верни полный исправленный JSON; не ослабляй ограничения безопасности.`;
                    continue;
                }
                throw new Error(`Ошибка валидации программы: ${err}`);
            }
            return parsed;
        }
        throw new Error('Не удалось сформировать проверенную программу за ограниченное число попыток.');
    }

    // Validate the training plan before spending tokens on nutrition/sleep generation.
    // A rejected training response must not trigger the second, independent AI request.
    const trainerJson = await runStage(trainerSys, validateTrainerJson);
    const dietEnergyJson = await runStage(dietEnergySys, validateDietAndEnergyJson);

    return {
        tier: isVipTier ? 'vip' : 'trial',
        plans: formatValidatedProgram(trainerJson, dietEnergyJson, disclaimer, userData, calculations, isVipTier ? 'vip' : 'trial'),
        calculations,
        safety
    };


}


function detectUserRegion(userData) {
    const lang = String(userData?.lang || 'ru').toLowerCase();
    const info = String(userData?.additionalInfo || '').toLowerCase();
    let regionName = 'Россия и страны СНГ';
    let localFoods = 'гречка, овсянка, перловка, рис, картофель, курица, индейка, говядина, минтай, горбуша, треска, скумбрия, яйца, творог, кефир, сметана 10–15%, белокочанная и пекинская капуста, кабачок, морковь, свёкла, огурцы, томаты, яблоки, сезонные ягоды';

    if (lang === 'kk' || /(казахстан|алматы|астана|шымкент)/i.test(info)) {
        regionName = 'Казахстан и Центральная Азия';
        localFoods = 'говядина, конина постная, курица, индейка, судак, сазан, гречка, рис, перловка, овсянка, творог, айран, кефир, кабачок, тыква, морковь, капуста, огурцы, томаты, яблоки';
    } else if (lang === 'uz' || /(узбекистан|ташкент|самарканд)/i.test(info)) {
        regionName = 'Узбекистан и Центральная Азия';
        localFoods = 'говядина, курица, индейка, речная рыба, маш, нут, рис, гречка, овсянка, катык, творог, тыква, баклажан, кабачок, морковь, редька, томаты, огурцы, зелень, яблоки, гранат';
    } else if (lang === 'tr' || /(турци|стамбул|анталия|turkey)/i.test(info)) {
        regionName = 'Турция и Средиземноморье';
        localFoods = 'курица, индейка, говядина, дорада, сибас, скумбрия, чечевица, нут, булгур, рис, йогурт натуральный, творожный сыр (лор), кабачок, баклажан, перец, томаты, огурцы, шпинат, оливки, яблоки, цитрусовые';
    } else if (['de', 'fr', 'it', 'es', 'pt'].includes(lang) || /(герман|франц|итал|испан|европ|europe)/i.test(info)) {
        regionName = 'Европа';
        localFoods = 'курица, индейка, говядина, треска, хек, скумбрия, овсянка, бурый рис, цельнозерновая паста, чечевица, натуральный йогурт, творог/кварк, кабачок, морковь, капуста, томаты, огурцы, шпинат, яблоки, груши';
    } else if (lang === 'en') {
        regionName = 'Международный / англоязычный регион';
        localFoods = 'chicken breast, turkey, lean beef, cod, salmon/mackerel, oats, brown rice, buckwheat, whole-wheat pasta, eggs, Greek yogurt, cottage cheese, zucchini, cabbage, carrots, cucumbers, tomatoes, green beans, apples, berries';
    }

    return `РЕГИОНАЛЬНАЯ АДАПТАЦИЯ ПРОДУКТОВ (${regionName}): подбирай привычные, недорогие и легко доступные в обычных магазинах этого региона продукты (${localFoods}). Для каждого продукта в корзине указывай равноценную замену 1:1 по весу из того же региона.`;
}

function validateWeeklyDietOnlyJson(de, safety) {
    if (!de || !Array.isArray(de.mealPlan) || de.mealPlan.length !== 7) {
        return 'Меню недели должно содержать ровно 7 дней (Понедельник — Воскресенье).';
    }
    const seenDays = new Set();
    for (const day of de.mealPlan) {
        if (!day || typeof day.day !== 'string' || !day.day.trim()) return 'У одного из дней меню отсутствует название.';
        const dayKey = day.day.trim().toLowerCase();
        if (seenDays.has(dayKey)) return `День меню "${day.day}" повторяется.`;
        seenDays.add(dayKey);
        const str = JSON.stringify(day).toLowerCase();
        if (/(свинин|бекон|сало|свиной|pork|bacon)/i.test(str)) return 'В меню обнаружены продукты из свинины.';
        if (['breakfast', 'lunch', 'dinner'].some((key) => !/\d+\s*(?:г|мл|шт|g|ml|pcs)\b/i.test(day[key]))) {
            return `В дне "${day.day}" не указан точный вес продуктов в граммах/мл/шт. для каждого блюда.`;
        }

    }
    const russianWeek = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
    const englishWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    if (![russianWeek, englishWeek].some((week) => week.every((day) => seenDays.has(day)))) {
        return 'Меню должно содержать каждый день недели ровно один раз.';
    }
    if (!Array.isArray(de.shoppingList) || de.shoppingList.length < 6 ||
        de.shoppingList.some((item) => !item || typeof item.product !== 'string' || !item.product.trim() || typeof item.amount !== 'string' || !item.amount.trim())) {
        return 'Продуктовая корзина недели пуста или содержит неполные позиции.';
    }
    if (/(свинин|бекон|сало|свиной|pork|bacon)/i.test(JSON.stringify(de.shoppingList))) {
        return 'В продуктовой корзине обнаружены продукты из свинины.';
    }
    if (/\b\d{1,2}[:.]\d{2}\b/.test(JSON.stringify(de.mealPlan))) {
        return 'В меню недели запрещены конкретные часы (например, 8:00 или 19:00).';
    }
    return null;
}

async function generateWeeklyDietPlan({ askJsonAI, userData, userContext, langInstruction, weekNumber, previousDishes = [] }) {
    const evalRes = evaluateHealthAndTargets(userData);
    if (!evalRes.ok) throw new Error(evalRes.error);

    const { safety, calculations } = evalRes;
    const weekNum = Math.min(9, Math.max(1, parseInt(weekNumber, 10) || 2));
    const regionHint = detectUserRegion(userData);
    const systemDataSummary = JSON.stringify({ safety, calculations });

    const cleanPrev = Array.isArray(previousDishes)
        ? previousDishes.map((d) => String(d || '').trim()).filter(Boolean).slice(-60)
        : [];

    const sys = [
        'Ты — главный методист по спортивному питанию, работающий строго по фундаментальной системе Джо Вейдера. Обращайся к клиенту по имени и на «вы». Строй рацион исключительно по принципам системы Вейдера (сбалансированное питание натуральными продуктами, дробность приёмов пищи для разгона обмена веществ и стабильного сахара, адаптация под пол, возраст и тренировочные цели). Канцеляризм «ОДА» не используй (пиши «спина и суставы»).',
        langInstruction,
        `Данные клиента и медицинские флаги: ${systemDataSummary}`,
        regionHint,
        `ЗАДАЧА: Составь НОВОЕ меню на Неделю ${weekNum} из 9 (дни ${(weekNum - 1) * 7 + 1}–${weekNum * 7} программы) и продуктовую корзину на 7 дней.`,
        cleanPrev.length > 0
            ? `ЗАПРЕТ ПОВТОРОВ С ПРОШЛЫМИ НЕДЕЛЯМИ: пользователь уже ел эти блюда раньше — не повторяй их:\n- ${cleanPrev.join('\n- ')}`
            : 'Обеспечь максимальное кулинарное разнообразие на все 7 дней.',
        'Технические требования сайта: верни СТРОГО валидный JSON без markdown. 1) Калорийность: подбирай вес порций так, чтобы сумма за каждый день реально закрывала targetKcal из расчётов (никаких голодных рационов на 700 ккал; при blockAutoDeficit=true дефицит запрещён). 2) Разнообразие внутри недели: все 7 дней (Понедельник — Воскресенье) должны отличаться друг от друга, запрещено дублировать дни и ставить творог на ужин чаще 1–2 раз в неделю — строй ужины по системе Вейдера на лёгком белке (рыба, птица, паровой омлет) и овощах. 3) Ограничения: исключи свинину, бекон, сало, колбасы и деликатесы (киноа, кейл, спаржа); при gentleGi исключи острое и жареное. 4) Оформление: в note каждого пункта shoppingList укажи равноценную замену 1:1 по весу; конкретные часы (7:00, 19:00) запрещены; в каждом блюде пиши точный вес «продукт — X г/мл/шт.» (сырой/готовый).',
        'Схема JSON: { "weekSummary": "фокус недели по системе Вейдера в 2–3 предложениях", "shoppingList": [ { "product": "string", "amount": "string", "note": "string" } ], "mealPlan": [ { "day": "Понедельник ... Воскресенье", "breakfast": "string", "lunch": "string", "dinner": "string", "snack": "string" } ] }'
    ].join('\n');


    const usr = `Составь меню на Неделю ${weekNum} из 9 (7 дней без повторов прошлых блюд) для профиля:\n\n${userContext}`;

    // Строго ОДНА попытка — без повторных вызовов ИИ.
    const raw = await askJsonAI(sys, usr, 4500);
    const cleaned = String(raw || '').trim()
        .replace(/^\uFEFF/, '')
        .replace(/^\x60{3}(?:json)?\s*/i, '')
        .replace(/\s*\x60{3}$/, '');
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace < 0 || lastBrace <= firstBrace) throw new Error('Ответ модели не содержит JSON-объект.');
    const parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    const err = validateWeeklyDietOnlyJson(parsed, safety);
    if (err) throw new Error(`Ошибка генерации меню недели ${weekNum}: ${err}`);

    const lines = [
        `📅 **Меню на Неделю ${weekNum} из 9** (Дни ${(weekNum - 1) * 7 + 1}–${weekNum * 7})`,
        parsed.weekSummary ? `${parsed.weekSummary}` : '',
        `3) 🛒 Продуктовая корзина на Неделю ${weekNum} (с заменами 1:1):`
    ].filter(Boolean);
    parsed.shoppingList.forEach((item) => {
        lines.push(`• ${item.product} — ${item.amount}${item.note ? ` (${item.note})` : ''}`);
    });
    lines.push(`\n4) 🍽️ Меню на 7 дней (Неделя ${weekNum}):`);
    parsed.mealPlan.forEach((m) => {
        lines.push(
            `\n📅 ${m.day}:\n` +
            `• Завтрак: ${m.breakfast}\n` +
            `• Обед: ${m.lunch}\n` +
            `• Ужин: ${m.dinner}\n` +
            `• Перекус: ${m.snack || 'По голоду'}`
        );
    });
    return {
        weekNumber: weekNum,
        dietText: lines.join('\n\n'),
        mealPlan: parsed.mealPlan,
        shoppingList: parsed.shoppingList
    };
}

function validateTrainerStageJson(tr, safety) {
    if (!tr || !Array.isArray(tr.workoutDays) || tr.workoutDays.length !== 3) {
        return 'Этап должен содержать ровно 3 тренировочных дня (День 1, День 2, День 3).';
    }
    if (typeof tr.stageFocus !== 'string' || tr.stageFocus.trim().length < 15) {
        return 'Отсутствует описание задачи этапа (stageFocus).';
    }
    for (const day of tr.workoutDays) {
        if (!day || typeof day.dayTitle !== 'string' || !Array.isArray(day.exercises) || day.exercises.length < 3 || day.exercises.length > 8) {
            return `Некорректное количество упражнений в дне "${day?.dayTitle || ''}" (нужно от 3 до 8).`;
        }
        for (const ex of day.exercises) {
            if (!ex || ['name', 'setsAndReps', 'rest', 'equipment', 'targetMuscle'].some((k) => typeof ex[k] !== 'string' || !ex[k].trim())) {
                return 'В упражнении отсутствуют обязательные параметры нагрузки или инвентаря.';
            }
            const name = String(ex.name || '').toLowerCase();
            if (/тяга\s+полотенц|полотенц\w*\s+к\s+груди/i.test(name)) return 'Обнаружено запрещённое упражнение с полотенцем.';
            if ((safety.varicose || safety.spineOrJoints || safety.obesity) &&
                /(прыжк|берпи|джампинг|плиометр|становая|приседания?\s+со\s+штангой|jump|burpee|deadlift)/i.test(name)) {
                return `Обнаружено травмоопасное упражнение (${ex.name}) при указанных ограничениях.`;
            }
            if (typeof ex.technique !== 'string' || ex.technique.trim().length < 40) {
                return `Не расписана подробная техника для упражнения: ${ex.name}`;
            }
        }
    }
    return null;
}

async function generateTrainingStagePlan({ askJsonAI, userData, userContext, langInstruction, stageNumber, previousExercises = [] }) {
    const evalRes = evaluateHealthAndTargets(userData);
    if (!evalRes.ok) throw new Error(evalRes.error);

    const { safety, calculations } = evalRes;
    const stageNum = stageNumber === 3 ? 3 : 2;
    const weeksLabel = stageNum === 2 ? 'Недели 4–6 (Дни 22–42)' : 'Недели 7–9 (Дни 43–60)';
    const stageGoal = stageNum === 2
        ? 'Смена углов проработки мышц, прорыв адаптации и плавное повышение объёма/интенсивности'
        : 'Пик формы, детализация мышечного тонуса, выносливость и закрепление результата к 60-му дню';

    const cleanPrev = Array.isArray(previousExercises)
        ? previousExercises.map((e) => String(e || '').trim()).filter(Boolean).slice(-45)
        : [];

    const sys = [
        'Ты — главный методист и спортивный физиолог, работающий строго по фундаментальной системе физического развития Джо Вейдера. Не говори «Я Джо Вейдер» от первого лица — выступай как эксперт-методист его системы, обращаясь к клиенту по имени и на «вы». Строй тренировочный комплекс исключительно по принципам системы Вейдера (прогрессивная перегрузка, смена углов проработки, принцип приоритета, контроль негативной фазы, нейромышечная связь, адаптация под пол, возраст, стаж и спортивные цели клиента), строго под доступный инвентарь (accessTrack). Канцеляризм «ОДА» не используй (пиши «спина и суставы»).',
        langInstruction,
        `Данные клиента и медицинские флаги: ${JSON.stringify({ safety, calculations })}`,
        `ЗАДАЧА: Составь НОВЫЙ 3-дневный тренировочный цикл на Этап ${stageNum} из 3 (${weeksLabel}). Задача этапа по периодизации Вейдера: ${stageGoal}.`,
        cleanPrev.length > 0
            ? `ПРИНЦИП СМЕНЫ УГЛОВ И ОБНОВЛЕНИЯ НАГРУЗКИ: клиент уже выполнял эти упражнения на прошлом этапе — подбери новые движения и углы воздействия из арсенала системы Вейдера под тот же инвентарь (${calculations.accessTrack}):\n- ${cleanPrev.join('\n- ')}`
            : 'Подбери технически выверенный 3-дневный цикл из арсенала системы Вейдера строго под доступный инвентарь.',
        'Технические требования сайта для проверки: верни СТРОГО валидный JSON без markdown. В массиве workoutDays должно быть ровно 3 дня (по 3–6 упражнений в каждом); при флагах varicose, spineOrJoints или obesity исключи прыжки, выпады с глубоким сгибанием колена, становую тягу с пола и приседания со штангой на плечах; при mildPressure исключи задержку дыхания и натуживание; имитации с полотенцем запрещены.',
        'Схема JSON: { "stageFocus": "физиологическое обоснование нового этапа по системе Вейдера в 3–4 предложениях", "warmup": "разминка 8–10 минут под этот этап", "workoutDays": [ { "dayTitle": "День 1", "exercises": [ { "name": "string", "setsAndReps": "string", "rest": "string", "equipment": "string", "targetMuscle": "string", "technique": "подробная техника от 70 символов: исходное положение, траектория, темп, дыхание" } ] }, { "dayTitle": "День 2", "exercises": [] }, { "dayTitle": "День 3", "exercises": [] } ] }'
    ].join('\n');


    const usr = `Составь 3-дневный комплекс упражнений на Этап ${stageNum} (${weeksLabel}) для профиля:\n\n${userContext}`;

    // Строго ОДНА попытка — без повторных вызовов ИИ.
    const raw = await askJsonAI(sys, usr, 4800);
    const cleaned = String(raw || '').trim()
        .replace(/^\uFEFF/, '')
        .replace(/^\x60{3}(?:json)?\s*/i, '')
        .replace(/\s*\x60{3}$/, '');
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace < 0 || lastBrace <= firstBrace) throw new Error('Ответ модели не содержит JSON-объект.');
    const parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    const err = validateTrainerStageJson(parsed, safety);
    if (err) throw new Error(`Ошибка генерации тренировочного Этапа ${stageNum}: ${err}`);

    const lines = [
        `1) 🎯 Фокус Этапа ${stageNum} из 3 (${weeksLabel}):\n${parsed.stageFocus}`,
        `3) Разминка (8–10 мин):\n${parsed.warmup || 'Суставная разминка сверху вниз и плавный разогрев целевых мышц.'}`,
        `4) Каркас тренировочного цикла (Этап ${stageNum} • ${weeksLabel}):`
    ];
    parsed.workoutDays.forEach((d, idx) => {
        lines.push(`\n🔹 ${d.dayTitle || `День ${idx + 1}`}:`);
        d.exercises.forEach((ex, i) => {
            lines.push(
                `${i + 1}. ${ex.name} — ${ex.setsAndReps} | Отдых: ${ex.rest} | Инвентарь: ${ex.equipment} | Группа: ${ex.targetMuscle}\n` +
                `   Техника и дыхание: ${ex.technique}`
            );
        });
    });
    return {
        stageNumber: stageNum,
        trainerText: lines.join('\n\n')
    };
}

function calculatePulseZone(restingHr, maxHeartRate) {
    const rest = Number(restingHr);
    const max = Number(maxHeartRate);
    // Karvonen requires measured resting and maximum heart rates; do not infer max HR from age.
    if (!Number.isFinite(rest) || rest < 40 || rest > 100 ||
        !Number.isFinite(max) || max < 80 || max > 230 || max <= rest + 20) return null;
    const low = Math.round((max - rest) * 0.60 + rest);
    const high = Math.round((max - rest) * 0.70 + rest);
    return `${low}–${high} уд/мин (зона умеренной интенсивности 60–70%, по Карвонену)`;
}

module.exports = { generateValidatedProgram, generateWeeklyDietPlan, generateTrainingStagePlan, evaluateHealthAndTargets, calculatePulseZone };