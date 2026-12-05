export const PORTRAIT_DIRECTIONS = [
  "right",
  "down-right",
  "down",
  "down-left",
  "left",
  "up-left",
  "up",
  "up-right",
] as const;
export type PortraitDirection = (typeof PORTRAIT_DIRECTIONS)[number];
export type PortraitPose = PortraitDirection | "default";
export const portraitSource = (pose: PortraitPose | "hover") =>
  `/images/portraits/${pose}.svg`;

// Coordinates use screen directions: positive X is right, positive Y is down.
export function portraitDirection(
  dx: number,
  dy: number,
  previous: PortraitPose = "default",
): PortraitPose {
  if (Math.hypot(dx, dy) < 0.3) return "default";
  const angle = Math.atan2(dy, dx);
  const sector = Math.PI / 4;
  if (previous !== "default") {
    const previousAngle = PORTRAIT_DIRECTIONS.indexOf(previous) * sector;
    const difference = Math.atan2(
      Math.sin(angle - previousAngle),
      Math.cos(angle - previousAngle),
    );
    // A small angular buffer prevents flicker along the eight sector boundaries.
    if (Math.abs(difference) < sector / 2 + 0.08) return previous;
  }
  const index = (Math.round(angle / sector) + 8) % 8;
  return PORTRAIT_DIRECTIONS[index];
}
