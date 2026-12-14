import { z } from 'zod';

export const GuideTopicSchema = z.enum([
  'LAYOUT_BUILDER',
  'THEME_BRANDING',
  'COMMERCE_BLOCKS',
  'PUBLISHING',
  'VENDOR_OPERATIONS',
]);
export type GuideTopic = z.infer<typeof GuideTopicSchema>;

export const MessageSenderSchema = z.enum([
  'USER',
  'ASSISTANT',
  'SYSTEM',
  'TOOL',
]);
export type MessageSender = z.infer<typeof MessageSenderSchema>;

/**
 * Type of a property in a layout component so that the ai can understand it.
 * @enum {string}
 */
export const PropTypeSchema = z.enum([
  'STRING',
  'NUMBER',
  'BOOLEAN',
  'ENUM',
  'OBJECT',
  'ARRAY',
  'JSON',
  'COLOR',
  'URL',
  'IMAGE',
]);
export type PropType = z.infer<typeof PropTypeSchema>;
