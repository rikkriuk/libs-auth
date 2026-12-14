'use strict';

const ROLE_SUPERADMIN_ID = 'e44ab868-2a58-4b7c-a448-b5547eca263a';
const ROLE_USER_ID = 'b96b2590-06df-4afa-bf6d-312e96d07e35';

const SUPERADMIN_PERMISSIONS = {
  AUTH: ['LOGIN_CMS', 'LOGIN_WEB'],
  ROLE: ['LIST', 'DETAIL', 'CREATE', 'UPDATE', 'SOFT_DELETE', 'FORCE_DELETE'],
  USER: ['LIST', 'DETAIL', 'CREATE', 'UPDATE', 'SOFT_DELETE', 'FORCE_DELETE'],
  APP_CONFIG: ['LIST', 'DETAIL', 'CREATE', 'UPDATE'],
};

const USER_PERMISSIONS = {
  AUTH: ['LOGIN_WEB'],
};

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert(
      'roles',
      [
        {
          id: ROLE_SUPERADMIN_ID,
          name: 'Super Admin',
          description: 'Full access across auth and application modules',
          permissions: JSON.stringify(SUPERADMIN_PERMISSIONS),
          status: 'ACTIVE',
          isCanDeleted: false,
          createdAt: new Date(),
          updatedAt: new Date(),
          deletedAt: null,
        },
        {
          id: ROLE_USER_ID,
          name: 'User',
          description: 'Standard authenticated user role',
          permissions: JSON.stringify(USER_PERMISSIONS),
          status: 'ACTIVE',
          isCanDeleted: false,
          createdAt: new Date(),
          updatedAt: new Date(),
          deletedAt: null,
        },
      ],
      { ignoreDuplicates: true },
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('roles', {
      id: [ROLE_SUPERADMIN_ID, ROLE_USER_ID],
    });
  },
};
