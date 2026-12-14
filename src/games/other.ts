import { Session } from '../core/play';
import { tower, park, dungeon } from './puzzle';
import { shoot, money, hearts } from './action';
import { pins, protect } from './physics';
export function other(g: number, s: Session) {
  const start: Record<number, (v: Session) => void> = {
    1: (v) => pins(v, false),
    2: tower,
    3: park,
    4: money,
    6: shoot,
    7: (v) => pins(v, true),
    8: dungeon,
    9: hearts,
    10: protect,
  };
  start[g](s);
}
