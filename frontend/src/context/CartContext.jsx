import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';

// One localStorage key per user — prevents carts leaking between accounts.
const cartKey = (userId) => (userId ? `duty_free_cart_${userId}` : null);

const loadCart = (userId) => {
  const key = cartKey(userId);
  if (!key) return [];
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : [];
  } catch { return []; }
};

const saveCart = (userId, items) => {
  const key = cartKey(userId);
  if (!key) return;
  try { localStorage.setItem(key, JSON.stringify(items)); } catch {}
};

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [items, setItems] = useState(() => loadCart(userId));

  // Whenever the logged-in user changes, swap to that user's cart.
  useEffect(() => {
    setItems(loadCart(userId));
  }, [userId]);

  const addItem = useCallback((product, quantity = 1) => {
    if (!userId) return false;
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      const next = existing
        ? prev.map((i) => i.productId === product.id ? { ...i, quantity: i.quantity + quantity } : i)
        : [...prev, {
            productId: product.id,
            product_id: product.id,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity,
            age_restricted: product.age_restricted,
            stock: product.stock,
            sku: product.sku,
          }];
      saveCart(userId, next);
      return next;
    });
    return true;
  }, [userId]);

  const add = useCallback((productId, quantity = 1) => {
    if (!userId) return false;
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === productId || i.product_id === productId);
      const next = existing
        ? prev.map((i) => (i.productId === productId || i.product_id === productId) ? { ...i, quantity: i.quantity + quantity } : i)
        : [...prev, { productId: productId, product_id: productId, quantity }];
      saveCart(userId, next);
      return next;
    });
    return true;
  }, [userId]);

  const removeItem = useCallback((productId) => {
    setItems((prev) => {
      const next = prev.filter((i) => i.productId !== productId && i.product_id !== productId);
      saveCart(userId, next);
      return next;
    });
  }, [userId]);

  const updateQuantity = useCallback((productId, quantity) => {
    if (quantity < 1) { removeItem(productId); return; }
    setItems((prev) => {
      const next = prev.map((i) => (i.productId === productId || i.product_id === productId) ? { ...i, quantity } : i);
      saveCart(userId, next);
      return next;
    });
  }, [userId, removeItem]);

  const clearCart = useCallback(() => {
    setItems([]);
    saveCart(userId, []);
  }, [userId]);

  // Cross-tab sync — when localStorage changes in another tab, mirror it here.
  useEffect(() => {
    const key = cartKey(userId);
    if (!key) return;
    const onStorage = (e) => {
      if (e.key !== key) return;
      try { setItems(e.newValue ? JSON.parse(e.newValue) : []); } catch { /* ignore */ }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [userId]);

  const value = useMemo(() => {
    const total = items.reduce((sum, i) => sum + parseFloat(i.price || 0) * i.quantity, 0);
    const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
    const hasAgeRestricted = items.some((i) => i.age_restricted);
    return {
      items, addItem, add, removeItem, remove: removeItem, updateQuantity,
      clearCart, clear: clearCart, total, itemCount, count: itemCount, hasAgeRestricted,
    };
  }, [items, addItem, add, removeItem, updateQuantity, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
