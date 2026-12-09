import { BoxStyleConfig, ResponsiveProp } from '..';
import {
	BaseLeafComponent,
	CreateBaseLeafComponent,
	UpdateBaseLeafComponent,
} from './leaf-component';

export type ButtonStyle = 'solid' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';
export type ButtonTarget = '_self' | '_blank';

export type ButtonBaseConfig = BoxStyleConfig & {
  label: string;
  url: string;
  style: ButtonStyle;
  size: ResponsiveProp<ButtonSize>;
  target: ButtonTarget;
};

export type ButtonConfig = ButtonBaseConfig;

export interface ButtonLeafComponent extends BaseLeafComponent<ButtonConfig> {
  componentType: 'BUTTON';
}

export interface UpdateButtonLeafComponent extends UpdateBaseLeafComponent<ButtonConfig> {
  componentType: 'BUTTON';
}

export interface CreateButtonLeafComponent extends CreateBaseLeafComponent<ButtonConfig> {
  componentType: 'BUTTON';
}
