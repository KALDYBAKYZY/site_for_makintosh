import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const KEY = 'kb_cart';
const CartContext = createContext(null);

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => x && x.art && x.qty > 0) : [];
  } catch (e) {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch (e) {}
  }, [items]);

  const setQty = useCallback((product, qty) => {
    const q = Math.max(0, Math.min(99999, Math.floor(Number(qty) || 0)));
    setItems((prev) => {
      const rest = prev.filter((x) => x.art !== product.art);
      if (q === 0) return rest;
      const old = prev.find((x) => x.art === product.art);
      const line = {
        art: product.art,
        name: product.name,
        sup: product.sup,
        unit: product.unit,
        price: product.price,
        photo: product.photo,
        cat: product.cat,
        qty: q
      };
      if (!old) return [...prev, line];
      return prev.map((x) => (x.art === product.art ? line : x));
    });
  }, []);

  const qtyOf = useCallback((art) => items.find((x) => x.art === art)?.qty || 0, [items]);

  const syncWithCatalog = useCallback((catalog) => {
    const map = new Map(catalog.map((p) => [p.art, p]));
    setItems((prev) =>
      prev
        .filter((x) => map.has(x.art))
        .map((x) => {
          const p = map.get(x.art);
          return { ...x, name: p.name, sup: p.sup, unit: p.unit, price: p.price, photo: p.photo, cat: p.cat };
        })
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const summary = useMemo(
    () => ({
      positions: items.length,
      qty: items.reduce((s, x) => s + x.qty, 0),
      total: items.reduce((s, x) => s + x.qty * x.price, 0)
    }),
    [items]
  );

  const value = useMemo(() => ({ items, setQty, qtyOf, clear, summary, syncWithCatalog }), [items, setQty, qtyOf, clear, summary, syncWithCatalog]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  return useContext(CartContext);
}
