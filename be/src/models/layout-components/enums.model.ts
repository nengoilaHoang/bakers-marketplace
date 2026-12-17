import z from 'zod';

export const ComponentCategorySchema = z.enum([
  'COMPOSITE',
  'LEAF',
  'REPEATER',
  'COMMERCE',
]);
export type ComponentCategory = z.infer<typeof ComponentCategorySchema>;
