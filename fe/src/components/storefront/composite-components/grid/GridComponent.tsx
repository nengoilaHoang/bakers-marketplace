import { NodeRendererMode } from '../../NodeRenderer';
import { GridModeProps } from './grid.utils';
import GridEditor from './GridEditor';
import GridView from './GridView';

const GridComponent = (props: GridModeProps) => {
  if (props.mode === NodeRendererMode.Editor) {
    return <GridEditor {...props} />;
  }

  return <GridView {...props} />;
};

export default GridComponent;
