import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { drawToken, flipToken } from '../tokens';

describe('drawToken', () => {
  it('injects a circle SVG with the correct fill color', () => {
    const el = document.createElement('span');
    drawToken(el, 'white');
    const circle = el.querySelector('circle');
    expect(circle).not.toBeNull();
    expect(circle!.getAttribute('fill')).toBe('white');
  });

  it('works with black color', () => {
    const el = document.createElement('span');
    drawToken(el, 'black');
    expect(el.querySelector('circle')!.getAttribute('fill')).toBe('black');
  });

  it('overwrites previous content', () => {
    const el = document.createElement('span');
    el.innerHTML = '<p>old</p>';
    drawToken(el, 'white');
    expect(el.querySelector('p')).toBeNull();
    expect(el.querySelector('circle')).not.toBeNull();
  });
});

describe('flipToken', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('starts with an ellipse in fromColor', () => {
    const el = document.createElement('span');
    flipToken(el, 'white', 'black');
    const ellipse = el.querySelector('ellipse');
    expect(ellipse).not.toBeNull();
    expect(ellipse!.getAttribute('fill')).toBe('white');
  });

  it('changes fill to toColor at mid-animation', () => {
    const el = document.createElement('span');
    flipToken(el, 'white', 'black');
    vi.advanceTimersByTime(5 * 50); // après les 5 steps de réduction
    const ellipse = el.querySelector('ellipse')!;
    expect(ellipse.getAttribute('fill')).toBe('black');
  });

  it('ends with a circle in toColor after full animation', () => {
    const el = document.createElement('span');
    flipToken(el, 'white', 'black');
    vi.advanceTimersByTime((5 * 2 + 1) * 50 + 10);
    const circle = el.querySelector('circle');
    expect(circle).not.toBeNull();
    expect(circle!.getAttribute('fill')).toBe('black');
  });
});
