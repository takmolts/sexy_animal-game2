export type Point = { x: number; y: number };
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export interface Session {
  stage: number;
  seed: number;
  time: number;
  par: number;
  hits: number;
  status: string;
  pointer?: Point;
  start?: Point;
  hint?: () => void;
  key?: (key: string) => void;
  down?: (p: Point) => void;
  up?: (p: Point, q: Point) => void;
  move?: (p: Point) => void;
  frame: (dt: number) => void;
  end: (success: boolean, skill?: number) => void;
  sound: (f: number) => void;
  replay: number[][];
}
