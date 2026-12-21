const DEFAULT_ORIGIN = 'http://localhost:5173';
let cachedValue;
let cachedOrigins;

function getAllowedOrigins(value = process.env.CORS_ORIGINS) {
    const configured = value === undefined ? DEFAULT_ORIGIN : value;
    if (configured === cachedValue && cachedOrigins) return cachedOrigins;

    const origins = configured.split(',').map((origin) => origin.trim()).filter(Boolean);
    if (origins.length === 0 || origins.includes('*')) {
        throw new Error('CORS_ORIGINS must contain one or more explicit origins and cannot include *');
    }

    for (const origin of origins) {
        let parsedOrigin;
        try {
            parsedOrigin = new URL(origin);
        } catch {
            throw new Error(`Invalid origin in CORS_ORIGINS: ${origin}`);
        }
        if (!['http:', 'https:'].includes(parsedOrigin.protocol) || parsedOrigin.origin !== origin) {
            throw new Error(`CORS_ORIGINS entries must be exact HTTP(S) origins: ${origin}`);
        }
    }

    cachedValue = configured;
    cachedOrigins = new Set(origins);
    return cachedOrigins;
}

function isAllowedOrigin(origin) {
    return typeof origin === 'string' && getAllowedOrigins().has(origin);
}

module.exports = { getAllowedOrigins, isAllowedOrigin };
