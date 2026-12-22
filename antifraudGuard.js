// ==================== МОДУЛЬ АНТИФРОДА И КОНТРОЛЯ ДОСТУПА (60 ДНЕЙ КУРС + 30 ДНЕЙ IPTV) ====================
const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const SIXTY_DAYS_MS = 60 * 24 * 60 * 60 * 1000;

function extractClientIp(req) {
    if (!req) return '';
    const fwd = String(
        req.headers?.['cf-connecting-ip'] ||
        req.headers?.['x-real-ip'] ||
        req.headers?.['x-forwarded-for'] ||
        req.ip ||
        req.socket?.remoteAddress ||
        ''
    );
    return fwd.split(',').map((s) => s.replace(/^::ffff:/, '').trim()).find(Boolean) || '';
}

function isSuspectedVpn(req) {
    if (!req || !req.headers) return false;
    const country = String(req.headers['cf-ipcountry'] || '').trim().toUpperCase();
    const via = String(req.headers['via'] || '').trim();
    const fwd = String(req.headers['x-forwarded-for'] || '');
    const hops = fwd.split(',').map((s) => s.trim()).filter(Boolean).length;
    if (country && country !== 'RU' && country !== 'XX' && country !== 'T1') return true;
    if (via || hops > 2) return true;
    return false;
}

function findIdentityMatch(profiles, { clientId, hwHash, rawIp, userData, req = null }) {
    const u = userData || {};
    const gender = String(u.gender || '');
    const age = Number(u.age) || 0;
    const height = Number(u.height) || 0;
    const weight = Number(u.weight) || 0;
    const name = String(u.name || '').trim().toLowerCase();
    const info = String(u.additionalInfo || '').trim().toLowerCase();
    const lang = String(u.lang || 'ru').toLowerCase();
    const vpnDetected = isSuspectedVpn(req);
    const now = Date.now();

    let bestMatch = null;
    let bestScore = 0;

    for (const [id, p] of Object.entries(profiles || {})) {
        if (!p || p.isDeleted) continue;
        if (id === clientId) return p;

        let score = 0;

        // 1. Аппаратный слепок железа (Инкогнито, другой браузер, очистка кэша) -> 100 баллов
        const knownHws = new Set([...(p.hwHashes || []), p.hwHash].filter(Boolean));
        if (hwHash && knownHws.has(hwHash)) {
            score += 100;
        }

        // 2. Совпадение IP (безопасно для общего Wi-Fi: 25 баллов) + недавний заход (< 2 часов: +35)
        const knownIps = new Set([...(p.knownIps || []), p.lastIp].filter(Boolean));
        const sameIp = rawIp && rawIp !== 'unknown' && rawIp !== '127.0.0.1' && rawIp !== '::1' && knownIps.has(rawIp);
        if (sameIp) {
            score += 25;
            if (now - Number(p.lastSeenAt || 0) < 2 * 60 * 60 * 1000) {
                score += 35;
            }
        }

        // 3. Совпадение антропометрии (пол + рост + возраст + вес +-1 кг) -> 45 баллов
        // 3. Совпадение антропометрии (пол + рост + возраст + вес +-1 кг) -> 45 баллов
        const pGender = p.gender || p.userProfile?.gender || '';
        const pHeight = Number(p.height || p.userProfile?.height || 0);
        const pAge = Number(p.age || p.userProfile?.age || 0);
        const pWeight = Number(p.weight || p.userProfile?.weight || 0);

        const sameBody = gender && pGender === gender &&
            height > 0 && pHeight === height &&
            age > 0 && pAge === age &&
            weight > 0 && Math.abs(pWeight - weight) <= 1;
        if (sameBody) {
            score += 45;
        }


        // 4. Совпадение имени -> 40 баллов
        if (name && name.length >= 2 && p.name && String(p.name).trim().toLowerCase() === name) {
            score += 40;
        }

        // 5. Совпадение заметок/травм (от 10 символов) -> 60 баллов
        const savedInfo = String(p.userProfile?.additionalInfo || '').trim().toLowerCase();
        if (info.length >= 10 && savedInfo === info) {
            score += 60;
        }

        // 6. Попытка обхода через VPN при русском языке анкеты + точных параметрах тела -> +55 баллов
        if (vpnDetected && lang === 'ru' && sameBody) {
            score += 55;
        }

        if (score >= 100 && score > bestScore) {
            bestScore = score;
            bestMatch = p;
        }
    }

    return bestMatch;
}

function linkDeviceIdentity(userProfilesStore, { canonicalId, clientId, hwHash, rawIp }) {
    if (!canonicalId || !userProfilesStore) return;
    try {
        userProfilesStore.updateCache((profiles) => {
            const p = profiles[canonicalId];
            if (!p || p.isDeleted) return;
            if (hwHash) {
                const hws = new Set([...(p.hwHashes || []), p.hwHash, hwHash].filter(Boolean));
                p.hwHashes = [...hws].slice(-15);
                if (!p.hwHash) p.hwHash = hwHash;
            }
            if (rawIp && rawIp !== 'unknown' && rawIp !== '127.0.0.1' && rawIp !== '::1') {
                const ips = new Set([...(p.knownIps || []), p.lastIp, rawIp].filter(Boolean));
                p.knownIps = [...ips].slice(-15);
            }
            if (clientId && clientId !== canonicalId) {
                const ids = new Set([...(p.linkedIds || []), clientId].filter(Boolean));
                p.linkedIds = [...ids].slice(-15);
            }
        });
    } catch (e) {}
}

function createAntifraudModule({ userProfilesStore, loadVipCodes, loadVipTrials, saveVipTrials }) {
    function getVipAccessStatus(clientId, req = null) {
        const now = Date.now();
        const codes = loadVipCodes();
        const profiles = userProfilesStore.loadCache();
        const hwHash = req ? String(req.headers?.['x-hw-hash'] || req.body?.hwHash || '').trim().slice(0, 32) : '';
        const rawIp = extractClientIp(req);

        const matchedProfile = findIdentityMatch(profiles, {
            clientId,
            hwHash,
            rawIp,
            userData: req?.body?.userData,
            req
        });

        const canonicalId = matchedProfile?.clientId || clientId;
        if (matchedProfile && (hwHash || rawIp || canonicalId !== clientId)) {
            linkDeviceIdentity(userProfilesStore, { canonicalId, clientId, hwHash, rawIp });
        }

        const relatedIds = new Set([clientId, canonicalId, ...(matchedProfile?.linkedIds || [])].filter(Boolean));

        // 1. Проверяем активный VIP-код (курс на 60 дней + ТВ на 30 дней)
        const activeCode = Object.values(codes).find(
            (c) => relatedIds.has(c.clientId) && Number(c.expiresAt) > now
        );
        if (activeCode) {
            const iptvExpiresAt = Number(activeCode.iptvExpiresAt || matchedProfile?.iptvExpiresAt || 0);
            const iptvDaysLeft = iptvExpiresAt > now ? Math.ceil((iptvExpiresAt - now) / (24 * 60 * 60 * 1000)) : 0;
            return {
                allowed: true,
                mode: 'vip',
                planTitle: activeCode.planTitle || 'VIP',
                expiresAt: Number(activeCode.expiresAt),
                iptvActive: iptvExpiresAt > now,
                iptvExpiresAt,
                iptvDaysLeft,
                canonicalId
            };
        }

        // 2. Единый счётчик бесплатного 3-дневного теста по всем связанным устройствам
        const trials = loadVipTrials();
        const candidateStarts = [now];
        for (const id of relatedIds) {
            if (Number(trials[id]?.startedAt) > 0) candidateStarts.push(Number(trials[id].startedAt));
            if (Number(profiles[id]?.cycleStart) > 0) candidateStarts.push(Number(profiles[id].cycleStart));
        }
        const earliestStart = Math.min(...candidateStarts);

        if (!trials[canonicalId] || Number(trials[canonicalId].startedAt) > earliestStart) {
            trials[canonicalId] = { startedAt: earliestStart };
            saveVipTrials(trials);
        }

        const trialExpiresAt = earliestStart + THREE_DAYS_MS;
        if (trialExpiresAt > now) {
            return {
                allowed: true,
                mode: 'trial',
                expiresAt: trialExpiresAt,
                iptvActive: false,
                iptvExpiresAt: 0,
                iptvDaysLeft: 0,
                canonicalId
            };
        }

        return {
            allowed: false,
            mode: 'expired',
            expiresAt: trialExpiresAt,
            iptvActive: false,
            iptvExpiresAt: 0,
            iptvDaysLeft: 0,
            canonicalId
        };
    }

    function checkIptvExpiryReminder(profile, now = Date.now()) {
        const iptvExp = Number(profile?.iptvExpiresAt || 0);
        if (!iptvExp || iptvExp <= now) return null;
        const msLeft = iptvExp - now;
        const daysLeft = Math.ceil(msLeft / (24 * 60 * 60 * 1000));
        if (daysLeft >= 1 && daysLeft <= 3) {
            const subDay = Math.min(30, Math.max(28, 31 - daysLeft));
            return {
                subDay,
                daysLeft,
                title: `📺 Подписка на ТВ: осталось ${daysLeft} дн. (День ${subDay} из 30)`,
                body: 'Оплатите продление ТВ (320 ₽), иначе каналы отключатся. Программа тренировок, диета и поддержка наставника в чате останутся с вами на все 60 дней!'
            };
        }
        return null;
    }

    return {
        findIdentityMatch,
        linkDeviceIdentity,
        getVipAccessStatus,
        checkIptvExpiryReminder,
        THIRTY_DAYS_MS,
        SIXTY_DAYS_MS
    };
}

module.exports = { createAntifraudModule };
