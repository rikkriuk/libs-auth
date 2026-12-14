import type { NextFunction, Request, Response } from 'express';
declare const securityHeaders: (isProduction: boolean) => (_request: Request, response: Response, next: NextFunction) => void;
export default securityHeaders;
