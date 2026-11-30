function createLoginAttemptLimiter({
    maxAttempts = 3,
    cooldownMs = 30000,
    now = Date.now,
} = {}) {
    const records = new Map();

    function getRecord(key) {
        const record = records.get(key);
        const currentTime = now();
        if (!record) return null;
        if (
            (record.lockedUntil && record.lockedUntil <= currentTime)
            || currentTime - record.windowStartedAt >= cooldownMs
        ) {
            records.delete(key);
            return null;
        }
        return record;
    }

    function lockedResult(record) {
        const retryAfterSeconds = Math.ceil((record.lockedUntil - now()) / 1000);
        return {
            locked: true,
            retryAfterSeconds: Math.max(1, retryAfterSeconds),
            attemptsRemaining: 0,
        };
    }

    return {
        check(key) {
            const record = getRecord(key);
            if (record?.lockedUntil > now()) return lockedResult(record);
            return {
                locked: false,
                attemptsRemaining: maxAttempts - (record?.count || 0),
            };
        },

        recordFailure(key) {
            const currentTime = now();
            const record = getRecord(key) || { count: 0, windowStartedAt: currentTime };
            record.count += 1;
            if (record.count >= maxAttempts) record.lockedUntil = currentTime + cooldownMs;
            records.set(key, record);
            return record.lockedUntil > currentTime
                ? lockedResult(record)
                : {
                    locked: false,
                    attemptsRemaining: maxAttempts - record.count,
                };
        },

        reset(key) {
            records.delete(key);
        },
    };
}

module.exports = { createLoginAttemptLimiter };
