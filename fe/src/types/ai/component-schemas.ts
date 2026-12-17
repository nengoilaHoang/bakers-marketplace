import type { ComponentCategory, PropType } from './enums';

export type PropDefinition = {
  readonly id: string;
  key: string;
  dataType: PropType;
  isRequired: boolean;
  defaultValue?: string | null;
  enumOptions: string[];
  description: string;
};

export type ComponentSchema = {
  readonly id: string;
  readonly componentCategory: ComponentCategory;
  componentType: string;
  displayName: string;
  description: string;
  usageGuidelines: string;
  allowedChildren: string[];
  props: PropDefinition[];
  exampleConfigJson: string;
};
