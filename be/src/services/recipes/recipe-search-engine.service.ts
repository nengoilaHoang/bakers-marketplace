import recipeSearchEngineDAO, {
	type RecipeSearchCandidate,
} from '#/daos/recipes/recipe-search-engine.dao.js';
import recipeIngredientsService from '#/services/recipes/recipe-ingredients.service.js';
import recipeToolsService from '#/services/recipes/recipe-tools.service.js';

// complete: có đủ mọi thứ công thức cần.
// partial: công thức dùng ít nhất một thứ đã chọn (mỗi nhóm đã chọn), xếp công thức dùng nhiều thứ đã chọn lên trước.
// flexible: công thức cần thêm tối đa 2 dụng cụ và 2 nguyên liệu ngoài những thứ đã chọn.
export type RecipeSearchMatchMode = 'complete' | 'partial' | 'flexible';

export type RecipeRequirementMatch = {
  matched: number;
  total: number;
  missing: string[];
  // Số mục người dùng chọn (không tính "khác") có trong công thức; dùng cho chế độ partial.
  selectedFound: number;
};

export type RecipeSearchResult = RecipeSearchCandidate & {
  matchMode: RecipeSearchMatchMode;
  ingredientMatch: RecipeRequirementMatch;
  toolMatch: RecipeRequirementMatch;
};

type FilterDefinition = {
  value: string;
  aliases: readonly string[];
  // Cụm từ chứa alias nhưng là thứ khác, bỏ đi trước khi dò (ví dụ "dutch oven" là nồi gang, không phải lò nướng).
  excludes?: readonly string[];
};

const TOOL_FILTERS: readonly FilterDefinition[] = [
  { value: 'oven', aliases: ['lo nuong', 'oven'], excludes: ['dutch oven'] },
  {
    value: 'mixer',
    aliases: ['may danh trung', 'electric mixer', 'hand mixer', 'mixer'],
  },
  { value: 'stand-mixer', aliases: ['may tron bot', 'stand mixer'] },
  {
    value: 'scale',
    aliases: ['can dien tu', 'digital scale', 'kitchen scale', 'scale'],
  },
  { value: 'cake-pan', aliases: ['khuon', 'cake pan'] },
  { value: 'whisk', aliases: ['phoi long', 'whisk'] },
  { value: 'spatula', aliases: ['phoi det', 'spatula'] },
  { value: 'rolling-pin', aliases: ['cay can bot', 'rolling pin'] },
  { value: 'air-fryer', aliases: ['noi chien khong dau', 'air fryer'] },
];

const INGREDIENT_FILTERS: readonly FilterDefinition[] = [
  { value: 'flour', aliases: ['bot mi', 'wheat flour', 'flour'] },
  { value: 'sugar', aliases: ['duong', 'sugar'] },
  { value: 'egg', aliases: ['trung', 'egg'] },
  { value: 'butter', aliases: ['bo', 'butter'] },
  { value: 'milk', aliases: ['sua tuoi', 'fresh milk', 'milk'] },
  { value: 'chocolate', aliases: ['chocolate', 'socola'] },
  {
    value: 'cream',
    aliases: ['kem tuoi', 'whipping cream', 'heavy cream'],
  },
  { value: 'yeast', aliases: ['men no', 'men kho', 'yeast'] },
  {
    value: 'baking-powder',
    aliases: ['baking powder', 'bot no'],
  },
  { value: 'vanilla', aliases: ['vanilla', 'vani'] },
];

class RecipeSearchEngineService {
  private readonly recipeSearchEngineDAO = recipeSearchEngineDAO;

  // Đang lọc theo dụng cụ / nguyên liệu thì xét mọi công thức, không chỉ 30 công thức mới nhất.
  public async search(
    query: string,
    hasFilters = false,
  ): Promise<RecipeSearchCandidate[]> {
    return this.recipeSearchEngineDAO.search(query, { unlimited: hasFilters });
  }

  public async filterByTools<T extends RecipeSearchCandidate>(
    recipes: T[],
    selectedTools: string[],
    mode: RecipeSearchMatchMode,
  ): Promise<Array<T & { toolMatch: RecipeRequirementMatch }>> {
    const tools = await recipeToolsService.getAllByRecipeIds(
      recipes.map((recipe) => recipe.id),
    );
    const toolsByRecipeId = this.groupRequirements(
      tools.map((tool) => ({
        recipeId: tool.recipeId,
        name: tool.name,
      })),
    );

    return recipes
      .map((recipe) => {
        const toolMatch = this.getRequirementMatch(
          toolsByRecipeId.get(recipe.id) ?? [],
          selectedTools,
          TOOL_FILTERS,
        );

        return { ...recipe, toolMatch };
      })
      .filter(({ toolMatch }) =>
        this.matchesMode(toolMatch, selectedTools, mode),
      );
  }

  public async filterByIngredients<T extends RecipeSearchCandidate>(
    recipes: T[],
    selectedIngredients: string[],
    mode: RecipeSearchMatchMode,
  ): Promise<Array<T & { ingredientMatch: RecipeRequirementMatch }>> {
    const ingredients = await recipeIngredientsService.getAllByRecipeIds(
      recipes.map((recipe) => recipe.id),
    );
    const ingredientsByRecipeId = this.groupRequirements(
      ingredients.map((ingredient) => ({
        recipeId: ingredient.recipeId,
        name: ingredient.name,
      })),
    );

    return recipes
      .map((recipe) => {
        const ingredientMatch = this.getRequirementMatch(
          ingredientsByRecipeId.get(recipe.id) ?? [],
          selectedIngredients,
          INGREDIENT_FILTERS,
        );

        return { ...recipe, ingredientMatch };
      })
      .filter(({ ingredientMatch }) =>
        this.matchesMode(ingredientMatch, selectedIngredients, mode),
      );
  }

  public toSearchResults(
    recipes: Array<
      RecipeSearchCandidate & {
        ingredientMatch: RecipeRequirementMatch;
        toolMatch: RecipeRequirementMatch;
      }
    >,
    mode: RecipeSearchMatchMode = 'partial',
  ): RecipeSearchResult[] {
    const results = recipes.map((recipe) => ({
      ...recipe,
      matchMode:
        recipe.ingredientMatch.missing.length === 0 &&
        recipe.toolMatch.missing.length === 0
          ? ('complete' as const)
          : mode,
    }));

    if (mode !== 'partial') return results;

    // Khớp một phần: công thức dùng nhiều thứ đã chọn lên trước, rồi tới công thức thiếu ít hơn.
    // Array.sort giữ nguyên thứ tự cũ (độ liên quan / mới nhất) khi hai công thức ngang nhau.
    return results.sort(
      (first, second) =>
        this.selectedFound(second) - this.selectedFound(first) ||
        this.missingCount(first) - this.missingCount(second),
    );
  }

  private selectedFound(recipe: RecipeSearchResult): number {
    return recipe.toolMatch.selectedFound + recipe.ingredientMatch.selectedFound;
  }

  private missingCount(recipe: RecipeSearchResult): number {
    return recipe.toolMatch.missing.length + recipe.ingredientMatch.missing.length;
  }

  private getRequirementMatch(
    requirements: string[],
    selectedFilters: string[],
    definitions: readonly FilterDefinition[],
  ): RecipeRequirementMatch {
    if (
      selectedFilters.length === 0 ||
      selectedFilters.some((filter) => filter.toLowerCase() === 'all')
    ) {
      return {
        matched: requirements.length,
        total: requirements.length,
        missing: [],
        selectedFound: 0,
      };
    }

    const missing = requirements.filter(
      (requirement) =>
        !this.hasRequirement(requirement, selectedFilters, definitions),
    );
    const selectedFound = this.namedFilters(selectedFilters).filter((filter) =>
      requirements.some((requirement) =>
        this.hasRequirement(requirement, [filter], definitions),
      ),
    ).length;

    return {
      matched: requirements.length - missing.length,
      total: requirements.length,
      missing,
      selectedFound,
    };
  }

  private hasRequirement(
    requirement: string,
    selectedFilters: string[],
    definitions: readonly FilterDefinition[],
  ): boolean {
    const normalizedRequirement = this.withoutNegations(
      this.normalize(requirement),
    );
    const requirementCategories = definitions.filter((definition) => {
      const text = (definition.excludes ?? []).reduce(
        (value, phrase) => this.removePhrase(value, phrase),
        normalizedRequirement,
      );
      return definition.aliases.some((alias) => this.includesPhrase(text, alias));
    });

    return selectedFilters.some((selectedFilter) => {
      const normalizedFilter = this.normalize(selectedFilter);
      const selectedDefinition = definitions.find(
        (definition) => definition.value === selectedFilter.toLowerCase(),
      );

      if (selectedDefinition) {
        return requirementCategories.includes(selectedDefinition);
      }

      if (selectedFilter.toLowerCase() === 'other') {
        return requirementCategories.length === 0;
      }

      return (
        this.includesPhrase(normalizedRequirement, normalizedFilter) ||
        this.includesPhrase(normalizedFilter, normalizedRequirement)
      );
    });
  }

  // Bỏ "khác" và "all": chế độ partial chỉ xét những mục người dùng chọn đích danh.
  private namedFilters(selectedFilters: string[]): string[] {
    return selectedFilters.filter(
      (filter) => !['other', 'all'].includes(filter.toLowerCase()),
    );
  }

  private matchesMode(
    match: RecipeRequirementMatch,
    selectedFilters: string[],
    mode: RecipeSearchMatchMode,
  ): boolean {
    if (
      selectedFilters.length === 0 ||
      selectedFilters.some((filter) => filter.toLowerCase() === 'all')
    ) {
      return true;
    }

    if (mode === 'partial') {
      // Nhóm chỉ chọn "… khác" thì không lọc; còn lại công thức phải dùng ít nhất một mục đã chọn.
      return (
        this.namedFilters(selectedFilters).length === 0 ||
        match.selectedFound > 0
      );
    }

    const allowedMissingItems = mode === 'flexible' ? 2 : 0;
    return match.missing.length <= allowedMissingItems;
  }

  private groupRequirements(
    requirements: Array<{ recipeId: string; name: string }>,
  ): Map<string, string[]> {
    const grouped = new Map<string, string[]>();

    for (const requirement of requirements) {
      const recipeRequirements = grouped.get(requirement.recipeId) ?? [];
      recipeRequirements.push(requirement.name);
      grouped.set(requirement.recipeId, recipeRequirements);
    }

    return grouped;
  }

  private includesPhrase(value: string, phrase: string): boolean {
    const normalizedPhrase = this.normalize(phrase);

    if (!value || !normalizedPhrase) {
      return false;
    }

    return ` ${value} `.includes(` ${normalizedPhrase} `);
  }

  private removePhrase(value: string, phrase: string): string {
    const normalizedPhrase = this.normalize(phrase);
    if (!normalizedPhrase) return value;
    return ` ${value} `
      .split(` ${normalizedPhrase} `)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // "Sữa tươi không đường", "sugar-free milk": từ đi sau "không" / trước "free" là thứ KHÔNG có,
  // nên bỏ đi trước khi so, để sữa không đường không bị tính là có đường.
  private withoutNegations(normalizedValue: string): string {
    return normalizedValue
      .replace(/\bkhong \S+/g, ' ')
      .replace(/\S+ free\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private normalize(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }
}

export default new RecipeSearchEngineService();
