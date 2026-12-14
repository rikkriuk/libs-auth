# `@rikkriuk/libs-auth`

Package library NestJS mandiri untuk menangani seluruh fitur autentikasi, RBAC Roles & Permissions, manajemen User, verifikasi email OTP, reset password, rate limiting, dan JWT Guard secara **plug & play**.

## Fitur Utama

- **Auth REST API (`/v1/auth/*`)**:
  - `POST /v1/auth/login`, `POST /v1/auth/signin`, `POST /v1/auth/cms/login`
  - `POST /v1/auth/register` (OTP 6-digit via email), `POST /v1/auth/verify-email`, `POST /v1/auth/resend-otp`
  - `POST /v1/auth/forgot-password`, `POST /v1/auth/reset-password`
  - `POST /v1/auth/refresh-token`, `POST /v1/auth/cms/refresh-token`
  - `GET /v1/auth/me`, `GET/PATCH /v1/auth/profile`, `POST /v1/auth/change-password`, `POST /v1/auth/delete-account`
- **Users & Roles REST API (`/v1/users/*`, `/v1/roles/*`)**:
  - CRUD Users & Roles + `GET /v1/roles/permissions/catalog` (menggabungkan permission bawaan + `extraPermissions` dari project host).
- **Guard & Decorator**:
  - `LibAuthGuard`, `RateLimitGuard`, `@Public()`, `@CurrentUser()`, `@RequirePermission(resource, action)`, `@RequireAnyPermission(...)`, `@RateLimit(...)`.
- **Migrasi & Seeder Bawaan**:
  - Tersedia di `resources/sql/migrations` dan `resources/sql/seeds` tanpa secret atau konfigurasi spesifik project.

---

## Cara Pakai di Project Baru (mis. `api-portofolio`)

```ts
import { LibsAuthModule } from '@rikkriuk/libs-auth';

@Module({
  imports: [
    SequelizeModule.forRootAsync({ ... }),
    LibsAuthModule.forRootAsync({
      useFactory: () => ({
        jwtSecret: process.env.JWT_SECRET!,
        otpSecret: process.env.OTP_SECRET,
        webUrl: process.env.WEB_URL,
        extraPermissions: {
          PROJECT: ['LIST', 'DETAIL', 'CREATE', 'UPDATE', 'SOFT_DELETE'],
        },
        mail: {
          appName: 'My App',
          from: process.env.MAIL_FROM,
        },
      }),
    }),
  ],
})
export class AppModule {}
```

---

## Workflow GitHub Public + Local Development (Yarn 1.22)

### 1. Push `libs-auth` ke GitHub Public
> Pastikan selalu menjalankan `yarn release` sebelum commit & push agar `dist/` ter-update dan siap dipakai dari GitHub termasuk di Docker `--production`.

```bash
cd /Users/mymac/Personal/Project/libs/libs-auth
yarn release
git init
git add .
git commit -m "feat: initial @rikkriuk/libs-auth v1.0.0"
git tag v1.0.0
git remote add origin https://github.com/<USERNAME>/libs-auth.git
git push -u origin main --tags
```

### 2. Install dari GitHub di Project App (Production / CI / Deploy)
```bash
cd /Users/mymac/Personal/Project/api-portofolio
yarn add git+https://github.com/<USERNAME>/libs-auth.git#v1.0.0
```
Untuk update versi di project app setelah push tag baru (mis. `v1.0.1`):
```bash
yarn upgrade @rikkriuk/libs-auth
# atau:
yarn add git+https://github.com/<USERNAME>/libs-auth.git#v1.0.1
```

### 3. Pakai Versi Lokal Saat Development (Tanpa Push ke GitHub)
Di project consumer (mis. `api-portofolio`), pasang dari folder lokal:
```json
"@rikkriuk/libs-auth": "file:../libs/libs-auth"
```
Lalu jalankan `yarn install` (script `postinstall` di `api-portofolio` otomatis menghapus duplicate peerDependencies agar `@nestjs/*` tetap 1 singleton).
Setiap kali Anda mengubah kode di `libs-auth/src`, jalankan:
```bash
cd /Users/mymac/Personal/Project/api-portofolio
yarn libs:sync
```
untuk langsung menyalin `dist/` dan `resources/` hasil build dalam < 1 detik tanpa perlu `yarn install` ulang.

Sebelum push/deploy project consumer ke VPS/GitHub, arahkan kembali `@rikkriuk/libs-auth` ke repo GitHub tag (`yarn add "git+https://github.com/<USERNAME>/libs-auth.git#v1.0.0"`).
