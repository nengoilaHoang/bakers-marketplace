import type { CollectionSlug } from './collections.js';
import type { IngredientImageKey, StepImageKey, ToolImageKey } from './image-keys.js';

/** [stars 1..5, comment] */
export type Review = [stars: 1 | 2 | 3 | 4 | 5, comment: string];

export type RecipeData = {
  /** Unique, from catalog.ts. The cover is community/seed/recipe-<slug>.jpg (core recipes keep recipe-<n>). */
  slug: string;
  /** Exactly the title in catalog.ts. */
  title: string;
  description: string;
  portion: number;
  /** Wikimedia Commons searches (English) for a photo of the finished dish, best first. */
  coverQueries: string[];
  /** Lowercase, kebab-case, no accents (e.g. 'banh-mi', 'chocolate'). */
  tags: string[];
  /** [name, amount (null = "vừa đủ"), unit (null when none), picture]. */
  ingredients: Array<[name: string, amount: number | null, unit: string | null, image: IngredientImageKey]>;
  /** [name, amount, picture]. */
  tools: Array<[name: string, amount: number, image: ToolImageKey]>;
  /** [instruction, picture of the action]. */
  steps: Array<[text: string, image: StepImageKey]>;
  notes: string[];
  /** Ratings left by other users. */
  reviews: Review[];
};

/** A product picture: one of the ingredient / tool photos already on S3 (community/seed/<key>.jpg). */
export type ProductImageKey = `ing-${IngredientImageKey}` | `tool-${ToolImageKey}`;

/**
 * A product is a baking ingredient or tool (no finished cakes). Its tags decide which recipes suggest
 * it: a tag is suggested for a recipe whose ingredient / tool slug contains it as whole words.
 */
export type ProductData = {
  /** Unique, kebab-case, no accents. */
  slug: string;
  title: string;
  description: string;
  unitPrice: number;
  unitCost: number;
  unit: string;
  stock: number;
  /** First the kind ('nguyen-lieu' or 'dung-cu'), then the matching tags, most specific first. */
  tags: string[];
  notes: string[];
  image: ProductImageKey;
  /** Slugs from COLLECTION_TEMPLATES (seed-data/collections.ts); the shop gets its own copy. */
  collections: CollectionSlug[];
  /** Ratings left by buyers after delivery. */
  reviews: Review[];
};

export type VendorData = {
  email: string;
  displayname: string;
  businessType: 'COMPANY' | 'INDIVIDUAL';
  /** 10 or 13 digits, unique. */
  taxCode: string;
  brand: { name: string; domain: string; logoQueries: string[] };
  contact: {
    representativeName: string;
    representativeRole: string;
    businessAddress: string;
    businessPhone: string;
    businessEmail: string;
  };
  products: ProductData[];
};

/** A comment, optionally with replies (a reply starting with "@author:" is written by the post's author). */
export type CommentData = string | [comment: string, replies: string[]];

export type PostData = {
  title: string;
  content: string;
  tags: string[];
  kind: 'share' | 'question' | 'tip' | 'showoff' | 'review' | 'story';
  /** Shares this recipe (slug from catalog.ts): the post is written by the recipe's owner. */
  recipeSlug?: string;
  comments: CommentData[];
};
