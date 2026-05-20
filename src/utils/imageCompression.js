/**
 * Utilitário centralizado de compressão de imagens.
 * Redimensiona e comprime antes do upload para evitar erros de memória em dispositivos móveis.
 */

/**
 * Comprime e redimensiona uma imagem.
 * @param {File} file - Arquivo de imagem original
 * @param {number} maxDimension - Dimensão máxima (largura ou altura) em pixels. Default: 1024
 * @param {number} quality - Qualidade JPEG (0-1). Default: 0.70
 * @returns {Promise<File>} Arquivo comprimido
 */
export function compressImage(file, maxDimension = 1024, quality = 0.70) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;

      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { willReadFrequently: false });
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob((blob) => {
        // Liberar canvas imediatamente para liberar RAM
        canvas.width = 0;
        canvas.height = 0;
        if (!blob) {
          reject(new Error('Falha ao comprimir imagem'));
          return;
        }
        resolve(new File([blob], `photo_${Date.now()}.jpg`, { type: 'image/jpeg' }));
      }, 'image/jpeg', quality);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Falha ao carregar imagem para compressão'));
    };

    img.src = url;
  });
}

/**
 * Comprime uma imagem e retorna também uma URL de preview local (do arquivo comprimido).
 * Lembre-se de chamar URL.revokeObjectURL(previewUrl) quando não for mais necessária.
 * @param {File} file - Arquivo de imagem original
 * @param {number} maxDimension - Dimensão máxima em pixels. Default: 1024
 * @param {number} quality - Qualidade JPEG (0-1). Default: 0.70
 * @returns {Promise<{compressedFile: File, previewUrl: string}>}
 */
export async function compressImageWithPreview(file, maxDimension = 1024, quality = 0.70) {
  const compressedFile = await compressImage(file, maxDimension, quality);
  const previewUrl = URL.createObjectURL(compressedFile);
  return { compressedFile, previewUrl };
}