// Re-export the context-backed hook so existing imports keep working.
// All cart state now lives in CartProvider (src/context/CartContext.jsx),
// so the Navbar badge updates the instant a product card calls addItem.
export { useCart } from '@/context/CartContext';
