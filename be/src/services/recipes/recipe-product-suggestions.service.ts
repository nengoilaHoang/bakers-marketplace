import recipeProductSuggestionDAO, {
	type RecipeItemKind,
} from '#/daos/recipes/recipe-product-suggestions.dao.js';
import productDAO from '#/daos/products/products.dao.js';
import type { Product } from '#/models/products/products.model.js';
import recipeService from '#/services/recipes/recipes.service.js';

export type SuggestedProduct = {
	/** Bought for one of the recipe's ingredients or for one of its tools. */
	kind: RecipeItemKind;
	/** The recipe's ingredients / tools this product is for, best match first. */
	matchedItems: string[];
	product: Product;
};

const LIMITS: Record<RecipeItemKind, number> = { INGREDIENT: 8, TOOL: 4 };

/**
 * Products to buy for a recipe: ingredients and tools from the marketplace.
 *
 * Today this is rule-based (product tags against the slugs of the recipe's ingredients and tools,
 * see RecipeProductSuggestionDAO). Swap `rank` for an AI ranker later; the response stays the same.
 */
class RecipeProductSuggestionService {
	/** Null when the recipe does not exist or the viewer may not see it. */
	public async suggestFor(recipeId: string, viewerId?: string): Promise<SuggestedProduct[] | null> {
		const recipe = await recipeService.getVisibleById(recipeId, viewerId);
		if (!recipe) return null;

		const ranked = await this.rank(recipeId);
		if (ranked.length === 0) return [];

		const products = (await productDAO.getByIds(ranked.map((row) => row.productId))) as Product[];
		const byId = new Map(products.map((product) => [product.id, product]));

		return ranked.flatMap((row) => {
			const product = byId.get(row.productId);
			return product ? [{ kind: row.kind, matchedItems: row.matchedItems, product }] : [];
		});
	}

	private rank(recipeId: string) {
		return recipeProductSuggestionDAO.suggest(recipeId, LIMITS);
	}
}

export default new RecipeProductSuggestionService();
