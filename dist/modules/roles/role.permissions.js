"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isValidRolePermissions = exports.mergeRolePermissionCatalog = exports.ROLE_PERMISSIONS = exports.BASE_ROLE_PERMISSIONS = exports.ROLE_SUPERADMIN_ID = exports.ROLE_USER_ID = void 0;
exports.ROLE_USER_ID = 'b96b2590-06df-4afa-bf6d-312e96d07e35';
exports.ROLE_SUPERADMIN_ID = 'e44ab868-2a58-4b7c-a448-b5547eca263a';
exports.BASE_ROLE_PERMISSIONS = {
    AUTH: ['LOGIN_CMS', 'LOGIN_WEB'],
    ROLE: ['LIST', 'DETAIL', 'CREATE', 'UPDATE', 'SOFT_DELETE', 'FORCE_DELETE'],
    USER: ['LIST', 'DETAIL', 'CREATE', 'UPDATE', 'SOFT_DELETE', 'FORCE_DELETE'],
    APP_CONFIG: ['LIST', 'DETAIL', 'CREATE', 'UPDATE'],
};
exports.ROLE_PERMISSIONS = exports.BASE_ROLE_PERMISSIONS;
const mergeRolePermissionCatalog = (extraPermissions) => {
    const merged = {};
    for (const [res, actions] of Object.entries(exports.BASE_ROLE_PERMISSIONS)) {
        merged[res] = [...actions];
    }
    if (extraPermissions) {
        for (const [res, actions] of Object.entries(extraPermissions)) {
            const existing = new Set(merged[res] ?? []);
            actions.forEach((a) => existing.add(a));
            merged[res] = Array.from(existing);
        }
    }
    return merged;
};
exports.mergeRolePermissionCatalog = mergeRolePermissionCatalog;
const isValidRolePermissions = (value) => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        return false;
    }
    return Object.entries(value).every(([resource, actions]) => {
        if (!resource || !Array.isArray(actions)) {
            return false;
        }
        return actions.every((action) => typeof action === 'string' && action.length > 0);
    });
};
exports.isValidRolePermissions = isValidRolePermissions;
//# sourceMappingURL=role.permissions.js.map