import productDAO from '#/daos/products/products.dao.js';
import recipeProductSuggestionDAO, {
	type ItemEmbeddingInput,
	type RecipeItemKind,
} from '#/daos/recipes/recipe-product-suggestions.dao.js';
import type { Product } from '#/models/products/products.model.js';
import recipeService from '#/services/recipes/recipes.service.js';
import aiService from '../ai/ai.service.js';

export type SuggestedProduct = {
  /** Bought for one of the recipe's ingredients or for one of its tools. */
  kind: RecipeItemKind;
  /** The recipe's ingredients / tools this product is for, best match first. */
  matchedItems: string[];
  product: Product;
};

const LIMITS: Record<RecipeItemKind, number> = { INGREDIENT: 10, TOOL: 10 };

/**
 * Products to buy for a recipe: ingredients and tools from the marketplace.
 *
 * Today this is rule-based (product tags against the slugs of the recipe's ingredients and tools,
 * see RecipeProductSuggestionDAO). Swap `rank` for an AI ranker later; the response stays the same.
 */
class RecipeProductSuggestionService {
  /** Null when the recipe does not exist or the viewer may not see it. */
  public async suggestFor(
    recipeId: string,
    viewerId?: string,
  ): Promise<SuggestedProduct[] | null> {
    const recipe = await recipeService.getVisibleById(recipeId, viewerId);
    if (!recipe) return null;

    const items: Array<{ kind: RecipeItemKind; name: string }> = [
      ...recipe.recipeTools.map((item) => ({
        kind: 'TOOL' as const,
        name: item.name,
      })),
      ...recipe.recipeIngredients.map((item) => ({
        kind: 'INGREDIENT' as const,
        name: item.name,
      })),
    ];

    let itemEmbeddings: ItemEmbeddingInput[] = [];
    if (items.length > 0) {
      try {
        const { embeddings } = await aiService.embed({
          texts: items.map((item) => item.name),
        });
        itemEmbeddings = items.flatMap((item, index) => {
          const vec = embeddings[index];
          return vec ? [{ ...item, embedding: JSON.stringify(vec) }] : [];
        });
      } catch {
        itemEmbeddings = [];
      }
    }

    const ranked = await this.rank(recipeId, itemEmbeddings);
    if (ranked.length === 0) return [];

    const products = (await productDAO.getByIds(
      ranked.map((row) => row.productId),
    )) as Product[];
    const byId = new Map(products.map((product) => [product.id, product]));

    return ranked.flatMap((row) => {
      const product = byId.get(row.productId);
      return product
        ? [{ kind: row.kind, matchedItems: row.matchedItems, product }]
        : [];
    });
  }

  private rank(recipeId: string, itemEmbeddings: ItemEmbeddingInput[]) {
    return recipeProductSuggestionDAO.suggest(recipeId, itemEmbeddings, LIMITS);
  }
}

export default new RecipeProductSuggestionService();
