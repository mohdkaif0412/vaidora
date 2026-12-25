/** Cabinet measurements shared by the models and the camera, kept free of three.js so pages can import them cheaply. */
export const CAB = { W: 3.4, D: 1.05, BASE: 0.14, DRAWER_H: 0.62, MID: 0.14 + 0.62 * 2 + 0.12, TOP: 4.35 };
export const drawerSpot = (i: number) => ({ x: ((i % 3) - 1) * 1.08, y: CAB.BASE + CAB.DRAWER_H * (i < 3 ? 1.5 : 0.5) + 0.05 });
export function drawerView(i: number) {
  const { x, y } = drawerSpot(i);
  return { eye: [x + 0.55, y + 1.6, 4.5] as [number, number, number], look: [x, y + 0.08, 0.66] as [number, number, number] };
}
