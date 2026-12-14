import type { Knex } from 'knex';

/**
 * Ảnh bìa công thức và ảnh từng bước có thể là video (MP4, WEBM).
 * Video chỉ có dòng trong `files` (bảng `images` chỉ giữ ảnh), nên khoá ngoại
 * `cover_img_id` của `recipes` và `recipe_steps` trỏ sang `files` thay vì `images`.
 * Nguyên liệu, dụng cụ vẫn chỉ nhận ảnh.
 */
export async function up(knex: Knex): Promise<void> {
  await knex.raw(`
    ALTER TABLE recipes DROP CONSTRAINT IF EXISTS recipes_cover_img_id_foreign;
    ALTER TABLE recipes ADD CONSTRAINT recipes_cover_img_id_foreign
      FOREIGN KEY (cover_img_id) REFERENCES files (id) ON DELETE SET NULL;

    ALTER TABLE recipe_steps DROP CONSTRAINT IF EXISTS recipe_steps_cover_img_id_foreign;
    ALTER TABLE recipe_steps ADD CONSTRAINT recipe_steps_cover_img_id_foreign
      FOREIGN KEY (cover_img_id) REFERENCES files (id) ON DELETE SET NULL;
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`
    -- Video không có dòng trong images: bỏ liên kết trước khi trả khoá ngoại về images
    UPDATE recipes SET cover_img_id = NULL
    WHERE cover_img_id IS NOT NULL AND cover_img_id NOT IN (SELECT id FROM images);
    UPDATE recipe_steps SET cover_img_id = NULL
    WHERE cover_img_id IS NOT NULL AND cover_img_id NOT IN (SELECT id FROM images);

    ALTER TABLE recipes DROP CONSTRAINT IF EXISTS recipes_cover_img_id_foreign;
    ALTER TABLE recipes ADD CONSTRAINT recipes_cover_img_id_foreign
      FOREIGN KEY (cover_img_id) REFERENCES images (id) ON DELETE SET NULL;

    ALTER TABLE recipe_steps DROP CONSTRAINT IF EXISTS recipe_steps_cover_img_id_foreign;
    ALTER TABLE recipe_steps ADD CONSTRAINT recipe_steps_cover_img_id_foreign
      FOREIGN KEY (cover_img_id) REFERENCES images (id) ON DELETE SET NULL;
  `);
}
