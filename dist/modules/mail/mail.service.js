"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var MailService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.MailService = void 0;
const common_1 = require("@nestjs/common");
const nodemailer = __importStar(require("nodemailer"));
const resend_1 = require("resend");
const auth_constants_1 = require("../../constants/auth.constants");
let MailService = MailService_1 = class MailService {
    options;
    logger = new common_1.Logger(MailService_1.name);
    resend;
    smtpTransport;
    constructor(options) {
        this.options = options;
        const resendKey = options?.mail?.resendApiKey ?? process.env.RESEND_API_KEY;
        this.resend = resendKey ? new resend_1.Resend(resendKey) : null;
        const smtpHost = options?.mail?.smtpHost ?? process.env.SMTP_HOST;
        const smtpPort = options?.mail?.smtpPort ?? Number(process.env.SMTP_PORT ?? 587);
        const smtpSecure = options?.mail?.smtpSecure ?? process.env.SMTP_SECURE === 'true';
        const smtpUser = options?.mail?.smtpUser ?? process.env.SMTP_USER;
        const smtpPass = options?.mail?.smtpPass ?? process.env.SMTP_PASS;
        this.smtpTransport = smtpHost
            ? nodemailer.createTransport({
                host: smtpHost,
                port: smtpPort,
                secure: smtpSecure,
                auth: smtpUser ? { user: smtpUser, pass: smtpPass } : undefined,
            })
            : null;
    }
    async deliver(to, subject, html) {
        const driver = this.options?.mail?.driver ??
            process.env.MAIL_DRIVER ??
            (this.resend ? 'resend' : this.smtpTransport ? 'smtp' : 'log');
        const from = this.options?.mail?.from ?? process.env.MAIL_FROM ?? 'no-reply@example.com';
        if (driver === 'resend' && this.resend) {
            const { error } = await this.resend.emails.send({
                from,
                to,
                subject,
                html,
            });
            if (error) {
                this.logger.error(`Resend failed: ${JSON.stringify(error)}`);
                throw new Error('Email delivery failed via Resend.');
            }
            return;
        }
        if (driver === 'smtp' && this.smtpTransport) {
            await this.smtpTransport.sendMail({ from, to, subject, html });
            return;
        }
        if (process.env.NODE_ENV === 'production' && driver !== 'log') {
            throw new Error('Email delivery provider is not configured (set RESEND_API_KEY, SMTP_HOST, or MAIL_DRIVER=log).');
        }
        this.logger.log(`[DEV MAIL] To=${to} | Subject="${subject}" | Body=${html
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()}`);
    }
    async sendResetPasswordEmail(email, token) {
        const webUrl = this.options?.webUrl ?? process.env.WEB_URL ?? 'http://localhost:5173';
        const appName = this.options?.mail?.appName ?? 'Auth Service';
        const resetUrl = new URL(`/reset-password?token=${encodeURIComponent(token)}`, webUrl).toString();
        await this.deliver(email, `Reset Password — ${appName}`, `
        <p>Anda meminta reset password.</p>
        <p>Klik link berikut untuk melanjutkan (berlaku 30 menit):</p>
        <p><a href="${resetUrl}">${resetUrl}</a></p>
        <p>Token: <strong>${token}</strong></p>
        <p>Jika Anda tidak meminta ini, abaikan email ini.</p>
      `);
    }
    async sendAccountExistsNotice(email) {
        await this.deliver(email, 'Notifikasi Pendaftaran Akun', `
        <p>Seseorang mencoba mendaftar dengan email ini, tetapi akun sudah terdaftar.</p>
        <p>Jika itu Anda, silakan login atau gunakan fitur lupa password.</p>
        <p>Jika bukan Anda, abaikan email ini. Akun Anda tetap aman.</p>
      `);
    }
    async sendEmailVerificationCode(email, code) {
        const appName = this.options?.mail?.appName ?? 'Auth Service';
        await this.deliver(email, `Kode Verifikasi Email — ${appName}`, `
        <p>Gunakan kode berikut untuk memverifikasi email Anda:</p>
        <p style="font-size: 24px; font-weight: bold; letter-spacing: 6px;">${code}</p>
        <p>Kode berlaku 10 menit dan hanya dapat digunakan satu kali.</p>
      `);
    }
};
exports.MailService = MailService;
exports.MailService = MailService = MailService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Optional)()),
    __param(0, (0, common_1.Inject)(auth_constants_1.LIBS_AUTH_OPTIONS_TOKEN)),
    __metadata("design:paramtypes", [Object])
], MailService);
//# sourceMappingURL=mail.service.js.map