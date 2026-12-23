import {
  GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client, S3ServiceException,
} from '@aws-sdk/client-s3';
import type { Knex } from 'knex';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { appendRecipeToken, RECIPE_TOKEN_SQL_PATTERN } from '../../utils/post-content.js';
import { VIDEO_RECIPES } from '../seed-data/recipe-step-videos.js';
import { createRecipeSnapshot } from './z-community-data.js';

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
    ingredients: recipe.ingredients.map(([name, amount, unit, image], i) => ({
      id: id('03', i), name, amount, unit, image: `ing-${image}`,
    })),
    tools: recipe.tools.map(([name, amount, image], i) => ({ id: id('04', i), name, amount, image: `tool-${image}` })),
    steps: recipe.steps.map((step, i) => ({
      ...step, id: id('05', i), stepOrder: i + 1, coverImgId: id('06', i),
    })),
    notes: recipe.notes.map((content, i) => ({ id: id('07', i), noteOrder: i + 1, content })),
    postId: id('09'),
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

// Ảnh nguyên liệu/dụng cụ dùng chung bộ ảnh seed trên S3 (community/seed/ing-*.jpg, tool-*.jpg, 400×400).
async function saveItemImages(trx: Knex.Transaction): Promise<Map<string, string>> {
  const base = `${(process.env.CLOUDFRONT_DOMAIN ?? 'https://d3194pidmwuk3g.cloudfront.net').replace(/\/+$/, '')}/community/seed`;
  const names = [...new Set(recipes.flatMap((recipe) => [...recipe.ingredients, ...recipe.tools].map((item) => item.image)))];
  const urls = new Map(names.map((name) => [`${base}/${name}.jpg`, name]));
  const ids = new Map<string, string>();
  for (const row of await trx('files').select('id', 'url').whereIn('url', [...urls.keys()])) {
    ids.set(urls.get(row.url)!, row.id);
  }
  for (const name of names.filter((item) => !ids.has(item))) {
    const [file] = await trx('files').insert({
      displayName: name, originalName: `${name}.jpg`, url: `${base}/${name}.jpg`,
      contentType: 'image/jpeg', extName: 'jpg',
    }).returning(['id']);
    await trx('images').insert({ id: file.id, width: 400, height: 400 });
    ids.set(name, file.id);
  }
  return ids;
}

async function saveRecipe(
  trx: Knex.Transaction, recipe: typeof recipes[number], userId: string, images: Map<string, string>,
) {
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

  const withImage = <T extends { image: string }>({ image, ...item }: T) => ({ ...item, coverImgId: images.get(image)! });
  const relations = {
    recipe_ingredients: recipe.ingredients.map(withImage),
    recipe_tools: recipe.tools.map(withImage),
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
    if (table === 'recipe_ingredients' || table === 'recipe_tools') {
      // Dòng cũ chưa có ảnh thì gắn ảnh vào.
      for (const row of existing.filter((item) => !item.coverImgId)) {
        const coverImgId = (rows as Array<{ id: string; coverImgId?: string }>).find((item) => item.id === row.id)?.coverImgId;
        if (coverImgId) await trx(table).where({ id: row.id }).update({ coverImgId });
      }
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

const MINUTE = 60_000;
const POST_TABLES = ['post_comments', 'post_likes', 'post_saves'] as const;

/**
 * Giờ đăng cho các bài video để bảng tin diễn đàn xen kẽ: bài video, bài cũ có ảnh (gắn công thức),
 * bài video, ... Bài cũ không ảnh nào mới hơn thì lùi về sau, cùng bình luận/lượt thích/lượt lưu.
 */
async function planPostTimes(trx: Knex.Transaction, count: number): Promise<Date[]> {
  const now = Date.now();
  const old: Array<{ id: string; createdAt: Date; hasImage: boolean }> = await trx('posts')
    .select('id', 'createdAt', trx.raw('content ~ ? AS has_image', [RECIPE_TOKEN_SQL_PATTERN]))
    .whereNotIn('id', recipes.map((recipe) => recipe.postId))
    .andWhere({ status: 'VISIBLE' })
    .orderBy('createdAt', 'desc')
    .orderBy('id', 'desc')
    .limit(100);
  const pictured = old.filter((post) => post.hasImage).slice(0, count - 1);
  if (pictured.length < count - 1) {
    return Array.from({ length: count }, (_, i) => new Date(now - (i + 1) * 30 * MINUTE));
  }

  const last = pictured[pictured.length - 1].createdAt.getTime();
  const intruders = old.filter((post) => !post.hasImage && post.createdAt.getTime() > last);
  for (const [i, post] of intruders.entries()) {
    const shift = `${post.createdAt.getTime() - (last - (i + 2) * 15 * MINUTE)} milliseconds`;
    await trx('posts').where({ id: post.id }).update({
      createdAt: trx.raw('created_at - ?::interval', [shift]),
      updatedAt: trx.raw('updated_at - ?::interval', [shift]),
    });
    for (const table of POST_TABLES) {
      await trx(table).where({ postId: post.id }).update({ createdAt: trx.raw('created_at - ?::interval', [shift]) });
    }
  }

  // Bài video thứ k nằm giữa bài có ảnh thứ k-1 và k; bài cuối ngay dưới bài có ảnh cuối.
  const anchors = [now, ...pictured.map((post) => post.createdAt.getTime())];
  return Array.from({ length: count }, (_, i) =>
    new Date(i < pictured.length ? (anchors[i] + anchors[i + 1]) / 2 : last - 5 * MINUTE));
}

// Mỗi công thức có một bài chia sẻ của chính tác giả, kèm bình luận, lượt thích và lượt lưu.
async function savePost(
  trx: Knex.Transaction, recipe: typeof recipes[number], authorId: string, community: string[], at: Date,
) {
  const { postId, post } = recipe;
  const snapshotId = await createRecipeSnapshot(trx, recipe.id);
  await trx('posts').insert({
    id: postId,
    authorId,
    title: post.title,
    content: appendRecipeToken(post.content, snapshotId),
    createdAt: at,
    updatedAt: at,
  });
  await trx('post_tags').insert(post.tags.map((name) => ({ postId, name })));

  // Người tương tác lấy xoay vòng theo bài để mỗi lần seed ra cùng một kết quả.
  const offset = post.feedOrder * 7;
  const others = community.filter((id) => id !== authorId);
  const pickUsers = (count: number, skip = 0) =>
    Array.from({ length: Math.min(count, others.length) }, (_, i) => others[(offset + skip + i) % others.length]);
  // Mọi tương tác rơi vào khoảng từ lúc đăng tới giờ.
  const after = (fraction: number) => new Date(at.getTime() + (Date.now() - at.getTime()) * fraction);

  // Bình luận theo thứ tự, trả lời đến sau bình luận của nó.
  const entries = post.comments.map((entry) => (typeof entry === 'string' ? [entry, []] as const : entry));
  const slots = entries.reduce((total, [, replies]) => total + 1 + replies.length, 0);
  let slot = 0;
  const nextTime = () => after(++slot / (slots + 1));
  for (const [index, [content, replies]] of entries.entries()) {
    const [comment] = await trx('post_comments')
      .insert({ postId, userId: pickUsers(1, index)[0], content, createdAt: nextTime() })
      .returning(['id']);
    for (const [replyIndex, reply] of replies.entries()) {
      const byAuthor = reply.startsWith('@author:');
      await trx('post_comments').insert({
        postId,
        userId: byAuthor ? authorId : pickUsers(1, entries.length + index + replyIndex)[0],
        parentCommentId: comment.id,
        content: byAuthor ? reply.slice('@author:'.length).trim() : reply,
        createdAt: nextTime(),
      });
    }
  }

  const likers = pickUsers(12 + (offset % 9), 3);
  await trx('post_likes').insert(likers.map((userId, i) => ({ postId, userId, createdAt: after((i + 1) / (likers.length + 1)) })));
  const savers = pickUsers(3 + (offset % 4), 20);
  await trx('post_saves').insert(savers.map((userId, i) => ({ postId, userId, createdAt: after((i + 1) / (savers.length + 1)) })));
}

// Chạy sau seed.ts và z-community-data.ts để có tài khoản tác giả. Không giữ transaction trong lúc tải S3.
export async function seed(knex: Knex): Promise<void> {
  if (process.env.NODE_ENV === 'production' || process.env.NODE_ENV === 'test') return;
  const emails = [...new Set(recipes.map((recipe) => recipe.authorEmail))];
  const authors = new Map<string, string>(
    (await knex('users').select('id', 'email').whereIn('email', emails)).map((user) => [user.email, user.id]),
  );
  const missing = emails.filter((email) => !authors.has(email));
  if (missing.length) throw new Error(`Chưa có tài khoản seed ${missing.join(', ')}.`);
  const community: string[] = (await knex('users').select('id')
    .whereIn('role', ['CUSTOMER', 'BAKER']).andWhere({ status: 'ACTIVE' }).orderBy('email'))
    .map((user) => user.id);

  const files = await prepareVideos();
  await knex.transaction(async (trx) => {
    await trx.raw("SELECT pg_advisory_xact_lock(hashtext('20261217000000_add_recipe_step_videos'))");
    await trx.raw("SELECT set_config('notifications.muted', 'on', true)");
    await saveVideos(trx, files);
    const images = await saveItemImages(trx);
    for (const recipe of recipes) await saveRecipe(trx, recipe, authors.get(recipe.authorEmail)!, images);

    // Bài đã có (seed chạy lại mà không xoá dữ liệu) thì giữ nguyên.
    const existing = new Set((await trx('posts').whereIn('id', recipes.map((recipe) => recipe.postId)).select('id'))
      .map((post) => post.id));
    const pending = recipes.filter((recipe) => !existing.has(recipe.postId))
      .sort((a, b) => a.post.feedOrder - b.post.feedOrder);
    if (pending.length === 0) return;
    const times = await planPostTimes(trx, pending.length);
    for (const [i, recipe] of pending.entries()) {
      await savePost(trx, recipe, authors.get(recipe.authorEmail)!, community, times[i]);
    }
  });
}
