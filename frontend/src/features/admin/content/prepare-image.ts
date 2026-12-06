/**
 * Límite de una captura subida: 4 MB, igual que `IMAGE_MAX_UPLOAD_BYTES` de la central. Vercel
 * rechaza cuerpos de más de 4,5 MB, así que las imágenes más pesadas se reducen en el navegador
 * antes de enviarlas.
 */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
/** Lado mayor con que la central guarda las capturas (`IMAGE_MAX_SIDE_PX`): no tiene sentido enviar más. */
export const MAX_SIDE_PX = 2400;

const QUALITY = 0.9;

export class ImageTooLargeError extends Error {
  constructor() {
    super('La imagen pesa demasiado incluso reducida. Usa una de menos de 4 MB.');
  }
}

/** Ancho y alto escalados para que el lado mayor no pase de `maxSide` (nunca se agranda). */
export function fitWithin(width: number, height: number, maxSide = MAX_SIDE_PX) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

function encode(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY));
}

/**
 * Devuelve la imagen tal cual si pesa hasta 4 MB. Si pesa más, la reduce a 2400 px de lado mayor
 * y la recodifica en WEBP (conserva la transparencia) o, si el navegador no codifica WEBP, en
 * JPEG. La central igual la valida, la normaliza y le quita los metadatos.
 */
export async function prepareImage(file: File): Promise<File> {
  if (file.size <= MAX_UPLOAD_BYTES) return file;
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  let blob = await encode(canvas, 'image/webp');
  if (blob?.type !== 'image/webp') blob = await encode(canvas, 'image/jpeg');
  if (!blob || blob.size > MAX_UPLOAD_BYTES) throw new ImageTooLargeError();
  const extension = blob.type === 'image/webp' ? 'webp' : 'jpg';
  const name = `${file.name.replace(/\.[^.]+$/, '') || 'captura'}.${extension}`;
  return new File([blob], name, { type: blob.type });
}
