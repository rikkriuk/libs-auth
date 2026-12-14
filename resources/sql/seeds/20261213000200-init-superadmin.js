'use strict';

const bcrypt = require('bcrypt');

const ROLE_SUPERADMIN_ID = 'e44ab868-2a58-4b7c-a448-b5547eca263a';
const SUPERADMIN_USERID = '883506de-ffb1-420e-bb88-3cb8b2cbf290';

const superadminUsername = process.env.SUPERADMIN_USERNAME || 'admin';
const superadminEmail =
  process.env.SUPERADMIN_EMAIL || 'admin@example.com';
const superadminPassword =
  process.env.SUPERADMIN_PASSWORD || 'ChangeMeNow!2026';
const superadminFirstName = process.env.SUPERADMIN_FIRST_NAME || 'Super';
const superadminLastName = process.env.SUPERADMIN_LAST_NAME || 'Admin';

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert(
      'users',
      [
        {
          id: SUPERADMIN_USERID,
          username: superadminUsername,
          firstName: superadminFirstName,
          lastName: superadminLastName,
          email: superadminEmail.trim().toLowerCase(),
          roleId: ROLE_SUPERADMIN_ID,
          status: 'ACTIVE',
          meta: JSON.stringify({}),
          createdAt: new Date(),
          updatedAt: new Date(),
          deletedAt: null,
        },
      ],
      { ignoreDuplicates: true },
    );

    const passwordHash = await bcrypt.hash(superadminPassword, 10);

    await queryInterface.bulkInsert(
      'authentications',
      [
        {
          id: 'a0e3c129-ee3b-43a5-9ed9-1add14543967',
          userId: SUPERADMIN_USERID,
          method: 'email-password',
          passwordHash,
          isPasswordExpired: false,
          verifiedAt: new Date(),
          blockedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          deletedAt: null,
        },
      ],
      { ignoreDuplicates: true },
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('authentications', {
      userId: SUPERADMIN_USERID,
    });
    await queryInterface.bulkDelete('users', {
      id: SUPERADMIN_USERID,
    });
  },
};
