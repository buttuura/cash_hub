import { getProductThumbnailUrl, prepareImageForUpload } from './productImage';

describe('getProductThumbnailUrl', () => {
  it('requests a compressed, resized Cloudinary image for product cards', () => {
    expect(getProductThumbnailUrl('https://res.cloudinary.com/demo/image/upload/v123/product.jpg'))
      .toBe('https://res.cloudinary.com/demo/image/upload/f_auto,q_auto:eco,w_480,c_limit/v123/product.jpg');
  });

  it('leaves non-Cloudinary and already-transformed images unchanged', () => {
    const externalImage = 'https://images.example.com/product.jpg';
    const transformedImage = 'https://res.cloudinary.com/demo/image/upload/c_fill,w_300/v123/product.jpg';

    expect(getProductThumbnailUrl(externalImage)).toBe(externalImage);
    expect(getProductThumbnailUrl(transformedImage)).toBe(transformedImage);
  });
});

describe('prepareImageForUpload', () => {
  let originalCreateImageBitmap;
  let createElement;

  afterEach(() => {
    createElement?.mockRestore();
    if (originalCreateImageBitmap) {
      global.createImageBitmap = originalCreateImageBitmap;
    } else {
      delete global.createImageBitmap;
    }
  });

  it('leaves small JPEG files unchanged and rejects non-image files', async () => {
    const smallImage = new File(['small'], 'small.jpg', { type: 'image/jpeg' });
    const pdf = new File(['document'], 'document.pdf', { type: 'application/pdf' });

    await expect(prepareImageForUpload(smallImage)).resolves.toBe(smallImage);
    await expect(prepareImageForUpload(pdf)).rejects.toThrow('Choose an image file to upload');
  });

  it('converts smaller non-JPEG images and compresses the output below 300 KB', async () => {
    const originalImage = new File(['png data'], 'small-photo.png', { type: 'image/png' });
    const bitmap = { width: 300, height: 200, close: jest.fn() };
    const context = { fillRect: jest.fn(), drawImage: jest.fn(), fillStyle: '' };
    const compressedBlob = new Blob([new Uint8Array(200_000)], { type: 'image/jpeg' });
    const canvas = {
      width: 0,
      height: 0,
      getContext: jest.fn(() => context),
      toBlob: jest.fn((callback) => callback(compressedBlob)),
    };
    originalCreateImageBitmap = global.createImageBitmap;
    const originalCreateElement = document.createElement.bind(document);
    createElement = jest.spyOn(document, 'createElement').mockImplementation((tagName) => (
      tagName === 'canvas' ? canvas : originalCreateElement(tagName)
    ));
    global.createImageBitmap = jest.fn().mockResolvedValue(bitmap);

    const prepared = await prepareImageForUpload(originalImage);

    expect(prepared).not.toBe(originalImage);
    expect(prepared.name).toBe('small-photo.jpg');
    expect(prepared.type).toBe('image/jpeg');
    expect(prepared.size).toBeLessThanOrEqual(300 * 1024);
    expect(context.drawImage).toHaveBeenCalledWith(bitmap, 0, 0, 300, 200);
    expect(bitmap.close).toHaveBeenCalled();
  });

  it('reduces dimensions until an oversized image fits the limit', async () => {
    const originalImage = new File([new Uint8Array(500_000)], 'large-photo.jpg', {
      type: 'image/jpeg',
      lastModified: 123,
    });
    const bitmap = { width: 3000, height: 2000, close: jest.fn() };
    const context = { fillRect: jest.fn(), drawImage: jest.fn(), fillStyle: '' };
    const compressedBlob = new Blob([new Uint8Array(320_000)], { type: 'image/jpeg' });
    const fittingBlob = new Blob([new Uint8Array(200_000)], { type: 'image/jpeg' });
    let attempts = 0;
    const canvas = {
      width: 0,
      height: 0,
      getContext: jest.fn(() => context),
      toBlob: jest.fn((callback) => {
        attempts += 1;
        callback(canvas.width === 2400 ? compressedBlob : fittingBlob);
      }),
    };
    originalCreateImageBitmap = global.createImageBitmap;
    const originalCreateElement = document.createElement.bind(document);
    createElement = jest.spyOn(document, 'createElement').mockImplementation((tagName) => (
      tagName === 'canvas' ? canvas : originalCreateElement(tagName)
    ));
    global.createImageBitmap = jest.fn().mockResolvedValue(bitmap);

    const prepared = await prepareImageForUpload(originalImage);

    expect(prepared.name).toBe('large-photo.jpg');
    expect(prepared.type).toBe('image/jpeg');
    expect(prepared.size).toBeLessThanOrEqual(300 * 1024);
    expect(attempts).toBe(8);
    expect(canvas.width).toBe(2000);
    expect(canvas.height).toBe(1333);
    expect(bitmap.close).toHaveBeenCalled();
  });
});
