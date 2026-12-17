export type { ComponentCategory } from '../layout-component';

export type GuideTopic =
  | 'LAYOUT_BUILDER'
  | 'THEME_BRANDING'
  | 'COMMERCE_BLOCKS'
  | 'PUBLISHING';

/**
 * Note: EMessageSender was referenced by the class diagram but not enumerated.
 * Update values here to stay in sync with be/src/models/ai/enums.model.ts.
 */
export type MessageSender = 'USER' | 'ASSISTANT' | 'SYSTEM' | 'TOOL';

/**
 * Note: EPropType was referenced by the class diagram but not enumerated.
 * Update values here to stay in sync with be/src/models/ai/enums.model.ts.
 */
export type PropType =
  | 'STRING'
  | 'NUMBER'
  | 'BOOLEAN'
  | 'ENUM'
  | 'OBJECT'
  | 'ARRAY'
  | 'JSON'
  | 'COLOR'
  | 'URL'
  | 'IMAGE';

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };
