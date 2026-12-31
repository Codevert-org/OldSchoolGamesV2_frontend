import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import getCroppedImg from '../../../utils/canvasUtils';
import { CropperModal } from '../CropperModal';

const AREA = { x: 10, y: 20, width: 50, height: 50 };

vi.mock('../../../utils/canvasUtils', () => ({ default: vi.fn() }));
vi.mock('react-easy-crop', () => ({
  default: ({ onCropComplete }: { onCropComplete: (percent: object, pixels: object) => void }) => (
    <button onClick={() => onCropComplete({}, AREA)}>move</button>
  ),
}));

function Page() {
  const [image, setImage] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button onClick={() => setIsOpen(true)}>open</button>
      <p>image: {image || 'none'}</p>
      <CropperModal setImage={setImage} croppedImage={image} showModal={isOpen} setShowModal={setIsOpen} />
    </>
  );
}

const dialog = () => document.querySelector('dialog')!;
const fileInput = () => document.querySelector<HTMLInputElement>('#avatarInput');
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name, hidden: true }));

async function selectImage() {
  fireEvent.change(fileInput()!, { target: { files: [new File(['x'], 'me.png', { type: 'image/png' })] } });
  await screen.findByText('move');
}

describe('CropperModal', () => {
  beforeEach(() => {
    // jsdom does not implement the dialog methods
    HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
    vi.mocked(getCroppedImg).mockReset().mockResolvedValue('data:cropped');
    render(<Page />);
    click('open');
  });

  it('should open, then close from the button or the backdrop', () => {
    expect(dialog().open).toBe(true);
    click('Annuler');
    expect(dialog().open).toBe(false);

    click('open');
    fireEvent.click(dialog().firstElementChild!);
    expect(dialog().open).toBe(true);
    fireEvent.click(dialog());
    expect(dialog().open).toBe(false);
  });

  it('should open the file picker', () => {
    const picker = vi.spyOn(fileInput()!, 'click');
    click('Choisir une image');
    expect(picker).toHaveBeenCalled();
  });

  it('should ignore an empty selection', () => {
    fireEvent.change(fileInput()!, { target: { files: [] } });
    expect(fileInput()).toBeInTheDocument();
  });

  it('should preview and return the selected area', async () => {
    await selectImage();
    fireEvent.click(screen.getByText('move'));
    expect(screen.getByAltText('Profile example').style.margin).toBe('-40px 0px 0px -20px');

    click('✅ Valider');
    expect(await screen.findByText('image: data:cropped')).toBeInTheDocument();
    expect(getCroppedImg).toHaveBeenCalledWith(expect.stringMatching(/^data:image\/png/), AREA);
    expect(dialog().open).toBe(false);
  });

  it('should keep the page unchanged when the image cannot be cropped', async () => {
    vi.mocked(getCroppedImg).mockResolvedValue(null);
    await selectImage();
    click('✅ Valider');
    await waitFor(() => expect(dialog().open).toBe(false));
    expect(screen.getByText('image: none')).toBeInTheDocument();
  });

  it('should remove the image, cropped or not', async () => {
    await selectImage();
    click('❌ Supprimer');
    expect(fileInput()).toBeInTheDocument();

    await selectImage();
    click('✅ Valider');
    await screen.findByText('image: data:cropped');
    click('❌ Supprimer');
    expect(screen.getByText('image: none')).toBeInTheDocument();
  });
});
