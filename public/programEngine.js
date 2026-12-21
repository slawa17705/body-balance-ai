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
function validateTrainerJson(tr, safety = {}) {
    const isVip = tr?._tier === 'vip';
    const daysCount = Array.isArray(tr?.workoutDays) ? tr.workoutDays.length : 0;
    const validDays = isVip ? (daysCount === 5 || daysCount === 6) : (daysCount === 3);
    if (!tr || !validDays) {
        return isVip
            ? 'В VIP-программе должно быть 5 или 6 тренировочных дней в недельном сплите.'
            : 'В тестовом плане должно быть ровно 3 стартовых дня.';
    }

    const reqFields = isVip
        ? ['profileAnalysis', 'strategyExplanation', 'weeklySchedule', 'warmup', 'cardioProtocol', 'progressTracking', 'linkToDietAndSleep']
        : ['profileAnalysis', 'strategyExplanation', 'warmup'];
    for (const field of reqFields) {
        if (typeof tr[field] !== 'string' || tr[field].trim().length < 10) {
            return 'В разделе тренировок отсутствует поле: ' + field + '.';
        }
    }
    for (const day of tr.workoutDays) {
        if (!day || typeof day.dayTitle !== 'string' || !Array.isArray(day.exercises) ||
            day.exercises.length < 2 || day.exercises.length > 8) {
            return 'Некорректная структура тренировочного дня "' + (day?.dayTitle || '') + '".';
        }
        for (const ex of day.exercises) {
            const exKeys = ['name', 'setsAndReps', 'rest', 'equipment', 'targetMuscle', 'technique'];
            if (!ex || exKeys.some((key) => typeof ex[key] !== 'string' || !ex[key].trim())) {
                return 'В упражнении отсутствуют обязательные параметры.';
            }
        }
    }
    if (safety.obesity) {
        tr.workoutDays.forEach((day) => {
            day.exercises.forEach((ex) => {
                if (/выпад|lunge/i.test(ex.name) || /выпад/i.test(ex.technique)) {
                    ex.name = 'Приседания с опорой на стул';
                    ex.technique = 'Плавное опускание таза до касания сиденья без завала коленей, выдох на подъёме.';
                }
            });
        });
    }
    if (isVip) {
        const periods = Array.isArray(tr.periodization60Days) ? tr.periodization60Days : [];
        const isValidPeriods = periods.length === 4 &&
            !periods.some((p) => !p || ['period', 'focus', 'trainingLoad'].some((k) => typeof p[k] !== 'string' || !p[k].trim()));
        if (!isValidPeriods) {
            return 'Периодизация VIP-программы на 60 дней должна содержать ровно 4 двухнедельных цикла.';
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
        const allowed = new Set(['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье']);
        const allowedEn = new Set(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']);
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
    tLines.push('1) Научная методология и стратегия:\n' + tr.profileAnalysis + '\n' + tr.strategyExplanation);
    if (isVipTier && tr.weeklySchedule) {
        tLines.push('2) Тренировочный сплит (' + tr.workoutDays.length + ' тренировок в неделю, цикл 2 недели):\n' + tr.weeklySchedule);
    }
    tLines.push((isVipTier ? '3) ' : '2) ') + 'Разминка:\n' + tr.warmup);
    tLines.push(isVipTier ? '4) Тренировочный цикл и техника упражнений:' : '3) Программа на 3 стартовых дня:');

    tr.workoutDays.forEach((d, idx) => {
        tLines.push('\n🔹 ' + (d.dayTitle || ('День ' + (idx + 1))) + ':');
        d.exercises.forEach((ex, i) => {
            const exLine = (i + 1) + '. ' + ex.name + ' — ' + ex.setsAndReps +
                ' | Отдых: ' + ex.rest +
                ' | Инвентарь: ' + ex.equipment +
                ' | Группа: ' + ex.targetMuscle + '\n' +
                '   Техника и дыхание: ' + ex.technique;
            tLines.push(exLine);
        });
    });

    if (isVipTier && Array.isArray(tr.periodization60Days)) {
        tLines.push('\n5) Периодизация на 60 дней (4 двухнедельных цикла):');
        tr.periodization60Days.forEach((w) => {
            tLines.push('• ' + w.period + ': ' + w.focus + ' | Нагрузка: ' + w.trainingLoad);
        });
        if (tr.cardioProtocol) tLines.push('\n6) Кардио и активность:\n' + tr.cardioProtocol);
        if (tr.progressTracking) tLines.push('7) Контроль прогресса:\n' + tr.progressTracking);
        if (tr.linkToDietAndSleep) tLines.push('8) Связка с питанием и восстановлением:\n' + tr.linkToDietAndSleep);
    }

    const dt = de.diet || {};
    const dLines = [];
    if (headerBanner) dLines.push(headerBanner);
    dLines.push('1) 🎯 Методология питания и норма калорий:\n' + dt.nutritionAssessment + '\n' + dt.dailyCaloriesAndMacros);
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
    const systemDataSummary = JSON.stringify({ calculations, tier: tierCode });
    const exSchema = '{"name":"string","setsAndReps":"строго с числом подходов/раундов (ориентир 4 подхода по 10–12 повторений или 4 раунда по 2 минуты; для кардио-ходьбы: 1 сессия 25–30 минут)","rest":"string","equipment":"string","targetMuscle":"string","technique":"техника и дыхание (до 150 символов)"}';
    const trainerSchemaHint = isVipTier
        ? ('{"profileAnalysis":"2–3 предложения: анализ профиля и выбор научной школы",' +
           '"strategyExplanation":"2–3 предложения: принципы выбранной системы (Вейдер / Макгилл+ЛФК / NSCA) под цель",' +
           '"weeklySchedule":"2–3 предложения (распределение 5–6 тренировочных дней в неделю, цикл 2 недели)",' +
           '"warmup":"2–3 предложения",' +
           '"workoutDays":[{"dayTitle":"Тренировочный день 1","exercises":[' + exSchema + ']}],' +
           '"periodization60Days":[{"period":"...","focus":"...","trainingLoad":"..."}],' +
           '"cardioProtocol":"2–3 предложения","progressTracking":"2–3 предложения","linkToDietAndSleep":"2–3 предложения"}')
        : ('{"profileAnalysis":"2–3 предложения: анализ профиля и выбор научной школы",' +
           '"strategyExplanation":"2–3 предложения: принципы выбранной системы (Вейдер / Макгилл+ЛФК / NSCA) под цель",' +
           '"warmup":"2–3 предложения",' +
           '"workoutDays":[{"dayTitle":"День 1","exercises":[' + exSchema + ']},{"dayTitle":"День 2","exercises":[]},{"dayTitle":"День 3","exercises":[]}]}');

    const trainerSys = [
        'Ты — главный методист и спортивный физиолог. Выбери оптимальную научную школу строго под профиль клиента:',
        '1) Для опытных атлетов, профи и силовых целей в зале (масса, рельеф) без ограничений — классическая система Джо Вейдера (сплиты, базовая штанга + изолирующие разведения).',
        '2) При болях в спине/коленях/суставах, варикозе, ожирении (ИМТ >= 30) или возрасте 50+ — протокол стабилизации позвоночника Стюарта Макгилла + суставная ЛФК (NSCA) без осевой и ударной нагрузки: любые тяги в наклоне, становую тягу и осевую нагрузку на позвоночник заменяй на безопасную закачку поясничных стабилизаторов (ягодичный мостик лёжа, «птица-собака» на четвереньках, статическая планка).',
        '3) Для общей выносливости и тонуса новичков — методика периодизации NSCA / ACSM.',
        'ПОДБОР УПРАЖНЕНИЙ: Назначай любые полноценные упражнения выбранной школы под доступный инвентарь (' + calculations.accessTrack + ') и цель клиента, без искусственных ограничений по списку.',
        'Заполняй поле targetMuscle кратко (до 90 символов): «Основные: ...; второстепенные: ...; стабилизаторы: ...» (с указанием поверхности и стороны для подсветки манекена).',
        langInstruction,
        'Расчётные ориентиры: ИМТ ' + calculations.bmi + ', целевая калорийность ' + calculations.targetKcal + ' ккал/сутки.',
        'Пиши кратко, чётко и по делу (в текстовых полях по 2–3 предложения без воды). Верни СТРОГО валидный JSON без markdown.',
        isVipTier
            ? 'Для VIP в workoutDays составь сплит на 5 или 6 тренировочных дней в неделю (цикл 2 недели); в periodization60Days — ровно 4 двухнедельных цикла («Дни 1–14», «Дни 15–28», «Дни 29–42», «Дни 43–60»). Схема JSON: ' + trainerSchemaHint
            : 'Для старта в workoutDays составь РОВНО 3 стартовых дня (День 1, День 2, День 3). Схема JSON: ' + trainerSchemaHint
    ].join('\n');

    const dietSchemaHint = '{"diet":{"nutritionAssessment":"2–3 предложения: выбор методики питания под профиль",' +
        '"dailyCaloriesAndMacros":"2 предложения: targetKcal ккал и режим питания",' +
        '"hydrationProtocol":"2 предложения","cookingGuidelines":"2 предложения","week5Protocol":"2 предложения","linkToTraining":"2 предложения"},' +
        '"shoppingList":[{"product":"string","amount":"string","note":"string"}],' +
        '"mealPlan":[{"day":"string","breakfast":"string","lunch":"string","dinner":"string","snack":"string"}]}';

    const regionHint = detectUserRegion(userData);
    const dietEnergySys = [
        'Ты — спортивный диетолог и нутрициолог. Выбери лучшую доказательную систему питания под профиль клиента:',
        '1) Для набора массы и профи — спортивное питание Джо Вейдера (профицит, 4–5 приёмов, сложные углеводы и белок).',
        '2) Для снижения веса, офисного ритма, возраста 45+ или особенностей здоровья — Гарвардская тарелка + Волюметрика (Барбара Роллс) / DASH (сытный объём овощей и белка без жёстких диет).',
        langInstruction,
        'Расчётные ориентиры: ' + systemDataSummary,
        'ЦЕЛЕВАЯ КАЛОРИЙНОСТЬ: строго ' + calculations.targetKcal + ' ккал в сутки (реальный объём продуктов в блюдах должен соответствовать этой калорийности).',
        regionHint,
        'Пиши кратко и по делу (в текстовых полях по 2–3 предложения). В dailyCaloriesAndMacros укажи целевую калорийность в формате «X ккал» (ровно targetKcal). ' +
        'В каждом блюде mealPlan укажи вес продуктов в г/мл/шт., а в shoppingList — суммарный список покупок строго из продуктов меню. Верни СТРОГО валидный JSON без markdown.',
        'Схема JSON: ' + dietSchemaHint + '. ' +
        (isVipTier
            ? 'Для VIP в mealPlan укажи ровно 7 дней: Понедельник, Вторник, Среда, Четверг, Пятница, Суббота, Воскресенье.'
            : 'Для старта (3 дня) в mealPlan укажи ровно 3 элемента: «День 1», «День 2», «День 3».')
    ].join('\n');

    const userPrompt = isVipTier
        ? ('Составь индивидуальный курс на 60 дней (сплит 5–6 тренировок в неделю, 4 двухнедельных цикла) строго по JSON-схеме. Профиль клиента:\n\n' + userContext)
        : ('Составь индивидуальный стартовый план на 3 дня теста строго по JSON-схеме. Профиль клиента:\n\n' + userContext);

    const [trainerJson, dietEnergyJson] = await Promise.all([
        runJsonStage({
            askJsonAI,
            sysPrompt: trainerSys + (safety.obesity
                ? '\nБЕЗОПАСНОСТЬ: при ожирении не назначай любые выпады, даже без прыжка; выбирай устойчивые упражнения с низкой ударной нагрузкой.'
                : ''),
            baseUserPrompt: userPrompt,
            maxTokens: isVipTier ? 7500 : 1500,
            preProcessFn: (parsed) => {
                parsed._tier = tierCode;
                const maxDays = isVipTier ? 6 : 3;
                if (Array.isArray(parsed.workoutDays) && parsed.workoutDays.length > maxDays) {
                    parsed.workoutDays = parsed.workoutDays.slice(0, maxDays);
                }
            },
            validateFn: (parsed) => validateTrainerJson(parsed, safety)
        }),
        runJsonStage({
            askJsonAI,
            sysPrompt: dietEnergySys,
            baseUserPrompt: userPrompt,
            maxTokens: isVipTier ? 5500 : 1500,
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
        'Ты — методист по питанию, работающий ИСКЛЮЧИТЕЛЬНО по системе Джо Вейдера. Пиши кратко и без воды.',
        langInstruction,
        'Целевая калорийность: ' + calculations.targetKcal + ' ккал в сутки.',
        regionHint,
        'Составь меню на Неделю ' + weekNum + ' из 9 (7 дней) и продуктовую корзину по системе Джо Вейдера.',
        cleanPrev.length > 0 ? ('Постарайся разнообразить блюда относительно прошлых недель:\n- ' + cleanPrev.join('\n- ')) : '',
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

    const { calculations } = evalRes;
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
        'Ты — тренер-методист, работающий ИСКЛЮЧИТЕЛЬНО по оригинальной системе Джо Вейдера.',
        'Сам сформируй 3-дневный комплекс на Этап ' + stageNum + ' из 3 (' + weeksLabel + ') по принципам периодизации и прогрессии Джо Вейдера под инвентарь (' + calculations.accessTrack + ') без искусственных запретов и без длинных лекций.',
        'Назначай полноценные классические упражнения системы Джо Вейдера с прогрессией нагрузки относительно предыдущего этапа.',
        langInstruction,
        cleanPrev.length > 0 ? ('Упражнения прошлого этапа для учёта прогрессии:\n- ' + cleanPrev.join('\n- ')) : '',
        'Верни СТРОГО валидный JSON без markdown. Схема: ' + schemaHint
    ].filter(Boolean).join('\n');

    const baseUserPrompt = 'Составь 3-дневный комплекс на Этап ' + stageNum + ' (' + weeksLabel + ') для профиля:\n\n' + userContext;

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
