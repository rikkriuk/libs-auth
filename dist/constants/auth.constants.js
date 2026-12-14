"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RATE_LIMIT_KEY = exports.ALLOW_INACTIVE_ROLE_KEY = exports.ANY_REQUIRED_PERMISSION_KEY = exports.REQUIRED_PERMISSION_KEY = exports.IS_PUBLIC_KEY = exports.AUTH_PATTERNS = exports.LOCAL_AUTH_VERIFIER_TOKEN = exports.LIBS_AUTH_OPTIONS_TOKEN = exports.AUTH_MODULE_OPTIONS_TOKEN = exports.AUTH_CLIENT_TOKEN = void 0;
exports.AUTH_CLIENT_TOKEN = 'AUTH_MICROSERVICE_CLIENT';
exports.AUTH_MODULE_OPTIONS_TOKEN = 'AUTH_CLIENT_MODULE_OPTIONS';
exports.LIBS_AUTH_OPTIONS_TOKEN = 'LIBS_AUTH_MODULE_OPTIONS';
exports.LOCAL_AUTH_VERIFIER_TOKEN = 'LOCAL_AUTH_VERIFIER';
exports.AUTH_PATTERNS = {
    VERIFY_TOKEN: 'auth.verify_token',
    GET_USER: 'auth.get_user',
    CHECK_PERMISSION: 'auth.check_permission',
};
exports.IS_PUBLIC_KEY = 'isPublic';
exports.REQUIRED_PERMISSION_KEY = 'requiredPermission';
exports.ANY_REQUIRED_PERMISSION_KEY = 'anyRequiredPermission';
exports.ALLOW_INACTIVE_ROLE_KEY = 'allowInactiveRole';
exports.RATE_LIMIT_KEY = 'rateLimit';
//# sourceMappingURL=auth.constants.js.map