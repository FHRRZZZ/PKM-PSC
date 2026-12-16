function createPasswordRecoveryLimiter({
    maxRequests = 3,
    windowMs = 15 * 60 * 1000,
    now = Date.now,
} = {}) {
    const requestsByIp = new Map();

    function removeExpired(currentTime) {
        for (const [ipAddress, timestamps] of requestsByIp) {
            const active = timestamps.filter((timestamp) => currentTime - timestamp < windowMs);
            if (active.length) requestsByIp.set(ipAddress, active);
            else requestsByIp.delete(ipAddress);
        }
    }

    return {
        consume(ipAddress) {
            const currentTime = now();
            const timestamps = (requestsByIp.get(ipAddress) || [])
                .filter((timestamp) => currentTime - timestamp < windowMs);

            if (timestamps.length >= maxRequests) {
                requestsByIp.set(ipAddress, timestamps);
                return {
                    allowed: false,
                    retryAfterSeconds: Math.max(
                        1,
                        Math.ceil((windowMs - (currentTime - timestamps[0])) / 1000),
                    ),
                };
            }

            timestamps.push(currentTime);
            requestsByIp.set(ipAddress, timestamps);
            if (requestsByIp.size > 10000) removeExpired(currentTime);
            return { allowed: true, retryAfterSeconds: 0 };
        },
    };
}

module.exports = { createPasswordRecoveryLimiter };
