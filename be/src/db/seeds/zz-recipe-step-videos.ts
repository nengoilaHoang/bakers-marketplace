import {
  GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client, S3ServiceException,
} from '@aws-sdk/client-s3';
import type { Knex } from 'knex';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { VIDEO_RECIPES } from '../seed-data/recipe-step-videos.js';

const AUTHOR_EMAIL = 'thaovy@example.com'; // Phạm Thảo Vy
const CONTENT_TYPE = 'video/mp4';

const recipes = VIDEO_RECIPES.map((recipe) => {
  // Giữ UUID của hai công thức cũ và các bước. Nhóm 01 là JPG cũ, 08 dành cho video bìa.
  const id = (group: string, index = 0) =>
    `${recipe.idPrefix}-${group}${String(index + 1).padStart(10, '0')}`;

  return {
    ...recipe,
    id: id('00'),
    legacyCoverId: id('01'),
    coverImgId: id('08'),
    tags: recipe.tags.map((name, i) => ({ id: id('02', i), name })),
    ingredients: recipe.ingredients.map(([name, amount, unit], i) => ({ id: id('03', i), name, amount, unit })),
    tools: recipe.tools.map(([name, amount], i) => ({ id: id('04', i), name, amount })),
    steps: recipe.steps.map((step, i) => ({
      ...step, id: id('05', i), stepOrder: i + 1, coverImgId: id('06', i),
    })),
    notes: recipe.notes.map((content, i) => ({ id: id('07', i), noteOrder: i + 1, content })),
  };
});

const media = recipes.flatMap(({ slug, folder, coverImgId, thumbnailSha256, steps }) => [
  {
    id: coverImgId,
    name: `recipe-${slug}.mp4`,
    source: `${folder}/thumbnail.mp4`,
    sha256: thumbnailSha256,
  },
  ...steps.map((step) => ({
    id: step.coverImgId,
    name: `recipe-${slug}-step-${step.stepOrder}.mp4`,
    source: `${folder}/step${step.stepOrder}.mp4`,
    sha256: step.sha256,
  })),
]);

const digest = (data: Uint8Array) => createHash('sha256').update(data).digest('base64');

// Chỉ cần mount RECIPE_MEDIA_DIR/{recipes1,...,recipes5} khi còn thiếu video trên S3.
async function prepareVideos() {
  const { AWS_REGION, S3_BUCKET_NAME, CLOUDFRONT_DOMAIN, RECIPE_MEDIA_DIR } = process.env;
  if (!AWS_REGION || !S3_BUCKET_NAME || !CLOUDFRONT_DOMAIN) {
    throw new Error('Thiếu AWS_REGION, S3_BUCKET_NAME hoặc CLOUDFRONT_DOMAIN.');
  }
  for (const field of ['id', 'name', 'sha256'] as const) {
    if (new Set(media.map((asset) => asset[field])).size !== media.length) {
      throw new Error(`Trùng ${field} trong danh sách video công thức.`);
    }
  }

  const cdn = CLOUDFRONT_DOMAIN.replace(/\/+$/, '');
  const s3 = new S3Client({ region: AWS_REGION });
  const target = (name: string) => ({ Bucket: S3_BUCKET_NAME, Key: `community/seed/${name}` });

  async function check(asset: typeof media[number]) {
    const object = target(asset.name);
    const head = await s3.send(new HeadObjectCommand({ ...object, ChecksumMode: 'ENABLED' }))
      .catch((error) => {
        if (error instanceof S3ServiceException && error.name === 'NotFound' &&
            error.$metadata.httpStatusCode === 404) return null;
        throw error;
      });
    if (!head) return null;
    if (!head.ContentLength || head.ContentType !== CONTENT_TYPE) {
      throw new Error(`Sai định dạng hoặc file trống: ${object.Key}`);
    }
    let hash = head.ChecksumSHA256;
    if (!hash || head.ChecksumType === 'COMPOSITE') {
      const { Body } = await s3.send(new GetObjectCommand(object));
      if (Body) hash = digest(await Body.transformToByteArray());
    }
    if (hash !== asset.sha256) throw new Error(`Sai nội dung video: ${object.Key}`);
    return { size: head.ContentLength, uploadedAt: head.LastModified };
  }

  try {
    const metadata = await Promise.all(media.map(check));
    const files = [];
    let uploaded = 0;
    for (const [index, asset] of media.entries()) {
      let info = metadata[index];
      if (!info) {
        if (!RECIPE_MEDIA_DIR) throw new Error(`Cần RECIPE_MEDIA_DIR để tải lên ${asset.source}`);
        const body = await readFile(join(RECIPE_MEDIA_DIR, asset.source));
        if (digest(body) !== asset.sha256) throw new Error(`Sai file nguồn: ${asset.source}`);
        try {
          await s3.send(new PutObjectCommand({
            ...target(asset.name), Body: body, ContentType: CONTENT_TYPE,
            ChecksumSHA256: asset.sha256, IfNoneMatch: '*',
          }));
          uploaded++;
        } catch (error) {
          // Một tiến trình khác có thể đã tải lên sau HEAD. Kiểm tra lại trước khi dùng.
          if (!(error instanceof S3ServiceException && error.$metadata.httpStatusCode === 412)) throw error;
        }
        info = await check(asset);
        if (!info) throw new Error(`Không tìm thấy trên S3: ${asset.name}`);
      }
      files.push({
        id: asset.id,
        originalName: asset.name,
        displayName: asset.name,
        url: `${cdn}/${target(asset.name).Key}`,
        contentType: CONTENT_TYPE,
        extName: 'mp4',
        checksum: Buffer.from(asset.sha256, 'base64').toString('hex'),
        ...info,
      });
    }
    console.log(`S3 công thức: tải mới ${uploaded}, dùng lại ${files.length - uploaded} video.`);
    return files;
  } finally {
    s3.destroy();
  }
}

async function saveVideos(trx: Knex.Transaction, files: Awaited<ReturnType<typeof prepareVideos>>) {
  const ids = files.map((file) => file.id);
  const existing = await trx('files').whereIn('id', ids).orWhereIn('url', files.map((file) => file.url));
  for (const row of existing) {
    const file = files.find((item) => item.id === row.id);
    if (!file || file.url !== row.url || file.contentType !== row.contentType ||
        (row.checksum && row.checksum !== file.checksum)) {
      throw new Error(`Trùng UUID, URL hoặc sai checksum trong files: ${row.id}`);
    }
  }

  // Các video bước cũ đã có trong files nhưng thiếu checksum và bị xếp vào images.
  await trx('files').insert(files).onConflict('id').merge(['checksum', 'size', 'uploadedAt'])
    .whereNull('files.checksum');
  await trx('videos').insert(ids.map((id) => ({ id }))).onConflict('id').ignore();
  await trx('images').whereIn('id', ids).del();
}

async function saveRecipe(trx: Knex.Transaction, recipe: typeof recipes[number], userId: string) {
  const { id, title, description, portion, coverImgId, legacyCoverId } = recipe;
  const matches = await trx('recipes').where({ id })
    .orWhere((query) => query.where({ isSnapshot: false })
      .whereRaw('normalize_recipe_search_value(title) = normalize_recipe_search_value(?)', [title]));
  if (matches.some((row) => row.id !== id || row.title !== title || row.isSnapshot ||
      (row.coverImgId && row.coverImgId !== legacyCoverId && row.coverImgId !== coverImgId))) {
    throw new Error(`Trùng UUID, tên hoặc bìa công thức: ${title}`);
  }
  const current = matches[0];
  if (!current) {
    await trx('recipes').insert({
      id, title, description, portion, coverImgId, userId, isPublic: true, isSnapshot: false,
    });
  } else if (current.userId !== userId || current.coverImgId !== coverImgId) {
    await trx('recipes').where({ id, isSnapshot: false }).update({ userId, coverImgId });
  }

  const relations = {
    recipe_ingredients: recipe.ingredients,
    recipe_tools: recipe.tools,
    recipe_tags: recipe.tags,
    recipe_notes: recipe.notes,
    recipe_steps: recipe.steps.map(({ id, stepOrder, description, coverImgId }) => ({
      id, stepOrder, description, coverImgId,
    })),
  };
  for (const [table, rows] of Object.entries(relations)) {
    const existing = await trx(table).whereIn('id', rows.map((row) => row.id));
    if (existing.some((row) => row.recipeId !== id)) {
      throw new Error(`UUID trong ${table} đã thuộc công thức khác.`);
    }
    const ids = new Set(existing.map((row) => row.id));
    const missing = rows.filter((row) => !ids.has(row.id));
    if (missing.length) {
      await trx(table).insert(missing.map((row) => ({ ...row, recipeId: id })));
    }
    if (table !== 'recipe_steps') continue;
    for (const row of existing) {
      const step = recipe.steps.find((item) => item.id === row.id);
      if (!step || step.stepOrder !== row.stepOrder ||
          (row.coverImgId && row.coverImgId !== step.coverImgId)) {
        throw new Error(`Bước đã có thứ tự hoặc media khác: ${row.id}`);
      }
      if (!row.coverImgId) {
        await trx('recipe_steps').where({ id: row.id, recipeId: id })
          .whereNull('coverImgId').update({ coverImgId: step.coverImgId });
      }
    }
  }
}

// Chạy sau seed.ts để có tài khoản Phạm Thảo Vy. Không giữ transaction trong lúc tải S3.
export async function seed(knex: Knex): Promise<void> {
  if (process.env.NODE_ENV === 'production' || process.env.NODE_ENV === 'test') return;
  const author = await knex('users').select('id').where({ email: AUTHOR_EMAIL }).first();
  if (!author) throw new Error(`Chưa có tài khoản seed ${AUTHOR_EMAIL}.`);

  const files = await prepareVideos();
  await knex.transaction(async (trx) => {
    await trx.raw("SELECT pg_advisory_xact_lock(hashtext('20261217000000_add_recipe_step_videos'))");
    await trx.raw("SELECT set_config('notifications.muted', 'on', true)");
    await saveVideos(trx, files);
    for (const recipe of recipes) await saveRecipe(trx, recipe, author.id);
  });
}
