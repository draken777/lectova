/** The class card background: the class color fading a little darker. */
export function classGradient(color: string) {
  return `linear-gradient(145deg, ${color}, color-mix(in oklab, ${color} 70%, black))`;
}
