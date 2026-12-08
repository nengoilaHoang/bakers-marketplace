import {
  BackgroundColorType,
  BaseLayoutComponent,
  BaseLayoutComponentConfig,
  ResponsiveProp,
  TextColorType,
} from '.';

export type LeafComponentType =
  | 'CARD'
  | 'FORM'
  | 'BUTTON'
  | 'SEARCH_BAR'
  | 'FILTER'
  | 'RICH_TEXT'
  | 'IMAGE'
  | 'GALLERY'
  | 'VIDEO_PLAYER'
  | 'DIVIDER';

export interface BaseLeafComponent<
  TConfig = unknown,
> extends BaseLayoutComponent<BaseLayoutComponentConfig<TConfig>> {
  type: 'LEAF';
  componentType: LeafComponentType;
}

export interface UpdateBaseLeafComponent<
  TConfig = BaseLayoutComponentConfig<unknown>,
> extends BaseLeafComponent<TConfig> {
  type: 'LEAF';
  componentType: LeafComponentType;
}

export interface CreateBaseLeafComponent<
  TConfig = BaseLayoutComponentConfig<unknown>,
> extends BaseLeafComponent<TConfig> {
  type: 'LEAF';
  componentType: LeafComponentType;
}

export type RichTextConfig = {
  content: {
    body: string | Record<string, never>;
    format: 'html' | 'json' | 'markdown';
  };
};

export interface RichTextLeafComponent extends BaseLeafComponent<RichTextConfig> {
  componentType: 'RICH_TEXT';
}

export interface UpdateRichTextLeafComponent extends UpdateBaseLeafComponent<RichTextConfig> {
  componentType: 'RICH_TEXT';
}

export interface CreateRichTextLeafComponent extends CreateBaseLeafComponent<RichTextConfig> {
  componentType: 'RICH_TEXT';
}

export type ButtonStyle = 'solid' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';
export type ButtonTarget = '_self' | '_blank';

export type ButtonColorConfig = {
  background: BackgroundColorType;
  foreground?: TextColorType;
};

export type ButtonConfig = {
  label: string;
  url: string;
  style: ButtonStyle;
  color: ButtonColorConfig;
  size: ResponsiveProp<ButtonSize>;
  target: ButtonTarget;
};

export interface ButtonLeafComponent extends BaseLayoutComponent<
  Omit<BaseLayoutComponentConfig<ButtonConfig>, 'surfaceTheme'>
> {
  type: 'LEAF';
  componentType: 'BUTTON';
}

export interface UpdateButtonLeafComponent extends UpdateBaseLeafComponent<
  Omit<BaseLayoutComponentConfig<ButtonConfig>, 'surfaceTheme'>
> {
  componentType: 'BUTTON';
}

export interface CreateButtonLeafComponent extends CreateBaseLeafComponent<
  Omit<BaseLayoutComponentConfig<ButtonConfig>, 'surfaceTheme'>
> {
  componentType: 'BUTTON';
}

export type LeafComponent = RichTextLeafComponent | ButtonLeafComponent;

export type UpdateLeafComponent =
  | UpdateRichTextLeafComponent
  | UpdateButtonLeafComponent;

export type CreateLeafComponent =
  | CreateRichTextLeafComponent
  | CreateButtonLeafComponent;
