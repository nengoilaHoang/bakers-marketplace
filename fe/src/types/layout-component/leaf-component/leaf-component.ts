import { BaseLayoutComponent, BaseLayoutComponentConfig } from '..';
import {
	ButtonLeafComponent,
	CreateButtonLeafComponent,
	UpdateButtonLeafComponent,
} from './button';
import {
	CreateRichTextLeafComponent,
	RichTextLeafComponent,
	UpdateRichTextLeafComponent,
} from './rich-text';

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

export type LeafComponent = RichTextLeafComponent | ButtonLeafComponent;

export type UpdateLeafComponent =
  | UpdateRichTextLeafComponent
  | UpdateButtonLeafComponent;

export type CreateLeafComponent =
  | CreateRichTextLeafComponent
  | CreateButtonLeafComponent;
