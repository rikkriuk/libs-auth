"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const requireEnv = (name, localFallback) => {
    const value = process.env[name];
    if (value) {
        return value;
    }
    if (process.env.NODE_ENV === 'production') {
        throw new Error(`${name} must be configured in production.`);
    }
    return localFallback;
};
exports.default = requireEnv;
//# sourceMappingURL=require-env.js.map