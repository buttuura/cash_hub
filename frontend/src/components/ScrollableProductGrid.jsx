import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from './ProductCard';

const PRODUCTS_PER_ROW = 6;

const ProductRow = ({ products, getImageUrl, onAddToCart, onBuyNow, label }) => {
  const productsViewportRef = useRef(null);
  const scrollProducts = (direction) => {
    productsViewportRef.current?.scrollBy({ left: direction * 360, behavior: 'smooth' });
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => scrollProducts(-1)}
        className="absolute left-0 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-slate-300 bg-white text-[#172B12] shadow-md hover:bg-[#ECF8E9]"
        aria-label={`Scroll ${label} left`}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>
      <div
        ref={productsViewportRef}
        data-product-scroll={label}
        className="hide-scrollbar overflow-x-auto overscroll-x-contain px-10 pb-2"
        role="region"
        aria-label={label}
      >
        <div className="flex w-max gap-3">
          {products.map((product) => (
            <div key={product.id} className="w-44 shrink-0">
              <ProductCard
                product={product}
                getImageUrl={getImageUrl}
                onAddToCart={onAddToCart}
                onBuyNow={onBuyNow}
              />
            </div>
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={() => scrollProducts(1)}
        className="absolute right-0 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-slate-300 bg-white text-[#172B12] shadow-md hover:bg-[#ECF8E9]"
        aria-label={`Scroll ${label} right`}
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};

const ScrollableProductGrid = ({ products, getImageUrl, onAddToCart, onBuyNow, label }) => {
  const rows = [];
  for (let index = 0; index < products.length; index += PRODUCTS_PER_ROW) {
    rows.push(products.slice(index, index + PRODUCTS_PER_ROW));
  }

  return (
    <div className="space-y-4">
      {rows.map((rowProducts, index) => (
        <ProductRow
          key={rowProducts[0]?.id || index}
          products={rowProducts}
          getImageUrl={getImageUrl}
          onAddToCart={onAddToCart}
          onBuyNow={onBuyNow}
          label={`${label}, row ${index + 1}`}
        />
      ))}
    </div>
  );
};

export default ScrollableProductGrid;
