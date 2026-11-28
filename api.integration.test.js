const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const net = require('node:net');
const { spawn } = require('node:child_process');

const weekdays = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];

function trainerFixture() {
    return {
        profileAnalysis: 'Профиль оценён с учётом исходных данных, состояния здоровья и уровня подготовки.',
        strategyExplanation: 'Нагрузка увеличивается постепенно с контролем самочувствия, техники и восстановления.',
        weeklySchedule: 'Три тренировки в неделю с днями восстановления между занятиями.',
        warmup: 'Перед занятием выполняйте лёгкую разминку и подвижность суставов.',
        workoutDays: [1, 2, 3].map((n) => ({
            dayTitle: `День ${n}`,
            exercises: [1, 2, 3].map((i) => ({
                name: `Упражнение ${i}`,
                setsAndReps: '2 подхода по 10 повторений',
                rest: '90 секунд',
                equipment: 'Без оборудования',
                targetMuscle: 'Основные мышцы',
                technique: 'Сохраняйте устойчивое положение корпуса и выполняйте движение плавно, без рывков и задержки дыхания.'
            }))
        })),
        periodization60Days: Array.from({ length: 8 }, (_, i) => ({
            period: i === 7 ? 'Неделя 8 + дни 57–60' : `Неделя ${i + 1}`,
            focus: 'Освоение техники и постепенная адаптация.',
            trainingLoad: 'Умеренная нагрузка с запасом повторений.'
        })),
        cardioProtocol: 'Используйте умеренную ходьбу с постепенным увеличением продолжительности.',
        progressTracking: 'Отслеживайте переносимость нагрузки, технику упражнений и динамику восстановления.',
        linkToDietAndSleep: 'Согласуйте тренировочную нагрузку с достаточным питанием, сном и днями восстановления.'
    };
}

function dietFixture() {
    return {
        diet: {
            nutritionAssessment: 'Ориентиры питания рассчитаны по исходным данным и общей цели пользователя.',
            dailyCaloriesAndMacros: 'Целевой ориентир — 2530 ккал в день.',
            hydrationProtocol: 'Пейте регулярно в течение дня с учётом жажды, активности и ограничений врача.',
            cookingGuidelines: 'Чаще используйте варку, тушение и запекание, соблюдайте безопасную обработку продуктов.',
            week5Protocol: 'На пятой неделе оцените динамику и корректируйте порции постепенно, без резких ограничений.',
            linkToTraining: 'Питание должно поддерживать восстановление и переносимость запланированных тренировок.'
        },
        shoppingList: Array.from({ length: 6 }, (_, i) => ({ product: `Продукт ${i + 1}`, amount: '500 г' })),
        mealPlan: weekdays.map((day) => ({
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

function getFreePort() {
    return new Promise((resolve, reject) => {
        const server = net.createServer();
        server.once('error', reject);
        server.listen(0, '127.0.0.1', () => {
            const port = server.address().port;
            server.close((error) => error ? reject(error) : resolve(port));
        });
    });
}

async function waitForHealth(url, child) {
    const deadline = Date.now() + 15000;
    let lastError;
    while (Date.now() < deadline) {
        if (child.exitCode !== null) throw new Error('Application server exited before becoming healthy.');
        try {
            const response = await fetch(url);
            if (response.ok) return;
        } catch (error) {
            lastError = error;
        }
        await new Promise((resolve) => setTimeout(resolve, 150));
    }
    throw new Error('Application health endpoint did not become ready: ' + (lastError?.message || 'timeout'));
}

test('full-program API retries malformed AI JSON and never persists a partial program', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'body-balance-api-'));
    const appPort = await getFreePort();
    let malformedTrainer = true;
    const aiServer = http.createServer((req, res) => {
        let body = '';
        req.on('data', (chunk) => { body += chunk; });
        req.on('end', () => {
            const request = JSON.parse(body);
            const systemPrompt = request.messages?.[0]?.content || '';
            const isTrainer = systemPrompt.includes('персональный тренер');
            const isDietStage = systemPrompt.includes('специалист по доказательному питанию');
            const content = isTrainer
                ? (malformedTrainer ? 'not valid JSON' : JSON.stringify(trainerFixture()))
                : (isDietStage ? JSON.stringify(dietFixture()) : 'Сегодняшняя нагрузка оценена. Сохраняйте умеренный темп и ориентируйтесь на самочувствие.');
            const sendResponse = () => {
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ choices: [{ message: { content } }] }));
            };
            if (!isTrainer && !isDietStage) setTimeout(sendResponse, 150);
            else sendResponse();
        });
    });

    await new Promise((resolve, reject) => {
        aiServer.once('error', reject);
        aiServer.listen(0, '127.0.0.1', resolve);
    });
    const aiPort = aiServer.address().port;
    const child = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
        cwd: __dirname,
        env: {
            ...process.env,
            PORT: String(appPort),
            CACHE_DIR: tempDir,
            AI_ENDPOINT: `http://127.0.0.1:${aiPort}/v1/chat/completions`,
            PROXY_API_KEY: 'integration-test-key',
            TRUST_PROXY: 'false'
        },
        stdio: ['ignore', 'pipe', 'pipe']
    });
    let serverOutput = '';
    child.stdout.on('data', (chunk) => { serverOutput += chunk.toString(); });
    child.stderr.on('data', (chunk) => { serverOutput += chunk.toString(); });

    try {
        const baseUrl = `http://127.0.0.1:${appPort}`;
        await waitForHealth(baseUrl + '/health', child);
        const keyStatusResponse = await fetch(baseUrl + '/api/get-ai-key');
        const keyStatus = await keyStatusResponse.json();
        assert.equal(keyStatus.configured, true);
        assert.equal(JSON.stringify(keyStatus).includes('integration-test-key'), false, 'AI key must never be returned to the client');

        const payload = {
            userData: {
                name: 'Тест',
                age: 30,
                gender: 'male',
                weight: 80,
                height: 180,
                activity: 'medium',
                goal: 'health',
                additionalInfo: '',
                lang: 'ru'
            }
        };

        const failedResponse = await fetch(baseUrl + '/api/full-program', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-device-id': 'integration-test-device-001' },
            body: JSON.stringify(payload)
        });
        const failedData = await failedResponse.json();
        assert.equal(failedResponse.status, 500);
        assert.equal(failedData.success, false);
        assert.equal(String(failedData.error).includes('not valid JSON'), false, 'upstream details must not leak to clients');
        assert.equal(fs.existsSync(path.join(tempDir, 'ai-cache.json')), false, 'partial AI output must not be cached');

        malformedTrainer = false;
        const successResponse = await fetch(baseUrl + '/api/full-program', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-device-id': 'integration-test-device-001' },
            body: JSON.stringify(payload)
        });
        const successData = await successResponse.json();
        assert.equal(successResponse.status, 200, serverOutput);
        assert.equal(successData.success, true);
        for (const key of ['trainer', 'diet', 'energy']) {
            assert.equal(typeof successData.plans[key], 'string');
            assert.ok(successData.plans[key].trim().length > 100);
        }

        const savedCache = JSON.parse(fs.readFileSync(path.join(tempDir, 'ai-cache.json'), 'utf8'));
        const planEntry = Object.values(savedCache).find((entry) => entry.plans?.trainer && entry.plans?.diet && entry.plans?.energy);
        assert.ok(planEntry, 'all three plans must be persisted together');
        assert.equal(planEntry.plans.trainer.version, 13);
        assert.equal(planEntry.plans.diet.version, 13);
        assert.equal(planEntry.plans.energy.version, 13);

        const feedbackPayload = {
            dayNumber: 1,
            message: 'Самочувствие хорошее, нагрузка умеренная.',
            userData: payload.userData
        };
        const feedbackRequests = await Promise.all([1, 2].map(() => fetch(baseUrl + '/api/daily-feedback', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-device-id': 'integration-test-device-001' },
            body: JSON.stringify(feedbackPayload)
        })));
        const feedbackStatuses = feedbackRequests.map((response) => response.status).sort((a, b) => a - b);
        assert.deepEqual(feedbackStatuses, [200, 429], 'only one concurrent daily review may be committed');
        const feedbackResults = await Promise.all(feedbackRequests.map((response) => response.json()));
        assert.equal(feedbackResults.filter((result) => result.success).length, 1);
    } finally {
        child.kill('SIGTERM');
        await new Promise((resolve) => {
            if (child.exitCode !== null) return resolve();
            child.once('exit', resolve);
            setTimeout(resolve, 3000).unref();
        });
        await new Promise((resolve) => aiServer.close(resolve));
        fs.rmSync(tempDir, { recursive: true, force: true });
    }
});
