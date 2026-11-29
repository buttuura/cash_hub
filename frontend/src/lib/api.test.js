import { resolveApiUrl } from './api';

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
