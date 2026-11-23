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
app.use((req, res, next) => {
    if (req.headers.host && req.headers.host.startsWith('www.')) {
        const cleanHost = req.headers.host.slice(4);
        return res.redirect(301, 'https://' + cleanHost + req.originalUrl);
    }
    next();
});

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

        // Привязка к IP + отпечатку устройства/браузера (разделяет семью на одном Wi-Fi, но блокирует Инкогнито)
    const userAgent = req.headers['user-agent'] || 'unknown';
    const keySource = `ip_${cleanIp}_ua_${userAgent}`;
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
const MEDICAL_DISCLAIMER = '\n\n---\n⚠️ **Важно:** Вся представленная информация носит исключительно ознакомительный и рекомендательный характер и не является медицинской услугой, диагнозом или назначением лечения. Перед началом новой программы тренировок, изменением рациона или режима дня обязательно проконсультируйтесь с лечащим врачом.';

// ==================== ЭНДПОИНТЫ AI-СПЕЦИАЛИСТОВ (КОНСИЛИУМЫ ИНСТИТУТОВ + ЛИМИТ 60 ДНЕЙ) ====================

app.post('/api/trainer', enforceTwoMonthLimit('trainer'), async (req, res) => {
    const userData = req.body.userData || {};
    const bmiData = calculateBMIAndObesity(userData.weight, userData.height);

    try {
        const systemPrompt = [
            'Ты — междисциплинарный клинический консилиум Института спортивной медицины, биомеханики и адаптивной физкультуры (ЛФК).',
            'В работе консилиума участвуют: 1) Врач спортивной медицины и реабилитолог (оценивает ИМТ, кардиориски, суставы, позвоночник и противопоказания); 2) Биомеханик (подбирает безопасные углы, амплитуду и темп без компрессии); 3) Методист-физиолог (строит 8-недельный цикл адаптации).',
            'КЛИНИЧЕСКИЙ СТАНДАРТ ПРОТОКОЛА:',
            '• Единый цикл 8 недель (60 дней): состав упражнений НЕ меняется все 8 недель. Структурная перестройка сухожилий, связок и нейромышечных связей требует 60 дней стабильного стимула.',
            '• Безопасность прежде всего: жёстко отбракуй любое движение, создающее риск при указанных травмах, возрасте или высоком ИМТ, и замени его биомеханически безопасным аналогом.',
            '• График: строго 3 тренировки в неделю (День А, День Б, День В) с интервалом 48 часов на восстановление ЦНС и тканей.',
            '• Физиологическая прогрессия (1–8 неделя): Недели 1–2 — нейромышечная адаптация и техника (запас 3–4 повторения); Недели 3–5 — объёмная прогрессия (+1–2 повторения); Недели 6–8 — силовая прогрессия (+5–10% к рабочему весу при безупречной технике).',
            '• Кардио-мониторинг: рассчитай индивидуальную аэробную зону ЧСС (уд/мин) по возрасту и ИМТ, укажи стоп-сигналы для немедленного прекращения нагрузки.',
            '• Клиническая этика: строго запрещено назначать фармакологию и БАДы. При возникновении острой боли или головокружения предпиши немедленно остановить занятие и обратиться к очному врачу.'
        ].join('\n');

        const userPrompt = `Проведите консилиум и составьте фундаментальный 8-недельный (на 2 месяца) клинико-тренировочный протокол:\n\n${formatUserContext(userData, bmiData)}\n\nСтруктура заключения консилиума:\n1. 🩺 Заключение врача спортивной медицины (оценка ИМТ, суставов, кардио-нагрузки, список исключённых движений и стоп-сигналы)\n2. 📐 Рекомендации биомеханика (техника разминки, контроль положения позвоночника/суставов, темп выполнения)\n3. 🏋️ Базовый протокол на 8 недель: 3 тренировки в неделю (упражнения, подходы × повторения, отдых между подходами)\n4. 📈 Протокол 8-недельной периодизации (точная схема прогрессии на недели 1–2, 3–5 и 6–8 без смены упражнений)\n5. ❤️ Кардио-протокол и целевая пульсовая зона (уд/мин)`;

               const rawAdvice = await askAI(systemPrompt, userPrompt);
        const advice = rawAdvice + MEDICAL_DISCLAIMER;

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
        const systemPrompt = [
            'Ты — междисциплинарный клинический консилиум Института питания, биохимии метаболизма и гастроэнтерологии.',
            'В работе консилиума участвуют: 1) Клинический врач-диетолог (рассчитывает энергобаланс и защищает от дефицитов); 2) Нутрициолог-биохимик (выстраивает гликемический контроль, аминокислотный профиль, липидный баланс и водно-электролитный обмен); 3) Врач-гастроэнтеролог (учитывает хронические состояния, переносимость продуктов и здоровье ЖКТ).',
            'КЛИНИЧЕСКИЙ СТАНДАРТ РАЦИОНА:',
            '• Фундаментальный цикл 8 недель (60 дней): рацион рассчитан на плавную гормонально-метаболическую адаптацию (лептин, инсулин, грелин) без стресса для организма.',
            '• Доказательная доступность: строго простые, цельные продукты из обычного супермаркета (крупы, яйца, птица, нежирное мясо, рыба, кисломолочные продукты, сезонные овощи, нерафинированные масла). Никакой экзотики, лекарств и БАДов.',
            '• Точная биохимическая математика: расчёт калорий по формуле Миффлина-Сан Жеора с учётом коэффициента активности и цели, точные граммы Белков, Жиров, Углеводов (БЖУ) и норма чистой воды (мл/сутки).',
            '• Конструктор дня с граммовками: 3–4 приёма пищи с точным весом продуктов в сыром/сухом виде + 2 равнозначные по БЖУ замены для каждого приёма пищи, чтобы избежать срывов за 2 месяца.',
            '• Клинический контроль на экваторе (через 4 недели): чёткий алгоритм коррекции порции сложных углеводов на ±10–15% с 5-й недели по объективной динамике веса и самочувствия за первые 28 дней.'
        ].join('\n');

        const userPrompt = `Проведите консилиум и составьте фундаментальный 8-недельный (на 2 месяца) клинический рацион питания:\n\n${formatUserContext(userData, bmiData)}\n\nСтруктура заключения консилиума:\n1. 🧬 Биохимический расчёт (целевая калорийность, БЖУ в граммах, клетчатка, норма чистой воды в мл)\n2. 🩺 Заключение гастроэнтеролога и диетолога (продуктовая корзина из обычного магазина, правила кулинарной обработки и ограничения под профиль клиента)\n3. 🍽️ Конструктор дня с граммовками на 8 недель (завтрак, обед, ужин, перекус в сыром/сухом весе + равнозначные замены)\n4. 🔄 Протокол корректировки порций через 4 недели (правило 5-й недели по динамике веса)\n5. 💡 Клинические маркеры правильной адаптации (как понять, что рацион работает безопасно)`;

               const rawAdvice = await askAI(systemPrompt, userPrompt);
        const advice = rawAdvice + MEDICAL_DISCLAIMER;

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
        const systemPrompt = [
            'Ты — междисциплинарный клинический консилиум Института сомнологии, хронобиологии и превентивной медицины.',
            'В работе консилиума участвуют: 1) Врач-сомнолог (выстраивает архитектуру сна, фазы глубокого восстановления и циркадную синхронизацию); 2) Нейроэндокринолог (управляет суточной кривой кортизола, мелатонина, инсулина и аденозина); 3) Специалист по стресс-менеджменту и восстановлению (защищает ЦНС от перетренированности и выгорания).',
            'КЛИНИЧЕСКИЙ СТАНДАРТ РЕЖИМА:',
            '• Единый 8-недельный цикл (60 дней): циркадные осцилляторы перестраиваются за 60 дней жёсткой стабильности времени подъёма и отбоя (допустимый люфт в выходные — не более 45 минут).',
            '• Интеграция систем: свяжи в единый почасовой график световой режим, окна приёма пищи (ужин минимум за 3 часа до сна), окно безопасности для кофеина, когнитивные пики и 3 тренировки в неделю (завершение нагрузки минимум за 3–4 часа до отбоя).',
            '• Профилактика истощения: встрой короткие физиологические протоколы парасимпатической перезагрузки (дыхание, офтальмологическая разгрузка, прогулки) для стабильной энергии без стимуляторов и снотворных препаратов.'
        ].join('\n');

        const userPrompt = `Проведите консилиум и составьте фундаментальный 8-недельный (на 2 месяца) циркадный распорядок дня и протокол восстановления:\n\n${formatUserContext(userData, bmiData)}\n\nСтруктура заключения консилиума:\n1. 🧠 Нейроэндокринный и циркадный профиль клиента (оценка нагрузки, восстановления и рисков истощения)\n2. ⏰ Почасовой распорядок дня на 8 недель (от утреннего светового запуска до отхода ко сну)\n3. 🏋️ Синхронизация 3 тренировок в неделю и приёмов пищи с биоритмами (оптимальные окна нагрузки и питания)\n4. 🛌 Клинический протокол гигиены сна (вечерняя подготовка, температура, свет, цифровой детокс)\n5. 🔋 Протокол анти-выгорания (короткие техники перезагрузки ЦНС в течение дня на дистанции 60 дней)`;

                const rawAdvice = await askAI(systemPrompt, userPrompt);
        const advice = rawAdvice + MEDICAL_DISCLAIMER;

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



