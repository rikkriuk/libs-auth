import type { LibsAuthModuleOptions } from '../../types/auth.types';
export declare class MailService {
    private readonly options?;
    private readonly logger;
    private readonly resend;
    private readonly smtpTransport;
    constructor(options?: LibsAuthModuleOptions | undefined);
    private deliver;
    sendResetPasswordEmail(email: string, token: string): Promise<void>;
    sendAccountExistsNotice(email: string): Promise<void>;
    sendEmailVerificationCode(email: string, code: string): Promise<void>;
}
