import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { LIBS_AUTH_OPTIONS_TOKEN } from '../../constants/auth.constants';
import type { LibsAuthModuleOptions } from '../../types/auth.types';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly resend: Resend | null;
  private readonly smtpTransport: nodemailer.Transporter | null;

  constructor(
    @Optional()
    @Inject(LIBS_AUTH_OPTIONS_TOKEN)
    private readonly options?: LibsAuthModuleOptions,
  ) {
    const resendKey = options?.mail?.resendApiKey ?? process.env.RESEND_API_KEY;
    this.resend = resendKey ? new Resend(resendKey) : null;

    const smtpHost = options?.mail?.smtpHost ?? process.env.SMTP_HOST;
    const smtpPort = options?.mail?.smtpPort ?? Number(process.env.SMTP_PORT ?? 587);
    const smtpSecure =
      options?.mail?.smtpSecure ?? process.env.SMTP_SECURE === 'true';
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

  private async deliver(to: string, subject: string, html: string) {
    const driver =
      this.options?.mail?.driver ??
      process.env.MAIL_DRIVER ??
      (this.resend ? 'resend' : this.smtpTransport ? 'smtp' : 'log');
    const from =
      this.options?.mail?.from ?? process.env.MAIL_FROM ?? 'no-reply@example.com';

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
      throw new Error(
        'Email delivery provider is not configured (set RESEND_API_KEY, SMTP_HOST, or MAIL_DRIVER=log).',
      );
    }

    this.logger.log(
      `[DEV MAIL] To=${to} | Subject="${subject}" | Body=${html
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()}`,
    );
  }

  async sendResetPasswordEmail(email: string, token: string) {
    const webUrl =
      this.options?.webUrl ?? process.env.WEB_URL ?? 'http://localhost:5173';
    const appName = this.options?.mail?.appName ?? 'Auth Service';
    const resetUrl = new URL(
      `/reset-password?token=${encodeURIComponent(token)}`,
      webUrl,
    ).toString();

    await this.deliver(
      email,
      `Reset Password — ${appName}`,
      `
        <p>Anda meminta reset password.</p>
        <p>Klik link berikut untuk melanjutkan (berlaku 30 menit):</p>
        <p><a href="${resetUrl}">${resetUrl}</a></p>
        <p>Token: <strong>${token}</strong></p>
        <p>Jika Anda tidak meminta ini, abaikan email ini.</p>
      `,
    );
  }

  async sendAccountExistsNotice(email: string) {
    await this.deliver(
      email,
      'Notifikasi Pendaftaran Akun',
      `
        <p>Seseorang mencoba mendaftar dengan email ini, tetapi akun sudah terdaftar.</p>
        <p>Jika itu Anda, silakan login atau gunakan fitur lupa password.</p>
        <p>Jika bukan Anda, abaikan email ini. Akun Anda tetap aman.</p>
      `,
    );
  }

  async sendEmailVerificationCode(email: string, code: string) {
    const appName = this.options?.mail?.appName ?? 'Auth Service';
    await this.deliver(
      email,
      `Kode Verifikasi Email — ${appName}`,
      `
        <p>Gunakan kode berikut untuk memverifikasi email Anda:</p>
        <p style="font-size: 24px; font-weight: bold; letter-spacing: 6px;">${code}</p>
        <p>Kode berlaku 10 menit dan hanya dapat digunakan satu kali.</p>
      `,
    );
  }
}
