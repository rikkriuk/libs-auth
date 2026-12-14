"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AllowInactiveRole = exports.RequireAnyPermission = exports.RequirePermission = void 0;
const common_1 = require("@nestjs/common");
const auth_constants_1 = require("../constants/auth.constants");
const RequirePermission = (resource, action) => (0, common_1.SetMetadata)(auth_constants_1.REQUIRED_PERMISSION_KEY, {
    resource,
    action,
});
exports.RequirePermission = RequirePermission;
const RequireAnyPermission = (...permissions) => (0, common_1.SetMetadata)(auth_constants_1.ANY_REQUIRED_PERMISSION_KEY, permissions);
exports.RequireAnyPermission = RequireAnyPermission;
const AllowInactiveRole = () => (0, common_1.SetMetadata)(auth_constants_1.ALLOW_INACTIVE_ROLE_KEY, true);
exports.AllowInactiveRole = AllowInactiveRole;
//# sourceMappingURL=require-permission.decorator.js.map