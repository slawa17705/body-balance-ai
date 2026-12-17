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
        weeklySchedule: 'Пять дней активности в неделю и два дня отдыха с чередованием силовой и восстановительной нагрузки.',
        warmup: 'Перед занятием выполняйте лёгкую разминку и подвижность суставов.',
        workoutDays: [1, 2, 3, 4, 5].map((n) => ({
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
        periodization60Days: Array.from({ length: 3 }, (_, i) => ({
            period: ['Дни 1–7', 'Дни 8–14', 'Дни 15–21', 'Дни 22–28', 'Дни 29–35', 'Дни 36–42', 'Дни 43–49', 'Дни 50–60'][i],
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

function createApiClient() {
    let cookie = '';
    return async (url, options = {}) => {
        const headers = new Headers(options.headers || {});
        if (cookie) headers.set('Cookie', cookie);
        const response = await fetch(url, { ...options, headers });
        const setCookies = typeof response.headers.getSetCookie === 'function'
            ? response.headers.getSetCookie()
            : [response.headers.get('set-cookie')].filter(Boolean);
        if (setCookies.length) {
            cookie = setCookies.map((value) => value.split(';', 1)[0]).join('; ');
        }
        return response;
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

test('full-program API rejects malformed AI JSON without persisting a partial program', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'body-balance-api-'));
    const appPort = await getFreePort();
    let malformedTrainer = true;
    let failStandaloneDiet = false;
    const aiCalls = { fullTrainer: 0, fullDiet: 0, trainer: 0, diet: 0, energy: 0, feedback: 0, checkin: 0 };
    const aiServer = http.createServer((req, res) => {
        let body = '';
        req.on('data', (chunk) => { body += chunk; });
        req.on('end', () => {
            const request = JSON.parse(body);
            const systemPrompt = request.messages?.[0]?.content || '';
            const isFullTrainer = systemPrompt.includes('главный методист и спортивный физиолог') ||
                systemPrompt.includes('АНАТОМИЧЕСКАЯ РАЗМЕТКА ДЛЯ БРАУЗЕРНОГО ВИЗУАЛИЗАТОРА');
            const isFullDiet = systemPrompt.includes('главный методист по спортивному питанию и восстановлению');
            const isTrainer = systemPrompt.includes('элитный личный тренер');
            const isDiet = systemPrompt.includes('консультант по питанию');
            const isEnergy = systemPrompt.includes('консультант по режиму дня');
            const isFeedback = systemPrompt.includes('Ты — строгий, внимательный и профессиональный персональный наставник');
            const isCheckin = systemPrompt.includes('Проанализируй дисциплину выполнения плана за 5 дней');
            if (isFullTrainer) aiCalls.fullTrainer++;
            if (isFullDiet) aiCalls.fullDiet++;
            if (isTrainer) aiCalls.trainer++;
            if (isDiet) aiCalls.diet++;
            if (isEnergy) aiCalls.energy++;
            if (isFeedback) aiCalls.feedback++;
            if (isCheckin) aiCalls.checkin++;
            const content = isFullTrainer
                ? (malformedTrainer ? 'not valid JSON' : JSON.stringify(trainerFixture()))
                : (isFullDiet ? JSON.stringify(dietFixture())
                    : (isTrainer ? 'Индивидуальный тренировочный план успешно сформирован.'
                        : (isDiet ? 'Практический рацион питания успешно сформирован.'
                            : (isEnergy ? 'Распорядок дня и восстановление успешно сформированы.'
                                : (isFeedback ? 'Ежедневный разбор выполнен с учётом плана и самочувствия.'
                                    : (isCheckin ? 'Пятидневный отчёт проанализирован, следующий фокус определён.'
                                        : 'Сегодняшняя нагрузка оценена. Сохраняйте умеренный темп и ориентируйтесь на самочувствие.'))))));
            if (isDiet && failStandaloneDiet) {
                res.writeHead(503, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'temporary provider outage' }));
                return;
            }
            const sendResponse = () => {
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ choices: [{ message: { content } }] }));
            };
            if (isFeedback || isCheckin) setTimeout(sendResponse, 150);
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
            TRUST_PROXY: 'false',
            API_RATE_LIMIT_MAX: '100',
            MENTOR_PASSWORD: 'integration-mentor-password'
        },
        stdio: ['ignore', 'pipe', 'pipe']
    });
    let serverOutput = '';
    child.stdout.on('data', (chunk) => { serverOutput += chunk.toString(); });
    child.stderr.on('data', (chunk) => { serverOutput += chunk.toString(); });

    try {
        const baseUrl = `http://127.0.0.1:${appPort}`;
        const apiFetch = createApiClient();
        const secondApiFetch = createApiClient();
        await waitForHealth(baseUrl + '/health', child);
        const healthResponse = await apiFetch(baseUrl + '/health');
        assert.equal(healthResponse.status, 200);
        assert.equal(healthResponse.headers.get('x-content-type-options'), 'nosniff');
        assert.equal(healthResponse.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
        assert.equal(healthResponse.headers.get('x-frame-options'), 'SAMEORIGIN');

        const keyStatusResponse = await apiFetch(baseUrl + '/api/get-ai-key');
        const issuedCookie = keyStatusResponse.headers.get('set-cookie') || '';
        assert.match(issuedCookie, /bt_core_id=[a-f0-9]{64}/);
        assert.match(issuedCookie, /HttpOnly/i);
        assert.match(issuedCookie, /SameSite=Lax/i);
        const keyStatus = await keyStatusResponse.json();
        assert.equal(keyStatus.configured, true);
        assert.equal(JSON.stringify(keyStatus).includes('integration-test-key'), false, 'AI key must never be returned to the client');

        const vapidFile = path.join(tempDir, 'vapid-keys.json');
        if (fs.existsSync(vapidFile)) {
            assert.equal(fs.statSync(vapidFile).mode & 0o777, 0o600, 'VAPID private keys must be stored with owner-only permissions');
        }
        const invalidPushResponse = await apiFetch(baseUrl + '/api/push-subscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subscription: {
                endpoint: 'https://127.0.0.1/internal',
                keys: { p256dh: 'test-public-key', auth: 'test-auth-key' }
            } })
        });
        assert.equal(invalidPushResponse.status, 400, 'push subscriptions must not target arbitrary or private endpoints');

        const pushSubscription = {
            endpoint: 'https://fcm.googleapis.com/fcm/send/integration-001',
            keys: { p256dh: 'test-public-key', auth: 'test-auth-key' }
        };
        const pushSubscribeResponse = await apiFetch(baseUrl + '/api/push-subscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subscription: pushSubscription, userData: {} })
        });
        assert.equal(pushSubscribeResponse.status, 200);
        const pushSubsFile = path.join(tempDir, 'push-subs.json');
        assert.equal(fs.statSync(pushSubsFile).mode & 0o777, 0o600, 'push subscriptions must be stored with owner-only permissions');

        const csrfResponse = await apiFetch(baseUrl + '/api/full-program', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Origin: 'https://attacker.example' },
            body: JSON.stringify({ userData: { age: 30, gender: 'male', weight: 80, height: 180, activity: 'medium', goal: 'health' } })
        });
        assert.equal(csrfResponse.status, 403, 'cross-origin state-changing requests must be rejected');
        assert.equal(aiCalls.fullTrainer, 0, 'CSRF rejection must happen before any AI call');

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

        const failedResponse = await apiFetch(baseUrl + '/api/full-program', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-device-id': 'integration-test-device-001' },
            body: JSON.stringify(payload)
        });
        const failedData = await failedResponse.json();
        assert.equal(failedResponse.status, 500);
        assert.equal(failedData.success, false);
        assert.equal(String(failedData.error).includes('not valid JSON'), false, 'upstream details must not leak to clients');
        const cacheAfterFailedGeneration = JSON.parse(fs.readFileSync(path.join(tempDir, 'ai-cache.json'), 'utf8'));
        assert.equal(
            Object.values(cacheAfterFailedGeneration).some((entry) => entry.plans?.trainer || entry.plans?.diet || entry.plans?.energy),
            false,
            'partial AI output must not be cached; only quota reservation metadata may exist'
        );

        malformedTrainer = false;
        const successResponse = await apiFetch(baseUrl + '/api/full-program', {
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
        assert.equal(planEntry.plans.trainer.version, 14);
        assert.equal(planEntry.plans.diet.version, 14);
        assert.equal(planEntry.plans.energy.version, 14);

        // A changed questionnaire must not create another cache identity or evade the session/IP quota.
        const changedProfileResponse = await apiFetch(baseUrl + '/api/full-program', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userData: { ...payload.userData, weight: 91, height: 185, age: 35 } })
        });
        const changedProfileResult = await changedProfileResponse.json();
        assert.equal(changedProfileResponse.status, 200);
        assert.equal(changedProfileResult.cached, true);
        assert.equal(changedProfileResult.quotaLimited, true);
        assert.deepEqual(changedProfileResult.plans, successData.plans, 'quota response must return the session saved plan, not generate a new profile');

        // A separate cookie session on the same IP receives its own isolated plan and quota.
        const secondSessionPlanResponse = await secondApiFetch(baseUrl + '/api/full-program', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userData: { ...payload.userData, additionalInfo: 'different-session-same-ip' } })
        });
        const secondSessionPlan = await secondSessionPlanResponse.json();
        assert.equal(secondSessionPlanResponse.status, 200);
        assert.equal(secondSessionPlan.success, true);
        assert.equal(secondSessionPlan.cached, false, 'a separate cookie session must not reuse another client\'s plan or quota');

        // The mentor password creates a short-lived signed HttpOnly session that bypasses quota.
        const mentorApiFetch = createApiClient();
        const mentorLoginResponse = await mentorApiFetch(baseUrl + '/api/mentor/chats', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: 'integration-mentor-password' })
        });
        assert.equal(mentorLoginResponse.status, 200);
        assert.match(mentorLoginResponse.headers.get('set-cookie') || '', /bt_mentor_session=.*HttpOnly/i);
        const mentorGenerationResponse = await mentorApiFetch(baseUrl + '/api/full-program', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userData: { ...payload.userData, weight: 87, additionalInfo: 'mentor-test-profile' } })
        });
        const mentorGeneration = await mentorGenerationResponse.json();
        assert.equal(mentorGenerationResponse.status, 200, JSON.stringify(mentorGeneration));
        assert.equal(mentorGeneration.success, true);
        assert.equal(mentorGeneration.cached, false, 'a valid mentor session must bypass generation quotas');

        const feedbackPayload = {
            dayNumber: 1,
            message: 'Самочувствие хорошее, нагрузка умеренная.',
            userData: payload.userData
        };

        const checkinPayloadForIsolation = {
            summary: 'Чужой отчёт не должен быть доступен другому профилю.',
            userData: payload.userData
        };
        const feedbackRequests = await Promise.all([1, 2].map(() => apiFetch(baseUrl + '/api/daily-feedback', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-device-id': 'integration-test-device-001' },
            body: JSON.stringify(feedbackPayload)
        })));
        const feedbackStatuses = feedbackRequests.map((response) => response.status).sort((a, b) => a - b);
        assert.deepEqual(feedbackStatuses, [200, 200], 'both concurrent questions fit within the two-question daily limit');
        const feedbackResults = await Promise.all(feedbackRequests.map((response) => response.json()));
        assert.equal(feedbackResults.filter((result) => result.success).length, 2);
        assert.equal(aiCalls.feedback, 2, 'both concurrent feedback requests may reach AI before the atomic quota check');

        for (const route of ['trainer', 'diet', 'energy']) {
            const routePayload = {
                userData: { ...payload.userData, additionalInfo: `integration-route-${route}` }
            };
            const response = await apiFetch(baseUrl + `/api/${route}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-device-id': 'integration-test-device-001' },
                body: JSON.stringify(routePayload)
            });
            const result = await response.json();
            assert.equal(response.status, 200, `/${route}: ${JSON.stringify(result)}`);
            assert.equal(result.success, true);
            assert.equal(result.type, route);
            assert.equal(result.cached, false);
            assert.match(result.advice, /успешно сформирован/);
        }
        assert.deepEqual(
            { trainer: aiCalls.trainer, diet: aiCalls.diet, energy: aiCalls.energy },
            { trainer: 1, diet: 1, energy: 1 },
            'all standalone generation endpoints must call the AI provider'
        );

        // A provider outage must not make the diet fallback recalculate calories with a different activity factor or deficit.
        failStandaloneDiet = true;
        const fallbackDietResponse = await apiFetch(baseUrl + '/api/diet', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userData: { ...payload.userData, age: 30, weight: 80, height: 180, activity: 'veryHigh', goal: 'weight-loss', additionalInfo: 'fallback-diet-check' } })
        });
        const fallbackDiet = await fallbackDietResponse.json();
        assert.equal(fallbackDietResponse.status, 200, JSON.stringify(fallbackDiet));
        assert.equal(fallbackDiet.isFallback, true);
        assert.match(fallbackDiet.advice, /~2610 ккал\/день/, 'fallback calories must match server-calculated targetKcal');
        failStandaloneDiet = false;

        const secondDailyResponse = await secondApiFetch(baseUrl + '/api/daily-feedback', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-device-id': 'integration-test-device-001' },
            body: JSON.stringify(feedbackPayload)
        });
        assert.equal(secondDailyResponse.status, 400, 'a different server-issued identity must not read another client\'s plans');
        const secondCheckinResponse = await secondApiFetch(baseUrl + '/api/checkin-review', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-device-id': 'integration-test-device-001' },
            body: JSON.stringify(checkinPayloadForIsolation)
        });
        assert.equal(secondCheckinResponse.status, 400, 'check-in history must not be shared across identities');

        const secondTrainerResponse = await secondApiFetch(baseUrl + '/api/trainer', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-device-id': 'integration-test-device-001' },
            body: JSON.stringify({ userData: { ...payload.userData, additionalInfo: 'integration-route-trainer' } })
        });
        const secondTrainer = await secondTrainerResponse.json();
        assert.equal(secondTrainerResponse.status, 200);
        assert.equal(secondTrainer.cached, false, 'a forged matching x-device-id must not grant access to another client\'s cached plan');
        assert.equal(aiCalls.trainer, 2, 'separate server-issued identities must generate separate plans');

        const checkinPayload = {
            summary: 'Выполнил план, питание соблюдал, сон был стабильным. Самочувствие хорошее.',
            userData: payload.userData
        };

        const cachedTrainerResponse = await apiFetch(baseUrl + '/api/trainer', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-device-id': 'integration-test-device-001' },
            body: JSON.stringify({ userData: { ...payload.userData, additionalInfo: 'integration-route-trainer' } })
        });
        const cachedTrainer = await cachedTrainerResponse.json();
        assert.equal(cachedTrainerResponse.status, 200);
        assert.equal(cachedTrainer.cached, true);
        assert.equal(aiCalls.trainer, 2, 'a current plan must be served from cache without a second AI call');


        const checkinResponse = await apiFetch(baseUrl + '/api/checkin-review', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-device-id': 'integration-test-device-001' },
            body: JSON.stringify(checkinPayload)
        });
        const checkinResult = await checkinResponse.json();
        assert.equal(checkinResponse.status, 200, JSON.stringify(checkinResult));
        assert.equal(checkinResult.success, true);
        assert.equal(checkinResult.cached, false);
        assert.match(checkinResult.review, /Пятидневный отчёт/);
        assert.equal(aiCalls.checkin, 1);

        const cachedCheckinResponse = await apiFetch(baseUrl + '/api/checkin-review', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-device-id': 'integration-test-device-001' },
            body: JSON.stringify(checkinPayload)
        });
        const cachedCheckin = await cachedCheckinResponse.json();
        assert.equal(cachedCheckinResponse.status, 200);
        assert.equal(cachedCheckin.cached, true);
        assert.equal(aiCalls.checkin, 1, 'a recent check-in review must be served from cache');

        // VIP routes must use the same server-issued cookie identity as the core API.
        // A forged matching x-device-id must neither share chats nor transfer an activated code.
        const mentorCodeResponse = await fetch(baseUrl + '/api/mentor/create-vip-code', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: 'integration-mentor-password' })
        });
        const mentorCodeResult = await mentorCodeResponse.json();
        assert.equal(mentorCodeResponse.status, 200, JSON.stringify(mentorCodeResult));
        assert.equal(mentorCodeResult.success, true);

        const vipHeaders = { 'Content-Type': 'application/json', 'x-device-id': 'integration-test-device-001' };
        const activateVipResponse = await apiFetch(baseUrl + '/api/vip-activate', {
            method: 'POST',
            headers: vipHeaders,
            body: JSON.stringify({ code: mentorCodeResult.code })
        });
        const activateVipResult = await activateVipResponse.json();
        assert.equal(activateVipResponse.status, 200, JSON.stringify(activateVipResult));
        assert.equal(activateVipResult.success, true);

        const secondActivateResponse = await secondApiFetch(baseUrl + '/api/vip-activate', {
            method: 'POST',
            headers: vipHeaders,
            body: JSON.stringify({ code: mentorCodeResult.code })
        });
        assert.equal(secondActivateResponse.status, 403, 'the same forged x-device-id must not transfer a VIP code to another cookie session');

        const firstVipMessageResponse = await apiFetch(baseUrl + '/api/vip-message', {
            method: 'POST',
            headers: vipHeaders,
            body: JSON.stringify({ message: 'Сообщение из первой сессии', userData: { name: 'Первый клиент' }, dayNumber: 1 })
        });
        const firstVipMessageResult = await firstVipMessageResponse.json();
        assert.equal(firstVipMessageResponse.status, 200, JSON.stringify(firstVipMessageResult));
        assert.equal(firstVipMessageResult.success, true);

        const secondVipMessageResponse = await secondApiFetch(baseUrl + '/api/vip-message', {
            method: 'POST',
            headers: vipHeaders,
            body: JSON.stringify({ message: 'Сообщение из второй сессии', userData: { name: 'Второй клиент' }, dayNumber: 1 })
        });
        const secondVipMessageResult = await secondVipMessageResponse.json();
        assert.equal(secondVipMessageResponse.status, 200, JSON.stringify(secondVipMessageResult));
        assert.equal(secondVipMessageResult.success, true);

        const firstVipMessagesResponse = await apiFetch(baseUrl + '/api/vip-messages', { headers: vipHeaders });
        const firstVipMessages = await firstVipMessagesResponse.json();
        assert.equal(firstVipMessagesResponse.status, 200);
        assert.equal(firstVipMessages.isVip, true);
        assert.deepEqual(firstVipMessages.messages.map((message) => message.text), ['Сообщение из первой сессии']);

        const secondVipMessagesResponse = await secondApiFetch(baseUrl + '/api/vip-messages', { headers: vipHeaders });
        const secondVipMessages = await secondVipMessagesResponse.json();
        assert.equal(secondVipMessagesResponse.status, 200);
        assert.equal(secondVipMessages.isVip, true, 'the second independent session retains its own trial access');
        assert.deepEqual(secondVipMessages.messages.map((message) => message.text), ['Сообщение из второй сессии']);

        const corruptPushStore = '{"broken":';
        fs.writeFileSync(pushSubsFile, corruptPushStore);
        const pushStoreFailure = await apiFetch(baseUrl + '/api/push-subscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                subscription: { ...pushSubscription, endpoint: 'https://fcm.googleapis.com/fcm/send/integration-002' },
                userData: payload.userData
            })
        });
        assert.equal(pushStoreFailure.status, 503, 'a corrupt push store must fail closed instead of silently resetting subscriptions');
        assert.equal(fs.readFileSync(pushSubsFile, 'utf8'), corruptPushStore, 'a corrupt push store must never be overwritten with an empty object');

        const serverSource = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8');
        assert.equal(serverSource.includes('getClientFingerprint'), false, 'no API route may trust the legacy x-device-id fingerprint');
        const clientSource = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
        const serverVersion = Number(serverSource.match(/const PLAN_VERSION = (\d+);/)?.[1]);
        const clientVersion = Number(clientSource.match(/const CLIENT_PLAN_VERSION = '(\d+)';/)?.[1]);
        const persistedClientVersion = clientSource.includes('version: Number(CLIENT_PLAN_VERSION)')
            ? clientVersion
            : Number(clientSource.match(/version: (\d+)/)?.[1]);
        const clientReaderVersion = clientSource.includes('parsed.version === Number(CLIENT_PLAN_VERSION)')
            ? clientVersion
            : Number(clientSource.match(/parsed\.version === (\d+)/)?.[1]);
        assert.equal(clientVersion, serverVersion, 'client and server plan cache versions must stay aligned');
        assert.equal(persistedClientVersion, serverVersion, 'persisted browser plan records must use the current cache version');
        assert.equal(clientReaderVersion, serverVersion, 'browser cache readers must accept records written with the current version');
        const planInvalidationStart = clientSource.indexOf('const shouldInvalidatePlanCache');
        const planInvalidationEnd = clientSource.indexOf('// === Автоматическое резервное сохранение в IndexedDB', planInvalidationStart);
        const planInvalidationCode = clientSource.slice(planInvalidationStart, planInvalidationEnd);
        assert.equal(planInvalidationCode.includes("indexedDB.deleteDatabase('balans_tela_backup')"), false, 'plan cache invalidation must not delete the user backup database');
        assert.ok(clientSource.includes("if (k.startsWith('bt_res_') || invalidatedCycleKeys.includes(k))"), 'plan version migration must preserve profile and user preferences');
        assert.ok(clientSource.includes("function getPlanProfileKey(userData)"), 'browser plan cache must be bound to the submitted profile');
        assert.ok(clientSource.includes("parsed.profileKey === profileKey"), 'cached plans must not be reused for a different profile');
        assert.ok(clientSource.includes("profileKey: profileKey"), 'newly generated plans must persist their profile fingerprint');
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
