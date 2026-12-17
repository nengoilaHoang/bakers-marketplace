import type { Knex } from 'knex';

/**
 * Hai công thức có video từng bước (20261217000000_add_recipe_step_videos) trước đây được gán
 * cho một tài khoản CUSTOMER ngẫu nhiên. Chuyển chúng về tài khoản seed thaovy@example.com
 * trên các DB đã chạy migration đó. DB chưa có hai công thức hoặc chưa có tài khoản thì bỏ qua.
 */
const RECIPE_IDS = [
  'ca6e1e01-1217-4a26-8b01-000000000001', // Bánh Canelé Bordeaux
  'f0cacc1a-1217-4a26-8b02-000000000001', // Bánh Mì Focaccia Thảo Mộc Cà Chua Bi
];
const AUTHOR_EMAIL = 'thaovy@example.com';

export async function up(knex: Knex): Promise<void> {
  const author = await knex('users').select('id').where({ email: AUTHOR_EMAIL }).first();
  if (!author) return;
  await knex('recipes')
    .whereIn('id', RECIPE_IDS)
    .where({ isSnapshot: false })
    .update({ userId: author.id });
}

export async function down(): Promise<void> {
  // Không biết chủ cũ (được chọn ngẫu nhiên), nên giữ nguyên.
}
