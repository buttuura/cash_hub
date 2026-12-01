import { Capacitor } from '@capacitor/core';
import axios from 'axios';

const NATIVE_API_URL = 'https://cash-hub.onrender.com';
const PRODUCTS_CACHE_KEY = 'shopProducts';

const ENV_API_URL = (process.env.REACT_APP_BACKEND_URL || '').trim().replace(/\/+$/, '');

const LOOPBACK_URL = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?$/i;

const isLoopback = (url) => LOOPBACK_URL.test(url);
let productsRequest;

export function resolveApiUrl({ isNative, envApiUrl, nodeEnv }) {
  const configuredUrl = (envApiUrl || '').trim().replace(/\/+$/, '');
  if (configuredUrl && !(isNative && isLoopback(configuredUrl))) {
    return configuredUrl;
  }

  return isNative || nodeEnv === 'production'
    ? NATIVE_API_URL
    : 'http://localhost:8000';
}

export const API_URL = resolveApiUrl({
  isNative: Capacitor.isNativePlatform(),
  envApiUrl: ENV_API_URL,
  nodeEnv: process.env.NODE_ENV,
});

export function readCachedProducts() {
  if (typeof window === 'undefined') return null;

  try {
    const cachedProducts = window.localStorage.getItem(PRODUCTS_CACHE_KEY);
    if (!cachedProducts) return null;

    const products = JSON.parse(cachedProducts);
    return Array.isArray(products) ? products : null;
  } catch (error) {
    console.warn('Failed to read cached products', error);
    return null;
  }
}

export function fetchProducts() {
  if (productsRequest) return productsRequest;

  productsRequest = axios.get(`${API_URL}/api/products`)
    .then((response) => {
      if (!Array.isArray(response.data)) {
        throw new Error('Products API returned an invalid response');
      }

      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(response.data));
        } catch (error) {
          console.warn('Failed to cache products', error);
        }
      }

      return response.data;
    })
    .finally(() => {
      productsRequest = null;
    });

  return productsRequest;
}