import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import { api } from '../api/client';
import { useAuth } from './AuthContext';

const ShopContext = createContext(null);

export function ShopProvider({ children }) {
  const { user } = useAuth();

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('ffp_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState(() => {
    try {
      const saved = localStorage.getItem('ffp_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? '' : curr));
    }, 2800);
  }, []);

  useEffect(() => {
    localStorage.setItem('ffp_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('ffp_wishlist', JSON.stringify(wishlistIds));
  }, [wishlistIds]);

  // Sync wishlist with MongoDB when authenticated
  useEffect(() => {
    if (!user) return;
    api
      .getWishlist()
      .then((res) => {
        if (Array.isArray(res.productIds)) {
          setWishlistIds(res.productIds);
        }
      })
      .catch(() => {});
  }, [user]);

  const cartMap = useMemo(() => {
    const map = {};
    for (const item of cart) {
      map[item.product.id] = item.quantity;
    }
    return map;
  }, [cart]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const addToCart = useCallback(
    (product, qty = 1) => {
      if (!product || product.stock <= 0) return;
      setCart((prev) => {
        const existing = prev.find((e) => e.product.id === product.id);
        if (existing) {
          const nextQty = Math.min(product.stock, existing.quantity + qty);
          return prev.map((e) =>
            e.product.id === product.id ? { ...e, quantity: nextQty } : e
          );
        }
        return [...prev, { product, quantity: Math.min(product.stock, qty) }];
      });
      showToast(`Added "${product.name}" to your farm basket`);
    },
    [showToast]
  );

  const updateCartQty = useCallback((productId, nextQty) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((e) => e.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((e) =>
        e.product.id === productId
          ? { ...e, quantity: Math.min(e.product.stock, nextQty) }
          : e
      )
    );
  }, []);

  const removeFromCart = useCallback((productId) => {
    setCart((prev) => prev.filter((e) => e.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    async (product) => {
      const productId = typeof product === 'string' ? product : product.id;
      const productName = typeof product === 'string' ? 'Product' : product.name;

      if (user) {
        try {
          const res = await api.toggleWishlist(productId);
          setWishlistIds(res.productIds);
          showToast(
            res.added
              ? `Saved "${productName}" to wishlist`
              : `Removed "${productName}" from wishlist`
          );
          return;
        } catch {
          // fallback to local toggle if request fails
        }
      }

      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        showToast(
          exists
            ? `Removed "${productName}" from wishlist`
            : `Saved "${productName}" to wishlist`
        );
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
    },
    [user, showToast]
  );

  const isWishlisted = useCallback(
    (productId) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  return (
    <ShopContext.Provider
      value={{
        cart,
        cartMap,
        cartCount,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        wishlistIds,
        isWishlisted,
        toggleWishlist,
        toast,
        showToast,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
}

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) {
    throw new Error('useShop must be used within a ShopProvider');
  }
  return ctx;
}
