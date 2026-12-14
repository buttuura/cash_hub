import { getBackFallback, navigateBack } from './navigation';

describe('app back navigation', () => {
  const originalHistoryState = window.history.state;

  afterEach(() => {
    window.history.replaceState(originalHistoryState, '');
  });

  it('uses the previous app route when one exists', () => {
    window.history.replaceState({ idx: 2 }, '');
    const navigate = jest.fn();

    expect(navigateBack(navigate, '/shop')).toBe(true);
    expect(navigate).toHaveBeenCalledWith(-1);
  });

  it('uses the fallback route when there is no previous app route', () => {
    window.history.replaceState({ idx: 0 }, '');
    const navigate = jest.fn();

    expect(navigateBack(navigate, '/shop')).toBe(true);
    expect(navigate).toHaveBeenCalledWith('/shop', { replace: true });
  });

  it('returns false at the home page when there is nowhere to navigate', () => {
    window.history.replaceState({ idx: 0 }, '');

    expect(navigateBack(jest.fn(), null)).toBe(false);
  });

  it('provides a sensible fallback for every standalone route', () => {
    expect(getBackFallback('/category/food')).toBe('/shop');
    expect(getBackFallback('/product/one')).toBe('/shop');
    expect(getBackFallback('/dashboard')).toBe('/shop');
    expect(getBackFallback('/services-management')).toBe('/dashboard');
    expect(getBackFallback('/settings')).toBe('/dashboard');
    expect(getBackFallback('/register')).toBe('/login');
    expect(getBackFallback('/login')).toBe('/');
    expect(getBackFallback('/')).toBeNull();
  });
});
