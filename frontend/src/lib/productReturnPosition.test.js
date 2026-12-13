import {
  PRODUCT_RETURN_POSITION_KEY,
  readProductReturnPosition,
  restoreProductReturnPosition,
  saveProductReturnPosition,
} from './productReturnPosition';

describe('product return position', () => {
  let originalScrollTo;

  beforeEach(() => {
    window.sessionStorage.clear();
    originalScrollTo = window.scrollTo;
    window.scrollTo = jest.fn();
  });

  afterEach(() => {
    window.scrollTo = originalScrollTo;
    document.body.innerHTML = '';
  });

  it('saves the listing route and both vertical and carousel positions', () => {
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 420 });
    const scrollContainer = document.createElement('div');
    scrollContainer.setAttribute('data-popular-row', 'food');
    Object.defineProperty(scrollContainer, 'scrollLeft', { configurable: true, writable: true, value: 180 });
    document.body.appendChild(scrollContainer);
    const productLink = document.createElement('a');
    scrollContainer.appendChild(productLink);

    const position = saveProductReturnPosition(
      { pathname: '/shop', search: '?seller=member' },
      'product-1',
      productLink
    );

    expect(position).toMatchObject({
      productId: 'product-1',
      sourcePath: '/shop?seller=member',
      destinationPath: '/shop?seller=member',
      scrollY: 420,
      scrollContainerType: 'popular',
      scrollContainerKey: 'food',
      scrollLeft: 180,
    });
    expect(readProductReturnPosition()).toEqual(position);
  });

  it('restores the original list and horizontal carousel position', () => {
    const scrollContainer = document.createElement('div');
    scrollContainer.setAttribute('data-popular-row', 'food');
    Object.defineProperty(scrollContainer, 'scrollLeft', { configurable: true, writable: true, value: 0 });
    document.body.appendChild(scrollContainer);

    const restored = restoreProductReturnPosition({
      focusProduct: false,
      scrollY: 640,
      scrollContainerType: 'popular',
      scrollContainerKey: 'food',
      scrollLeft: 240,
    });

    expect(restored).toBe(true);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 640, left: 0 });
    expect(scrollContainer.scrollLeft).toBe(240);
    expect(window.sessionStorage.getItem(PRODUCT_RETURN_POSITION_KEY)).toBeNull();
  });

  it('scrolls the seller shop to the matching product when available', () => {
    const productCard = document.createElement('div');
    productCard.setAttribute('data-product-return-id', 'product-1');
    productCard.scrollIntoView = jest.fn();
    document.body.appendChild(productCard);

    const restored = restoreProductReturnPosition({
      focusProduct: true,
      productId: 'product-1',
      scrollY: 0,
    });

    expect(restored).toBe(true);
    expect(productCard.scrollIntoView).toHaveBeenCalledWith({ block: 'center', inline: 'center' });
  });
});
