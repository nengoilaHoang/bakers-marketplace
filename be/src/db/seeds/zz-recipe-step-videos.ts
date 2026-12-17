import type { Knex } from 'knex';

import { up as addRecipeStepVideos } from '../migrations/20261217000000_add_recipe_step_videos.js';

// Hai công thức có video từng bước của thaovy@example.com. Migration 20261217000000 chạy trước seed,
// nên trên DB mới (chưa có user) nó bỏ qua; seed.ts dựng lại bảng users nên mỗi lần seed công thức
// cũng mất theo. File này chạy sau cùng để tạo lại chúng.
export async function seed(knex: Knex): Promise<void> {
  await knex.transaction((trx) => addRecipeStepVideos(trx));
}
