import bcrypt from 'bcrypt';
import type { Knex } from 'knex';

// Knex runs this file after seed.ts, which rebuilds the users table's contents.
export async function seed(knex: Knex): Promise<void> {
  const accounts = await Promise.all(
    Array.from({ length: 6 }, async (_, index) => {
      const number = index + 1;
      return {
        email: `hoang${number}@gmail.com`,
        displayname: `Hoang ${number}`,
        hashed_password: await bcrypt.hash('123456789', 12),
        role: 'CUSTOMER',
      };
    }),
  );

  await knex('users').insert(accounts).onConflict('email').ignore();
}
