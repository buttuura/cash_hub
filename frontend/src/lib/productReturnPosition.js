export const PRODUCT_RETURN_POSITION_KEY = 'cashhub-product-return-position';

export function saveProductReturnPosition(location, productId, sourceElement) {
  const scrollContainer = sourceElement?.closest('[data-popular-row], [data-product-scroll]');
  const scrollContainerType = scrollContainer?.hasAttribute('data-popular-row')
    ? 'popular'
    : scrollContainer?.hasAttribute('data-product-scroll')
      ? 'product'
      : null;
  const scrollContainerKey = scrollContainerType === 'popular'
    ? scrollContainer.dataset.popularRow
    : scrollContainerType === 'product'
      ? scrollContainer.dataset.productScroll
      : null;
  const sourcePath = `${location.pathname}${location.search}`;
  const position = {
    productId: String(productId),
    sourcePath,
    destinationPath: sourcePath,
    scrollY: window.scrollY,
    scrollContainerType,
    scrollContainerKey,
    scrollLeft: scrollContainer?.scrollLeft || 0,
    focusProduct: false,
  };

  try {
    window.sessionStorage.setItem(PRODUCT_RETURN_POSITION_KEY, JSON.stringify(position));
  } catch (error) {
    console.warn('Failed to save product return position', error);
  }

  return position;
}

export function readProductReturnPosition() {
  try {
    const savedPosition = window.sessionStorage.getItem(PRODUCT_RETURN_POSITION_KEY);
    return savedPosition ? JSON.parse(savedPosition) : null;
  } catch (error) {
    console.warn('Failed to read product return position', error);
    return null;
  }
}

export function updateProductReturnPosition(position) {
  try {
    window.sessionStorage.setItem(PRODUCT_RETURN_POSITION_KEY, JSON.stringify(position));
  } catch (error) {
    console.warn('Failed to update product return position', error);
  }
}

export function restoreProductReturnPosition(position, { allowFallback = false } = {}) {
  const target = position.focusProduct
    ? Array.from(document.querySelectorAll('[data-product-return-id]'))
      .find((element) => element.dataset.productReturnId === position.productId)
    : null;

  if (position.focusProduct && !target && !allowFallback) return false;

  if (target) {
    target.scrollIntoView({ block: 'center', inline: 'center' });
  } else {
    window.scrollTo({ top: Number(position.scrollY) || 0, left: 0 });
    const containerAttribute = position.scrollContainerType === 'popular'
      ? 'data-popular-row'
      : position.scrollContainerType === 'product'
        ? 'data-product-scroll'
        : null;
    if (containerAttribute && position.scrollContainerKey) {
      const container = Array.from(document.querySelectorAll(`[${containerAttribute}]`))
        .find((element) => element.getAttribute(containerAttribute) === position.scrollContainerKey);
      if (container) container.scrollLeft = Number(position.scrollLeft) || 0;
    }
  }

  clearProductReturnPosition();
  return true;
}

export function clearProductReturnPosition() {
  try {
    window.sessionStorage.removeItem(PRODUCT_RETURN_POSITION_KEY);
  } catch (error) {
    console.warn('Failed to clear product return position', error);
  }
}
