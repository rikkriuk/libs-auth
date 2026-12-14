import { DynamicModule } from '@nestjs/common';
import { type AuthClientModuleAsyncOptions, type AuthClientModuleOptions } from './types/auth.types';
export declare class AuthClientModule {
    static register(options: AuthClientModuleOptions): DynamicModule;
    static registerAsync(asyncOptions: AuthClientModuleAsyncOptions): DynamicModule;
}
