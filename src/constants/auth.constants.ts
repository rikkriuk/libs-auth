export const AUTH_CLIENT_TOKEN = 'AUTH_MICROSERVICE_CLIENT';
export const AUTH_MODULE_OPTIONS_TOKEN = 'AUTH_CLIENT_MODULE_OPTIONS';
export const LIBS_AUTH_OPTIONS_TOKEN = 'LIBS_AUTH_MODULE_OPTIONS';
export const LOCAL_AUTH_VERIFIER_TOKEN = 'LOCAL_AUTH_VERIFIER';

export const AUTH_PATTERNS = {
  VERIFY_TOKEN: 'auth.verify_token',
  GET_USER: 'auth.get_user',
  CHECK_PERMISSION: 'auth.check_permission',
} as const;

export const IS_PUBLIC_KEY = 'isPublic';
export const REQUIRED_PERMISSION_KEY = 'requiredPermission';
export const ANY_REQUIRED_PERMISSION_KEY = 'anyRequiredPermission';
export const ALLOW_INACTIVE_ROLE_KEY = 'allowInactiveRole';
export const RATE_LIMIT_KEY = 'rateLimit';
