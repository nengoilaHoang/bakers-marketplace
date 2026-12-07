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

  // Ảnh đại diện mẫu trên S3 (thư mục community/seed, xem seed.ts)
  const imageBase = `${(process.env.CLOUDFRONT_DOMAIN ?? 'https://d3194pidmwuk3g.cloudfront.net').replace(/\/+$/, '')}/community/seed`;
  for (let number = 1; number <= accounts.length; number += 1) {
    const avatar = `avatar-hoang${number}`;
    const [file] = await knex('files')
      .insert({
        display_name: `${avatar} avatar`,
        original_name: `${avatar}.jpg`,
        url: `${imageBase}/${avatar}.jpg`,
        content_type: 'image/jpeg',
        ext_name: 'jpg',
      })
      .returning(['id']);
    await knex('images').insert({ id: file.id, width: 256, height: 256 });
    await knex('users').where({ email: `hoang${number}@gmail.com` }).update({ avatar_img_id: file.id });
  }
}
