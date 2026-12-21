const COOKIE_NAME = 'admin_token';
const TOKEN_MAX_AGE_SECONDS = 7 * 60 * 60;

function cookieAttributes() {
    return `Path=/api; HttpOnly; SameSite=Lax${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;
}

function readAdminToken(req) {
    const cookies = req.headers.cookie;
    if (typeof cookies !== 'string') return null;

    for (const cookie of cookies.split(';')) {
        const separator = cookie.indexOf('=');
        if (separator < 0 || cookie.slice(0, separator).trim() !== COOKIE_NAME) continue;
        try {
            return decodeURIComponent(cookie.slice(separator + 1).trim());
        } catch {
            return null;
        }
    }
    return null;
}

function setAdminTokenCookie(res, token) {
    res.append(
        'Set-Cookie',
        `${COOKIE_NAME}=${encodeURIComponent(token)}; ${cookieAttributes()}; Max-Age=${TOKEN_MAX_AGE_SECONDS}`
    );
}

function clearAdminTokenCookie(res) {
    res.append(
        'Set-Cookie',
        `${COOKIE_NAME}=; ${cookieAttributes()}; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`
    );
}

module.exports = { clearAdminTokenCookie, readAdminToken, setAdminTokenCookie };
