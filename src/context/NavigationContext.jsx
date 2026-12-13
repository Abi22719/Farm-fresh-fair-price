import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { getDashboardPath, useAuth } from './AuthContext';

const NavigationContext = createContext(null);

export function isAuthorizedForPath(targetPath, user) {
  const path = String(targetPath || '').split('?')[0].toLowerCase();
  if (path.startsWith('/dashboard/admin')) {
    return user?.role === 'admin';
  }
  if (path.startsWith('/dashboard/farmer')) {
    return user?.role === 'farmer' || user?.role === 'admin';
  }
  if (path.startsWith('/dashboard/customer')) {
    return user?.role === 'customer' || user?.role === 'admin';
  }
  if (path === '/notifications' || path === '/complaints') {
    return Boolean(user);
  }
  return true;
}

export function resolveSafeFallback(user, currentPathname, customFallback = null) {
  if (customFallback && isAuthorizedForPath(customFallback, user)) {
    const cleanCurrent = String(currentPathname || '').split('?')[0];
    if (cleanCurrent !== String(customFallback).split('?')[0]) {
      return customFallback;
    }
  }
  if (user) {
    const dash = getDashboardPath(user.role);
    const cleanCurrent = String(currentPathname || '').split('?')[0];
    if (cleanCurrent === dash) return '/';
    return dash;
  }
  return '/';
}

export function NavigationProvider({ children }) {
  const location = useLocation();
  const navType = useNavigationType();
  const navigate = useNavigate();
  const { user } = useAuth();

  const currentFull = `${location.pathname}${location.search}`;
  const [stack, setStack] = useState(() => [currentFull]);

  useEffect(() => {
    if (navType !== 'POP' && !location.hash && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
    setStack((prev) => {
      if (navType === 'REPLACE') {
        if (prev.length === 0) return [currentFull];
        const next = [...prev];
        next[next.length - 1] = currentFull;
        return next;
      }
      if (navType === 'POP') {
        // Find matching entry walking backwards if user pressed browser back/forward
        const lastIdx = prev.lastIndexOf(currentFull);
        if (lastIdx !== -1 && lastIdx < prev.length - 1) {
          return prev.slice(0, lastIdx + 1);
        }
        return [currentFull];
      }
      // PUSH
      if (prev[prev.length - 1] === currentFull) return prev;
      return [...prev.slice(-24), currentFull];
    });
  }, [currentFull, navType]);

  // If user signs out, purge protected entries from our safe-back stack immediately
  useEffect(() => {
    setStack((prev) => prev.filter((entry) => isAuthorizedForPath(entry, user)));
  }, [user]);

  const goBack = useCallback(
    ({ fallbackPath = null, skipPaths = [], confirmMessage = '' } = {}) => {
      if (confirmMessage && typeof window !== 'undefined') {
        const confirmed = window.confirm(confirmMessage);
        if (!confirmed) return false;
      }

      const previousEntry = stack.length >= 2 ? stack[stack.length - 2] : null;
      const previousPathOnly = previousEntry ? previousEntry.split('?')[0] : '';

      const routerHasHistory =
        typeof window !== 'undefined' &&
        window.history?.state &&
        typeof window.history.state.idx === 'number' &&
        window.history.state.idx > 0;

      const blockedBySkip = skipPaths.some((sp) => previousPathOnly.startsWith(sp));
      const allowedPrev = previousEntry && isAuthorizedForPath(previousEntry, user);

      if (routerHasHistory && allowedPrev && !blockedBySkip) {
        navigate(-1);
        return true;
      }

      const safeDest = resolveSafeFallback(user, location.pathname, fallbackPath);
      navigate(safeDest, { replace: true });
      return true;
    },
    [stack, user, navigate, location.pathname]
  );

  return (
    <NavigationContext.Provider value={{ stack, goBack }}>
      {children}
    </NavigationContext.Provider>
  );
}

export function useAppNavigation() {
  const ctx = useContext(NavigationContext);
  if (!ctx) {
    throw new Error('useAppNavigation must be used inside NavigationProvider');
  }
  return ctx;
}
