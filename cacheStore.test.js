const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createCacheStore } = require('./cacheStore');

function makeTempDir() {
    return fs.mkdtempSync(path.join(os.tmpdir(), 'body-balance-cache-'));
}

test('serializes concurrent cache updates across independent Node processes', async () => {
    const dir = makeTempDir();
    const cacheFile = path.join(dir, 'cache.json');
    const modulePath = path.resolve(__dirname, 'cacheStore.js');
    const workers = 4;
    const incrementsPerWorker = 20;

    try {
        const script = [
            "const { createCacheStore } = require(" + JSON.stringify(modulePath) + ");",
            "const store = createCacheStore(" + JSON.stringify(cacheFile) + ");",
            "for (let i = 0; i < " + incrementsPerWorker + "; i++) {",
            "  store.updateCache((cache) => { cache.counter = (cache.counter || 0) + 1; });",
            "}"
        ].join('\n');

        await Promise.all(Array.from({ length: workers }, () => new Promise((resolve, reject) => {
            const child = spawn(process.execPath, ['-e', script], { stdio: ['ignore', 'pipe', 'pipe'] });
            let stderr = '';
            child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
            child.on('error', reject);
            child.on('close', (code) => {
                if (code === 0) resolve();
                else reject(new Error('Cache worker failed (' + code + '): ' + stderr));
            });
        })));

        const store = createCacheStore(cacheFile);
        assert.equal(store.loadCache().counter, workers * incrementsPerWorker);
        assert.equal(fs.existsSync(store.lockFile), false);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('refuses to overwrite a corrupt cache file', () => {
    const dir = makeTempDir();
    const cacheFile = path.join(dir, 'cache.json');
    const corruptContent = '{"broken":';
    try {
        fs.writeFileSync(cacheFile, corruptContent);
        const store = createCacheStore(cacheFile);
        assert.throws(() => store.loadCache(), { code: 'CACHE_READ_FAILED' });
        assert.throws(
            () => store.updateCache((cache) => { cache.recovered = true; }),
            { code: 'CACHE_READ_FAILED' }
        );
        assert.equal(fs.readFileSync(cacheFile, 'utf8'), corruptContent);
        assert.equal(fs.existsSync(store.lockFile), false);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('releases the lock and does not persist a failed cache mutation', () => {
    const dir = makeTempDir();
    const cacheFile = path.join(dir, 'cache.json');
    try {
        const store = createCacheStore(cacheFile);
        store.updateCache((cache) => { cache.stable = true; });
        assert.throws(() => store.updateCache((cache) => {
            cache.stable = false;
            throw new Error('mutation aborted');
        }), /mutation aborted/);
        assert.equal(store.loadCache().stable, true);
        assert.equal(fs.existsSync(store.lockFile), false);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('recovers a stale lock left by a terminated process', () => {
    const dir = makeTempDir();
    const cacheFile = path.join(dir, 'cache.json');
    try {
        const store = createCacheStore(cacheFile, { staleLockMs: 1 });
        fs.writeFileSync(store.lockFile, 'orphaned lock');
        const stale = new Date(Date.now() - 5000);
        fs.utimesSync(store.lockFile, stale, stale);
        store.updateCache((cache) => { cache.recovered = true; });
        assert.equal(store.loadCache().recovered, true);
        assert.equal(fs.existsSync(store.lockFile), false);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});
