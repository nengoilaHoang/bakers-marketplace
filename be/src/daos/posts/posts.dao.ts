import db from '#/db/index.js';
import {
	Post,
	type PostCreate,
	type PostCursor,
	type PostFilters,
	type PostUpdate,
	type PostView,
} from '#/models/posts/posts.model.js';
import { RECIPE_TOKEN_SQL_PATTERN } from '#/utils/post-content.js';
import type { Knex } from 'knex';

const PAGE_SIZE = 20;

type PostViewRow = Post & {
  authorDisplayName: string | null;
  authorAvatarImgUrl: string | null;
  recipeId: string | null;
  recipeTitle: string | null;
  recipeCoverImgUrl: string | null;
  likeCount: number;
  commentCount: number;
  isLiked: boolean;
  isSaved: boolean;
};

class PostDAO {
  private readonly tableName = 'posts';
  private db = db;

  public async getPosts(
    filters: PostFilters,
    viewerId?: string,
    cursor?: PostCursor,
  ): Promise<{ data: PostView[]; cursor: PostCursor | null }> {
    const query = this.applyFilters(this.selectPostViews(viewerId), filters);

    if (cursor) {
      query.andWhere((builder) => {
        builder
          .where('p.createdAt', '<', cursor.createdAt)
          .orWhere((subBuilder) => {
            subBuilder
              .where('p.createdAt', '=', cursor.createdAt)
              .andWhere('p.id', '<', cursor.id);
          });
      });
    }

    const rows: PostViewRow[] = await query
      .orderBy('p.createdAt', 'desc')
      .orderBy('p.id', 'desc')
      .limit(PAGE_SIZE);

    const lastRow = rows.at(-1);

    return {
      data: rows.map((row) => this.toPostView(row)),
      cursor:
        lastRow && rows.length === PAGE_SIZE && lastRow.createdAt
          ? {
              createdAt: lastRow.createdAt,
              id: lastRow.id,
            }
          : null,
    };
  }

  public async getInitialFeed(
    filters: PostFilters,
    viewerId: string | undefined,
    limit: number,
  ): Promise<PostView[]> {
    const rows: PostViewRow[] = await this.applyFilters(
      this.selectPostViews(viewerId),
      filters,
    )
      .orderBy('p.createdAt', 'desc')
      .orderBy('p.id', 'desc')
      .limit(limit);

    return rows.map((row) => this.toPostView(row));
  }

  public async getPostsOlderThan(
    filters: PostFilters,
    viewerId: string | undefined,
    cursor: PostCursor,
    limit: number,
  ): Promise<PostView[]> {
    const rows: PostViewRow[] = await this.applyOlderCursor(
      this.applyFilters(this.selectPostViews(viewerId), filters),
      cursor,
    )
      .orderBy('p.createdAt', 'desc')
      .orderBy('p.id', 'desc')
      .limit(limit);

    return rows.map((row) => this.toPostView(row));
  }

  public async getPostsNewerThan(
    filters: PostFilters,
    viewerId: string | undefined,
    cursor: PostCursor,
    limit: number,
  ): Promise<PostView[]> {
    const rows: PostViewRow[] = await this.applyNewerCursor(
      this.applyFilters(this.selectPostViews(viewerId), filters),
      cursor,
    )
      // Fetch the oldest unseen newer posts first so a large backlog cannot
      // create a gap between the current window and the returned batch.
      .orderBy('p.createdAt', 'asc')
      .orderBy('p.id', 'asc')
      .limit(limit);

    return rows.map((row) => this.toPostView(row));
  }

  public async hasPostsOlderThan(
    filters: PostFilters,
    cursor: PostCursor,
  ): Promise<boolean> {
    const row = await this.applyOlderCursor(
      this.applyFilters(
        this.db.instance(`${this.tableName} as p`).select('p.id'),
        filters,
      ),
      cursor,
    ).first();

    return Boolean(row);
  }

  public async hasPostsNewerThan(
    filters: PostFilters,
    cursor: PostCursor,
  ): Promise<boolean> {
    const row = await this.applyNewerCursor(
      this.applyFilters(
        this.db.instance(`${this.tableName} as p`).select('p.id'),
        filters,
      ),
      cursor,
    ).first();

    return Boolean(row);
  }

  public async getById(
    id: string,
    viewerId?: string,
  ): Promise<PostView | null> {
    const row: PostViewRow | undefined = await this.selectPostViews(viewerId)
      .where('p.id', id)
      .first();

    if (!row) {
      return null;
    }

    return this.toPostView(row);
  }

  public async create(
    authorId: string,
    post: Pick<PostCreate, 'title' | 'content'>,
    trx?: Knex.Transaction,
  ): Promise<Post> {
    const [createdPost] = await (trx ?? this.db.instance)<Post>(this.tableName)
      .insert({
        ...this.removeUndefined(post),
        authorId,
      })
      .returning('*');

    return new Post(createdPost);
  }

  public async update(
    id: string,
    post: Omit<PostUpdate, 'tags'>,
    trx?: Knex.Transaction,
  ): Promise<Post | null> {
    const data = this.removeUndefined(post);

    const [updatedPost] = await (trx ?? this.db.instance)<Post>(this.tableName)
      .where('id', id)
      .update({
        ...data,
        updatedAt: (trx ?? this.db.instance).fn.now(),
      })
      .returning('*');

    if (!updatedPost) {
      return null;
    }

    return new Post(updatedPost);
  }

  public async delete(id: string): Promise<Post | null> {
    const [deletedPost] = await this.db
      .instance<Post>(this.tableName)
      .where('id', id)
      .del()
      .returning('*');

    if (!deletedPost) {
      return null;
    }

    return new Post(deletedPost);
  }

  /** A post removed by an admin counts as not existing outside the admin pages. */
  public async existsById(id: string): Promise<boolean> {
    return Boolean(
      await this.db
        .instance(this.tableName)
        .select('id')
        .where({ id, status: 'VISIBLE' })
        .first(),
    );
  }

  public async checkPostOwner(
    userId: string,
    postId: string,
  ): Promise<boolean> {
    return Boolean(
      await this.db
        .instance(this.tableName)
        .select('id')
        .where({ id: postId, authorId: userId })
        .first(),
    );
  }

  private selectPostViews(viewerId?: string): Knex.QueryBuilder {
    const knex = this.db.instance;
    const viewer = viewerId ?? null;

    return (
      knex(`${this.tableName} as p`)
        .select(
          'p.*',
          'u.displayname as authorDisplayName',
          'author_avatar.url as authorAvatarImgUrl',
          'r.id as recipeId',
          'r.title as recipeTitle',
          'f.url as recipeCoverImgUrl',
          knex.raw(
            '(SELECT count(*) FROM post_likes pl WHERE pl.post_id = p.id)::int AS like_count',
          ),
          knex.raw(
            '(SELECT count(*) FROM post_comments pc WHERE pc.post_id = p.id)::int AS comment_count',
          ),
          knex.raw(
            'EXISTS (SELECT 1 FROM post_likes pl WHERE pl.post_id = p.id AND pl.user_id = ?) AS is_liked',
            [viewer],
          ),
          knex.raw(
            'EXISTS (SELECT 1 FROM post_saves ps WHERE ps.post_id = p.id AND ps.user_id = ?) AS is_saved',
            [viewer],
          ),
        )
        .leftJoin('users as u', 'u.id', 'p.authorId')
        .leftJoin('files as author_avatar', 'author_avatar.id', 'u.avatarImgId')
        // The recipe is linked by the [[recipe:<id>]] token in the content
        .joinRaw(
          'LEFT JOIN recipes AS r ON r.id = substring(p.content from ?)::uuid',
          [RECIPE_TOKEN_SQL_PATTERN],
        )
        .leftJoin('files as f', 'f.id', 'r.coverImgId')
        .where('p.status', 'VISIBLE')
    );
  }

  private applyFilters(
    query: Knex.QueryBuilder,
    filters: PostFilters,
  ): Knex.QueryBuilder {
    if (filters.authorId) {
      query.where('p.authorId', filters.authorId);
    }

    if (filters.savedByUserId) {
      query.whereRaw(
        'EXISTS (SELECT 1 FROM post_saves ps WHERE ps.post_id = p.id AND ps.user_id = ?)',
        [filters.savedByUserId],
      );
    }

    if (filters.keyword) {
      const pattern = `%${filters.keyword}%`;

      query.where((builder) => {
        builder
          .whereRaw('unaccent(p.title) ILIKE unaccent(?)', [pattern])
          // Recipe tokens are not part of the text the author wrote.
          .orWhereRaw(
            `unaccent(regexp_replace(p.content, ?, '', 'g')) ILIKE unaccent(?)`,
            [RECIPE_TOKEN_SQL_PATTERN, pattern],
          )
          .orWhereRaw(
            'EXISTS (SELECT 1 FROM post_tags pt WHERE pt.post_id = p.id AND unaccent(pt.name) ILIKE unaccent(?))',
            [pattern],
          );
      });
    }

    if (filters.tag) {
      query.whereRaw(
        'EXISTS (SELECT 1 FROM post_tags pt WHERE pt.post_id = p.id AND pt.name = ?)',
        [filters.tag],
      );
    }

    return query;
  }

  private applyOlderCursor(
    query: Knex.QueryBuilder,
    cursor: PostCursor,
  ): Knex.QueryBuilder {
    return query.whereRaw('(p.created_at, p.id) < (?, ?::uuid)', [
      cursor.createdAt,
      cursor.id,
    ]);
  }

  private applyNewerCursor(
    query: Knex.QueryBuilder,
    cursor: PostCursor,
  ): Knex.QueryBuilder {
    return query.whereRaw('(p.created_at, p.id) > (?, ?::uuid)', [
      cursor.createdAt,
      cursor.id,
    ]);
  }

  private toPostView(row: PostViewRow): PostView {
    const {
      authorDisplayName,
      authorAvatarImgUrl,
      recipeId,
      recipeTitle,
      recipeCoverImgUrl,
      likeCount,
      commentCount,
      isLiked,
      isSaved,
      ...post
    } = row;

    return {
      ...new Post(post),
      author: post.authorId
        ? {
            id: post.authorId,
            displayName: authorDisplayName ?? '',
            avatarImgUrl: authorAvatarImgUrl ?? null,
          }
        : null,
      recipe: recipeId
        ? {
            id: recipeId,
            title: recipeTitle ?? '',
            coverImgUrl: recipeCoverImgUrl,
          }
        : null,
      likeCount,
      commentCount,
      isLiked,
      isSaved,
    };
  }

  private removeUndefined(post: Partial<Post>): Partial<Post> {
    return Object.fromEntries(
      Object.entries(post).filter(([, value]) => value !== undefined),
    );
  }
}

export default new PostDAO();
