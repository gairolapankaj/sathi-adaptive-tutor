/**
 * Compresses homework/whiteboard photos right on cheap smartphones before upload.
 * Typically shrinks a 3.5 MB camera photo down to ~80–160 KB without losing
 * handwritten legibility — huge savings on rural mobile data plans!
 */
export async function compressImageForMobile(file, { maxSide = 960, quality = 0.72 } = {}) {
  const originalBytes = file.size || 0;
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = dataUrl;
  });

  let { width, height } = img;
  if (width > maxSide || height > maxSide) {
    if (width >= height) {
      height = Math.round((height * maxSide) / width);
      width = maxSide;
    } else {
      width = Math.round((width * maxSide) / height);
      height = maxSide;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
  const base64 = compressedDataUrl.split(',')[1];
  const compressedBytes = Math.round((base64.length * 3) / 4);

  return {
    dataUrl: compressedDataUrl,
    base64,
    mimeType: 'image/jpeg',
    originalKB: Math.max(1, Math.round(originalBytes / 1024)),
    compressedKB: Math.max(1, Math.round(compressedBytes / 1024)),
    savedKB: Math.max(0, Math.round((originalBytes - compressedBytes) / 1024)),
    width,
    height,
  };
}
