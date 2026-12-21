const crypto = require('crypto');
const { Op } = require('sequelize');

function uniqueKeys(keys) {
    return [...new Set(keys.filter((key) => typeof key === 'string' && key))];
}

function createLoginAttemptLimiter({
    store,
    maxAttempts = 5,
    windowMs = 15 * 60 * 1000,
    now = Date.now,
} = {}) {
    if (!store) throw new Error('A login attempt store is required');

    async function check(keys) {
        const currentTime = now();
        const records = await Promise.all(uniqueKeys(keys).map(async (key) => {
            const record = await store.get(key);
            if (!record) return null;
            if (record.lockedUntil > currentTime) return record;
            if (currentTime - record.windowStartedAt >= windowMs) {
                await store.deleteMany([key]);
                return null;
            }
            return record;
        }));
        const lockedUntil = Math.max(0, ...records.map((record) =>
            record && record.lockedUntil > currentTime ? record.lockedUntil : 0
        ));
        if (lockedUntil > currentTime) {
            return {
                locked: true,
                retryAfterSeconds: Math.max(1, Math.ceil((lockedUntil - currentTime) / 1000)),
                attemptsRemaining: 0,
            };
        }
        return {
            locked: false,
            attemptsRemaining: Math.max(0, Math.min(
                maxAttempts,
                ...records.filter(Boolean).map((record) => maxAttempts - record.failureCount)
            )),
        };
    }

    return {
        check,
        async recordFailure(keys) {
            const currentTime = now();
            for (const key of uniqueKeys(keys)) {
                await store.increment(key, { maxAttempts, windowMs, now: currentTime });
            }
            return check(keys);
        },
        async reset(keys) {
            await store.deleteMany(uniqueKeys(keys));
        },
    };
}

function createMemoryLoginAttemptStore() {
    const records = new Map();
    return {
        async get(key) {
            const record = records.get(key);
            return record ? { ...record } : null;
        },
        async increment(key, { maxAttempts, windowMs, now }) {
            const previous = records.get(key);
            if (previous?.lockedUntil > now) return { ...previous };
            const record = !previous || now - previous.windowStartedAt >= windowMs
                ? { failureCount: 0, windowStartedAt: now, lockedUntil: null }
                : { ...previous };
            record.failureCount += 1;
            if (record.failureCount >= maxAttempts) record.lockedUntil = now + windowMs;
            records.set(key, record);
            return { ...record };
        },
        async deleteMany(keys) {
            for (const key of keys) records.delete(key);
        },
    };
}

function createMysqlLoginAttemptStore({
    model,
    secret = process.env.JWT_SECRET,
    now = Date.now,
    retentionMs = 24 * 60 * 60 * 1000,
} = {}) {
    if (!model) throw new Error('A login attempt model is required');
    let lastCleanupAt = 0;

    function hashKey(key) {
        if (!secret) throw new Error('JWT_SECRET is not configured');
        return crypto.createHmac('sha256', secret).update(key).digest('hex');
    }

    async function deleteMany(keys) {
        const hashes = uniqueKeys(keys).map(hashKey);
        if (hashes.length === 0) return;
        await model.destroy({ where: { bucket_hash: { [Op.in]: hashes } } });
    }

    return {
        async get(key) {
            const record = await model.findByPk(hashKey(key));
            if (!record) return null;
            return {
                failureCount: Number(record.failure_count),
                windowStartedAt: Number(record.window_started_at),
                lockedUntil: record.locked_until === null ? null : Number(record.locked_until),
            };
        },
        async increment(key, { maxAttempts, windowMs, now: currentTime }) {
            const bucketHash = hashKey(key);
            await model.sequelize.query(`
                INSERT INTO login_attempts
                    (bucket_hash, failure_count, window_started_at, locked_until)
                VALUES (:bucketHash, 1, :currentTime, NULL)
                ON DUPLICATE KEY UPDATE
                    failure_count = CASE
                        WHEN locked_until > :currentTime THEN failure_count
                        WHEN window_started_at <= :windowFloor THEN 1
                        ELSE failure_count + 1
                    END,
                    window_started_at = CASE
                        WHEN locked_until > :currentTime THEN window_started_at
                        WHEN window_started_at <= :windowFloor THEN :currentTime
                        ELSE window_started_at
                    END,
                    locked_until = CASE
                        WHEN locked_until > :currentTime THEN locked_until
                        WHEN window_started_at <= :windowFloor THEN NULL
                        WHEN failure_count >= :maxAttempts THEN :lockUntil
                        ELSE NULL
                    END
            `, {
                replacements: {
                    bucketHash,
                    currentTime,
                    windowFloor: currentTime - windowMs,
                    maxAttempts,
                    lockUntil: currentTime + windowMs,
                },
            });

            if (currentTime - lastCleanupAt >= 60 * 60 * 1000) {
                await model.sequelize.query(`
                    DELETE FROM login_attempts
                    WHERE window_started_at < :staleBefore
                        AND (locked_until IS NULL OR locked_until <= :currentTime)
                `, {
                    replacements: {
                        staleBefore: currentTime - retentionMs,
                        currentTime,
                    },
                });
                lastCleanupAt = currentTime;
            }
        },
        deleteMany,
    };
}

module.exports = {
    createLoginAttemptLimiter,
    createMemoryLoginAttemptStore,
    createMysqlLoginAttemptStore,
};
