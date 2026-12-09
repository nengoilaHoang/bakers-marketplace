import {
	BaseLeafComponent,
	CreateBaseLeafComponent,
	UpdateBaseLeafComponent,
} from './leaf-component';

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
