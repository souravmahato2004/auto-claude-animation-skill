// Re-timing to the trimmed voiceover (5 Dec 2026, owner: ~45 s, normal speed). The scenes are still authored in the OLD
// timeline (story.ts frames/EV); tools/warp.py maps new VO time -> old time on matched words, and jumps over the shots of
// removed lines with a 0.4 s crossfade (each side keeps its own shot, normal speed). Captions + SFX use new time.
import { WARP, JUMPS, NEW_TOTAL } from "./warpdata";
import { FPS, layersAt, shotAt, smooth } from "./story";
export { NEW_TOTAL };
const X = 0.4;
export const warpT = (tn: number): number => {
  if (tn <= WARP[0][0]) return WARP[0][1];
  for (let i = 0; i < WARP.length - 1; i++) {
    const [n0, o0] = WARP[i], [n1, o1] = WARP[i + 1];
    if (n1 <= n0) continue;
    if (tn >= n0 && tn < n1) return o0 + ((o1 - o0) * (tn - n0)) / (n1 - n0);
  }
  return WARP[WARP.length - 1][1];
};
export type Layer = { id: number; f: number; alpha: number };
const ids = (a: number, b: number) => [shotAt(Math.round(a * FPS) - 1).id, shotAt(Math.round(b * FPS)).id];
export const layersNew = (fn: number): Layer[] => {
  const tn = fn / FPS;
  for (const [nj, pre, post, a, b] of JUMPS) {
    if (tn >= nj - X / 2 && tn < nj + X / 2) {
      const [idA, idB] = ids(a, b);
      return [{ id: idA, f: (pre + tn - nj) * FPS, alpha: 1 }, { id: idB, f: (post + tn - nj) * FPS, alpha: smooth((tn - (nj - X / 2)) / X) }];
    }
  }
  const o = warpT(tn) * FPS;
  for (const [nj, , , a, b] of JUMPS) if (o >= a * FPS && o < b * FPS) { const [idA, idB] = ids(a, b); return [{ id: tn < nj ? idA : idB, f: o, alpha: 1 }]; }
  return layersAt(o).map((l) => ({ ...l, f: o }));
};
