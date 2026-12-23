import db from '#/db/index.js';
import { Recipe } from '#/models/recipes/recipes.model.js';

const MIN_RANK_SCORE = 0.05;

type RecipeSearchRow = Recipe & {
  rankScore: number | string;
};

export type RecipeSearchCandidate = Recipe & {
  id: string;
  rankScore: number;
};

class RecipeSearchEngineDAO {
  private readonly recipesTableName = 'recipes';
  private readonly searchTableName = 'recipe_search';
  private db = db;

  // unlimited: đang lọc theo dụng cụ / nguyên liệu thì lấy mọi công thức để lọc, không chỉ 30 công thức mới nhất.
  public async search(
    query: string,
    { unlimited = false }: { unlimited?: boolean } = {},
  ): Promise<RecipeSearchCandidate[]> {
    const normalizedQuery = query.trim();
    //Empty Query Case
    if (!normalizedQuery) {
      const builder = this.db.instance<RecipeSearchRow>(
        `${this.recipesTableName} as r`,
      )
        .select('r.*', 'cover_file.url as coverImgUrl')
        .select(this.db.instance.raw('0::real AS rank_score'))
        .leftJoin('files as cover_file', 'cover_file.id', 'r.coverImgId')
        .where('r.isPublic', true)
        .andWhere('r.isSnapshot', false)
        .orderBy('r.createdAt', 'desc')
        .orderBy('r.id', 'desc');
      const data = unlimited ? await builder : await builder.limit(30);

      return data.map((recipe) => this.toSearchCandidate(recipe));
    }

    const data = await this.db.instance<RecipeSearchRow>(
      `${this.recipesTableName} as r`,
    )
      .select('r.*', 'cover_file.url as coverImgUrl')
      .select(
        this.db.instance.raw(
          'ts_rank(rs.search_vector, recipe_search_query(?)) AS rank_score',
          [normalizedQuery],
        ),
      )
      .innerJoin(
        `${this.searchTableName} as rs`,
        'r.id',
        'rs.recipeId',
      )
      .leftJoin('files as cover_file', 'cover_file.id', 'r.coverImgId')
      .whereRaw(
        'rs.search_vector @@ recipe_search_query(?)',
        [normalizedQuery],
      )
      .andWhereRaw(
        'ts_rank(rs.search_vector, recipe_search_query(?)) > ?',
        [normalizedQuery, MIN_RANK_SCORE],
      )
      .andWhere('r.isPublic', true)
      .andWhere('r.isSnapshot', false)
      .orderBy('rankScore', 'desc');

    return data.map((recipe) => this.toSearchCandidate(recipe));
  }

  private toSearchCandidate(
    data: RecipeSearchRow,
  ): RecipeSearchCandidate {
    if (!data.id) {
      throw new Error('Search result is missing recipe id');
    }

    return {
      ...new Recipe(data),
      id: data.id,
      rankScore: Number(data.rankScore),
    };
  }
}

export default new RecipeSearchEngineDAO();
