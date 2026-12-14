export function getBackFallback(pathname) {
  if (pathname === '/dashboard') return '/shop';
  if (pathname === '/services-management' || pathname === '/settings') return '/dashboard';
  if (pathname === '/register') return '/login';
  if (pathname === '/login') return '/';
  if (pathname.startsWith('/product/') || pathname.startsWith('/category/')) return '/shop';
  if (pathname === '/shop') return '/';
  return null;
}

export function navigateBack(navigate, fallbackPath) {
  const historyIndex = window.history.state?.idx;
  if (Number.isInteger(historyIndex) && historyIndex > 0) {
    navigate(-1);
    return true;
  }

  if (fallbackPath) {
    navigate(fallbackPath, { replace: true });
    return true;
  }

  return false;
}
