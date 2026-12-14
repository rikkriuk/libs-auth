"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const securityHeaders = (isProduction) => (_request, response, next) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Cross-Origin-Resource-Policy', 'same-site');
    response.setHeader('X-DNS-Prefetch-Control', 'off');
    if (isProduction) {
        response.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
    }
    next();
};
exports.default = securityHeaders;
//# sourceMappingURL=security-headers.js.map