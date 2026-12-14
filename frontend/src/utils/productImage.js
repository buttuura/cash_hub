const MAX_UPLOAD_IMAGE_BYTES = 300 * 1024;
const MAX_UPLOAD_IMAGE_EDGES = [2400, 2000, 1600, 1300, 1000, 800, 640, 512, 400, 320, 256, 192, 128];
const JPEG_QUALITIES = [0.88, 0.78, 0.68, 0.58, 0.48, 0.38, 0.28];

export const getProductThumbnailUrl = (imageUrl) => {
  if (typeof imageUrl !== 'string') return imageUrl;

  const uploadPath = /^https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//i;
  const match = imageUrl.match(uploadPath);
  if (!match) return imageUrl;

  const pathAfterUpload = imageUrl.slice(match[0].length);
  const firstPathSegment = pathAfterUpload.split('/')[0];
  if (/^(?:a_|b_|c_|dpr_|e_|f_|fl_|g_|h_|l_|o_|q_|r_|t_|w_|x_|y_|z_)/i.test(firstPathSegment)) {
    return imageUrl;
  }

  return `${match[0]}f_auto,q_auto:eco,w_480,c_limit/${pathAfterUpload}`;
};

const decodeImageFile = async (file) => {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error('Could not read the selected image'));
      image.src = objectUrl;
    });
    return {
      width: image.naturalWidth,
      height: image.naturalHeight,
      source: image,
      close: () => {},
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
};

const canvasToJpeg = (canvas, quality) => new Promise((resolve, reject) => {
  canvas.toBlob((blob) => {
    if (blob) resolve(blob);
    else reject(new Error('Could not convert the selected image to JPEG'));
  }, 'image/jpeg', quality);
});

export const prepareImageForUpload = async (file) => {
  if (!file?.type?.startsWith('image/')) {
    throw new Error('Choose an image file to upload');
  }
  if (file.type === 'image/jpeg' && file.size <= MAX_UPLOAD_IMAGE_BYTES) {
    return file;
  }
  if (typeof document === 'undefined') {
    throw new Error('Image conversion is not available in this browser');
  }

  let bitmap;
  try {
    bitmap = await decodeImageFile(file);
    if (!bitmap.width || !bitmap.height) {
      throw new Error('The selected image has invalid dimensions');
    }

    const source = bitmap.source || bitmap;
    const contextCanvas = document.createElement('canvas');
    const context = contextCanvas.getContext('2d');
    if (!context) throw new Error('Could not prepare an image for upload');

    for (const maxEdge of MAX_UPLOAD_IMAGE_EDGES) {
      const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
      contextCanvas.width = Math.max(1, Math.round(bitmap.width * scale));
      contextCanvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.fillStyle = '#fff';
      context.fillRect(0, 0, contextCanvas.width, contextCanvas.height);
      context.drawImage(source, 0, 0, contextCanvas.width, contextCanvas.height);

      for (const quality of JPEG_QUALITIES) {
        const jpeg = await canvasToJpeg(contextCanvas, quality);
        if (jpeg.size <= MAX_UPLOAD_IMAGE_BYTES) {
          const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
          return new File([jpeg], `${baseName}.jpg`, {
            type: 'image/jpeg',
            lastModified: file.lastModified,
          });
        }
      }
    }

    throw new Error('Could not compress the image below 300 KB');
  } finally {
    bitmap?.close();
  }
};

export const prepareImagesForUpload = async (files) => {
  const preparedImages = [];
  for (const file of files) {
    preparedImages.push(await prepareImageForUpload(file));
  }
  return preparedImages;
};

export const optimizeProductImage = prepareImageForUpload;
