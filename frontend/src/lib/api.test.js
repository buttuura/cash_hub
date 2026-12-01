import axios from 'axios';
import { fetchProducts, readCachedProducts, resolveApiUrl } from './api';

jest.mock('axios', () => ({
  get: jest.fn(),
}));

describe('resolveApiUrl', () => {
  it('uses the active backend for production web builds without an override', () => {
    expect(resolveApiUrl({ isNative: false, envApiUrl: '', nodeEnv: 'production' }))
      .toBe('https://cash-hub.onrender.com');
  });

  it('uses the configured backend for both web and native builds', () => {
    const config = {
      envApiUrl: 'https://api.example.com/',
      nodeEnv: 'production',
    };

    expect(resolveApiUrl({ ...config, isNative: false })).toBe('https://api.example.com');
    expect(resolveApiUrl({ ...config, isNative: true })).toBe('https://api.example.com');
  });

  it('uses localhost during development and the active backend for native builds', () => {
    expect(resolveApiUrl({ isNative: false, envApiUrl: '', nodeEnv: 'development' }))
      .toBe('http://localhost:8000');
    expect(resolveApiUrl({ isNative: true, envApiUrl: '', nodeEnv: 'development' }))
      .toBe('https://cash-hub.onrender.com');
  });
});

describe('product catalog cache', () => {
  beforeEach(() => {
    window.localStorage.clear();
    jest.clearAllMocks();
  });

  it('reads products cached by the shop from browser storage', () => {
    const products = [{ id: 'product-1', title: 'Cached product' }];
    window.localStorage.setItem('shopProducts', JSON.stringify(products));

    expect(readCachedProducts()).toEqual(products);
  });

  it('saves fetched products so other product pages can render them immediately', async () => {
    const products = [{ id: 'product-1', title: 'Fresh product' }];
    axios.get.mockResolvedValue({ data: products });

    await expect(fetchProducts()).resolves.toEqual(products);
    expect(readCachedProducts()).toEqual(products);
  });

  it('shares an in-flight catalog request between product pages', async () => {
    let resolveRequest;
    axios.get.mockReturnValue(new Promise((resolve) => {
      resolveRequest = resolve;
    }));

    const firstRequest = fetchProducts();
    const secondRequest = fetchProducts();
    expect(secondRequest).toBe(firstRequest);

    resolveRequest({ data: [] });
    await expect(firstRequest).resolves.toEqual([]);
    expect(axios.get).toHaveBeenCalledTimes(1);
  });
});
