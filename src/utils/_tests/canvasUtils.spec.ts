import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import getCroppedImg from '../canvasUtils';

const AREA = { x: 10, y: 20, width: 100, height: 100 };
const drawImage = vi.fn();
let imageEvent: string;

beforeEach(() => {
  imageEvent = 'load';
  // jsdom neither loads images nor draws
  vi.spyOn(HTMLImageElement.prototype, 'src', 'set').mockImplementation(function (this: HTMLImageElement) {
    this.dispatchEvent(new Event(imageEvent));
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;base64,AAAA');
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    { drawImage } as unknown as GPUCanvasContext,
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('getCroppedImg', () => {
  it('should draw only the selected area', async () => {
    await expect(getCroppedImg('image.png', AREA)).resolves.toBe('data:image/jpeg;base64,AAAA');
    expect(drawImage).toHaveBeenCalledWith(expect.any(HTMLImageElement), 10, 20, 100, 100, 0, 0, 100, 100);
  });

  it('should return nothing when the browser cannot draw', async () => {
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    await expect(getCroppedImg('image.png', AREA)).resolves.toBeNull();
  });

  it('should fail on an unreadable image', async () => {
    imageEvent = 'error';
    await expect(getCroppedImg('image.png', AREA)).rejects.toBeInstanceOf(Event);
  });
});
