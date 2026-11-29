import { Capacitor } from '@capacitor/core';

const NATIVE_API_URL = 'https://cash-hub.onrender.com';

const ENV_API_URL = (process.env.REACT_APP_BACKEND_URL || '').trim().replace(/\/+$/, '');

const LOOPBACK_URL = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?$/i;

const isLoopback = (url) => LOOPBACK_URL.test(url);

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