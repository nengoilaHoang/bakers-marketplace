import db from '#/db/index.js';

export type RecipeItemKind = 'INGREDIENT' | 'TOOL';

export type ItemEmbeddingInput = {
  kind: RecipeItemKind;
  name: string;
  embedding: string;
};

/** One product that fits a recipe, before its details are loaded. */
export type ProductSuggestionRow = {
  productId: string;
  /** Whether it is bought for an ingredient or a tool of the recipe. */
  kind: RecipeItemKind;
  /** Names of the recipe's ingredients / tools it fits, best match first. */
  matchedItems: string[];
  score: number;
};

/** Same kebab-case as the generated `slug` of recipe_ingredients / recipe_tools. */
const slugOf = (column: string) =>
  `btrim(regexp_replace(f_normalize(${column}), '[^a-z0-9]+', '-', 'g'), '-')`;

/**
 * Tags a product with what it is; never matched against a recipe, only used to say whether a product
 * fits ingredients or tools. A product without one may fit either.
 */
const KIND_TAGS = { 'nguyen-lieu': 'INGREDIENT', 'dung-cu': 'TOOL' } as const;

/**
 * Rule-based suggestions: a product fits a recipe item when one of its tags, as whole words, is part
 * of the item's slug (tag `bot-mi` fits "Bột mì đa dụng" = `bot-mi-da-dung`). Longer tags are more
 * specific and score more; ingredients weigh more than tools; a tag equal to one of the recipe's own
 * tags adds a little.
 *
 * Products are taken round-robin over the recipe items (the best product for each item, then the
 * second best, …) so one ingredient sold by many shops does not fill the whole list.
 */
class RecipeProductSuggestionDAO {
  private readonly db = db;

  public async suggest(
    recipeId: string,
    itemEmbeddings: ItemEmbeddingInput[],
    limits: Record<RecipeItemKind, number>,
  ): Promise<ProductSuggestionRow[]> {
    const kindTags = Object.keys(KIND_TAGS);
    const result = await this.db.instance.raw<{ rows: ProductSuggestionRow[] }>(
      `
			WITH items AS (
				SELECT 'INGREDIENT' AS kind, name, slug, 3 AS weight
				FROM recipe_ingredients WHERE recipe_id = :recipeId AND slug <> ''
				UNION
				SELECT 'TOOL' AS kind, name, slug, 2 AS weight
				FROM recipe_tools WHERE recipe_id = :recipeId AND slug <> ''
			),
			product_tag_slugs AS (
				SELECT product_id, ${slugOf('name')} AS tag FROM product_tags
			),
			product_kinds AS (
				SELECT product_id,
					CASE WHEN bool_or(tag = 'nguyen-lieu') AND NOT bool_or(tag = 'dung-cu') THEN 'INGREDIENT'
						WHEN bool_or(tag = 'dung-cu') AND NOT bool_or(tag = 'nguyen-lieu') THEN 'TOOL'
					END AS kind
				FROM product_tag_slugs GROUP BY product_id
			),
			matches AS (
				-- Best tag of a product for each recipe item it fits
				SELECT t.product_id, i.kind, i.name,
					max(array_length(string_to_array(t.tag, '-'), 1)) * i.weight AS points
				FROM items i
				JOIN product_tag_slugs t
					ON t.tag <> '' AND t.tag <> ALL(:kindTags)
					AND '-' || i.slug || '-' LIKE '%-' || t.tag || '-%'
				JOIN product_kinds k ON k.product_id = t.product_id AND (k.kind IS NULL OR k.kind = i.kind)
				GROUP BY t.product_id, i.kind, i.name, i.weight
			),
			fuzzy_matches AS (
				SELECT p.id AS product_id, i.kind, i.name,
					(similarity(f_normalize(p.title), f_normalize(i.name)) * i.weight)::numeric AS points
				FROM items i
				JOIN products p ON f_normalize(p.title) % f_normalize(i.name)
				LEFT JOIN product_kinds k ON k.product_id = p.id
				WHERE (k.kind IS NULL OR k.kind = i.kind)
					AND similarity(f_normalize(p.title), f_normalize(i.name)) >= 0.45
					AND NOT EXISTS (SELECT 1 FROM matches m WHERE m.product_id = p.id AND m.kind = i.kind AND m.name = i.name)
			),
			item_embeddings AS (
				SELECT kind, name, embedding::vector,
					CASE WHEN kind = 'INGREDIENT' THEN 3 ELSE 2 END AS weight
				FROM jsonb_to_recordset(:itemEmbeddings::jsonb) AS x(kind text, name text, embedding text)
			),
			semantic_matches AS (
				SELECT p.id AS product_id, ie.kind, ie.name,
					((1 - (p.embedding <=> ie.embedding)) * ie.weight)::numeric AS points
				FROM item_embeddings ie
				JOIN products p ON p.embedding IS NOT NULL
				LEFT JOIN product_kinds k ON k.product_id = p.id
				WHERE (k.kind IS NULL OR k.kind = ie.kind)
					AND (1 - (p.embedding <=> ie.embedding)) >= 0.74
					AND NOT EXISTS (SELECT 1 FROM matches m WHERE m.product_id = p.id AND m.kind = ie.kind AND m.name = ie.name)
					AND NOT EXISTS (SELECT 1 FROM fuzzy_matches fm WHERE fm.product_id = p.id AND fm.kind = ie.kind AND fm.name = ie.name)
			),
			all_matches AS (
				SELECT * FROM matches
				UNION ALL
				SELECT * FROM fuzzy_matches
				UNION ALL
				SELECT * FROM semantic_matches
			),
			recipe_tag_slugs AS (
				SELECT ${slugOf('name')} AS tag FROM recipe_tags WHERE recipe_id = :recipeId
			),
			product_ratings AS (
				SELECT oi.product_id,
					count(r.id)::int AS rating_count,
					avg(r.rating)::numeric AS avg_rating
				FROM order_items oi
				JOIN order_ratings orat ON orat.order_item_id = oi.id
				JOIN ratings r ON r.id = orat.id
				WHERE oi.product_id IS NOT NULL
				GROUP BY oi.product_id
			),
			scored AS (
				SELECT m.product_id,
					(array_agg(m.kind ORDER BY m.points DESC, m.name))[1] AS kind,
					(array_agg(m.name ORDER BY m.points DESC, m.name))[1] AS main_item,
					array_agg(m.name ORDER BY m.points DESC, m.name) AS matched_items,
					sum(m.points) + (
						SELECT count(*) FROM product_tag_slugs t JOIN recipe_tag_slugs r ON r.tag = t.tag
						WHERE t.product_id = m.product_id
					) AS score,
					coalesce(max(s.stock), 0) > 0 AS in_stock,
					CASE
						WHEN coalesce(max(pr.rating_count), 0) > 0 AND max(pr.avg_rating) >= 4.0 THEN 2
						WHEN coalesce(max(pr.rating_count), 0) >= 3 AND max(pr.avg_rating) < 3.0 THEN -1
						WHEN max(p.created_at) >= now() - interval '30 days'
							OR max(coalesce(v.registered_at, b.created_at)) >= now() - interval '30 days' THEN 1
						ELSE 0
					END AS quality_tier,
					(
						CASE
							WHEN coalesce(max(pr.rating_count), 0) > 0 AND max(pr.avg_rating) >= 4.0
								THEN (max(pr.avg_rating) * ln(max(pr.rating_count) + 1))::numeric
							ELSE 0
						END +
						CASE WHEN max(p.created_at) >= now() - interval '30 days' THEN 1.5 ELSE 0 END +
						CASE WHEN max(coalesce(v.registered_at, b.created_at)) >= now() - interval '30 days' THEN 1.5 ELSE 0 END
					) AS boost_score
				FROM all_matches m
				JOIN products p ON p.id = m.product_id
				LEFT JOIN brands b ON b.id = p.brand_id
				LEFT JOIN vendors v ON v.id = p.vendor_id
				LEFT JOIN product_ratings pr ON pr.product_id = m.product_id
				LEFT JOIN product_stocks s ON s.id = m.product_id
				GROUP BY m.product_id
			),
			ranked AS (
				SELECT *,
					row_number() OVER (
						PARTITION BY kind, main_item
						ORDER BY in_stock DESC, quality_tier DESC, (score + boost_score) DESC, product_id
					) AS turn
				FROM scored
			),
			picked AS (
				SELECT *,
					row_number() OVER (
						PARTITION BY kind
						ORDER BY in_stock DESC, quality_tier DESC, turn, (score + boost_score) DESC, product_id
					) AS position
				FROM ranked
			)
			SELECT product_id, kind, matched_items, score::int AS score
			FROM picked
			WHERE (kind = 'INGREDIENT' AND turn <= :ingredientLimit)
				OR (kind = 'TOOL' AND turn <= :toolLimit)
			ORDER BY kind, position
			`,
      {
        recipeId,
        kindTags: this.db.instance.raw('?::text[]', [kindTags]),
        itemEmbeddings: JSON.stringify(itemEmbeddings),
        ingredientLimit: limits.INGREDIENT,
        toolLimit: limits.TOOL,
      },
    );

    return result.rows;
  }
}

export default new RecipeProductSuggestionDAO();
