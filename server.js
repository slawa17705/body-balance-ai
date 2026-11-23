const express = require('express');
const cors = require('cors');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.set('trust proxy', true);
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// ==================== ХРАНИЛИЩЕ КЭША НА 60 ДНЕЙ ====================

const TWO_MONTHS_MS = 60 * 24 * 60 * 60 * 1000; // 60 дней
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
        fs.writeFileSync(CACHE_FILE, JSON.stringify(cacheObj, null, 2), 'utf8');
    } catch (e) {
        console.error('Ошибка записи кэша:', e.message);
    }
}

function getClientFingerprint(req) {
    const deviceId = String(req.body?.deviceId || '').trim();
    const rawIp = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const cleanIp = String(rawIp).split(',')[0].trim();

    // Привязка к уникальному ID устройства (если передан) и подсети/IP
    const keySource = deviceId ? `dev_${deviceId}` : `ip_${cleanIp}`;
    return crypto.createHash('sha256').update(keySource).digest('hex').slice(0, 24);
}

// ==================== AI НАСТРОЙКИ (PROXYAPI) ====================

const AI_ENDPOINT = "https:" + "//" + "api." + "proxyapi.ru" + "/v1/chat/completions";
const AI_MODEL = "gpt-4o-mini";

function getAiKey() {
    return process.env.PROXY_API_KEY || process.env.OPENROUTER_API_KEY || "";
}

app.get('/api/get-ai-key', (req, res) => {
    res.json({
        success: true,
        useProxy: true,
        configured: Boolean(getAiKey()),
        model: AI_MODEL,
        cacheLocation: CACHE_FILE
    });
});

async function askAI(systemPrompt, userPrompt) {
    const apiKey = getAiKey();
    if (!apiKey) {
        throw new Error('API ключ PROXY_API_KEY не настроен на сервере');
    }

    const response = await axios.post(
        AI_ENDPOINT,
        {
            model: AI_MODEL,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
            ],
            max_tokens: 2500,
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

// ==================== MIDDLEWARE БЛОКИРОВКИ НА 60 ДНЕЙ ====================

function enforceTwoMonthLimit(specialistType) {
    return (req, res, next) => {
        const cache = loadCache();
        const clientKey = getClientFingerprint(req);
        const now = Date.now();

        if (!cache[clientKey]) {
            cache[clientKey] = { createdAt: now, plans: {} };
        }

        const existingPlan = cache[clientKey].plans?.[specialistType];

        if (existingPlan && (now - existingPlan.timestamp) < TWO_MONTHS_MS) {
            const daysLeft = Math.ceil((TWO_MONTHS_MS - (now - existingPlan.timestamp)) / (24 * 60 * 60 * 1000));
            console.log(`🔒 Выдан сохранённый план (${specialistType}) для ${clientKey.slice(0, 8)}, осталось ${daysLeft} дн.`);
            return res.json({
                success: true,
                advice: existingPlan.advice,
                type: specialistType,
                cached: true,
                daysLeft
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
        userData: req.body?.userData || {}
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
        `• Силовая работа: 2–3 раза в неделю (базовые упражнения с контролем техники)\n` +
        `• Кардио: ходьба, велосипед или плавание 30–45 минут 2–3 раза в неделю\n` +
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
        `• Целевая калорийность: ~${calories} ккал/день\n` +
        `• Белки: ${Math.round(weight * 1.8)} г | Жиры: ${Math.round(weight * 0.9)} г | Вода: ${Math.round(weight * 30)} мл`;
}

function getFallbackEnergyAdvice(userData, bmiData) {
    const { name, age, weight, goal } = userData;
    return `⚡ **ПЕРСОНАЛЬНЫЕ РЕКОМЕНДАЦИИ ПО ЭНЕРГИИ И ВОССТАНОВЛЕНИЮ (Резервный план)**\n\n` +
        `**👤 ДЛЯ ВАС:** ${name}, ${age} лет, вес ${weight} кг | **ИМТ:** ${bmiData.bmi} | **Цель:** ${goal}\n` +
        `• Подъём в одно время (7:00–8:00), утренний свет 15 минут\n` +
        `• Сон 7.5–8 часов, отказ от экранов за 1 час до сна\n` +
        `• Дыхательная гимнастика и прогулка на свежем воздухе 30 минут в день`;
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

// ==================== ЭНДПОИНТЫ AI-СПЕЦИАЛИСТОВ (С ЛИМИТОМ 60 ДНЕЙ) ====================

app.post('/api/trainer', enforceTwoMonthLimit('trainer'), async (req, res) => {
    const userData = req.body.userData || {};
    const bmiData = calculateBMIAndObesity(userData.weight, userData.height);

    try {
        const systemPrompt = 'Ты профессиональный персональный фитнес-тренер и специалист по ЛФК/реабилитации с 15-летним опытом. Отвечай чётко, структурированно и по делу, без лишней воды. Обязательно учитывай ИМТ, возраст, травмы и ограничения клиента.';
        const userPrompt = `Составь персональную программу тренировок для клиента:\n\n${formatUserContext(userData, bmiData)}\n\nСтруктура ответа:\n1. 📊 Краткий анализ состояния и ИМТ\n2. ⚠️ Меры безопасности и противопоказания (с учётом травм/возраста)\n3. 📅 Недельный план тренировок (упражнения, подходы, повторения, отдых)\n4. 🚴 Рекомендации по кардио и пульсовым зонам\n5. 💡 Практические советы на первую неделю`;

        const advice = await askAI(systemPrompt, userPrompt);
        saveGeneratedPlan(req, advice);
        res.json({ success: true, advice, type: 'trainer', bmiData, cached: false, daysLeft: 60 });
    } catch (error) {
        console.error('🔥 Ошибка /api/trainer:', error.response?.data || error.message);
        const advice = getFallbackTrainerAdvice(userData, bmiData);
        res.json({ success: true, advice, type: 'trainer', bmiData, isFallback: true });
    }
});

app.post('/api/diet', enforceTwoMonthLimit('diet'), async (req, res) => {
    const userData = req.body.userData || {};
    const bmiData = calculateBMIAndObesity(userData.weight, userData.height);

    try {
        const systemPrompt = 'Ты опытный врач-диетолог и нутрициолог. Отвечай чётко, структурированно и по делу, без лишней воды. Составляй персональные планы питания на русском языке с расчётом калорий, БЖУ и воды, учитывая ИМТ, цель и ограничения.';
        const userPrompt = `Составь персональный план питания для клиента:\n\n${formatUserContext(userData, bmiData)}\n\nСтруктура ответа:\n1. 📊 Расчёт суточной калорийности и БЖУ (белки, жиры, углеводы, вода)\n2. 🥗 Ключевые принципы питания под его цель и ограничения\n3. 🛒 Список рекомендуемых продуктов и продуктов, которые стоит ограничить\n4. 📋 Подробный примерный рацион на день (завтрак, обед, перекус, ужин с граммовками)\n5. 💡 Советы по соблюдению режима без срывов`;

        const advice = await askAI(systemPrompt, userPrompt);
        saveGeneratedPlan(req, advice);
        res.json({ success: true, advice, type: 'diet', bmiData, cached: false, daysLeft: 60 });
    } catch (error) {
        console.error('🔥 Ошибка /api/diet:', error.response?.data || error.message);
        const advice = getFallbackDietAdvice(userData, bmiData);
        res.json({ success: true, advice, type: 'diet', bmiData, isFallback: true });
    }
});

app.post('/api/energy', enforceTwoMonthLimit('energy'), async (req, res) => {
    const userData = req.body.userData || {};
    const bmiData = calculateBMIAndObesity(userData.weight, userData.height);

    try {
        const systemPrompt = 'Ты эксперт по циркадным ритмам, нейробиологии сна, управлению энергией и восстановлению. Отвечай чётко, структурированно и по делу, без лишней воды.';
        const userPrompt = `Составь персональный распорядок дня и программу восстановления энергии для клиента:\n\n${formatUserContext(userData, bmiData)}\n\nСтруктура ответа:\n1. ⏰ Оптимальный почасовой распорядок дня (подъём, пики активности, приёмы пищи, время тренировок, отход ко сну)\n2. 🛌 Протокол качественного сна и вечернего расслабления\n3. 🧘 Техники восстановления и снятия стресса\n4. ☀️ Утренние и дневные привычки для стабильной энергии`;

        const advice = await askAI(systemPrompt, userPrompt);
        saveGeneratedPlan(req, advice);
        res.json({ success: true, advice, type: 'energy', bmiData, cached: false, daysLeft: 60 });
    } catch (error) {
        console.error('🔥 Ошибка /api/energy:', error.response?.data || error.message);
        const advice = getFallbackEnergyAdvice(userData, bmiData);
        res.json({ success: true, advice, type: 'energy', bmiData, isFallback: true });
    }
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
