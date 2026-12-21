// ==================== ЧАСТЬ 1: РАСЧЁТ ПАРАМЕТРОВ ПРОФИЛЯ ====================
function evaluateHealthAndTargets(userData) {
    const w = Number(userData?.weight);
    const h = Number(userData?.height);
    const a = Number(userData?.age);

    if (!Number.isFinite(w) || !Number.isFinite(h) || !Number.isFinite(a) ||
        w < 25 || w > 350 || h < 100 || h > 250 || a > 110) {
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
    const bmi = Number((w / Math.pow(h / 100, 2)).toFixed(1));
    const safety = {
        underweight: bmi < 18.5,
        blockAutoDeficit: bmi < 18.5,
        obesity: bmi >= 30,
        requiresClinicalReview: []
    };
    const pregnancyFlag = userData?.pregnancy === true || userData?.pregnancy === 'true';
    if (pregnancyFlag) safety.requiresClinicalReview.push('pregnancy');
    const medicalPatterns = [
        [/диабет|diabetes/i, 'diabetes'],
        [/гипертони|высокое давление|hypertension/i, 'hypertension'],
        [/сердечн|инфаркт|аритми|heart disease/i, 'cardiovascular disease'],
        [/инсульт|stroke/i, 'stroke'],
        [/эпилепси|epilepsy/i, 'epilepsy'],
        [/онколог|cancer/i, 'cancer']
    ];
    for (const [pattern, condition] of medicalPatterns) {
        if (pattern.test(rawInfo)) safety.requiresClinicalReview.push(condition);
    }
    if (safety.requiresClinicalReview.length) {
        return {
            ok: false,
            error: 'Указанное состояние здоровья требует предварительной оценки медицинским специалистом перед автоматическим подбором нагрузки.',
            safety
        };
    }

    const activityMap = { low: 1.2, sedentary: 1.2, light: 1.375, medium: 1.375, high: 1.55, veryHigh: 1.725 };
    const activityMult = activityMap[userData?.activity] || 1.2;

    const bmr = Math.round(10 * w + 6.25 * h - 5 * a + (userData.gender === 'female' ? -161 : 5));
    const tdee = Math.round(bmr * activityMult);
    let adjustment = 0;
    if (bmi >= 18.5) {
        if (userData?.goal === 'weight-loss') {
            adjustment = userData?.dietHistory === 'yo-yo' ? -0.10 : -0.15;
        } else if (userData?.goal === 'muscle-gain') {
            adjustment = 0.10;
        }
    }

    const targetKcal = Math.round(tdee * (1 + adjustment));
    const baseWeightForWater = Math.max(45, Math.min(w, h - (userData.gender === 'female' ? 105 : 100)));
    const waterLiters = Number(Math.min(3.0, Math.max(1.5, baseWeightForWater * 0.032)).toFixed(1));

    let accessTrack = 'home_no_equipment';
    const accessType = String(userData?.access_type || '').toLowerCase();
    if (/(gym|зал|тренажер|тренажёр|фитнес)/i.test(accessType) ||
        /(тренажерн|тренажёрн|в зал|фитнес[- ]?клуб|штанга|тренажер)/i.test(rawInfo)) {
        accessTrack = 'gym';
    } else if (/(home_with_gear|гантел|резинк|эспандер|гир|турник|брусь|инвентар)/i.test(accessType) ||
        /(гантел|резинк|эспандер|гир|турник|брусь)/i.test(rawInfo)) {
        accessTrack = 'home_with_gear';
    }

    return {
        ok: true,
        safety,
        calculations: {
            bmr,
            tdee,
            targetKcal,
            bmi,
            waterLiters,
            activityMult,
            adjustmentPercent: Math.round(adjustment * 100),
            accessTrack
        }
    };
}
// ==================== ЧАСТЬ 2: ВАЛИДАЦИЯ JSON ОТ НЕЙРОСЕТИ ====================
async function generateValidatedProgram({ askJsonAI, userData, userContext, langInstruction, disclaimer, tier = 'trial' }) {
    const evalRes = evaluateHealthAndTargets(userData);
    if (!evalRes.ok) {
        throw new Error(evalRes.error);
    }

    const isVipTier = tier === 'vip';
    const tierCode = isVipTier ? 'vip' : 'trial';
    const { safety, calculations } = evalRes;
    const targetWorkoutCount = isVipTier ? 5 : 3;

    const workoutDaysSchema = isVipTier
        ? '[{"dayTitle":"Тренировочный день 1","exercises":[{"name":"string","setsAndReps":"string","rest":"string","equipment":"string","targetMuscle":"string","technique":"1–2 предложения: техника и дыхание"}]},{"dayTitle":"Тренировочный день 2","exercises":[]},{"dayTitle":"Тренировочный день 3","exercises":[]},{"dayTitle":"Тренировочный день 4","exercises":[]},{"dayTitle":"Тренировочный день 5","exercises":[]}]'
        : '[{"dayTitle":"Тренировочный день 1","exercises":[{"name":"string","setsAndReps":"string","rest":"string","equipment":"string","targetMuscle":"string","technique":"1–2 предложения: техника и дыхание"}]},{"dayTitle":"Тренировочный день 2","exercises":[]},{"dayTitle":"Тренировочный день 3","exercises":[]}]';

    const trainerSchemaHint = '{"profileAnalysis":"2 предложения",' +
        '"strategyExplanation":"2 предложения: принципы Джо Вейдера",' +
        '"weeklySchedule":"1–2 предложения",' +
        '"warmup":"1–2 предложения",' +
        '"workoutDays":' + workoutDaysSchema + ',' +
        '"periodization60Days":[{"period":"...","focus":"...","trainingLoad":"..."}],' +
        '"cardioProtocol":"1–2 предложения","progressTracking":"1–2 предложения","linkToDietAndSleep":"1–2 предложения"}';

    const allowed3DCatalog =
        'КАТАЛОГ 3D-УПРАЖНЕНИЙ (выбирай строго из списка): ' +
        'Ноги/ягодицы: Воздушные приседания, Приседания с руками вперёд, Приседания со штангой, Приседания со штангой над головой, Выпады на месте, Ягодичный мостик лёжа, Приседания пистолетик, Стульчик у стены, Подъём на носки, Запрыгивания на тумбу. ' +
        'Грудь/руки: Классические отжимания, Отжимания от стены, Отжимания с хлопком, Сгибания рук на бицепс, Жим штанги стоя (толчок), Рывок / жим вверх. ' +
        'Спина/кор: Планка на прямых руках, Выход в планку (гусеница), Медвежья проходка на четвереньках, Птица-собака на четвереньках, Классические скручивания на пресс, Скручивания велосипед, Русский твист (косые скручивания), Тяга сумо к подбородку, Махи гирей / румынский наклон. ' +
        'Кардио/ЛФК: Ходьба вперёд, Ходьба назад, Семенящий бег на месте, Бег с высоким подниманием колен, Бег по лестнице, Прыжки джампинг-джек, Прыжки разножка, Берпи, Бой с тенью (удары руками), Боковые удары (хук), Удары локтями, Потягивания и растяжка рук вверх.';

    const medicalSafetyRule =
        'МЕДИЦИНСКИЙ ФИЛЬТР БЕЗОПАСНОСТИ: ' +
        '1) При аневризме/проблемах с сосудами или давлением ЗАПРЕЩЕНЫ отягощения, планки, наклоны головой вниз («гусеница», махи гирей), берпи, прыжки и натуживание — только лёгкие движения с собственным весом (Ходьба вперёд, Семенящий бег на месте, Отжимания от стены, Ягодичный мостик лёжа, Воздушные приседания, Классические скручивания, Потягивания вверх, Бой с тенью). ' +
        '2) При ИМТ >= 30, варикозе или болях в коленях/спине ЗАПРЕЩЕНЫ прыжки, берпи, пистолетик, приседания со штангой, выпады и высокий бег; заменяй на Ягодичный мостик лёжа, Ходьбу вперёд, Семенящий бег на месте и Потягивания вверх. ' +
        '3) При наличии диагнозов добавь в конце strategyExplanation 1 предложение о согласовании нагрузки с врачом.';

    const trainerSys = [
        'Ты — тренер-методист по системе Джо Вейдера.',
        medicalSafetyRule,
        allowed3DCatalog,
        'targetMuscle заполняй кратко (до 80 символов): «Основные: [мышца, поверхность]; стабилизаторы: ...».',
        langInstruction,
        'Ориентиры: ИМТ ' + calculations.bmi + ', калорийность ' + calculations.targetKcal + ' ккал/сутки.',
        'Пиши максимально лаконично без воды (technique — 1 короткое предложение до 110 символов, по 3–4 упражнения в день). Верни СТРОГО валидный JSON без markdown. В workoutDays ровно ' + targetWorkoutCount + ' дней.',
        'Схема JSON: ' + trainerSchemaHint + '. ' +
        (isVipTier
            ? 'periodization60Days — ровно 8 периодов («Дни 1–7», «Дни 8–14», «Дни 15–21», «Дни 22–28», «Дни 29–35», «Дни 36–42», «Дни 43–49», «Дни 50–60»).'
            : 'periodization60Days — ровно 3 элемента («День 1», «День 2», «День 3»).')
    ].join('\n');

    const dietSchemaHint = '{"diet":{"nutritionAssessment":"2 предложения",' +
        '"dailyCaloriesAndMacros":"1–2 предложения: targetKcal ккал и режим по Вейдеру",' +
        '"hydrationProtocol":"1 предложение","cookingGuidelines":"1 предложение","week5Protocol":"1 предложение","linkToTraining":"1 предложение"},' +
        '"shoppingList":[{"product":"string","amount":"string","note":"string"}],' +
        '"mealPlan":[{"day":"string","breakfast":"string","lunch":"string","dinner":"string","snack":"string"}]}';

    const regionHint = detectUserRegion(userData);
    const dietEnergySys = [
        'Составь рацион питания по системе Джо Вейдера. Пиши кратко и по делу.',
        langInstruction,
        'ЦЕЛЕВАЯ КАЛОРИЙНОСТЬ: строго ' + calculations.targetKcal + ' ккал в сутки (формат «X ккал»).',
        regionHint,
        'Укажи вес продуктов в г/мл/шт. в mealPlan и суммарный список в shoppingList. Верни СТРОГО валидный JSON без markdown.',
        'Схема JSON: ' + dietSchemaHint + '. ' +
        (isVipTier
            ? 'В mealPlan ровно 7 дней: Понедельник, Вторник, Среда, Четверг, Пятница, Суббота, Воскресенье.'
            : 'В mealPlan ровно 3 дня: «День 1», «День 2», «День 3».')
    ].join('\n');

    const userPrompt = isVipTier
        ? ('Индивидуальный VIP-курс на 60 дней по системе Вейдера (JSON). Профиль:\n\n' + userContext)
        : ('Стартовый план на 3 дня теста по системе Вейдера (JSON). Профиль:\n\n' + userContext);

    const [trainerJson, dietEnergyJson] = await Promise.all([
        runJsonStage({
            askJsonAI,
            sysPrompt: trainerSys,
            baseUserPrompt: userPrompt,
            maxTokens: isVipTier ? 4200 : 2500,
            preProcessFn: (parsed) => {
                parsed._tier = tierCode;
                if (Array.isArray(parsed.workoutDays) && parsed.workoutDays.length > targetWorkoutCount) {
                    parsed.workoutDays = parsed.workoutDays.slice(0, targetWorkoutCount);
                }
            },
            validateFn: (parsed) => validateTrainerJson(parsed, safety)
        }),
        runJsonStage({
            askJsonAI,
            sysPrompt: dietEnergySys,
            baseUserPrompt: userPrompt,
            maxTokens: isVipTier ? 3000 : 1800,
            preProcessFn: (parsed) => {
                parsed._tier = tierCode;
                parsed._underweight = safety.underweight;
                if (!isVipTier && Array.isArray(parsed.mealPlan) && parsed.mealPlan.length > 3) {
                    parsed.mealPlan = parsed.mealPlan.slice(0, 3);
                }
            },
            validateFn: (parsed) => validateDietAndEnergyJson(parsed, calculations)
        })
    ]);

    return {
        tier: tierCode,
        plans: formatValidatedProgram(trainerJson, dietEnergyJson, disclaimer, userData, calculations, tierCode),
        calculations,
        safety
    };
}

    const reqFields = [
        'profileAnalysis', 'strategyExplanation', 'weeklySchedule',
        'warmup', 'cardioProtocol', 'progressTracking', 'linkToDietAndSleep'
    ];
    for (const field of reqFields) {
        if (typeof tr[field] !== 'string' || tr[field].trim().length < 15) {
            return 'В разделе тренировок отсутствует поле: ' + field + '.';
        }
    }
    for (const day of tr.workoutDays) {
        if (!day || typeof day.dayTitle !== 'string' || !Array.isArray(day.exercises) ||
            day.exercises.length < 1 || day.exercises.length > 8) {
            return 'Некорректная структура тренировочного дня "' + (day?.dayTitle || '') + '".';
        }

        for (const ex of day.exercises) {
            const exKeys = ['name', 'setsAndReps', 'rest', 'equipment', 'targetMuscle', 'technique'];
            if (!ex || exKeys.some((key) => typeof ex[key] !== 'string' || !ex[key].trim())) {
                return 'В упражнении отсутствуют обязательные параметры.';
            }
        }
    }
    /* ВРЕМЕННО ОТКЛЮЧЕНО ДЛЯ ЧИСТОГО ТЕСТА МЕТОДИКИ ДЖО ВЕЙДЕРА
    if (safety.obesity && tr.workoutDays.some((day) => day.exercises.some((ex) =>
        /выпад|lunge/i.test(ex.name) || /выпад/i.test(ex.technique)))) {
        return 'При ожирении любые выпады, даже без прыжка, требуют замены на более устойчивое упражнение с низкой ударной нагрузкой.';
    }
    */
    const isTrial = tr._tier !== 'vip';
    const expectedLen = isTrial ? 3 : 8;
    const periods = Array.isArray(tr.periodization60Days) ? tr.periodization60Days : [];
    const isValidPeriods = periods.length === expectedLen &&
        !periods.some((p) => !p || ['period', 'focus', 'trainingLoad'].some((k) => typeof p[k] !== 'string' || !p[k].trim()));
    if (!isValidPeriods) {
        return isTrial
            ? 'Тестовый план должен содержать ровно 3 стартовых дня (День 1, День 2, День 3).'
            : 'Периодизация VIP-программы должна содержать ровно 8 периодов на 60 дней.';
    }
    const normalizedPeriods = periods.map((p) => p.period.trim().toLowerCase().replace(/[–—]/g, '-').replace(/\s+/g, ' '));
    if (new Set(normalizedPeriods).size !== normalizedPeriods.length) {
        return 'Периоды 60-дневного цикла не должны повторяться.';
    }
    if (!isTrial) {
        const coverage = periods.map((p) => {
            const m = p.period.match(/(?:дни?|недел[яи])\s*(\d+)\s*[-–—]\s*(\d+)/i);
            return m ? [Number(m[1]), Number(m[2])] : null;
        });
        if (coverage.some((range) => !range) || coverage[0][0] !== 1 || coverage[coverage.length - 1][1] !== 60 ||
            coverage.some((range, i) => range[0] !== (i === 0 ? 1 : coverage[i - 1][1] + 1) || range[1] < range[0])) {
            return 'Периодизация должна непрерывно охватывать дни 1–60.';
        }
    }
    return null;
}

function validateDietAndEnergyJson(de, calculations) {
    const isTrial = de?._tier !== 'vip';
    const expectedDays = isTrial ? 3 : 7;
    if (!de || !Array.isArray(de.mealPlan) || de.mealPlan.length !== expectedDays) {
        return isTrial
            ? 'Стартовое меню должно содержать ровно 3 дня (День 1, День 2, День 3).'
            : 'Меню должно содержать все 7 дней недели.';
    }
    for (const day of de.mealPlan) {
        if (!day || typeof day.day !== 'string' || !day.day.trim()) {
            return 'У одного из дней меню отсутствует название.';
        }
        if (['breakfast', 'lunch', 'dinner', 'snack'].some((key) => typeof day[key] !== 'string' || !day[key].trim())) {
            return 'В дне "' + day.day + '" не хватает приёмов пищи.';
        }
    }
    const isValidShopping = Array.isArray(de.shoppingList) &&
        de.shoppingList.length >= 4 &&
        !de.shoppingList.some((item) => !item || typeof item.product !== 'string' || !item.product.trim() || typeof item.amount !== 'string' || !item.amount.trim());

    if (!isValidShopping) {
        return 'Продуктовая корзина пуста или содержит неполные позиции.';
    }
    
    if (!de.diet || typeof de.diet !== 'object') de.diet = {};
    for (const k of ['cookingGuidelines', 'week5Protocol', 'linkToTraining', 'hydrationProtocol']) {
        if (typeof de.diet[k] !== 'string' && typeof de[k] === 'string') de.diet[k] = de[k];
    }
    if (typeof de.diet.nutritionAssessment !== 'string' || de.diet.nutritionAssessment.trim().length < 10 ||
        typeof de.diet.dailyCaloriesAndMacros !== 'string' || de.diet.dailyCaloriesAndMacros.trim().length < 8) {
        return 'Неполный раздел питания.';
    }
    const calorieText = String(de.diet.dailyCaloriesAndMacros);
    const calorieValues = [...calorieText.matchAll(/(\d{3,4})\s*(?:ккал|kcal)/gi)].map((match) => Number(match[1]));
    if (calculations?.targetKcal && calorieValues.length && calorieValues.some((val) => Math.abs(val - calculations.targetKcal) > 250)) {
        return 'Цифры калорийности расходятся с серверным расчётом targetKcal = ' + calculations.targetKcal + ' ккал.';
    }
    if (calculations?.targetKcal && calorieValues.length === 0) {
        return 'Не указана серверная цель калорийности targetKcal.';
    }
    if (de._tier === 'vip') {
        const weekdays = de.mealPlan.map((day) => String(day.day).trim().toLowerCase());
        const normalizedWeekdays = weekdays.map((day) => day.replace(/ё/g, 'е'));
        const allowed = new Set(['понедельник','вторник','среда','четверг','пятница','суббота','воскресенье']);
        const allowedEn = new Set(['monday','tuesday','wednesday','thursday','friday','saturday','sunday']);
        const allRu = normalizedWeekdays.every((day) => allowed.has(day));
        const allEn = normalizedWeekdays.every((day) => allowedEn.has(day));
        if ((!allRu && !allEn) || new Set(normalizedWeekdays).size !== 7) {
            return 'Меню VIP должно содержать каждый день недели ровно один раз.';
        }
    }
    if (de._underweight === true &&
        /дефицит|уменьшить|снизить|сократить|ниже поддержания|calorie deficit|reduce calories/i.test(calorieText)) {
        return 'Запрещён дефицит калорий при недостаточной массе тела.';
    }
    return null;
}
// ==================== ЧАСТЬ 3: УНИВЕРСАЛЬНЫЙ ЗАПУСК И ПАРСИНГ JSON ====================
function extractAndParseJson(rawText) {
    if (typeof rawText !== 'string' || !rawText.trim()) {
        throw new Error('Модель вернула пустой ответ.');
    }
    const cleaned = rawText.trim()
        .replace(/^\uFEFF/, '')
        .replace(/^`{3}(?:json)?\s*/i, '')
        .replace(/\s*`{3}$/, '');

    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace < 0 || lastBrace <= firstBrace) {
        throw new SyntaxError('Ответ модели не содержит JSON-объект.');
    }
    return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
}

async function runJsonStage({ askJsonAI, sysPrompt, baseUserPrompt, maxTokens, validateFn, preProcessFn }) {
    const MAX_JSON_ATTEMPTS = 1;
    let retryInstruction = '';


    for (let attempt = 1; attempt <= MAX_JSON_ATTEMPTS; attempt += 1) {
        const raw = await askJsonAI(sysPrompt, baseUserPrompt + retryInstruction, maxTokens);
        let parsed;
        try {
            parsed = extractAndParseJson(raw);
        } catch (error) {
            if (attempt === MAX_JSON_ATTEMPTS) {
                throw new Error('Не удалось сформировать программу после повторных попыток: ' + error.message);
            }
            retryInstruction = '\n\nПРЕДЫДУЩИЙ ОТВЕТ НЕ БЫЛ ВАЛИДНЫМ JSON. ' +
                'Верни полный, строго валидный JSON-объект без Markdown и лишнего текста.';
            continue;
        }

        if (typeof preProcessFn === 'function') {
            preProcessFn(parsed);
        }

        const validationError = validateFn(parsed);
        if (validationError) {
            if (attempt < MAX_JSON_ATTEMPTS) {
                const calorieTarget = validationError.match(/targetKcal\s*=\s*(\d+)/i)?.[1];
                retryInstruction = calorieTarget
                    ? '\n\nКАЛОРИЙНОСТЬ: укажи РОВНО ' + calorieTarget + ' ккал в сутки. Удали противоречащие цифры и верни полный JSON.'
                    : (/безопасност|выпад/i.test(validationError)
                        ? '\n\nПРЕДЫДУЩИЙ ПЛАН НЕ ПРОШЁЛ ПРОВЕРКУ БЕЗОПАСНОСТИ: '
                        : '\n\nИСПРАВЬ ОШИБКУ СТРУКТУРЫ JSON: ') + validationError +
                        '. Верни полный исправленный JSON.';
                continue;
            }
            throw new Error('Ошибка валидации программы: ' + validationError);
        }
        return parsed;
    }
    throw new Error('Не удалось сформировать программу после повторных попыток.');
}
// ==================== ЧАСТЬ 4: ФОРМАТИРОВАНИЕ ОТВЕТА ДЛЯ ЭКРАНА ====================
function buildProgramHeaderBanner(userData, calculations) {
    if (!userData || typeof userData !== 'object') return '';
    const isRu = String(userData.lang || 'ru').toLowerCase() === 'ru';
    const nameStr = String(userData.name || '').trim() || (isRu ? 'Участник' : 'Participant');
    const genderStr = userData.gender === 'female' ? (isRu ? 'Женский' : 'Female') : (isRu ? 'Мужской' : 'Male');
    const ageStr = userData.age ? (userData.age + ' ' + (isRu ? 'лет' : 'y.o.')) : '—';
    const hStr = userData.height ? (userData.height + ' ' + (isRu ? 'см' : 'cm')) : '—';
    const wStr = userData.weight ? (userData.weight + ' ' + (isRu ? 'кг' : 'kg')) : '—';
    const bmiStr = calculations?.bmi ? (' (' + (isRu ? 'ИМТ' : 'BMI') + ': ' + calculations.bmi + ')') : '';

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
        ? ('👤 **Персональный расчёт для:** ' + nameStr + ' • ' + genderStr + ', ' + ageStr + ' • Рост: ' + hStr + ' • Стартовый вес: ' + wStr + bmiStr + ' • Цель: ' + goalStr)
        : ('👤 **Personal calculation for:** ' + nameStr + ' • ' + genderStr + ', ' + ageStr + ' • Height: ' + hStr + ' • Starting weight: ' + wStr + bmiStr + ' • Goal: ' + goalStr);
}

function formatValidatedProgram(tr, de, disclaimer, userData, calculations, tier = 'trial') {
    const isVipTier = tier === 'vip';
    const tierTag = isVipTier ? '👑 [VIP-КУРС • 60 ДНЕЙ]' : '🔴 [ТЕСТОВЫЙ СТАРТ • 3 ДНЯ]';
    const rawBanner = buildProgramHeaderBanner(userData, calculations);
    const headerBanner = rawBanner ? (tierTag + '\n' + rawBanner) : tierTag;

    const tLines = [];
    if (headerBanner) tLines.push(headerBanner);
    tLines.push('1) Стратегия по системе Джо Вейдера:\n' + tr.profileAnalysis + '\n' + tr.strategyExplanation);
    tLines.push('2) Тренировочный график (5 тренировочных дней):\n' + tr.weeklySchedule);
    tLines.push('3) Разминка:\n' + tr.warmup);
    tLines.push('4) Тренировочный цикл и техника упражнений:');

    tr.workoutDays.forEach((d, idx) => {
        tLines.push('\n🔹 ' + (d.dayTitle || ('Тренировочный день ' + (idx + 1))) + ':');
        d.exercises.forEach((ex, i) => {
            const exLine = (i + 1) + '. ' + ex.name + ' — ' + ex.setsAndReps +
                ' | Отдых: ' + ex.rest +
                ' | Инвентарь: ' + ex.equipment +
                ' | Группа: ' + ex.targetMuscle + '\n' +
                '   Техника и дыхание: ' + ex.technique;
            tLines.push(exLine);
        });
    });

    tLines.push(isVipTier
        ? '\n5) Периодизация на 60 дней (8 этапов):'
        : '\n5) Стартовый план на 3 дня теста (День 1 — День 3):');

    tr.periodization60Days.forEach((w) => {
        tLines.push('• ' + w.period + ': ' + w.focus + ' | Нагрузка: ' + w.trainingLoad);
    });
    tLines.push('\n6) Кардио и активность:\n' + tr.cardioProtocol);
    if (userData?.goal === 'endurance') {
        tLines.push('Кардио и повседневная активность: постепенно увеличивайте объём умеренной ходьбы, ориентируясь на разговорный темп и восстановление.');
    }
    if (tr.progressTracking) tLines.push('7) Контроль прогресса:\n' + tr.progressTracking);
    if (tr.linkToDietAndSleep) tLines.push('8) Связка с питанием и восстановлением:\n' + tr.linkToDietAndSleep);

    const dt = de.diet || {};
    const dLines = [];
    if (headerBanner) dLines.push(headerBanner);
    dLines.push('1) 🎯 Питание по системе Джо Вейдера:\n' + dt.nutritionAssessment + '\n' + dt.dailyCaloriesAndMacros);
    dLines.push('2) 💧 Питьевой режим:\n' + dt.hydrationProtocol);
    dLines.push(isVipTier ? '3) 🛒 Продуктовая корзина на 7 дней:' : '3) 🛒 Продуктовая корзина на 3 стартовых дня:');

    de.shoppingList.forEach((item) => {
        dLines.push('• ' + item.product + ' — ' + item.amount + (item.note ? (' (' + item.note + ')') : ''));
    });
    dLines.push(isVipTier ? '\n4) 🍽️ Меню на 7 дней:' : '\n4) 🍽️ Меню на 3 стартовых дня:');

    de.mealPlan.forEach((m) => {
        const mealBlock = '\n📅 ' + m.day + ':\n' +
            '• Завтрак: ' + m.breakfast + '\n' +
            '• Обед: ' + m.lunch + '\n' +
            '• Ужин: ' + m.dinner + '\n' +
            '• Перекус: ' + (m.snack || 'По голоду');
        dLines.push(mealBlock);
    });
    if (dt.cookingGuidelines) dLines.push('\n5) 🍳 Приготовление:\n' + dt.cookingGuidelines);
    if (dt.week5Protocol) dLines.push('6) 🔄 Развитие рациона:\n' + dt.week5Protocol);
    if (dt.linkToTraining) dLines.push('7) 🔗 Связка с тренировками:\n' + dt.linkToTraining);
    dLines.push('8) 😴 Отдых и сон:\nОчень важен полноценный отдых: по возможности ложитесь спать до 23:00, спите 7,5–8 часов и не ешьте плотно за 2–3 часа до сна.');

    const eLines = [(headerBanner ? headerBanner + '\n\n' : '') + '😴 **Отдых и здоровый сон:**\n• Очень важен полноценный отдых: по возможности ложитесь спать до 23:00 и спите 7,5–8 часов.'];

    const safeDisclaimer = disclaimer || '';
    return {
        trainer: tLines.join('\n\n') + safeDisclaimer,
        diet: dLines.join('\n\n') + safeDisclaimer,
        energy: eLines.join('\n\n') + safeDisclaimer
    };
}
// ==================== ЧАСТЬ 5: ОПРЕДЕЛЕНИЕ РЕГИОНА ПОЛЬЗОВАТЕЛЯ ====================
function detectUserRegion(userData) {
    const lang = String(userData?.lang || 'ru').toLowerCase();
    const info = String(userData?.additionalInfo || '').toLowerCase();
    let regionName = 'Россия и страны СНГ';
    let localFoods = 'привычные натуральные продукты региона ' +
        '(крупы, птица, рыба, мясо, яйца, молочные продукты, сезонные овощи и фрукты)';

    if (lang === 'kk' || /(казахстан|алматы|астана|шымкент)/i.test(info)) {
        regionName = 'Казахстан и Центральная Азия';
    } else if (lang === 'uz' || /(узбекистан|ташкент|самарканд)/i.test(info)) {
        regionName = 'Узбекистан и Центральная Азия';
    } else if (lang === 'tr' || /(турци|стамбул|анталия|turkey)/i.test(info)) {
        regionName = 'Турция и Средиземноморье';
    } else if (['de', 'fr', 'it', 'es', 'pt'].includes(lang) || /(герман|франц|итал|испан|европ|europe)/i.test(info)) {
        regionName = 'Европа';
    } else if (lang === 'en') {
        regionName = 'Международный регион';
        localFoods = 'natural whole foods available in local supermarkets ' +
            '(oats, rice, buckwheat, poultry, fish, lean meat, eggs, dairy, vegetables, fruits)';
    }

    return 'Регион пользователя (' + regionName + '): используй ' + localFoods + '.';
}
// ==================== ЧАСТЬ 6: ПАРАЛЛЕЛЬНАЯ ГЕНЕРАЦИЯ ПО СИСТЕМЕ ДЖО ВЕЙДЕРА ====================
async function generateValidatedProgram({ askJsonAI, userData, userContext, langInstruction, disclaimer, tier = 'trial' }) {
    const evalRes = evaluateHealthAndTargets(userData);
    if (!evalRes.ok) {
        throw new Error(evalRes.error);
    }

    const isVipTier = tier === 'vip';
    const tierCode = isVipTier ? 'vip' : 'trial';
    const { safety, calculations } = evalRes;

    const trainerSchemaHint = '{"profileAnalysis":"2–3 предложения по делу",' +
        '"strategyExplanation":"2–3 предложения: принципы Джо Вейдера под цель",' +
        '"weeklySchedule":"2–3 предложения (распределение 5 тренировочных дней)",' +
        '"warmup":"2–3 предложения",' +
        '"workoutDays":[' +
        '{"dayTitle":"Тренировочный день 1","exercises":[{"name":"string","setsAndReps":"string","rest":"string","equipment":"string","targetMuscle":"string","technique":"чёткая техника выполнения и дыхания"}]},' +
        '{"dayTitle":"Тренировочный день 2","exercises":[]},' +
        '{"dayTitle":"Тренировочный день 3","exercises":[]},' +
        '{"dayTitle":"Тренировочный день 4","exercises":[]},' +
        '{"dayTitle":"Тренировочный день 5","exercises":[]}],' +
        '"periodization60Days":[{"period":"...","focus":"...","trainingLoad":"..."}],' +
        '"cardioProtocol":"2–3 предложения","progressTracking":"2–3 предложения","linkToDietAndSleep":"2–3 предложения"}';

    // ВРЕМЕННЫЙ ЭКСПЕРИМЕНТ: ИИ один на один с классической системой Джо ВЕЙДЕРА
    const allowed3DCatalog =
        'КАТАЛОГ УПРАЖНЕНИЙ ДЛЯ 3D-ВИЗУАЛИЗАТОРА (называй упражнения строго этими понятными названиями или их прямыми вариантами): ' +
        'Ноги и ягодицы: Воздушные приседания, Приседания с руками вперёд, Приседания со штангой, Приседания со штангой над головой, Выпады на месте, Ягодичный мостик лёжа, Приседания пистолетик, Стульчик у стены, Подъём на носки, Запрыгивания на тумбу. ' +
        'Грудь и руки: Классические отжимания, Отжимания от стены, Отжимания с хлопком, Сгибания рук на бицепс, Жим штанги стоя (толчок), Рывок / жим вверх. ' +
        'Спина и кор: Планка на прямых руках, Выход в планку (гусеница), Медвежья проходка на четвереньках, Птица-собака на четвереньках, Классические скручивания на пресс, Скручивания велосипед, Русский твист (косые скручивания), Тяга сумо к подбородку, Махи гирей / румынский наклон. ' +
        'Кардио, разминка и ЛФК: Ходьба вперёд, Ходьба назад, Семенящий бег на месте, Бег с высоким подниманием колен, Бег по лестнице, Прыжки джампинг-джек, Прыжки разножка, Берпи, Бой с тенью (удары руками), Боковые удары (хук), Удары локтями, Потягивания и растяжка рук вверх.';

    const medicalSafetyRule =
        'ОБЯЗАТЕЛЬНЫЙ МЕДИЦИНСКИЙ ФИЛЬТР БЕЗОПАСНОСТИ (НАРУШЕНИЕ ЗАПРЕЩЕНО): ' +
        '1) Если в анкете указаны аневризма, проблемы с сосудами или давлением — КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНЫ любые отягощения/штанги/гири, статические планки, наклоны головой вниз («гусеница», махи гирей), берпи, прыжки и задержки дыхания. Назначай только лёгкие движения с собственным весом без натуживания (Ходьба вперёд, Семенящий бег на месте в мягком темпе, Отжимания от стены, Ягодичный мостик лёжа в спокойном темпе, Воздушные приседания в неглубокой амплитуде, Классические скручивания без задержки дыхания, Потягивания и растяжка рук вверх, Бой с тенью в лёгком темпе). ' +
        '2) Если ИМТ >= 30, указаны варикоз или боли в коленях/спине — КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНЫ прыжки, берпи, приседания пистолетик, приседания со штангой, выпады и бег с высоким подниманием коленей; заменяй их на Ягодичный мостик лёжа, Ходьбу вперёд, Семенящий бег на месте и Потягивания вверх. ' +
        '3) В конце strategyExplanation при наличии диагнозов обязательно добавь 1 предложение о необходимости согласовать нагрузку с лечащим врачом.';

    const trainerSys = [
        'Ты — главный методист и спортивный физиолог, тренер-методист, работающий ИСКЛЮЧИТЕЛЬНО по оригинальной системе физического развития Джо Вейдера.',
        'Опирайся на настоящие принципы и методы Джо Вейдера (сплит-система, прогрессия нагрузки, контроль негативной фазы, связь «мозг — мышцы»), адаптируя программу под анкету пользователя (пол, возраст, стаж, цель, доступный инвентарь и особенности здоровья).',
        medicalSafetyRule,
        allowed3DCatalog,

        'АНАТОМИЧЕСКАЯ РАЗМЕТКА ДЛЯ БРАУЗЕРНОГО ВИЗУАЛИЗАТОРА: для каждого упражнения заполняй поле targetMuscle кратко (до 110 символов) в формате: «Основные: [мышца, поверхность, сторона]; второстепенные: ...; стабилизаторы: ...». Пиши без лишней воды.',
        langInstruction,
        'Расчётные ориентиры: ИМТ ' + calculations.bmi + ', целевая калорийность ' + calculations.targetKcal + ' ккал/сутки.',
        'Пиши кратко, чётко и по делу (в текстовых полях по 2–3 предложения без воды, technique — до 160 символов), чтобы JSON был компактным и не обрывался. Верни СТРОГО валидный JSON без markdown. В workoutDays ВСЕГДА ровно 5 тренировочных дней.',
        'Схема JSON: ' + trainerSchemaHint + '. ' +
        'Для теста periodization60Days — ровно 3 элемента (День 1, День 2, День 3); ' +
        'для VIP — ровно 8 («Дни 1–7», «Дни 8–14», «Дни 15–21», «Дни 22–28», «Дни 29–35», «Дни 36–42», «Дни 43–49», «Дни 50–60»).'
    ].join('\n');


    const dietSchemaHint = '{"diet":{"nutritionAssessment":"2–3 предложения",' +
        '"dailyCaloriesAndMacros":"2 предложения: targetKcal ккал и режим питания по Вейдеру",' +
        '"hydrationProtocol":"2 предложения","cookingGuidelines":"2 предложения","week5Protocol":"2 предложения","linkToTraining":"2 предложения"},' +
        '"shoppingList":[{"product":"string","amount":"string","note":"string"}],' +
        '"mealPlan":[{"day":"string","breakfast":"string","lunch":"string","dinner":"string","snack":"string"}]}';

    const regionHint = detectUserRegion(userData);
    const dietEnergySys = [
        'Составь рацион питания строго по классической системе Джо Вейдера (Weider System).',
        langInstruction,
        'ЦЕЛЕВАЯ КАЛОРИЙНОСТЬ: строго ' + calculations.targetKcal + ' ккал в сутки (укажи её в dailyCaloriesAndMacros в формате «X ккал»).',
        regionHint,
        'В каждом блюде mealPlan укажи вес продуктов в г/мл/шт., а в shoppingList — суммарный список покупок на этот период. Верни СТРОГО валидный JSON без markdown.',
        'Схема JSON: ' + dietSchemaHint + '. ' +
        'Для старта (3 дня) в mealPlan укажи ровно 3 элемента: «День 1», «День 2», «День 3»; ' +
        'для VIP — ровно 7 дней: Понедельник, Вторник, Среда, Четверг, Пятница, Суббота, Воскресенье.'
    ].join('\n');

    const userPrompt = isVipTier
        ? ('Составь индивидуальный курс на 60 дней строго по классической системе Джо Вейдера по JSON-схеме. Профиль клиента:\n\n' + userContext)
        : ('Составь индивидуальный стартовый план на 3 дня теста (с комплексом из 5 тренировочных дней) строго по классической системе Джо Вейдера по JSON-схеме. Профиль клиента:\n\n' + userContext);

    const [trainerJson, dietEnergyJson] = await Promise.all([
        runJsonStage({
            askJsonAI,
            sysPrompt: trainerSys,
            baseUserPrompt: userPrompt,
            maxTokens: 6500,
            preProcessFn: (parsed) => {
                parsed._tier = tierCode;
                if (Array.isArray(parsed.workoutDays) && parsed.workoutDays.length > 5) {
                    parsed.workoutDays = parsed.workoutDays.slice(0, 5);
                }
            },
            validateFn: (parsed) => validateTrainerJson(parsed, safety)
        }),
        runJsonStage({
            askJsonAI,
            sysPrompt: dietEnergySys,
            baseUserPrompt: userPrompt,
            maxTokens: 3500,
            preProcessFn: (parsed) => {
                parsed._tier = tierCode;
                parsed._underweight = safety.underweight;
                if (!isVipTier && Array.isArray(parsed.mealPlan) && parsed.mealPlan.length > 3) {
                    parsed.mealPlan = parsed.mealPlan.slice(0, 3);
                }
            },
            validateFn: (parsed) => validateDietAndEnergyJson(parsed, calculations)
        })
    ]);

    return {
        tier: tierCode,
        plans: formatValidatedProgram(trainerJson, dietEnergyJson, disclaimer, userData, calculations, tierCode),
        calculations,
        safety
    };
}
// ==================== ЧАСТЬ 7: НЕДЕЛИ ПИТАНИЯ (2–9) ====================
function validateWeeklyDietOnlyJson(de) {
    if (!de || !Array.isArray(de.mealPlan) || de.mealPlan.length !== 7) {
        return 'Меню недели должно содержать ровно 7 дней.';
    }
    for (const day of de.mealPlan) {
        if (!day || typeof day.day !== 'string' || !day.day.trim()) {
            return 'У одного из дней меню отсутствует название.';
        }
        if (['breakfast', 'lunch', 'dinner', 'snack'].some((key) => typeof day[key] !== 'string' || !day[key].trim())) {
            return 'В дне "' + day.day + '" не хватает приёмов пищи.';
        }
    }
    const isValidShopping = Array.isArray(de.shoppingList) &&
        de.shoppingList.length >= 4 &&
        !de.shoppingList.some((item) => !item || typeof item.product !== 'string' || !item.product.trim() || typeof item.amount !== 'string' || !item.amount.trim());

    if (!isValidShopping) {
        return 'Продуктовая корзина недели пуста или содержит неполные позиции.';
    }
    return null;
}

async function generateWeeklyDietPlan({ askJsonAI, userData, userContext, langInstruction, weekNumber, previousDishes }) {
    const evalRes = evaluateHealthAndTargets(userData);
    if (!evalRes.ok) throw new Error(evalRes.error);

    const { calculations } = evalRes;
    const weekNum = Math.min(9, Math.max(1, parseInt(weekNumber, 10) || 2));
    const regionHint = detectUserRegion(userData);
    const cleanPrev = Array.isArray(previousDishes)
        ? previousDishes.map((d) => String(d || '').trim()).filter(Boolean).slice(-60)
        : [];

    const schemaHint = '{ "weekSummary": "фокус недели в 1–2 предложениях", ' +
        '"shoppingList": [ { "product": "string", "amount": "string", "note": "string" } ], ' +
        '"mealPlan": [ { "day": "Понедельник ... Воскресенье", "breakfast": "string", "lunch": "string", "dinner": "string", "snack": "string" } ] }';

    const sysPrompt = [
        'Составь меню на Неделю ' + weekNum + ' из 9 (7 дней) и продуктовую корзину строго по классической системе Джо Вейдера (Weider System).',
        langInstruction,
        'Целевая калорийность: ' + calculations.targetKcal + ' ккал в сутки.',
        regionHint,
        cleanPrev.length > 0 ? ('Разнообразь блюда относительно прошлых недель:\n- ' + cleanPrev.join('\n- ')) : '',
        'Верни СТРОГО валидный JSON без markdown. В каждом блюде укажи вес продуктов в г/мл/шт., а в shoppingList — список покупок на 7 дней.',
        'Схема JSON: ' + schemaHint
    ].filter(Boolean).join('\n');

    const baseUserPrompt = 'Составь меню на Неделю ' + weekNum + ' из 9 для профиля:\n\n' + userContext;

    const parsed = await runJsonStage({
        askJsonAI,
        sysPrompt,
        baseUserPrompt,
        maxTokens: 4500,
        validateFn: validateWeeklyDietOnlyJson
    });

    const dayStart = (weekNum - 1) * 7 + 1;
    const dayEnd = weekNum * 7;
    const lines = [
        '📅 **Меню на Неделю ' + weekNum + ' из 9** (Дни ' + dayStart + '–' + dayEnd + ')'
    ];
    if (parsed.weekSummary) {
        lines.push(String(parsed.weekSummary));
    }
    lines.push('3) 🛒 Продуктовая корзина на Неделю ' + weekNum + ':');

    parsed.shoppingList.forEach((item) => {
        lines.push('• ' + item.product + ' — ' + item.amount + (item.note ? (' (' + item.note + ')') : ''));
    });
    lines.push('\n4) 🍽️ Меню на 7 дней (Неделя ' + weekNum + '):');

    parsed.mealPlan.forEach((m) => {
        const mealBlock = '\n📅 ' + m.day + ':\n' +
            '• Завтрак: ' + m.breakfast + '\n' +
            '• Обед: ' + m.lunch + '\n' +
            '• Ужин: ' + m.dinner + '\n' +
            '• Перекус: ' + (m.snack || 'По голоду');
        lines.push(mealBlock);
    });

    return {
        weekNumber: weekNum,
        dietText: lines.join('\n\n'),
        mealPlan: parsed.mealPlan,
        shoppingList: parsed.shoppingList
    };
}
// ==================== ЧАСТЬ 8: ЭТАПЫ ТРЕНИРОВОК (2 И 3), ПУЛЬС И ЭКСПОРТ ====================
function validateTrainerStageJson(tr) {
    if (!tr || !Array.isArray(tr.workoutDays) || tr.workoutDays.length !== 3) {
        return 'Этап должен содержать ровно 3 тренировочных дня (День 1, День 2, День 3).';
    }
    if (typeof tr.stageFocus !== 'string' || tr.stageFocus.trim().length < 10) {
        return 'Отсутствует описание задачи этапа (stageFocus).';
    }
    for (const day of tr.workoutDays) {
        if (!day || typeof day.dayTitle !== 'string' || !Array.isArray(day.exercises) ||
            day.exercises.length < 2 || day.exercises.length > 8) {
            return 'Некорректное количество упражнений в дне "' + (day?.dayTitle || '') + '".';
        }
        for (const ex of day.exercises) {
            const exKeys = ['name', 'setsAndReps', 'rest', 'equipment', 'targetMuscle', 'technique'];
            if (!ex || exKeys.some((k) => typeof ex[k] !== 'string' || !ex[k].trim())) {
                return 'В упражнении отсутствуют обязательные параметры.';
            }
        }
    }
    return null;
}

async function generateTrainingStagePlan({ askJsonAI, userData, userContext, langInstruction, stageNumber, previousExercises }) {
    const evalRes = evaluateHealthAndTargets(userData);
    if (!evalRes.ok) throw new Error(evalRes.error);

    const stageNum = stageNumber === 3 ? 3 : 2;
    const weeksLabel = stageNum === 2 ? 'Недели 4–6 (Дни 22–42)' : 'Недели 7–9 (Дни 43–60)';
    const cleanPrev = Array.isArray(previousExercises)
        ? previousExercises.map((e) => String(e || '').trim()).filter(Boolean).slice(-45)
        : [];

    const schemaHint = '{ "stageFocus": "задача этапа по системе Вейдера в 2 предложениях", ' +
        '"warmup": "разминка", ' +
        '"workoutDays": [ ' +
        '{ "dayTitle": "Тренировочный день 1", "exercises": [ { "name": "string", "setsAndReps": "string", "rest": "string", "equipment": "string", "targetMuscle": "string", "technique": "техника и дыхание" } ] }, ' +
        '{ "dayTitle": "Тренировочный день 2", "exercises": [] }, ' +
        '{ "dayTitle": "Тренировочный день 3", "exercises": [] } ] }';

    const sysPrompt = [
        'Составь 3-дневный тренировочный комплекс на Этап ' + stageNum + ' из 3 (' + weeksLabel + ') строго по классической системе бодибилдинга и физического развития Джо Вейдера (Weider System).',
        langInstruction,
        cleanPrev.length > 0 ? ('Упражнения прошлого этапа для учёта прогрессии:\n- ' + cleanPrev.join('\n- ')) : '',
        'Верни СТРОГО валидный JSON без markdown. Схема: ' + schemaHint
    ].filter(Boolean).join('\n');

    const baseUserPrompt = 'Составь 3-дневный комплекс на Этап ' + stageNum + ' (' + weeksLabel + ') по системе Джо Вейдера для профиля:\n\n' + userContext;

    const parsed = await runJsonStage({
        askJsonAI,
        sysPrompt,
        baseUserPrompt,
        maxTokens: 4800,
        validateFn: validateTrainerStageJson
    });

    const lines = [
        '1) 🎯 Фокус Этапа ' + stageNum + ' из 3 (' + weeksLabel + '):\n' + parsed.stageFocus,
        '2) Разминка:\n' + (parsed.warmup || 'Суставная разминка и плавный разогрев.'),
        '3) Тренировочный цикл (Этап ' + stageNum + ' • ' + weeksLabel + '):'
    ];

    parsed.workoutDays.forEach((d, idx) => {
        lines.push('\n🔹 ' + (d.dayTitle || ('Тренировочный день ' + (idx + 1))) + ':');
        d.exercises.forEach((ex, i) => {
            const exLine = (i + 1) + '. ' + ex.name + ' — ' + ex.setsAndReps +
                ' | Отдых: ' + ex.rest +
                ' | Инвентарь: ' + ex.equipment +
                ' | Группа: ' + ex.targetMuscle + '\n' +
                '   Техника и дыхание: ' + ex.technique;
            lines.push(exLine);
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
    if (!Number.isFinite(rest) || rest < 40 || rest > 100 ||
        !Number.isFinite(max) || max < 80 || max > 230 || max <= rest + 20) {
        return null;
    }
    const low = Math.round((max - rest) * 0.60 + rest);
    const high = Math.round((max - rest) * 0.70 + rest);
    return low + '–' + high + ' уд/мин (зона умеренной интенсивности 60–70%, по Карвонену)';
}

module.exports = {
    generateValidatedProgram,
    generateWeeklyDietPlan,
    generateTrainingStagePlan,
    evaluateHealthAndTargets,
    calculatePulseZone
};
