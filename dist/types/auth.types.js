"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthTransportType = exports.AuthVerificationMode = void 0;
var AuthVerificationMode;
(function (AuthVerificationMode) {
    AuthVerificationMode["LOCAL"] = "local";
    AuthVerificationMode["STATELESS"] = "stateless";
    AuthVerificationMode["HYBRID"] = "hybrid";
    AuthVerificationMode["REMOTE"] = "remote";
})(AuthVerificationMode || (exports.AuthVerificationMode = AuthVerificationMode = {}));
var AuthTransportType;
(function (AuthTransportType) {
    AuthTransportType["TCP"] = "TCP";
    AuthTransportType["REDIS"] = "REDIS";
})(AuthTransportType || (exports.AuthTransportType = AuthTransportType = {}));
//# sourceMappingURL=auth.types.js.map