'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

async function waitForServer(baseUrl, child, timeoutMs = 45000) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
        if (child.exitCode !== null) throw new Error('Application server exited before becoming healthy.');
        try {
            const response = await fetch(baseUrl + '/health');
            if (response.ok) return;
        } catch (error) {}
        await new Promise((resolve) => setTimeout(resolve, 500));
    }
    throw new Error('Application server did not become healthy within 45 seconds.');
}

async function main() {
    if (!process.env.PROXY_API_KEY && !process.env.OPENROUTER_API_KEY) {
        throw new Error('Set PROXY_API_KEY or OPENROUTER_API_KEY in the environment. Never pass the key as a command-line argument.');
    }

    const port = Number(process.env.PORT) || 4174;
    const baseUrl = `http://127.0.0.1:${port}`;
    const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'body-balance-live-ai-'));
    const child = spawn(process.execPath, ['server.js'], {
        cwd: path.resolve(__dirname, '..'),
        env: {
            ...process.env,
            PORT: String(port),
            CACHE_DIR: cacheDir,
            TRUST_PROXY: 'false',
            API_RATE_LIMIT_MAX: '10',
            MENTOR_PASSWORD: 'live-ai-smoke-disabled'
        },
        stdio: 'ignore'
    });

    try {
        await waitForServer(baseUrl, child);
        const response = await fetch(baseUrl + '/api/full-program', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userData: {
                    name: 'AI smoke test',
                    age: 30,
                    gender: 'male',
                    weight: 80,
                    height: 180,
                    activity: 'medium',
                    goal: 'health',
                    additionalInfo: '',
                    lang: 'ru'
                }
            })
        });

        if (!response.ok) throw new Error(`Live AI request failed with HTTP ${response.status}.`);
        const result = await response.json();
        assert.equal(result.success, true, 'the live provider must produce a validated program');
        assert.ok(result.plans && ['trainer', 'diet', 'energy'].every((key) =>
            typeof result.plans[key] === 'string' && result.plans[key].length > 100
        ), 'the live provider must produce all three non-empty program sections');
        assert.ok(Number.isFinite(result.calculations?.targetKcal) && result.calculations.targetKcal > 0,
            'the server must return its authoritative calorie target');
        assert.match(result.plans.diet, /\d{3,4}\s*(?:ккал|kcal)/i,
            'the generated diet must contain a calorie target');

        process.stdout.write('Live AI smoke test passed: provider response parsed and all program sections validated.\n');
    } finally {
        child.kill('SIGTERM');
        await new Promise((resolve) => {
            if (child.exitCode !== null) return resolve();
            const timer = setTimeout(resolve, 3000);
            child.once('exit', () => { clearTimeout(timer); resolve(); });
        });
        fs.rmSync(cacheDir, { recursive: true, force: true });
    }
}

main().catch((error) => {
    process.stderr.write(`Live AI smoke test failed: ${error.message}\n`);
    process.exitCode = 1;
});
