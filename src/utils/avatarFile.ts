import { extension } from './constants/extensions';

/** Convertit l'image recadrée (data URL) en fichier à envoyer. */
export async function toAvatarFile(croppedImage: string): Promise<File> {
  const blob = await fetch(croppedImage).then((r) => r.blob());
  const mimeType = croppedImage.substring(croppedImage.indexOf(':') + 1, croppedImage.indexOf(';'));
  return new File([blob], `avatar.${extension[mimeType]}`, { type: mimeType || 'image/png' });
}
