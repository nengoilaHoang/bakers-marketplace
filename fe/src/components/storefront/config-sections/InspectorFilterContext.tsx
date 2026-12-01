import { createContext, useContext } from 'react';

export const InspectorFilterContext = createContext<string>('');

export const useInspectorFilter = (): string =>
  useContext(InspectorFilterContext);
