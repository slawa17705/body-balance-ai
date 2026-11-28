'use strict';

const fs = require('fs');
const crypto = require('crypto');
const path = require('path');

function createCacheStore(cacheFile, options = {}) {
    const lockFile = `${cacheFile}.lock`;
    const lockTimeoutMs = options.lockTimeoutMs ?? 10000;
    const staleLockMs = options.staleLockMs ?? 30000;

    function loadCache() {
        try {
            const raw = fs.readFileSync(cacheFile, 'utf8');
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
                throw new Error('Файл кэша должен содержать JSON-объект.');
            }
            return parsed;
        } catch (cause) {
            if (cause.code === 'ENOENT') return {};
            console.error('Ошибка чтения кэша:', cause.message);
            const error = new Error('Не удалось прочитать кэш. Запись остановлена для защиты сохранённых программ.');
            error.code = 'CACHE_READ_FAILED';
            error.cause = cause;
            throw error;
        }
    }

    function saveCache(cacheObj) {
        const tmpFile = `${cacheFile}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
        try {
            fs.writeFileSync(tmpFile, JSON.stringify(cacheObj, null, 2), { encoding: 'utf8', mode: 0o600 });
            fs.renameSync(tmpFile, cacheFile);
            return true;
        } catch (error) {
            try { if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile); }
            catch (cleanupError) { console.error('Не удалось удалить временный файл кэша:', cleanupError.message); }
            error.cacheOperation = 'write';
            throw error;
        }
    }

    function updateCache(mutator) {
        let lockFd;
        const waitCell = new Int32Array(new SharedArrayBuffer(4));
        const startedAt = Date.now();

        while (lockFd === undefined) {
            try {
                lockFd = fs.openSync(lockFile, 'wx', 0o600);
                try {
                    fs.writeFileSync(lockFd, JSON.stringify({ pid: process.pid, createdAt: Date.now() }));
                } catch (writeError) {
                    try { fs.closeSync(lockFd); } catch (closeError) {}
                    lockFd = undefined;
                    try { fs.unlinkSync(lockFile); } catch (unlinkError) {}
                    throw writeError;
                }
            } catch (error) {
                if (error.code !== 'EEXIST') {
                    error.cacheOperation = 'write';
                    throw error;
                }
                try {
                    const stat = fs.statSync(lockFile);
                    if (Date.now() - stat.mtimeMs > staleLockMs) {
                        fs.unlinkSync(lockFile);
                        continue;
                    }
                } catch (statError) {
                    if (statError.code === 'ENOENT') continue;
                    statError.cacheOperation = 'write';
                    throw statError;
                }
                if (Date.now() - startedAt >= lockTimeoutMs) {
                    const timeoutError = new Error('Истекло время ожидания блокировки кэша.');
                    timeoutError.cacheOperation = 'write';
                    throw timeoutError;
                }
                Atomics.wait(waitCell, 0, 0, 25);
            }
        }

        try {
            const latestCache = loadCache();
            const result = mutator(latestCache);
            saveCache(latestCache);
            return result;
        } catch (error) {
            if (error.code !== 'CACHE_READ_FAILED') error.cacheOperation = 'write';
            throw error;
        } finally {
            try { fs.closeSync(lockFd); } catch (error) {}
            try { fs.unlinkSync(lockFile); }
            catch (error) {
                if (error.code !== 'ENOENT') console.error('Не удалось освободить блокировку кэша:', error.message);
            }
        }
    }

    return { loadCache, saveCache, updateCache, cacheFile: path.resolve(cacheFile), lockFile };
}

module.exports = { createCacheStore };
