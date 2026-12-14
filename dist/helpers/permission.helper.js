"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hasAnyPermission = exports.hasPermission = void 0;
const hasPermission = (permissions, requirement) => {
    if (!permissions)
        return false;
    const actions = permissions[requirement.resource];
    if (!Array.isArray(actions))
        return false;
    return actions.includes(requirement.action);
};
exports.hasPermission = hasPermission;
const hasAnyPermission = (permissions, requirements) => requirements.some((req) => (0, exports.hasPermission)(permissions, req));
exports.hasAnyPermission = hasAnyPermission;
//# sourceMappingURL=permission.helper.js.map