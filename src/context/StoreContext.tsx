import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_FEE } from '@/src/data/catalog';
import {
  buildDefaultMonthlyDrops,
  formatMonthLabel,
  reconcileMonthlyDropsForDate,
  type DropStatus,
  type MonthlyDrop,
} from '@/src/data/monthlyDrops';
import type {
  CartItem,
  CustomerAccount,
  Order,
  PolicyType,
  Product,
  ProductVariant,
  ThemeMode,
} from '@/src/types/store';

export interface AppliedPromo {
  code: string;
  amount: number;
  shippingFee: number;
}

interface StoreContextValue {
  cart: CartItem[];
  wishlist: string[];
  orders: Order[];
  currentUser: CustomerAccount | null;
  cartOpen: boolean;
  policyOpen: PolicyType;
  theme: ThemeMode;
  liquidVfx: boolean;
  monthlyDrops: MonthlyDrop[];
  dropSubscriptions: string[];
  appliedPromo: AppliedPromo | null;
  toast: string | null;
  subtotal: number;
  shippingFee: number;
  totalQuantity: number;
  isOwner: boolean;
  ownerToken: string | null;
  ownerAuthStatus: { configured: boolean; claimed: boolean } | null;
  loginOwner: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  claimOwner: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutOwner: () => void;
  addToCart: (product: Product, variant: ProductVariant, quantity?: number) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  setCartOpen: (open: boolean) => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  openPolicy: (policy: PolicyType) => void;
  toggleTheme: () => void;
  toggleLiquidVfx: () => void;
  addMonthlyDrop: (drop: MonthlyDrop) => void;
  updateMonthlyDrop: (
    id: string,
    patch: Partial<Pick<MonthlyDrop, 'status' | 'allocation' | 'releaseMonth' | 'price'>>,
  ) => void;
  removeMonthlyDrop: (id: string) => void;
  resetMonthlyDrops: () => void;
  subscribeToDrop: (dropId: string, email: string) => Promise<{ ok: boolean; error?: string }>;
  applyPromoCode: (rawCode: string) => Promise<{ ok: boolean; error?: string }>;
  clearPromoCode: () => void;
  recordAcceptedOrder: (order: Order) => void;
  signInDemo: (name: string, email: string) => void;
  signOut: () => void;
  showToast: (message: string) => void;
  dismissToast: () => void;
}

const CART_KEY = 'gitt_cart_v1';
const WISHLIST_KEY = 'gitt_wishlist_v1';
const ORDERS_KEY = 'gitt_orders_v1';
const USER_KEY = 'gitt_user_v1';
const THEME_KEY = 'gitt_theme_v1';
const LIQUID_VFX_KEY = 'gitt_liquid_vfx_v1';
const MONTHLY_DROPS_KEY = 'gitt_monthly_drops_v1';
const DROP_SUBS_KEY = 'gitt_drop_subs_v1';

const StoreContext = createContext<StoreContextValue | null>(null);

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(() => readJson<CartItem[]>(CART_KEY, []));
  const [wishlist, setWishlist] = useState<string[]>(() => readJson<string[]>(WISHLIST_KEY, []));
  const [orders, setOrders] = useState<Order[]>(() => readJson<Order[]>(ORDERS_KEY, []));
  const [currentUser, setCurrentUser] = useState<CustomerAccount | null>(() =>
    readJson<CustomerAccount | null>(USER_KEY, null),
  );
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = readJson<ThemeMode | null>(THEME_KEY, null);
    return saved === 'light' ? 'light' : 'dark';
  });
  const [liquidVfx, setLiquidVfx] = useState<boolean>(() => {
    const saved = readJson<boolean | null>(LIQUID_VFX_KEY, null);
    return saved === false ? false : true;
  });
  const [monthlyDrops, setMonthlyDrops] = useState<MonthlyDrop[]>(() => {
    const saved = readJson<MonthlyDrop[] | null>(MONTHLY_DROPS_KEY, null);
    const seed = Array.isArray(saved) && saved.length > 0 ? saved : buildDefaultMonthlyDrops();
    return reconcileMonthlyDropsForDate(seed);
  });
  const [dropSubscriptions, setDropSubscriptions] = useState<string[]>(() => {
    const saved = readJson<string[] | null>(DROP_SUBS_KEY, null);
    return Array.isArray(saved) ? saved : [];
  });
  const [ownerToken, setOwnerToken] = useState<string | null>(null);
  const [ownerAuthStatus, setOwnerAuthStatus] = useState<{
    configured: boolean;
    claimed: boolean;
  } | null>(null);
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [policyOpen, setPolicyOpen] = useState<PolicyType>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(THEME_KEY, JSON.stringify(theme));
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.liquidVfx = liquidVfx ? 'on' : 'off';
    try {
      window.localStorage.setItem(LIQUID_VFX_KEY, JSON.stringify(liquidVfx));
    } catch {
      // ignore storage errors
    }
  }, [liquidVfx]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MONTHLY_DROPS_KEY, JSON.stringify(monthlyDrops));
    } catch {
      // ignore storage errors
    }
  }, [monthlyDrops]);

  useEffect(() => {
    const checkRollover = () => {
      setMonthlyDrops((prev) => {
        const next = reconcileMonthlyDropsForDate(prev);
        return JSON.stringify(next) === JSON.stringify(prev) ? prev : next;
      });
    };
    const interval = window.setInterval(checkRollover, 60 * 60 * 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') checkRollover();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { configured?: boolean; claimed?: boolean } | null) => {
        if (cancelled || !data) return;
        setOwnerAuthStatus({
          configured: Boolean(data.configured),
          claimed: Boolean(data.claimed),
        });
      })
      .catch(() => {
        // leave status null if offline
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(DROP_SUBS_KEY, JSON.stringify(dropSubscriptions));
    } catch {
      // ignore storage errors
    }
  }, [dropSubscriptions]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore storage errors
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    } catch {
      // ignore storage errors
    }
  }, [orders]);

  useEffect(() => {
    try {
      if (currentUser) {
        window.localStorage.setItem(USER_KEY, JSON.stringify(currentUser));
      } else {
        window.localStorage.removeItem(USER_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [currentUser]);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const dismissToast = useCallback(() => setToast(null), []);

  const addToCart = useCallback((product: Product, variant: ProductVariant, quantity = 1) => {
    const qtyToAdd = Math.max(1, Math.min(20, Math.floor(quantity)));
    setCart((prev) => {
      const existing = prev.find((i) => i.variantId === variant.id);
      if (existing) {
        return prev.map((i) =>
          i.variantId === variant.id
            ? { ...i, quantity: Math.min(variant.inventoryQty, i.quantity + qtyToAdd) }
            : i,
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          handle: product.handle,
          title: product.title,
          imageUrl: product.imageUrl,
          variantId: variant.id,
          size: variant.size,
          sku: variant.sku,
          price: variant.price,
          quantity: Math.min(variant.inventoryQty, qtyToAdd),
        },
      ];
    });
    setCartOpen(true);
    showToast(`Added ${product.title} (${variant.size}) to bag.`);
  }, [showToast]);

  const updateQuantity = useCallback((variantId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.variantId !== variantId));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.variantId === variantId ? { ...i, quantity: Math.min(20, quantity) } : i)),
    );
  }, []);

  const removeFromCart = useCallback((variantId: string) => {
    setCart((prev) => prev.filter((i) => i.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        showToast(exists ? 'Removed from saved list.' : 'Saved to your wishlist.');
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
    },
    [showToast],
  );

  const isWishlisted = useCallback((productId: string) => wishlist.includes(productId), [wishlist]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toggleLiquidVfx = useCallback(() => {
    setLiquidVfx((prev) => !prev);
  }, []);

  const isOwner = Boolean(ownerToken);

  const loginOwner = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password }),
        });
        const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
        if (!res.ok || !data.token) {
          return { ok: false, error: data.error ?? 'Incorrect owner email or password.' };
        }
        setOwnerToken(data.token);
        showToast('Owner access unlocked.');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not reach server to verify owner login.' };
      }
    },
    [showToast],
  );

  const claimOwner = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/admin/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password }),
        });
        const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
        if (!res.ok || !data.token) {
          return { ok: false, error: data.error ?? 'Could not set up owner password.' };
        }
        setOwnerAuthStatus((prev) => ({
          configured: prev?.configured ?? false,
          claimed: true,
        }));
        setOwnerToken(data.token);
        showToast('Owner password saved and access unlocked.');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not reach server to save owner password.' };
      }
    },
    [showToast],
  );

  const logoutOwner = useCallback(() => {
    setOwnerToken(null);
    showToast('Owner access locked.');
  }, [showToast]);

  const addMonthlyDrop = useCallback(
    (drop: MonthlyDrop) => {
      if (!isOwner) return;
      setMonthlyDrops((prev) => [drop, ...prev.filter((d) => d.id !== drop.id)]);
      showToast(`Scheduled ${drop.title} for ${drop.releaseLabel}.`);
    },
    [isOwner, showToast],
  );

  const updateMonthlyDrop = useCallback(
    (
      id: string,
      patch: Partial<Pick<MonthlyDrop, 'status' | 'allocation' | 'releaseMonth' | 'price'>>,
    ) => {
      if (!isOwner) return;
      setMonthlyDrops((prev) =>
        prev.map((d) => {
          if (d.id !== id) return d;
          const nextMonth = patch.releaseMonth ?? d.releaseMonth;
          const nextStatus: DropStatus = patch.status ?? d.status;
          return {
            ...d,
            ...patch,
            status: nextStatus,
            releaseMonth: nextMonth,
            releaseLabel: formatMonthLabel(nextMonth),
          };
        }),
      );
      showToast('Monthly stock updated.');
    },
    [isOwner, showToast],
  );

  const removeMonthlyDrop = useCallback(
    (id: string) => {
      if (!isOwner) return;
      setMonthlyDrops((prev) => prev.filter((d) => d.id !== id));
      showToast('Removed drop from schedule.');
    },
    [isOwner, showToast],
  );

  const resetMonthlyDrops = useCallback(() => {
    if (!isOwner) return;
    setMonthlyDrops(reconcileMonthlyDropsForDate(buildDefaultMonthlyDrops()));
    showToast('Restored default monthly schedule.');
  }, [isOwner, showToast]);

  const subscribeToDrop = useCallback(
    async (dropId: string, rawEmail: string): Promise<{ ok: boolean; error?: string }> => {
      const email = rawEmail.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return { ok: false, error: 'Enter a valid email address.' };
      }
      try {
        await fetch('/api/drops/notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dropId, email }),
        });
      } catch {
        // persist local confirmation even when offline
      }
      setDropSubscriptions((prev) => (prev.includes(dropId) ? prev : [...prev, dropId]));
      showToast('Added to the monthly drop alert list.');
      return { ok: true };
    },
    [showToast],
  );

  const clearPromoCode = useCallback(() => {
    setAppliedPromo(null);
  }, []);

  const applyPromoCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; error?: string }> => {
      const code = rawCode.trim().toUpperCase();
      if (!code) return { ok: false, error: 'Enter a discount code.' };
      if (cart.length === 0) return { ok: false, error: 'Add an item to your cart first.' };
      try {
        const res = await fetch('/api/discounts/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: cart.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
            code,
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          code?: string;
          discountAmount?: number;
          shippingFee?: number;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          setAppliedPromo(null);
          return { ok: false, error: data.error ?? 'Enter a valid discount code.' };
        }
        const computedShipping =
          cart.reduce((sum, item) => sum + item.price * item.quantity, 0) >= FREE_SHIPPING_THRESHOLD
            ? 0
            : STANDARD_SHIPPING_FEE;
        setAppliedPromo({
          code: data.code ?? code,
          amount: data.discountAmount ?? 0,
          shippingFee: data.shippingFee ?? computedShipping,
        });
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not validate discount code.' };
      }
    },
    [cart],
  );

  // Keep promo amount accurate if cart changes while a code is applied
  useEffect(() => {
    if (!appliedPromo) return;
    if (cart.length === 0) {
      setAppliedPromo(null);
      return;
    }
    let cancelled = false;
    fetch('/api/discounts/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: cart.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        code: appliedPromo.code,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; code?: string; discountAmount?: number; shippingFee?: number } | null) => {
        if (cancelled) return;
        if (!data || !data.ok) {
          setAppliedPromo(null);
        } else {
          setAppliedPromo((prev) =>
            prev &&
            prev.amount === (data.discountAmount ?? 0) &&
            prev.shippingFee === (data.shippingFee ?? prev.shippingFee)
              ? prev
              : {
                  code: data.code ?? appliedPromo.code,
                  amount: data.discountAmount ?? 0,
                  shippingFee: data.shippingFee ?? 0,
                },
          );
        }
      })
      .catch(() => {
        // leave current promo untouched on transient network error
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart]);

  const recordAcceptedOrder = useCallback(
    (order: Order) => {
      setOrders((prev) => [order, ...prev.filter((o) => o.orderNumber !== order.orderNumber)]);
      setCart([]);
      setAppliedPromo(null);
      showToast(`Order ${order.orderNumber} accepted by The Bombay Lab.`);
    },
    [showToast],
  );

  const signInDemo = useCallback(
    (name: string, email: string) => {
      setCurrentUser({
        id: `usr-${Date.now()}`,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        joinedAt: new Date().toLocaleDateString('en-IN', {
          month: 'long',
          year: 'numeric',
        }),
      });
      showToast(`Welcome, ${name.trim()}.`);
    },
    [showToast],
  );

  const signOut = useCallback(() => {
    setCurrentUser(null);
    showToast('Signed out.');
  }, [showToast]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart],
  );
  const shippingFee = useMemo(
    () => (cart.length === 0 ? 0 : subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE),
    [cart.length, subtotal],
  );
  const totalQuantity = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      cart,
      wishlist,
      orders,
      currentUser,
      cartOpen,
      policyOpen,
      theme,
      liquidVfx,
      monthlyDrops,
      dropSubscriptions,
      appliedPromo,
      toast,
      subtotal,
      shippingFee,
      totalQuantity,
      isOwner,
      ownerToken,
      ownerAuthStatus,
      loginOwner,
      claimOwner,
      logoutOwner,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      setCartOpen,
      toggleWishlist,
      isWishlisted,
      openPolicy: setPolicyOpen,
      toggleTheme,
      toggleLiquidVfx,
      addMonthlyDrop,
      updateMonthlyDrop,
      removeMonthlyDrop,
      resetMonthlyDrops,
      subscribeToDrop,
      applyPromoCode,
      clearPromoCode,
      recordAcceptedOrder,
      signInDemo,
      signOut,
      showToast,
      dismissToast,
    }),
    [
      cart,
      wishlist,
      orders,
      currentUser,
      cartOpen,
      policyOpen,
      theme,
      liquidVfx,
      monthlyDrops,
      dropSubscriptions,
      appliedPromo,
      toast,
      subtotal,
      shippingFee,
      totalQuantity,
      isOwner,
      ownerToken,
      ownerAuthStatus,
      loginOwner,
      claimOwner,
      logoutOwner,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      toggleWishlist,
      isWishlisted,
      toggleTheme,
      toggleLiquidVfx,
      addMonthlyDrop,
      updateMonthlyDrop,
      removeMonthlyDrop,
      resetMonthlyDrops,
      subscribeToDrop,
      applyPromoCode,
      clearPromoCode,
      recordAcceptedOrder,
      signInDemo,
      signOut,
      showToast,
      dismissToast,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
