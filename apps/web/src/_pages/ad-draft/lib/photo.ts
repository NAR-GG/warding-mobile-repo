const MAX_SIDE = 1280;
const MAX_FILE_BYTES = 30 * 1024 * 1024;

export function shrinkPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_FILE_BYTES) {
      reject(new Error('too_large'));
      return;
    }
    const src = URL.createObjectURL(file);
    const image = new window.Image();
    image.onload = () => {
      URL.revokeObjectURL(src);
      const ratio = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.naturalWidth * ratio);
      canvas.height = Math.round(image.naturalHeight * ratio);
      canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.9));
    };
    image.onerror = () => {
      URL.revokeObjectURL(src);
      reject(new Error('image'));
    };
    image.src = src;
  });
}
