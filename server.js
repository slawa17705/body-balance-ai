const express = require('express');
const cors = require('cors');
const axios = require('axios');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
});

app.get('/test', (req, res) => {
    res.json({ message: 'Сервер работает!', timestamp: new Date() });
});

app.get('/health', (req, res) => {
    res.send('OK');
});

// ==================== AI НАСТРОЙКИ (PROXYAPI + DEEPSEEK) ====================

const AI_ENDPOINT = "https:" + "//" + "api." + "proxyapi.ru" + "/v1/chat/completions";
const AI_MODEL = "deepseek/deepseek-v3.2";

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

async function askDeepSeek(systemPrompt, userPrompt) {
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
            max_tokens: 4000,
            temperature: 0.7
        },
        {
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            timeout: 12000
        }
    );

    return response.data.choices[0].message.content;
}

// ==================== SUPABASE КЭШ (БЕЗОПАСНАЯ ИНИЦИАЛИЗАЦИЯ) ====================

const hasSupabase = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY);
const supabase = hasSupabase
    ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY)
    : null;

function getUserId(req) {
    const userData = req.body.userData || {};
    const userString = JSON.stringify({
        name: userData.name,
        age: userData.age,
        weight: userData.weight,
        height: userData.height,
        goal: userData.goal,
        activity: userData.activity,
        additionalInfo: userData.additionalInfo
    });
    const hash = require('crypto').createHash('md5').update(userString).digest('hex').slice(0, 12);
    return `user_${hash}`;
}

async function checkCache(req, res, next) {
    if (!supabase) return next();

    try {
        const userId = getUserId(req);
        const path = req.path;
        const cacheKey = `${userId}_${path}`;

        const { data, error } = await supabase
            .from('user_cache')
            .select('*')
            .eq('user_key', cacheKey)
            .single();

        if (data && !error) {
            const currentUserData = req.body.userData;
            const cachedUserData = data.user_data;

            if (JSON.stringify(currentUserData) === JSON.stringify(cachedUserData)) {
                console.log(`📦 Кэш для ${path} (из Supabase)`);
                return res.json(data[`${path.replace('/api/', '')}_response`]);
            }
        }

        req._cacheKey = cacheKey;
        req._userData = req.body.userData;

        const originalJson = res.json;
        res.json = async function(data) {
            if (data.success && data.advice && !data.isFallback) {
                const specialist = req.path.replace('/api/', '');
                const updateData = {
                    user_key: req._cacheKey,
                    user_data: req._userData,
                    [`${specialist}_response`]: data
                };

                await supabase
                    .from('user_cache')
                    .upsert(updateData, { onConflict: 'user_key' });

                data.cached = false;
            }
            return originalJson.call(this, data);
        };

        next();
    } catch (error) {
        console.error('Ошибка кэша:', error.message);
        next();
    }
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
// ==================== РЕЗЕРВНЫЕ ФУНКЦИИ РЕКОМЕНДАЦИЙ (FALLBACK) ====================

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

// ==================== ФОРМИРОВАНИЕ ДАННЫХ ПОЛЬЗОВАТЕЛЯ ДЛЯ AI ====================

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

// ==================== ЭНДПОИНТЫ AI-СПЕЦИАЛИСТОВ ====================

app.post('/api/trainer', checkCache, async (req, res) => {
    const userData = req.body.userData || {};
    const bmiData = calculateBMIAndObesity(userData.weight, userData.height);

    try {
        const systemPrompt = 'Ты профессиональный персональный фитнес-тренер и специалист по ЛФК/реабилитации с 15-летним опытом. Составляй безопасные, научно обоснованные и максимально конкретные программы тренировок на русском языке. Обязательно учитывай ИМТ, возраст, травмы и ограничения клиента.';
        const userPrompt = `Составь персональную программу тренировок для клиента:\n\n${formatUserContext(userData, bmiData)}\n\nСтруктура ответа:\n1. 📊 Краткий анализ состояния и ИМТ\n2. ⚠️ Меры безопасности и противопоказания (с учётом травм/возраста)\n3. 📅 Недельный план тренировок (с конкретными упражнениями, подходами, повторениями и временем отдыха)\n4. 🚴 Рекомендации по кардио и пульсовым зонам\n5. 💡 Практические советы на первую неделю`;

        const advice = await askDeepSeek(systemPrompt, userPrompt);
        res.json({ success: true, advice, type: 'trainer', bmiData });
    } catch (error) {
        console.error('🔥 Ошибка /api/trainer:', error.response?.data || error.message);
        const advice = getFallbackTrainerAdvice(userData, bmiData);
        res.json({ success: true, advice, type: 'trainer', bmiData, isFallback: true });
    }
});

app.post('/api/diet', checkCache, async (req, res) => {
    const userData = req.body.userData || {};
    const bmiData = calculateBMIAndObesity(userData.weight, userData.height);

    try {
        const systemPrompt = 'Ты опытный врач-диетолог и нутрициолог. Составляй персональные, сбалансированные планы питания на русском языке с точным расчётом калорий, БЖУ и нормой воды. Обязательно учитывай ИМТ, цель, хронические заболевания и ограничения клиента.';
        const userPrompt = `Составь персональный план питания для клиента:\n\n${formatUserContext(userData, bmiData)}\n\nСтруктура ответа:\n1. 📊 Расчёт суточной калорийности и БЖУ (белки, жиры, углеводы, вода)\n2. 🥗 Ключевые принципы питания под его цель и ограничения\n3. 🛒 Список рекомендуемых продуктов и продуктов, которые стоит ограничить\n4. 📋 Подробный примерный рацион на день (завтрак, обед, перекус, ужин с граммовками)\n5. 💡 Советы по соблюдению режима без срывов`;

        const advice = await askDeepSeek(systemPrompt, userPrompt);
        res.json({ success: true, advice, type: 'diet', bmiData });
    } catch (error) {
        console.error('🔥 Ошибка /api/diet:', error.response?.data || error.message);
        const advice = getFallbackDietAdvice(userData, bmiData);
        res.json({ success: true, advice, type: 'diet', bmiData, isFallback: true });
    }
});

app.post('/api/energy', checkCache, async (req, res) => {
    const userData = req.body.userData || {};
    const bmiData = calculateBMIAndObesity(userData.weight, userData.height);

    try {
        const systemPrompt = 'Ты эксперт по циркадным ритмам, нейробиологии сна, управлению энергией и восстановлению. Составляй практичные, научно обоснованные рекомендации по режиму дня и повышению жизненного тонуса на русском языке.';
        const userPrompt = `Составь персональный распорядок дня и программу восстановления энергии для клиента:\n\n${formatUserContext(userData, bmiData)}\n\nСтруктура ответа:\n1. ⏰ Оптимальный почасовой распорядок дня (подъём, пики активности, приёмы пищи, время тренировок, отход ко сну)\n2. 🛌 Протокол качественного сна и вечернего расслабления\n3. 🧘 Техники восстановления и снятия стресса (дыхание, прогулки, микропаузы)\n4. ☀️ Утренние и дневные привычки для стабильной энергии без кофеиновых качелей`;

        const advice = await askDeepSeek(systemPrompt, userPrompt);
        res.json({ success: true, advice, type: 'energy', bmiData });
    } catch (error) {
        console.error('🔥 Ошибка /api/energy:', error.response?.data || error.message);
        const advice = getFallbackEnergyAdvice(userData, bmiData);
        res.json({ success: true, advice, type: 'energy', bmiData, isFallback: true });
    }
});

// ==================== СЛУЖЕБНЫЕ ЭНДПОИНТЫ ====================

app.post('/api/clean-cache', async (req, res) => {
    if (!supabase) return res.json({ success: false, error: 'Supabase не подключён' });
    const { error } = await supabase.from('user_cache').delete().neq('user_key', '');
    if (error) {
        res.json({ success: false, error: error.message });
    } else {
        res.json({ success: true, message: 'Кэш очищен' });
    }
});

app.get('/api/cache-stats', async (req, res) => {
    if (!supabase) return res.json({ total: 0, note: 'Supabase не подключён' });
    const { count } = await supabase.from('user_cache').select('*', { count: 'exact', head: true });
    res.json({ total: count || 0 });
});

app.get('/api/test-endpoint', (req, res) => {
    res.json({ status: 'ok', message: 'Endpoint works!', model: AI_MODEL, timestamp: new Date() });
});

app.listen(PORT, () => {
    console.log(`🚀 Сервер запущен на http://localhost:${PORT}`);
    console.log(`🤖 AI интеграция (DeepSeek V3.2): ${getAiKey() ? 'активна' : 'требуется PROXY_API_KEY'}`);
});

module.exports = app;


