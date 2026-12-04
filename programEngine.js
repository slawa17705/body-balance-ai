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

    const info = String(userData?.additionalInfo || '').toLowerCase();
    const isAffirmative = (value) => value === true || value === 1 || value === '1' ||
        (typeof value === 'string' && ['true', 'yes', 'да', 'есть'].includes(value.trim().toLowerCase()));

    const safety = {
        pregnancyOrNursing: isAffirmative(userData?.pregnancy) || /(беремен|гв\b|грудн\w*\s+вскармл|кормлю\s+грудь|pregnan|breastfeed|nurs(?:ing)?)/i.test(info),
        diabetes: /(диабет|сахар\s+в\s+крови|инсулин|гликеми|diabet|insulin)/i.test(info),
        kidneyOrLiver: /(почк|почечн|печен|гепатит|цирроз|пиелонефрит|kidney|renal|liver|hepatitis|cirrhosis)/i.test(info),
        heartOrPressure: /(сердц|инфаркт|стенокард|аритм|гипертон|давлен|обморок|heart disease|heart condition|arrhythmia|hypertension|blood pressure)/i.test(info),
        giDisease: /(гастрит|язв|панкреатит|срк|жкт|желуд|кишечник|колит|gastritis|ulcer|pancreatitis|ibs|crohn|colitis)/i.test(info),
        eatingDisorder: isAffirmative(userData?.eatingDisorder) || /(рпп|анорекси|булими|компульсивн|eating disorder|anorexia|bulimia)/i.test(info),
        varicose: /(варикоз|тромбофлебит|вены\s+на\s+ногах|varicose|thrombophlebitis)/i.test(info),
        spineOrJoints: isAffirmative(userData?.has_back_pain) || /(грыж|протруз|радикулит|спин|позвоноч|сустав|колен|остеохондроз|травм|hernia|back pain|spine|joint|knee injury)/i.test(info),
        underweight: (w / Math.pow(h / 100, 2)) < 18.5,
        obesity: (w / Math.pow(h / 100, 2)) >= 30
    };

    const clinicalFlags = ['pregnancyOrNursing', 'diabetes', 'kidneyOrLiver', 'heartOrPressure', 'giDisease', 'eatingDisorder'];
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
    if (!tr || !Array.isArray(tr.workoutDays) || tr.workoutDays.length !== 3) {
        return 'В разделе тренировок должно быть ровно 3 тренировочных дня.';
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
            if (/тяга\s+полотенц|имитаци/i.test(name)) return 'Обнаружено запрещённое имитационное упражнение с полотенцем.';
            if ((safety.varicose || safety.spineOrJoints || safety.obesity) &&
                /(прыжк|берпи|джампинг|плиометр|становая|приседания?\s+со\s+штангой|прыжков|jump|burpee|deadlift)/i.test(name)) {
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
    if (!isTrial) {
        const periodNames = new Set(tr.periodization60Days.map((period) => period.period.trim().toLowerCase()));
        if (periodNames.size !== 8) return 'Периоды 60-дневного цикла не должны повторяться.';
        const expectedRanges = [[1, 7], [8, 14], [15, 21], [22, 28], [29, 35], [36, 42], [43, 49], [50, 60]];
        const actualRanges = tr.periodization60Days.map((period) => {
            const match = period.period.match(/(?:дни?\s*)?(\d{1,2})\s*[-–—]\s*(\d{1,2})/i);
            return match ? [Number(match[1]), Number(match[2])] : null;
        });
        if (actualRanges.some((range, index) => !range ||
            range[0] !== expectedRanges[index][0] || range[1] !== expectedRanges[index][1])) {
            return 'Периодизация должна последовательно и без пропусков охватывать дни 1–60: 1–7, 8–14, 15–21, 22–28, 29–35, 36–42, 43–49 и 50–60.';
        }
    }
    return null;
}


function validateDietAndEnergyJson(de, safety, calculations) {
    if (!de || !Array.isArray(de.mealPlan) || de.mealPlan.length !== 7) {
        return 'Меню должно содержать все 7 дней недели (Понедельник — Воскресенье).';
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
    const russianWeek = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
    const englishWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    if (![russianWeek, englishWeek].some((week) => week.every((day) => seenDays.has(day)))) {
        return 'Меню должно содержать каждый день недели ровно один раз.';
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


    if (['nutritionAssessment', 'dailyCaloriesAndMacros', 'hydrationProtocol', 'cookingGuidelines', 'week5Protocol', 'linkToTraining'].some((key) => typeof de.diet?.[key] !== 'string' || de.diet[key].trim().length < 15)) {
        return 'Неполный раздел питания: отсутствует оценка, суточные ориентиры, приготовление, протокол 5-й недели или связка с тренировками.';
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

// ==================== МОДУЛЬ 4: ПАРАЛЛЕЛЬНАЯ ГЕНЕРАЦИЯ С АВТОПОВТОРОМ ====================
async function generateValidatedProgram({ askJsonAI, userData, userContext, langInstruction, disclaimer, tier = 'trial' }) {
    const evalRes = evaluateHealthAndTargets(userData);
    if (!evalRes.ok) throw new Error(evalRes.error);

    const isVipTier = tier === 'vip';
    const { safety, calculations } = evalRes;
    const systemDataSummary = JSON.stringify({ safety, calculations, tier: isVipTier ? 'vip' : 'trial' });


    const trainerSys = [
        'Ты — персональный тренер системы «Баланс тела», работающий строго на базе классической методологии силовой подготовки (принципы приоритета, прогрессивной перегрузки, контроля негативной фазы 2–3 сек, нейромышечной связи и периодизации) и доказательной спортивной медицины. Не упоминай фамилии авторов методик в тексте для пользователя, не ставь диагнозы и не используй аббревиатуру «ОДА» (пиши «спина и суставы»). Верни СТРОГО валидный JSON-объект без markdown-обёртки.',
        langInstruction,
        `Проверенные расчёты и медицинские флаги: ${systemDataSummary}`,
        'СПОРТИВНАЯ СПЕЦИАЛИЗАЦИЯ ПО ДИСЦИПЛИНАМ (если пользователь указал в анкете вид спорта — бокс, самбо, борьба, футбол, хоккей, теннис, бег, плавание, лыжи и др.): обязательно применяй принцип приоритета целевых групп мышц и специальной физической подготовки именно этой дисциплины (для бокса и ударных — плечевой пояс, ротаторы, широчайшие, взрывной кор и ноги; для самбо и борьбы — шея, предплечья и хват, спина, тазовый пояс; для футбола и игровых — стабилизаторы колена и голеностопа, задняя цепь, стартовая мощность; для бега и плавания — выносливость кора, плечевой пояс или стопа и ягодицы), органично встраивая их в 3-дневный цикл с учётом пола, уровня подготовки и ограничений здоровья.',

        'СТРОГО 3 БАЗОВЫЕ ТРЕНИРОВКИ В НЕДЕЛЮ (День 1, День 2, День 3 — без генерации лишних дней, это ускоряет ответ) + ПЕРСОНАЛИЗАЦИЯ ПОД ВОЗРАСТ, ПОЛ И СТАЖ: категорически запрещено выдавать всем одинаковый шаблон! Подбирай упражнения строго под профиль: 1) Если возраст < 45 лет, ИМТ < 30 и нет болей в суставах/спине — ЗАПРЕЩЕНЫ «подъём со стула» и «отжимания от стены»! Давай полноценные базовые движения под уровень подготовки (для новичков до 45 лет: классические приседания, выпады, отжимания от пола или с колен, обратные отжимания, планка на прямых руках, скручивания, тяга рюкзака/гантелей в наклоне; для среднего и опытного уровня: болгарские выпады, отжимания с узкой/широкой постановкой, жимы/тяги в зале или с отягощением, 4 подхода по 8–12 повторений). 2) Щадящие варианты («подъём со стула», «отжимания от стены», «планка с колен») используй ТОЛЬКО при возрасте 45+, ожирении (ИМТ >= 30) или жалобах на спину и колени. 3) Каждый из 3 дней содержит dayTitle и 4–5 упражнений с полями name, setsAndReps, rest, equipment, targetMuscle, technique (чётко 2–3 предложения, не менее 40 символов). В linkToDietAndSleep используй строго targetKcal и waterLiters из расчётов, не выдумывая другие цифры воды.',
        'Правила безопасности и разделения по полу: Обязательно учитывай уровень подготовки и инвентарь. 1) Для ЖЕНЩИН — современная женская фитнес-программа на 3–4 дня в динамичном темпе (отдых 30–45 сек): сочетание аэробных элементов (степ-тач, приставные шаги, захлёст голени, подъём колена — строго без прыжков при ограничениях) с прицельной проработкой ягодиц в разных углах, внутренней и внешней поверхности бедра (плие, отведения, ягодичный мостик), глубоких мышц живота (планка, «мёртвый жук»), лёгкого тонуса спины и обязательным блоком стретчинга. Тяжёлые веса включать ТОЛЬКО если женщина выбрала цель «Набор мышечной массы» или прямо попросила силовую нагрузку. Запрещено давать женщинам мужской бодибилдерский сплит без её запроса. 2) Для МУЖЧИН — мужской сплит на 3–6 дней строго по правилам выше. Дорожка строго по accessTrack; ПОЛНОСТЬЮ ЗАПРЕЩЕНЫ тяги полотенцем и имитационные упражнения. В weeklySchedule запрещены жёсткие часы — заниматься в удобное время с паузой 1,5–2 часа после еды. При varicose, spineOrJoints или obesity исключить прыжки, становую с пола и приседания со штангой на плечах.',


        'ОБЯЗАТЕЛЬНЫЙ ГРАФИК И БИОМЕХАНИКА БЕЗОПАСНОСТИ: 1) В weeklySchedule чётко укажи, что базовые тренировки проводятся ЧЕРЕЗ ДЕНЬ с обязательным днём отдыха между занятиями (например, Понедельник — Среда — Пятница или Вторник — Четверг — Суббота), а при хорошем самочувствии и желании можно добавить 4-ю лёгкую или кардио-тренировку (без жёстких часов, с паузой 1,5–2 часа после еды). 2) Если у пользователя боли в коленях или лишний вес — ЗАПРЕЩЕНЫ приседания у стены до параллели бедра 90°: разрешён только неглубокий полуприсед с опорой спины о стену (угол в коленях 120–130°) или подъём со стула. 3) Если у пользователя грыжи, радикулит или боли в спине — ЗАПРЕЩЕНЫ подъёмы прямых ног лёжа: упражнения на пресс лёжа на спине выполняются ТОЛЬКО с согнутыми в коленях ногами (подтягивание согнутых коленей к груди или «мёртвый жук») и с обязательной подкладкой под плечи и голову (свёрнутое полотенце или плоская подушка, приподнимающая верхнюю часть корпуса на 10–15°), чтобы поясница оставалась плотно прижатой к полу. 4) Не перегружай поясницу и пресс 3 дня подряд — равномерно включай упражнения для верха спины и плечевого пояса.',
        'JSON-схема: workoutDays должен содержать строго три элемента с dayTitle «День 1», «День 2», «День 3»; в каждом exercises — массив объектов с обязательными строковыми полями name, setsAndReps, rest, equipment, targetMuscle, technique (никаких альтернативных структур для кардио). Полная схема: { "profileAnalysis": "string", "strategyExplanation": "string", "weeklySchedule": "string", "warmup": "string", "workoutDays": [ { "dayTitle": "День 1", "exercises": [ { "name": "string", "setsAndReps": "string", "rest": "string", "equipment": "string", "targetMuscle": "string", "technique": "подробно: исходное положение, траектория, плавный темп, дыхание, частые ошибки" } ] }, { "dayTitle": "День 2", "exercises": [ { "name": "кардио или упражнение", "setsAndReps": "string", "rest": "string", "equipment": "string", "targetMuscle": "string", "technique": "подробная безопасная техника" } ] }, { "dayTitle": "День 3", "exercises": [ { "name": "string", "setsAndReps": "string", "rest": "string", "equipment": "string", "targetMuscle": "string", "technique": "подробная безопасная техника" } ] } ], "periodization60Days": [ { "period": "Дни 1–7", "focus": "string", "trainingLoad": "string" }, { "period": "Дни 8–14", "focus": "string", "trainingLoad": "string" }, { "period": "Дни 15–21", "focus": "string", "trainingLoad": "string" }, { "period": "Дни 22–28", "focus": "string", "trainingLoad": "string" }, { "period": "Дни 29–35", "focus": "string", "trainingLoad": "string" }, { "period": "Дни 36–42", "focus": "string", "trainingLoad": "string" }, { "period": "Дни 43–49", "focus": "string", "trainingLoad": "string" }, { "period": "Дни 50–60", "focus": "string", "trainingLoad": "string" } ], "cardioProtocol": "string", "progressTracking": "string", "linkToDietAndSleep": "string" }'
    ].join('\n');



    const regionHint = detectUserRegion(userData);
    const dietEnergySys = [
        'Ты — специалист по доказательному питанию и восстановлению системы «Баланс тела». Не упоминай фамилии авторов и не используй канцеляризм «опорно-двигательного аппарата» (пиши «спины и суставов»). Верни СТРОГО валидный JSON-объект без markdown-обёртки.',
        langInstruction,
        `Проверенные расчёты и медицинские флаги: ${systemDataSummary}`,
        regionHint,
        'Правила: Используй targetKcal из расчётов; если blockAutoDeficit=true — не назначай дефицит калорий. Если в профиле указано, что в прошлом уже были диеты (эффект йо-йо), сделай упор на высокую сытность каждого приёма пищи (белок + клетчатка + сложные углеводы) для защиты от срывов и адаптации обмена веществ. Исключи свинину, бекон, сало и деликатесы (киноа, кейл, спаржа). Разнообразь овощи: не ставь брокколи чаще 2 раз в неделю, чередуй доступные овощи (белокочанная/пекинская капуста, кабачок, морковь, свёкла, огурцы, томаты, стручковая фасоль), а в поле note каждой позиции shoppingList ОБЯЗАТЕЛЬНО указывай равноценную замену 1:1 по весу (например: «замена: белокочанная капуста или кабачок в том же весе»). Для яиц в меню всегда указывай термический способ приготовления (вкрутую, «в мешочек» или паровой омлет без жарки в масле; сырые яйца запрещены). В mealPlan и во всех полях energy КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНЫ конкретные часы (никаких 7:00, 13:00, 15:00, 19:00, 22:00) — только якоря дня (после подъёма, по голоду и правилу трети желудка, за 3 часа до сна). Меню на все 7 дней (Понедельник — Воскресенье) из вкусных домашних блюд, вес строго «продукт — X г/мл/шт.» с указанием сырой/готовый.',

        'JSON-схема: { "diet": { "nutritionAssessment": "string", "dailyCaloriesAndMacros": "string", "hydrationProtocol": "string", "cookingGuidelines": "string", "week5Protocol": "string", "linkToTraining": "string" }, "shoppingList": [ { "product": "string", "amount": "string", "note": "string" } ], "mealPlan": [ { "day": "Понедельник ... Воскресенье", "breakfast": "string", "lunch": "string", "dinner": "string", "snack": "string" } ], "energy": { "biorhythmAssessment": "string", "anchorRoutine": "string", "trainingAndCaffeine": "string", "eveningSleepProtocol": "string", "recoveryTechniques": "string", "linkToDietAndTraining": "string" } }'
    ].join('\n');



    const userPrompt = isVipTier
        ? `РЕЖИМ VIP (60 ДНЕЙ): Составь полный индивидуальный курс на 60 дней строго по JSON-схеме. Периодизация ОБЯЗАТЕЛЬНО должна содержать ровно 8 интервалов: дни 1–7, 8–14, 15–21, 22–28, 29–35, 36–42, 43–49 и 50–60. Профиль:\n\n${userContext}`
        : `РЕЖИМ ТЕСТ (СТРОГО 3 ДНЯ — ДЕНЬ 1, ДЕНЬ 2, ДЕНЬ 3): Составь компактный и быстрый стартовый план ровно на 3 дня теста (не на 60 дней!). В поле periodization60Days укажи ровно 3 элемента: [{"period":"День 1","focus":"...","trainingLoad":"..."},{"period":"День 2","focus":"...","trainingLoad":"..."},{"period":"День 3","focus":"...","trainingLoad":"..."}]. Пиши ёмко и чётко без воды. Профиль:\n\n${userContext}`;

    const maxTokensForTier = isVipTier ? 4200 : 2200;

    async function runStage(sys, validatorFn) {
        let lastErr = null;
        for (let attempt = 1; attempt <= 2; attempt++) {
            const promptWithFix = lastErr ? `${userPrompt}\n\nИСПРАВЬ ОШИБКУ ПРЕДЫДУЩЕЙ ПОПЫТКИ: ${lastErr}` : userPrompt;
            try {
                const raw = await askJsonAI(sys, promptWithFix, maxTokensForTier);
                if (typeof raw !== 'string' || !raw.trim()) throw new Error('Модель вернула пустой ответ.');
                const cleaned = raw.trim()
                    .replace(/^\uFEFF/, '')
                    .replace(/^\x60{3}(?:json)?\s*/i, '')
                    .replace(/\s*\x60{3}$/, '');
                const firstBrace = cleaned.indexOf('{');
                const lastBrace = cleaned.lastIndexOf('}');
                if (firstBrace < 0 || lastBrace <= firstBrace) throw new Error('Ответ модели не содержит JSON-объект.');
                const parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
                if (validatorFn === validateTrainerJson) {
                    parsed._tier = isVipTier ? 'vip' : 'trial';
                    if (Array.isArray(parsed.workoutDays) && parsed.workoutDays.length > 3) {
                        parsed.workoutDays = parsed.workoutDays.slice(0, 3);
                    }
                }
                lastErr = validatorFn(parsed, safety, calculations);
                if (!lastErr) return parsed;
            } catch (error) {
                lastErr = error.message || 'Не удалось разобрать JSON.';
            }
        }
        throw new Error(`Ошибка валидации программы: ${lastErr}`);
    }

    const [trainerJson, dietEnergyJson] = await Promise.all([
        runStage(trainerSys, validateTrainerJson),
        runStage(dietEnergySys, validateDietAndEnergyJson)
    ]);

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
        if (['breakfast', 'lunch', 'dinner', 'snack'].some((key) => typeof day[key] !== 'string' || !day[key].trim())) {
            return `В дне "${day.day}" не хватает приёмов пищи.`;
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
        'Ты — специалист по доказательному питанию системы «Баланс тела». Не упоминай фамилии авторов и не используй канцеляризм «опорно-двигательного аппарата». Верни СТРОГО валидный JSON-объект без markdown-обёртки.',
        langInstruction,
        `Проверенные расчёты и медицинские флаги: ${systemDataSummary}`,
        regionHint,
        `ЗАДАЧА: Составь НОВОЕ меню на Неделю ${weekNum} из 9 (дни ${(weekNum - 1) * 7 + 1}–${weekNum * 7} программы) и продуктовую корзину на 7 дней.`,
        cleanPrev.length > 0
            ? `СТРОГИЙ ЗАПРЕТ ПОВТОРОВ БЛЮД: пользователь уже ел эти блюда в прошлые недели — НЕ повторяй их, придумай новые сочетания круп, белка, способов приготовления и овощей:\n- ${cleanPrev.join('\n- ')}`
            : 'Обеспечь максимальное кулинарное разнообразие на все 7 дней без однотипных гарниров и овощей подряд.',
        'Правила: Используй targetKcal из расчётов; если blockAutoDeficit=true — не назначай дефицит калорий. Исключи свинину, бекон, сало и деликатесы (киноа, кейл, спаржа). Брокколи — не чаще 1–2 раз в неделю, чередуй разные региональные овощи. В поле note каждой позиции shoppingList ОБЯЗАТЕЛЬНО указывай равноценную замену 1:1 по весу. Для яиц всегда указывай термическую готовность (вкрутую, «в мешочек», паровой омлет). В mealPlan КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНЫ конкретные часы — только приёмы пищи без времени. Вес строго «продукт — X г/мл/шт.» с указанием сырой/готовый.',
        'JSON-схема: { "weekSummary": "краткий фокус недели в 1–2 предложениях", "shoppingList": [ { "product": "string", "amount": "string", "note": "string" } ], "mealPlan": [ { "day": "Понедельник ... Воскресенье", "breakfast": "string", "lunch": "string", "dinner": "string", "snack": "string" } ] }'
    ].join('\n');

    const usr = `Составь меню на Неделю ${weekNum} из 9 (7 дней без повторов прошлых блюд) для профиля:\n\n${userContext}`;

    let lastErr = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
        const promptWithFix = lastErr ? `${usr}\n\nИСПРАВЬ ОШИБКУ ПРЕДЫДУЩЕЙ ПОПЫТКИ: ${lastErr}` : usr;
        try {
            const raw = await askJsonAI(sys, promptWithFix, 4500);
            const cleaned = String(raw || '').trim()
                .replace(/^\uFEFF/, '')
                .replace(/^\x60{3}(?:json)?\s*/i, '')
                .replace(/\s*\x60{3}$/, '');
            const firstBrace = cleaned.indexOf('{');
            const lastBrace = cleaned.lastIndexOf('}');
            if (firstBrace < 0 || lastBrace <= firstBrace) throw new Error('Ответ модели не содержит JSON-объект.');
            const parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
            lastErr = validateWeeklyDietOnlyJson(parsed, safety);
            if (!lastErr) {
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
        } catch (err) {
            lastErr = err.message || 'Не удалось разобрать JSON недели.';
        }
    }
    throw new Error(`Ошибка генерации меню недели ${weekNum}: ${lastErr}`);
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
            if (/тяга\s+полотенц|имитаци/i.test(name)) return 'Обнаружено запрещённое упражнение с полотенцем.';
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

    const isFemale = userData?.gender === 'female';
    const genderMethodRule = isFemale
        ? 'МЕТОДИКА ДЛЯ ЖЕНЩИН (Женская система Вейдера + функциональные дополнения): прицельная проработка ягодичных мышц под новыми углами, внутренней и внешней поверхности бедра, линии талии и осанки в сочетании с глубоким кором, укреплением тазового дна, лёгкой аэробной динамикой (без прыжков при ограничениях) и обязательным финальным блоком стретчинга на гибкость в каждом тренировочном дне. Не назначай мужской бодибилдерский сплит («День груди/плеч»), если женщина прямо не указала «Набор мышечной массы».'
        : 'МЕТОДИКА ДЛЯ МУЖЧИН (Классическая система Джо Вейдера): сплит на 3 дня (День 1: Ноги + Спина + Кор; День 2: Грудь + Плечи + Трицепс; День 3: Спина + Задняя дельта + Бицепс + Кор) со сменой углов воздействия на мышцы, приоритетом отстающих групп и контролем негативной фазы 2–3 сек.';

    const sys = [
        'Ты — персональный тренер системы «Баланс тела». Не упоминай фамилии авторов в тексте для пользователя и не используй канцеляризм «ОДА» (пиши «спина и суставы»). Верни СТРОГО валидный JSON-объект без markdown-обёртки.',
        langInstruction,
        `Проверенные расчёты и медицинские флаги: ${JSON.stringify({ safety, calculations })}`,
        `ЗАДАЧА: Составь НОВЫЙ 3-дневный тренировочный комплекс на Этап ${stageNum} из 3 (${weeksLabel}). Фокус этапа: ${stageGoal}.`,
        genderMethodRule,
        'СПОРТИВНАЯ СПЕЦИАЛИЗАЦИЯ (если в анкете указан вид спорта — бокс, самбо, борьба, футбол, хоккей, теннис, бег, плавание и др.): обязательно учитывай специфику этого вида спорта и укрепляй целевые мышечные группы.',
        cleanPrev.length > 0
            ? `ОБНОВЛЕНИЕ УПРАЖНЕНИЙ: пользователь уже выполнял эти упражнения на прошлом этапе — замени их на другие эффективные варианты и углы под тот же инвентарь (${calculations.accessTrack}), чтобы мышцы получили новый стимул:\n- ${cleanPrev.join('\n- ')}`
            : 'Подбери разнообразные, технически чёткие упражнения строго под доступный инвентарь.',
        'БИОМЕХАНИКА БЕЗОПАСНОСТИ: 1) При болях в коленях или лишнем весе — полуприсед у стены только с углом 120–130° или подъём со стула (запрещён угол 90°). 2) При грыжах/болях в спине — пресс лёжа только с согнутыми в коленях ногами и подкладкой под плечи и голову на 10–15°. 3) Запрещены прыжки при варикозе/ожирении/спине и любые упражнения с полотенцем.',
        'ЕДИНОЕ ОФОРМЛЕНИЕ ВСЕХ УПРАЖНЕНИЙ: каждое упражнение для любого пола оформляется как объект с полями name, setsAndReps, rest, equipment, targetMuscle, technique (не менее 40 символов: исходное положение, траектория, темп, дыхание).',
        'JSON-схема: { "stageFocus": "краткое описание цели этапа и изменений в 2–3 предложениях", "warmup": "разминка 8–10 минут под этот этап", "workoutDays": [ { "dayTitle": "День 1", "exercises": [ { "name": "string", "setsAndReps": "string", "rest": "string", "equipment": "string", "targetMuscle": "string", "technique": "string" } ] }, { "dayTitle": "День 2", "exercises": [] }, { "dayTitle": "День 3", "exercises": [] } ] }'
    ].join('\n');

    const usr = `Составь 3-дневный комплекс упражнений на Этап ${stageNum} (${weeksLabel}) для профиля:\n\n${userContext}`;

    let lastErr = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
        const promptWithFix = lastErr ? `${usr}\n\nИСПРАВЬ ОШИБКУ ПРЕДЫДУЩЕЙ ПОПЫТКИ: ${lastErr}` : usr;
        try {
            const raw = await askJsonAI(sys, promptWithFix, 4800);
            const cleaned = String(raw || '').trim()
                .replace(/^\uFEFF/, '')
                .replace(/^\x60{3}(?:json)?\s*/i, '')
                .replace(/\s*\x60{3}$/, '');
            const firstBrace = cleaned.indexOf('{');
            const lastBrace = cleaned.lastIndexOf('}');
            if (firstBrace < 0 || lastBrace <= firstBrace) throw new Error('Ответ модели не содержит JSON-объект.');
            const parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
            lastErr = validateTrainerStageJson(parsed, safety);
            if (!lastErr) {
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
        } catch (err) {
            lastErr = err.message || 'Не удалось разобрать JSON тренировочного этапа.';
        }
    }
    throw new Error(`Ошибка генерации тренировочного Этапа ${stageNum}: ${lastErr}`);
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



