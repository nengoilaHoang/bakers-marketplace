export type MascotPose =
  | 'idle'
  | 'wave'
  | 'point'
  | 'cover-eyes'
  | 'peek'
  | 'cheer'
  | 'scratch'
  | 'sleep';

export type MascotExpression =
  | 'smile'
  | 'happy'
  | 'surprised'
  | 'sad'
  | 'worried'
  | 'star'
  | 'closed';

export type MascotProp = 'none' | 'cake' | 'whisk-bowl' | 'magnifier' | 'map';

export type LookAt = { x: number; y: number };
