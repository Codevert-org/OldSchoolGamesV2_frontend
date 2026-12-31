// Pions dessinés directement dans le DOM : React ne pilote pas une animation image par image

const FLIP_STEP_MS = 50;
const FLIP_WIDTHS = [25, 20, 15, 10, 5];

export function drawToken(el: HTMLElement, color: string) {
  el.innerHTML = `<svg width="46" height="46"><circle cx="23" cy="23" r="20" stroke="black" stroke-width="2" fill="${color}"/></svg>`;
}

/** Fait tomber le pion depuis le dessus du plateau jusqu'à sa ligne. */
export function dropToken(el: HTMLElement, color: string, rowIndex: number) {
  drawToken(el, color);
  const svg = el.querySelector('svg') as SVGElement;
  let position = rowIndex * -100 - 100;

  const animate = () => {
    position += 50;
    svg.style.transform = `translate3d(0, ${position}px, 0)`;
    if (position < 0) requestAnimationFrame(animate);
  };

  animate();
}

/** Aplatit le pion dans l'ancienne couleur, puis le regonfle dans la nouvelle. */
export function flipToken(el: HTMLElement, fromColor: string, toColor: string) {
  el.innerHTML = `<svg width="46" height="46"><ellipse cx="23" cy="23" rx="20" ry="20" stroke="black" stroke-width="2" fill="${fromColor}"/></svg>`;
  const ellipse = el.querySelector('ellipse') as SVGEllipseElement;
  const at = (step: number, change: () => void) => setTimeout(change, step * FLIP_STEP_MS);
  const middle = FLIP_WIDTHS.length;

  FLIP_WIDTHS.forEach((rx, i) => {
    at(i, () => ellipse.setAttribute('rx', String(rx)));
    at(2 * middle - i, () => ellipse.setAttribute('rx', String(rx)));
  });
  at(middle, () => ellipse.setAttribute('fill', toColor));
  at(2 * middle + 1, () => drawToken(el, toColor));
}
