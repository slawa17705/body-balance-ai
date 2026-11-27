const express = require('express');
const cors = require('cors');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config();
const webpush = require('web-push');
const app = express();
const PORT = process.env.PORT || 3000;

app.set('trust proxy', true);
app.use((req, res, next) => {
    if (req.headers.host && req.headers.host.startsWith('www.')) {
        const cleanHost = req.headers.host.slice(4);
        return res.redirect(301, 'https://' + cleanHost + req.originalUrl);
    }
    next();
});

app.use(cors());
app.use(express.json({ limit: '50kb' }));
app.use(express.static('public', { dotfiles: 'allow' }));

const rateLimitMap = new Map();
setInterval(() => {
    const now = Date.now();
    for (const [ip, record] of rateLimitMap.entries()) {
        if (now - record.start > 60 * 1000) rateLimitMap.delete(ip);
    }
}, 10 * 60 * 1000).unref();

app.use('/api/', (req, res, next) => {
    const rawIp = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const ip = String(rawIp).split(',').shift().trim();
    const now = Date.now();
    const windowMs = 60 * 1000;
    const maxHits = 12;

    const record = rateLimitMap.get(ip) || { count: 0, start: now };
    if (now - record.start > windowMs) {
        record.count = 1;
        record.start = now;
    } else {
        record.count += 1;
    }
    rateLimitMap.set(ip, record);

    if (record.count > maxHits) {
        return res.status(429).json({
            success: false,
            error: 'Слишком много запросов. Подождите 1 минуту и повторите попытку.'
        });
    }
    next();
});

const TWO_MONTHS_MS = 60 * 24 * 60 * 60 * 1000;
const CACHE_DIR = fs.existsSync('/data') ? '/data' : __dirname;
const CACHE_FILE = path.join(CACHE_DIR, 'ai-cache.json');

function loadCache() {
    try {
        if (!fs.existsSync(CACHE_FILE)) return {};
        const raw = fs.readFileSync(CACHE_FILE, 'utf8');
        return JSON.parse(raw || '{}');
    } catch (e) {
        console.error('Ошибка чтения кэша:', e.message);
        return {};
    }
}

function saveCache(cacheObj) {
    try {
        const tmpFile = CACHE_FILE + '.tmp';
        fs.writeFileSync(tmpFile, JSON.stringify(cacheObj, null, 2), 'utf8');
        fs.renameSync(tmpFile, CACHE_FILE);
    } catch (e) {
        console.error('Ошибка записи кэша:', e.message);
    }
}

function getClientFingerprint(req) {
    const rawIp = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const cleanIp = String(rawIp).split(',').shift().trim();
    const userAgent = req.headers['user-agent'] || 'unknown';
    const u = req.body?.userData || {};
    const profileTag = `${u.gender || ''}_${u.age || ''}_${u.height || ''}`;
    const keySource = `ip_${cleanIp}_ua_${userAgent}_p_${profileTag}`;
    return crypto.createHash('sha256').update(keySource).digest('hex').slice(0, 24);
}

const AI_ENDPOINT = "https:" + "//" + "api." + "proxyapi.ru" + "/v1/chat/completions";
const AI_MODEL = "gpt-4o-mini";
const QUOTE_MODEL = "deepseek-chat";

function getAiKey() {
    return process.env.PROXY_API_KEY || process.env.OPENROUTER_API_KEY || "";
}

app.get('/api/get-ai-key', (req, res) => {
    res.json({
        success: true,
        useProxy: true,
        configured: Boolean(getAiKey()),
        model: AI_MODEL
    });
});

async function askAI(systemPrompt, userPrompt, maxTokens = 2500, modelName = AI_MODEL) {
    const apiKey = getAiKey();
    if (!apiKey) {
        throw new Error('API ключ PROXY_API_KEY не настроен на сервере');
    }

    const response = await axios.post(
        AI_ENDPOINT,
        {
            model: modelName,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
            ],
            max_tokens: maxTokens,
            temperature: 0.7
        },
        {
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            timeout: 90000
        }
    );

    return response.data.choices.at(0).message.content;
}
const PLAN_VERSION = 5;

function enforceTwoMonthLimit(specialistType) {
    return (req, res, next) => {
        const cache = loadCache();
        const clientKey = getClientFingerprint(req);
        const now = Date.now();

        if (!cache[clientKey]) {
            cache[clientKey] = { createdAt: now, plans: {} };
        }

        const existingPlan = cache[clientKey].plans?.[specialistType];

        if (existingPlan && existingPlan.version === PLAN_VERSION && (now - existingPlan.timestamp) < TWO_MONTHS_MS) {
            const daysLeft = Math.ceil((TWO_MONTHS_MS - (now - existingPlan.timestamp)) / (24 * 60 * 60 * 1000));
            return res.json({
                success: true,
                advice: existingPlan.advice,
                type: specialistType,
                cached: true,
                daysLeft,
                chatHistory: existingPlan.chatHistory || []
            });
        }

        req._clientKey = clientKey;
        req._specialistType = specialistType;
        next();
    };
}

function saveGeneratedPlan(req, advice) {
    if (!req._clientKey || !req._specialistType || !advice) return;
    const cache = loadCache();
    const now = Date.now();

    if (!cache[req._clientKey]) {
        cache[req._clientKey] = { createdAt: now, plans: {} };
    }

    cache[req._clientKey].plans[req._specialistType] = {
        advice,
        timestamp: now,
        version: PLAN_VERSION,
        chatHistory: []
    };

    saveCache(cache);
}

function calculateBMIAndObesity(weight, height) {
    if (!weight || !height) return { bmi: '0.0', category: 'Не определено', obesityDegree: 0 };
    const heightM = height / 100;
    const bmi = weight / (heightM * heightM);
    let category = '';
    let obesityDegree = 0;
    if (bmi < 18.5) { category = 'Недостаточная масса'; obesityDegree = -1; }
    else if (bmi < 25) { category = 'Нормальная масса'; obesityDegree = 0; }
    else if (bmi < 30) { category = 'Избыточная масса'; obesityDegree = 1; }
    else if (bmi < 35) { category = 'Ожирение I степени'; obesityDegree = 2; }
    else if (bmi < 40) { category = 'Ожирение II степени'; obesityDegree = 3; }
    else { category = 'Ожирение III степени'; obesityDegree = 4; }
    return { bmi: bmi.toFixed(1), category, obesityDegree };
}

function getFallbackTrainerAdvice(userData, bmiData) {
    const { name, age, weight, height, goal, activity, additionalInfo } = userData;
    const genderText = userData.gender === 'male' ? 'мужчина' : 'женщина';
    return `🏋️ **ПЕРСОНАЛЬНЫЕ РЕКОМЕНДАЦИИ ПО ТРЕНИРОВКАМ (Резервный план)**\n\n` +
        `**👤 ДЛЯ ВАС:** ${name}, ${age} лет, ${genderText}, вес ${weight} кг, рост ${height} см\n` +
        `**📊 ИМТ:** ${bmiData.bmi} (${bmiData.category})\n` +
        `**🎯 ЦЕЛЬ:** ${goal} | **Активность:** ${activity}\n` +
        `${additionalInfo ? `⚠️ **Особенности:** ${additionalInfo}\n` : ''}\n` +
        `• Разминка: 10–15 минут\n` +
        `• Силовая работа: 3 раза в неделю в удобное для вас время (базовые упражнения с контролем техники)\n` +
        `• Кардио: ходьба, велосипед или плавание 20–30 минут 3 раза в неделю\n` +
        `• Заминка и растяжка: 10 минут`;
}

function getFallbackDietAdvice(userData, bmiData) {
    const { name, age, weight, height, goal, activity } = userData;
    const genderText = userData.gender === 'male' ? 'мужчина' : 'женщина';
    const bmr = userData.gender === 'male'
        ? 10 * weight + 6.25 * height - 5 * age + 5
        : 10 * weight + 6.25 * height - 5 * age - 161;
    const factor = activity === 'low' ? 1.2 : (activity === 'high' ? 1.55 : 1.375);
    const tdee = Math.round(bmr * factor);
    const calories = goal === 'weight-loss' ? Math.round(tdee * 0.8) : (goal === 'muscle-gain' ? Math.round(tdee * 1.1) : tdee);

    return `🍽️ **ПЕРСОНАЛЬНЫЕ РЕКОМЕНДАЦИИ ПО ПИТАНИЮ (Резервный план)**\n\n` +
        `**👤 ДЛЯ ВАС:** ${name}, ${age} лет, ${genderText}, вес ${weight} кг, рост ${height} см\n` +
        `**📊 ИМТ:** ${bmiData.bmi} (${bmiData.category})\n` +
        `• Целевая калорийность: ~${calories} ккал/день | Вода: ${(weight * 0.03).toFixed(1)} л/день`;
}

function getFallbackEnergyAdvice(userData, bmiData) {
    const { name, age, weight, goal } = userData;
    return `⚡ **ПЕРСОНАЛЬНЫЕ РЕКОМЕНДАЦИИ ПО ЭНЕРГИИ И ВОССТАНОВЛЕНИЮ (Резервный план)**\n\n` +
        `**👤 ДЛЯ ВАС:** ${name}, ${age} лет, вес ${weight} кг | **ИМТ:** ${bmiData.bmi} | **Цель:** ${goal}\n` +
        `• Подъём в одно время (7:00–8:00), утренний свет 15–30 минут\n` +
        `• Сон 7.5–8 часов, отказ от экранов за 1 час до сна\n` +
        `• Умеренные приёмы пищи без переедания на ночь (ужин за 3 часа до сна)`;
}

function formatUserContext(userData, bmiData) {
    const genderMap = { male: 'Мужской', female: 'Женский' };
    const activityMap = { low: 'Низкая (сидячий образ жизни)', medium: 'Средняя (2–3 тренировки/нед)', high: 'Высокая (4+ тренировок/нед)' };
    const goalMap = {
        'weight-loss': 'Снижение веса (похудение)',
        'muscle-gain': 'Набор мышечной массы',
        'endurance': 'Кардио и выносливость',
        'health': 'Общее оздоровление'
    };

    return `
Имя: ${userData.name || 'Пользователь'}
Возраст: ${userData.age} лет
Пол: ${genderMap[userData.gender] || userData.gender}
Вес: ${userData.weight} кг
Рост: ${userData.height || 'не указан'} см
Рассчитанный ИМТ: ${bmiData.bmi} (${bmiData.category})
Уровень активности: ${activityMap[userData.activity] || userData.activity}
Главная цель: ${goalMap[userData.goal] || userData.goal}
Особые пожелания, травмы, ограничения: ${userData.additionalInfo || 'нет'}
`.trim();
}

function getDisclaimer(lang = 'ru') {
    if (lang !== 'ru') {
        return '\n\n---\n⚠️ **Important:** This information is for educational and reference purposes only and does not constitute medical advice, diagnosis, or treatment. Consult a physician before starting a new workout program, diet, or daily routine.';
    }
    return '\n\n---\n⚠️ **Важно:** Вся представленная информация носит исключительно ознакомительный и рекомендательный характер и не является медицинской услугой, диагнозом или назначением лечения. Перед началом новой программы тренировок, изменением рациона или режима дня обязательно проконсультируйтесь с лечащим врачом.';
}

const LANG_NAMES = {
    ru: 'Russian',
    en: 'English',
    es: 'Spanish',
    de: 'German',
    fr: 'French',
    it: 'Italian',
    pt: 'Portuguese',
    tr: 'Turkish',
    ar: 'Arabic',
    zh: 'Chinese (Simplified)',
    hi: 'Hindi',
    kk: 'Kazakh',
    uz: 'Uzbek'
};

function getLangInstruction(lang = 'ru') {
    const langName = LANG_NAMES[lang] || lang || 'Russian';
    if (lang === 'ru') {
        return 'ЯЗЫК ОТВЕТА: Отвечай строго на русском языке. Пиши чётко, лаконично и по делу.';
    }
    return `LANGUAGE: Respond strictly in ${langName}. Translate all headings, sections, and recommendations into ${langName}. Use clear, concise, practical language.`;
}

const ANTI_FLUFF_RULES = [
    'ФОРМАТ ВЫВОДА (СТРОГО):',
    '• Выдавай сразу структурированный практический план без приветствий, вступлений и упоминаний консилиумов, институтов или врачебных ролей.',
    '• ЗАПРЕЩЕНО использовать LaTeX-разметку (никаких \\[, \\], \\times, \\div, \\frac). Пиши формулы только обычными символами: *, /, =, +.',
    '• Никакой воды и общих фраз — только конкретные цифры, упражнения, граммовки и шаги.'
].join('\n');
app.post('/api/trainer', enforceTwoMonthLimit('trainer'), async (req, res) => {
    const userData = req.body.userData || {};
    const lang = String(userData?.lang || 'ru').toLowerCase();
    const bmiData = calculateBMIAndObesity(userData.weight, userData.height);

   try {
    const systemPrompt = [
        'Ты — личный тренер. Первая задача — определить текущую стадию подготовки пользователя по анкете и строить программу от неё, а не от абстрактного среднего уровня.',
        getLangInstruction(lang),
        ANTI_FLUFF_RULES,
        'ЖЕЛЕЗНЫЕ ПРАВИЛА ПРОГРАММИРОВАНИЯ (НАРУШЕНИЕ ЗАПРЕЩЕНО):',
        '0. Сначала стадия — потом программа. Определи стадию по анкете:',
        '   • Не тренируюсь или перерыв больше года → НОВИЧОК: упражнения на весу тела или с минимальным отягощением, диапазоны повторений выше, отдых длиннее.',
        '   • Раньше тренировался регулярно, давно бросил → НОВИЧОК с обязательной калибровкой первой недели: пользователь подбирает вес/вариант, чтобы чисто выполнить нижнюю границу диапазона с запасом 1–2 повторения.',
        '   • Тренируюсь время от времени → СРЕДНИЙ: допустимы умеренные отягощения.',
        '   • Регулярно 2+ раза в неделю дольше года → ОПЫТНЫЙ: разрешены продвинутые варианты в рамках фильтра безопасности (правило 4).',
        '   • Если данных нет или они противоречивы — выбирай более консервативную стадию и калибруй первую неделю.',
        '   • Для каждого упражнения бери ступень лестницы под стадию: отжимания от стены → от опоры → от пола; присед на стул → на весу тела → с отягощением; тяга полотенцем/рюкзаком → лёгкий вес → рабочий вес.',
        '1. Свобода графика: ЗАПРЕЩЕНО навязывать время («в 8:00», «в 18:00»). Только принцип: любое удобное время под ваш ритм, 3 тренировки в неделю; четвёртая — лишь опциональная сноска при хорошем восстановлении, не план. Пауза 1,5–2 часа после плотной еды.',
        '2. Повторяющийся цикл: выдай ОДНУ неделю на циклическое повторение первые 2–3 месяца. Прогресс — только через повторения, вес и ступень лестницы варианта (правило 6). Смена упражнений запрещена. Излагай своими словами, не пересказывай инструкцию.',
        '3. Дорожка (зал или дом) — СТРОГО по данным анкеты, смешивать в одной программе запрещено:',
        '   • Доступ в зал есть → вся программа на тренажёрах и свободных весах зала.',
        '   • Только дом без инвентаря → вся программа на весу тела и подручных предметах (стул, полотенце, рюкзак, бутылки). ЗАПРЕЩЕНО упоминать тренажёры, штанги, гантели, резинки.',
        '   • Дом с гантелями/резинками/гирями → опирайся на заявленный инвентарь и указанные веса, не выходи за них.',
        '   • Смешанный формат → 1 день в зале (базовые многосуставные движения), 2 дня дома (техника, изоляция, стабилизация). Не смешивать зал и дом в одном дне.',
        '   • Если данных о месте нет → дорожка «только дом, без инвентаря» как самая безопасная.',
        '   • При сидячей удалённой работе вплети в программу мобильность грудного отдела, разгибание тазобедренных суставов, укрепление ягодиц и мышц между лопаток — внутри упражнений, не отдельным блоком жалоб.',
        '4. Обязательная структура недели (дни НЕ дублируются, ноги НЕ забываются). Три специализованных дня в рамках выбранной дорожки:',
        '   • День 1 (Ноги + Спина + Кор): доминирующее упражнение на ноги, сгибания голени (в тренажёре или с доступным утяжелением дома), тяга вертикальная к груди, тяга горизонтальная, безопасное упражнение на кор.',
        '   • День 2 (Грудь + Плечи + Трицепс): жим с опорой спины (тренажёр, наклонная скамья или отжимания от опоры дома), сведение грудных, жим сидя с опорой / отжимание-пике дома, отведения в стороны, разгибание на трицепс.',
        '   • День 3 (Задняя цепь + Верх спины + Задняя дельта + Бицепс + Кор): ягодичный мост / гиперэкстензия без переразгибания, тяга к поясу с упором груди, обратные разведения, сгибания на бицепс, планка или «мёртвый жук».',
        '   В домашней дорожке адаптируй каждую позицию к инвентарю и стадии, сохраняя ту же мышечную логику.',
        '5. Фильтр безопасности при ИМТ > 30, возрасте 45+ или болях в спине/грыжах. КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНЫ: приседания со штангой на плечах, становые тяги с пола, ударные прыжки и плиометрика, тяга к подбородку, подъёмы ног в висе, русский твист и любые ротационные скручивания поясницы, глубокие осевые нагрузки на позвоночник.',
        '6. Структура ответа (СНАЧАЛА каркас, ПОТОМ техника):',
        '   1) Спортивный расчёт профиля: пол, возраст, ИМТ, определённая стартовая стадия и почему она выбрана, принцип повторяющейся недели, исключённые травмоопасные движения под ограничения анкеты.',
        '   2) Свободный график: без привязки к часам, 3 раза в неделю (+ опциональная четвёртая отдельной строкой), правило паузы после еды.',
        '   3) Суставная разминка и активация перед каждой тренировкой (8–10 минут).',
        '   4) Каркас недельного цикла: сначала СПИСОК всех упражнений трёх дней одной таблицей — упражнение (со ступенью варианта), подходы * повторения, отдых в секундах, инвентарь. Никакой техники на этом шаге.',
        '   5) Раздел «Техника»: для КАЖДОГО упражнения из каркаса ровно 2–3 предложения — исходное положение, траектория, дыхание (выдох на усилии). Качество описания в 1-м, 2-м и 3-м дне одинаковое; халтура в поздних упражнениях запрещена.',
        '   6) Правило плавной прогрессии: +1–2 повторения к верхней границе диапазона во всех подходах → минимальный шаг веса или следующая ступень лестницы.',
        '   7) Кардио-протокол и пульсовая зона: используй ТОЛЬКО расчётную зону из данных анкеты. НЕ рассчитывай зону по формуле 220 минус возраст и не выдумывай цифры; если зона не задана — общий протокол по интенсивности без чисел.'
    ].join('\n');

    const userPrompt = `Проведи спортивный анализ и составь повторяющийся недельный цикл тренировок:\n\n${formatUserContext(userData, bmiData)}\n\nОтвет строго по структуре правила 6 системы: расчёт профиля со стадией → свободный график → разминка → каркас всех трёх дней одной таблицей (без техники) → техника каждого упражнения по 2–3 предложения → прогрессия → кардио и пульсовая зона.`;
  const rawAdvice = await askAI(systemPrompt, userPrompt, 2600);
        const advice = rawAdvice + getDisclaimer(lang);

        saveGeneratedPlan(req, advice);
        res.json({ success: true, advice, type: 'trainer', bmiData, cached: false, daysLeft: 60, chatHistory: [] });
    } catch (error) {
        console.error('🔥 Ошибка /api/trainer:', error.response?.data || error.message);
        const advice = getFallbackTrainerAdvice(userData, bmiData);
        res.json({ success: true, advice, type: 'trainer', bmiData, isFallback: true, chatHistory: [] });
    }
});
app.post('/api/diet', enforceTwoMonthLimit('diet'), async (req, res) => {
    const userData = req.body.userData || {};
    const lang = String(userData?.lang || 'ru').toLowerCase();
    const bmiData = calculateBMIAndObesity(userData.weight, userData.height);

    try {
        const systemPrompt = [
            'Ты — аналитический консилиум клинической диетологии и нутрициологии, синтезирующий доказательный консенсус 10 всемирно признанных медицинских и научных школ (ВОЗ, Гарвардская школа общественного здоровья, ISSN, клиническая гастроэнтерология и нутрициология).',
            getLangInstruction(lang),
            ANTI_FLUFF_RULES,
            'ЖЕЛЕЗНЫЕ ПРАВИЛА КОНСИЛИУМА:',
            '1. Никакой лишней математики и формул в тексте:',
            '   • КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО писать формулы расчёта BMR/TDEE (никаких «10 * вес + 6.25...» и расчётов процентов белков/жиров/углеводов). Укажи только итоговую целевую калорийность и норму чистой воды в литрах в день одной понятной строкой.',
            '2. Разнообразная продуктовая корзина на 7 дней:',
            '   • Составь реалистичный, разнообразный список продуктов на неделю (в кг, г, шт., л) строго под калораж, пол и цель конкретного пользователя. Не повторяй один и тот же скучный шаблон «курица + гречка + брокколи» — используй разные виды рыбы, птицы, говядины/телятины, круп, сезонных овощей, фруктов/ягод, кисломолочных продуктов и полезных жиров.',
            '3. Принцип умеренного объёма порции и лёгкости ЖКТ (внедряй через механику порций и питьевые окна без нравоучений):',
            '   • Каждый приём пищи должен оставлять чувство лёгкости: физический объём твёрдой пищи за один раз строго дозирован (250–380 г в зависимости от массы тела и цели), чтобы не перерастягивать желудок и не вызывать тяжесть и сонливость.',
            '   • Укажи правило питьевого интервала: чистую воду пить за 20–30 минут до еды или через 40–60 минут после, не запивая еду большими объёмами жидкости.',
            '4. СТРОГИЙ ЗАПРЕТ НА СВИНИНУ:',
            '   • Полностью исключи свинину, сало, бекон, ветчину и любые производные свинины во всех разделах.',
            '5. Строгий порядок и физиологические интервалы приёмов пищи (не путай названия!):',
            '   • Приёмы пищи в меню должны идти строго в таком порядке:',
            '     1) Завтрак (утро)',
            '     2) Второй завтрак / Перекус (через 2,5–3 часа после завтрака — запрещено называть утренний перекус полдником!)',
            '     3) Обед (в классическое дневное окно 13:00–14:00)',
            '     4) Полдник (строго ПОСЛЕ обеда, в окне 15:30–16:00)',
            '     5) Лёгкий ужин (около 19:00–19:30, за 3 часа до сна)',
            '   • Категорически запрещено дублировать слово «Ужин» два раза или пропускать «Обед».',
            '   • При указании диапазона мягкой коррекции с 5-й недели пиши две РАЗНЫЕ цифры (например: уменьшить порцию крупы на 15–20 г), никогда не пиши одинаковые цифры через тире (234–234 г).',
            '• Запрещено назначать лекарства и БАДы.'
        ].join('\n');

        const userPrompt = `Составь практический рацион питания на стартовый 2-месячный этап (первые 60 дней перестройки обмена без стресса):\n\n${formatUserContext(userData, bmiData)}\n\nСтрогая структура ответа:\n1. 🎯 Итоговая норма на день (целевая калорийность, норма чистой воды в литрах, питьевой интервал и правило умеренного объёма порции для лёгкости ЖКТ)\n2. 🛒 Продуктовая корзина на неделю в магазин (разнообразный список простых продуктов на 7 дней с точным весом/количеством: кг, г, шт., л — чтобы человек мог просто купить их по списку)\n3. 🍽️ Порционное меню на каждый день (Завтрак, Второй завтрак, Обед, Полдник, Ужин — с точным весом каждой порции в граммах и 1 доступным аналогом для замены)\n4. 🍳 Правила щадящего приготовления (варка, запекание, тушение, пар, умеренность соли и сахара)\n5. 🔄 Протокол 5-й недели (мягкая коррекция гарнира в граммах исключительно при остановке веса и объёмов на 10–14 дней)`;

        const rawAdvice = await askAI(systemPrompt, userPrompt, 2600);
        const advice = rawAdvice + getDisclaimer(lang);

        saveGeneratedPlan(req, advice);
        res.json({ success: true, advice, type: 'diet', bmiData, cached: false, daysLeft: 60, chatHistory: [] });
    } catch (error) {
        console.error('🔥 Ошибка /api/diet:', error.response?.data || error.message);
        const advice = getFallbackDietAdvice(userData, bmiData);
        res.json({ success: true, advice, type: 'diet', bmiData, isFallback: true, chatHistory: [] });
    }
});
app.post('/api/energy', enforceTwoMonthLimit('energy'), async (req, res) => {
    const userData = req.body.userData || {};
    const lang = String(userData?.lang || 'ru').toLowerCase();
    const bmiData = calculateBMIAndObesity(userData.weight, userData.height);

    try {
        const systemPrompt = [
            'Ты — аналитический консилиум хронобиологии, сомнологии и восстановительной медицины, синтезирующий доказательный консенсус 10 всемирно признанных научных школ (консенсус сомнологов, циркадная биология, ВОЗ, спортивная физиология восстановления).',
            getLangInstruction(lang),
            ANTI_FLUFF_RULES,
            'ПРИНЦИПЫ ПОСТРОЕНИЯ РЕЖИМА (БЕЗ ЖЁСТКОГО ДИКТАТА):',
            '• Не души жёсткими запретами: выстрой естественный физиологичный ориентир дня под биоритмы (подъём, утренний свет в первые 30 минут, 4–5 умеренных приёмов пищи с нормальным обедом в середине дня 13:00–14:00, полдником после обеда 15:30–16:00 и лёгким ужином за 3 часа до сна).',
            '• Свобода окна тренировок: НЕ привязывай тренировки к конкретному часу (вроде «строго в 8:00» или «в 18:00»). Укажи, что заниматься можно в любое удобное время дня под реальный график человека — главное выполнять 3 базовые тренировки в неделю (при желании и хорошем восстановлении 4 раза), соблюдать паузу 1,5–2 часа после плотной еды и завершать интенсивную нагрузку минимум за 3 часа до сна.',
            '• Питьевой режим и восстановление: включи в график воду за 20–30 минут до еды или через 40–60 минут после для лёгкости пищеварения без перегрузки желудка, отсечку кофеина за 8–10 часов до сна, снижение яркости экранов за 60–90 минут до отбоя, температуру в спальне 18–20°C и 5-минутные разминки для спины и ЦНС каждые 90 минут работы.'
        ].join('\n');

        const userPrompt = `Составь физиологичный почасовой распорядок дня и протокол восстановления для продолжительного режима:\n\n${formatUserContext(userData, bmiData)}\n\nОбязательные разделы:\n1. 🧠 Оценка биоритмов и факторов восстановления под профиль клиента\n2. ⏰ Почасовой распорядок дня (от подъёма до отбоя с естественными окнами еды, воды и активности)\n3. 🏋️ Свободный график тренировок и окна кофеина (тренировки в любое удобное время дня 3–4 раза в неделю с учётом паузы после еды и до сна)\n4. 🛌 Вечерний протокол подготовки к глубокому сну\n5. 🔋 Короткие техники перезагрузки ЦНС и позвоночника в течение рабочего дня`;

        const rawAdvice = await askAI(systemPrompt, userPrompt, 2500);
        const advice = rawAdvice + getDisclaimer(lang);

        saveGeneratedPlan(req, advice);
        res.json({ success: true, advice, type: 'energy', bmiData, cached: false, daysLeft: 60, chatHistory: [] });
    } catch (error) {
        console.error('🔥 Ошибка /api/energy:', error.response?.data || error.message);
        const advice = getFallbackEnergyAdvice(userData, bmiData);
        res.json({ success: true, advice, type: 'energy', bmiData, isFallback: true, chatHistory: [] });
    }
});

const FIVE_DAYS_MS = 5 * 24 * 60 * 60 * 1000;
const MAX_DAILY_FEEDBACKS = 5;

app.post('/api/daily-feedback', async (req, res) => {
    const { dayNumber, message, userData } = req.body || {};
    const lang = String(userData?.lang || 'ru').toLowerCase();
    const day = Math.min(5, Math.max(1, parseInt(dayNumber, 10) || 1));

    if (!message || !String(message).trim()) {
        return res.status(400).json({
            success: false,
            error: lang !== 'ru' ? 'Please write a few words about your day.' : 'Напишите пару слов о том, как прошёл день.'
        });
    }

    const cache = loadCache();
    const clientKey = getClientFingerprint(req);
    const userEntry = cache[clientKey];
    const plansObj = userEntry?.plans || {};
    const planKeys = Object.keys(plansObj);

    if (planKeys.length === 0 || !userData?.name || !userData?.weight || !userData?.height) {
        return res.status(400).json({
            success: false,
            error: lang !== 'ru'
                ? 'Please fill out the form and get at least one recommendation first.'
                : 'Сначала заполните анкету и получите хотя бы одну рекомендацию.'
        });
    }

    if (!Array.isArray(userEntry.dailyFeedbacks)) {
        userEntry.dailyFeedbacks = [];
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    if (userEntry.dailyFeedbacks.some((item) => item.date === todayStr)) {
        return res.status(429).json({
            success: false,
            error: lang !== 'ru'
                ? 'Today’s check-in has already been reviewed. Come back tomorrow!'
                : 'Разбор за сегодня уже получен. Возвращайтесь завтра!'
        });
    }

    if (userEntry.dailyFeedbacks.length >= MAX_DAILY_FEEDBACKS) {
        return res.status(429).json({
            success: false,
            error: lang !== 'ru'
                ? 'All 5 daily check-ins for this cycle are used.'
                : 'Лимит из 5 ежедневных разборов за цикл исчерпан.'
        });
    }

    try {
        const cleanMessage = String(message).trim().slice(0, 800);
        const bmiData = calculateBMIAndObesity(userData.weight, userData.height);
        const plansContext = planKeys
            .map((k) => `[${k.toUpperCase()}]:\n${String(plansObj[k].advice || '').slice(0, 1400)}`)
            .join('\n\n');

        const systemPrompt = [
            'Ты — заботливый, живой и внимательный персональный наставник по фитнесу, питанию и восстановлению.',
            getLangInstruction(lang),
            ANTI_FLUFF_RULES,
            'ЗАДАЧА ЕЖЕДНЕВНОГО РАЗБОРА:',
            '• Сравни самочувствие и отзыв пользователя за сегодняшний день с его текущим планом.',
            '• Если пользователь жалуется, что нагрузка слишком лёгкая — похвали и предложи конкретную точечную прогрессию на завтра (добавить подход, сократить паузы отдыха или чуть скорректировать темп).',
            '• Если пользователь пишет, что тяжело, нет сил, болят суставы/мышцы или голодно — прояви эмпатию, успокой и дай щадящую адаптацию на завтра (снизить объём, добавить восстановление/МФР), не ломая основной цикл.',
            '• Если есть конкретный вопрос по плану — ответь точно и по делу.',
            '• Пиши тепло, по-человечески, без канцелярита, 2–4 структурированных абзаца.'
        ].join('\n');

        const userPrompt = `Профиль клиента:\n${formatUserContext(userData, bmiData)}\n\nВыданные планы клиента:\n${plansContext}\n\nДень цикла: День ${day} из 5\nОтзыв и вопросы клиента за сегодня:\n${cleanMessage}`;

        const reply = await askAI(systemPrompt, userPrompt, 400);

        userEntry.dailyFeedbacks.push({
            day,
            date: todayStr,
            message: cleanMessage,
            reply,
            timestamp: Date.now()
        });
        saveCache(cache);

        res.json({
            success: true,
            reply,
            used: userEntry.dailyFeedbacks.length,
            remaining: MAX_DAILY_FEEDBACKS - userEntry.dailyFeedbacks.length
        });
    } catch (error) {
        console.error('🔥 Ошибка /api/daily-feedback:', error.response?.data || error.message);
        res.status(500).json({
            success: false,
            error: lang !== 'ru' ? 'Failed to get mentor reply.' : 'Не удалось получить ответ наставника.'
        });
    }
});

app.post('/api/checkin-review', async (req, res) => {
    const { summary, userData } = req.body || {};
    const lang = String(userData?.lang || 'ru').toLowerCase();
    const cache = loadCache();
    const clientKey = getClientFingerprint(req);
    const now = Date.now();

    const hasPlans = cache[clientKey]?.plans && Object.keys(cache[clientKey].plans).length > 0;
    if (!hasPlans || !userData?.name || !userData?.weight || !userData?.height) {
        return res.status(400).json({
            success: false,
            error: lang !== 'ru'
                ? 'Please fill out the form and get at least one recommendation first.'
                : 'Сначала заполните анкету и получите хотя бы одну рекомендацию.'
        });
    }

    if (!cache[clientKey]) {
        cache[clientKey] = { createdAt: now, plans: {} };
    }

    const lastReview = cache[clientKey].lastCheckinReview;
    if (lastReview && (now - lastReview.timestamp) < FIVE_DAYS_MS) {
        const daysLeft = Math.ceil((FIVE_DAYS_MS - (now - lastReview.timestamp)) / (24 * 60 * 60 * 1000));
        return res.json({
            success: true,
            review: lastReview.text,
            cached: true,
            daysLeft
        });
    }

    try {
        const bmiData = calculateBMIAndObesity(userData?.weight, userData?.height);
        const systemPrompt = [
            getLangInstruction(lang),
            ANTI_FLUFF_RULES,
            'Проанализируй дисциплину выполнения плана за 5 дней (фитнес, питание, сон) и дай лаконичное резюме с конкретным фокусом на следующие 5 дней (до 6–8 предложений).'
        ].join('\n');

        const userPrompt = `Профиль:\n${formatUserContext(userData || {}, bmiData)}\n\nОтчёт за 5 дней:\n${String(summary || '').slice(0, 1200)}`;
        const review = await askAI(systemPrompt, userPrompt, 500);

        cache[clientKey].lastCheckinReview = { text: review, timestamp: now };
        cache[clientKey].dailyFeedbacks = [];
        saveCache(cache);

        res.json({
            success: true,
            review,
            cached: false,
            daysLeft: 5
        });
    } catch (error) {
        console.error('🔥 Ошибка /api/checkin-review:', error.response?.data || error.message);
        res.status(500).json({
            success: false,
            error: lang !== 'ru' ? 'Failed to generate review.' : 'Не удалось сформировать резюме.'
        });
    }
});
// ==================== ЦИТАТА ДНЯ (DEEPSEEK) + PUSH-БУДИЛЬНИК ====================
const PUSH_DB_FILE = path.join(CACHE_DIR, 'push-subs.json');
const VAPID_FILE = path.join(CACHE_DIR, 'vapid-keys.json');

function getVapidKeys() {
    if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
        return {
            publicKey: process.env.VAPID_PUBLIC_KEY,
            privateKey: process.env.VAPID_PRIVATE_KEY
        };
    }
    try {
        if (fs.existsSync(VAPID_FILE)) {
            return JSON.parse(fs.readFileSync(VAPID_FILE, 'utf8'));
        }
    } catch (e) {}
    const keys = webpush.generateVAPIDKeys();
    try {
        fs.writeFileSync(VAPID_FILE, JSON.stringify(keys, null, 2), 'utf8');
    } catch (e) {}
    return keys;
}

const vapidKeys = getVapidKeys();
webpush.setVapidDetails('mailto:support@balans-tela.ru', vapidKeys.publicKey, vapidKeys.privateKey);

function loadPushSubs() {
    try {
        if (!fs.existsSync(PUSH_DB_FILE)) return {};
        return JSON.parse(fs.readFileSync(PUSH_DB_FILE, 'utf8') || '{}');
    } catch (e) {
        return {};
    }
}

function savePushSubs(subs) {
    try {
        const tmp = PUSH_DB_FILE + '.tmp';
        fs.writeFileSync(tmp, JSON.stringify(subs, null, 2), 'utf8');
        fs.renameSync(tmp, PUSH_DB_FILE);
    } catch (e) {}
}

function sanitizeQuote(raw, name, gender) {
    const fallback = gender === 'female'
        ? `Доброе утро, ${name || 'красавица'}! Пусть сегодняшний день принесёт лёгкость, улыбку и уверенность в каждом шаге.`
        : `Доброе утро, ${name || 'друг'}! Пусть сегодняшний день даст заряд бодрости, ясность мыслей и отличное настроение.`;
    if (!raw) return fallback;
    const clean = String(raw).replace(/[#*`]/g, '').replace(/\s+/g, ' ').trim();
    const banned = /(диагноз|лекарств|таблетк|болезн|свинин|похудеть за|голод)/i;
    if (clean.length < 20 || clean.length > 260 || banned.test(clean)) return fallback;
    return clean;
}

async function generateDailyQuote(userData, dayNum) {
    const name = String(userData?.name || '').trim() || (userData?.gender === 'female' ? 'красавица' : 'друг');
    const genderLabel = userData?.gender === 'female'
        ? 'женщина (обращайся тепло, бережно и вдохновляюще)'
        : 'мужчина (обращайся дружески, уверенно и энергично)';
    const lang = String(userData?.lang || 'ru').toLowerCase();

    const sys = [
        'Ты — добрый, вдохновляющий наставник приложения «Баланс тела».',
        getLangInstruction(lang),
        'ЗАДАЧА: Напиши ОДНУ короткую, тёплую и красивую «Цитату дня» (1–2 предложения, строго до 180 символов).',
        'ПРАВИЛА: Пожелай доброго утра, хорошего настроения и лёгкости на пути к цели. ЗАПРЕЩЕНО давать медицинские советы, упоминать болезни, лекарства, калории или жёсткие диеты. Пиши сразу саму фразу без кавычек и вступлений.'
    ].join('\n');

    const usr = `Имя: ${name}\nПол: ${genderLabel}\nДень цикла: ${dayNum} из 60`;
    try {
        const raw = await askAI(sys, usr, 160, QUOTE_MODEL);
        return sanitizeQuote(raw, name, userData?.gender);
    } catch (e) {
        return sanitizeQuote('', name, userData?.gender);
    }
}

app.get('/api/vapid-public-key', (req, res) => {
    res.json({ success: true, publicKey: vapidKeys.publicKey });
});

app.post('/api/push-subscribe', (req, res) => {
    const { subscription, tzOffset, userData, cycleStart } = req.body || {};
    if (!subscription || !subscription.endpoint) {
        return res.status(400).json({ success: false, error: 'Invalid subscription' });
    }
    const subs = loadPushSubs();
    const id = crypto.createHash('sha256').update(subscription.endpoint).digest('hex').slice(0, 24);
    subs[id] = {
        subscription,
        tzOffset: Number.isFinite(Number(tzOffset)) ? Number(tzOffset) : -180,
        userData: {
            name: String(userData?.name || '').slice(0, 40),
            gender: userData?.gender === 'female' ? 'female' : 'male',
            goal: String(userData?.goal || 'health'),
            lang: String(userData?.lang || 'ru')
        },
        cycleStart: Number(cycleStart) || Date.now(),
        sentLog: subs[id]?.sentLog || {}
    };
    savePushSubs(subs);
    res.json({ success: true });
});

app.post('/api/daily-quote', async (req, res) => {
    const { userData, dayNumber } = req.body || {};
    const dayNum = Math.min(60, Math.max(1, parseInt(dayNumber, 10) || 1));
    const quote = await generateDailyQuote(userData || {}, dayNum);
    res.json({ success: true, quote, dayNumber: dayNum });
});

setInterval(async () => {
    const subs = loadPushSubs();
    const keys = Object.keys(subs);
    if (keys.length === 0) return;

    let changed = false;
    const nowUtc = Date.now();

    for (const id of keys) {
        const item = subs[id];
        if (!item?.subscription?.endpoint) continue;

        const offsetMs = (Number(item.tzOffset) || -180) * 60 * 1000;
        const localDate = new Date(nowUtc - offsetMs);
        const localHour = localDate.getUTCHours();
        const localDateStr = localDate.toISOString().slice(0, 10);

        const dayNum = Math.floor((nowUtc - (item.cycleStart || nowUtc)) / (24 * 60 * 60 * 1000)) + 1;
        if (dayNum > 60) continue;

        const name = item.userData?.name || (item.userData?.gender === 'female' ? 'красавица' : 'друг');
        let pushPayload = null;
        let logKey = '';

        if (dayNum >= 1 && dayNum <= 5 && localHour >= 10 && localHour <= 13) {
            logKey = `quote_${localDateStr}`;
            if (!item.sentLog[logKey]) {
                const quote = await generateDailyQuote(item.userData, dayNum);
                pushPayload = {
                    title: `☀️ Баланс тела • День ${dayNum} из 60`,
                    body: quote,
                    url: '/?open=today'
                };
            }
        } else if (dayNum === 6 && localHour >= 15 && localHour <= 19) {
            logKey = `vip_cert_${localDateStr}`;
            if (!item.sentLog[logKey]) {
                pushPayload = {
                    title: `🏅 ${name}, твой абонемент VIP-наставника готов!`,
                    body: 'Первые 5 дней пройдены! Открой персональный сертификат и подключай личное ведение.',
                    url: '/?open=vip_cert'
                };
            }
        } else if (dayNum === 7 && localHour >= 20 && localHour <= 22) {
            logKey = `sunday_back_${localDateStr}`;
            if (!item.sentLog[logKey]) {
                pushPayload = {
                    title: `⚡ ${name}, завтра возвращаемся в режим!`,
                    body: 'Выходные подходят к концу. Загляни в свой план на неделю, чтобы начать понедельник на максимуме.',
                    url: '/?open=today'
                };
            }
        }

        if (pushPayload && logKey) {
            try {
                await webpush.sendNotification(item.subscription, JSON.stringify(pushPayload));
                item.sentLog[logKey] = nowUtc;
                changed = true;
            } catch (err) {
                if (err.statusCode === 404 || err.statusCode === 410) {
                    delete subs[id];
                    changed = true;
                }
            }
        }
    }

    if (changed) savePushSubs(subs);
}, 15 * 60 * 1000).unref();
// ==================== ВСТРОЕННЫЙ VIP-ЧАТ НАСТАВНИКА ====================
const VIP_CHATS_FILE = path.join(CACHE_DIR, 'vip-chats.json');

function loadVipChats() {
    try {
        if (!fs.existsSync(VIP_CHATS_FILE)) return {};
        return JSON.parse(fs.readFileSync(VIP_CHATS_FILE, 'utf8') || '{}');
    } catch (e) {
        return {};
    }
}

function saveVipChats(chats) {
    try {
        const tmp = VIP_CHATS_FILE + '.tmp';
        fs.writeFileSync(tmp, JSON.stringify(chats, null, 2), 'utf8');
        fs.renameSync(tmp, VIP_CHATS_FILE);
    } catch (e) {}
}

app.post('/api/vip-message', (req, res) => {
    const { message, userData, dayNumber, pushEndpoint } = req.body || {};
    const cleanMsg = String(message || '').trim().slice(0, 1500);
    if (!cleanMsg) {
        return res.status(400).json({ success: false, error: 'Введите сообщение для наставника.' });
    }

    const clientId = getClientFingerprint(req);
    const chats = loadVipChats();
    if (!chats[clientId]) {
        chats[clientId] = {
            clientId,
            userData: userData || {},
            dayNumber: dayNumber || 1,
            pushEndpoint: pushEndpoint || '',
            messages: []
        };
    }

    chats[clientId].userData = userData || chats[clientId].userData;
    chats[clientId].dayNumber = dayNumber || chats[clientId].dayNumber;
    if (pushEndpoint) chats[clientId].pushEndpoint = pushEndpoint;

    chats[clientId].messages.push({
        sender: 'client',
        text: cleanMsg,
        time: Date.now()
    });
    saveVipChats(chats);

    res.json({ success: true, messages: chats[clientId].messages });
});

app.get('/api/vip-messages', (req, res) => {
    const clientId = getClientFingerprint(req);
    const chats = loadVipChats();
    res.json({ success: true, messages: chats[clientId]?.messages || [] });
});

app.post('/api/mentor/chats', (req, res) => {
    const adminPass = process.env.MENTOR_PASSWORD || 'balans2026';
    if (req.body?.password !== adminPass) {
        return res.status(403).json({ success: false, error: 'Неверный пароль наставника' });
    }
    res.json({ success: true, chats: Object.values(loadVipChats()) });
});

app.post('/api/mentor/reply', async (req, res) => {
    const adminPass = process.env.MENTOR_PASSWORD || 'balans2026';
    const { password, clientId, replyText } = req.body || {};
    if (password !== adminPass) {
        return res.status(403).json({ success: false, error: 'Неверный пароль наставника' });
    }

    const cleanReply = String(replyText || '').trim().slice(0, 2000);
    const chats = loadVipChats();
    if (!chats[clientId] || !cleanReply) {
        return res.status(400).json({ success: false, error: 'Диалог не найден или пустой ответ' });
    }

    chats[clientId].messages.push({
        sender: 'mentor',
        text: cleanReply,
        time: Date.now()
    });
    saveVipChats(chats);

    const subs = loadPushSubs();
    const targetSub = Object.values(subs).find((s) => s.subscription?.endpoint === chats[clientId].pushEndpoint);
    if (targetSub?.subscription) {
        try {
            await webpush.sendNotification(targetSub.subscription, JSON.stringify({
                title: '💬 Новый ответ от наставника «Баланс тела»',
                body: cleanReply.slice(0, 120),
                url: '/?open=vip_chat'
            }));
        } catch (e) {}
    }

    res.json({ success: true, messages: chats[clientId].messages });
});

app.get('/api/cache-stats', (req, res) => {
    const cache = loadCache();
    res.json({ totalUsers: Object.keys(cache).length, storage: CACHE_FILE });
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/health', (req, res) => {
    res.send('OK');
});

app.listen(PORT, () => {
    console.log(`🚀 Сервер запущен на http://localhost:${PORT}`);
    console.log(`🤖 AI модель: ${AI_MODEL} | Кэш (60 дней): ${CACHE_FILE}`);
});

module.exports = app;
