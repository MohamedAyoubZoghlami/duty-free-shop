import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';

// One localStorage key per user — same isolation strategy as the cart.
// Guests get nothing (returns empty wishlist) — they're prompted to log in
// before they can wishlist anything anyway.
const wishlistKey = (userId) => (userId ? `df_wishlist_${userId}` : null);

function load(userId) {
  const key = wishlistKey(userId);
  if (!key) return [];
  try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
}

function persist(userId, items) {
  const key = wishlistKey(userId);
  if (!key) return;
  try { localStorage.setItem(key, JSON.stringify(items)); } catch {}
}

export function useWishlist() {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [wishlist, setWishlist] = useState(() => load(userId));

  // Reload the correct wishlist whenever the logged-in user changes.
  useEffect(() => {
    setWishlist(load(userId));
  }, [userId]);

  const isWishlisted = useCallback((id) => wishlist.some((p) => p.id === id), [wishlist]);

  const toggleWishlist = useCallback((product) => {
    if (!userId) return; // pages should prompt to log in before reaching here
    setWishlist((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      const next = exists ? prev.filter((p) => p.id !== product.id) : [...prev, product];
      persist(userId, next);
      return next;
    });
  }, [userId]);

  const clearWishlist = useCallback(() => {
    if (!userId) return;
    setWishlist([]);
    persist(userId, []);
  }, [userId]);

  // Cross-tab sync — mirror updates from another tab on the same account.
  useEffect(() => {
    const key = wishlistKey(userId);
    if (!key) return;
    const onStorage = (e) => {
      if (e.key !== key) return;
      try { setWishlist(e.newValue ? JSON.parse(e.newValue) : []); } catch { /* ignore */ }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [userId]);

  return { wishlist, isWishlisted, toggleWishlist, clearWishlist };
}
