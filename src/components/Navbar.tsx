import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Moon, Search, ShoppingBag, Sun, User, X } from 'lucide-react';
import { BRAND_NAME, PRODUCTS, formatPrice, getDefaultVariant } from '@/src/data/catalog';
import { useStore } from '@/src/context/StoreContext';
import ResilientImage from '@/src/components/ResilientImage';
import type { RouteView } from '@/src/types/store';

interface NavbarProps {
  route: RouteView;
  navigate: (next: RouteView) => void;
}

export default function Navbar({ route, navigate }: NavbarProps) {
  const { totalQuantity, setCartOpen, theme, toggleTheme, currentUser } = useStore();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!searchOpen) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [searchOpen]);

  const liveMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PRODUCTS.slice(0, 4);
    return PRODUCTS.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.scentFamily.toLowerCase().includes(q) ||
        p.audience.toLowerCase().includes(q) ||
        p.notes.top.some((n) => n.toLowerCase().includes(q)) ||
        p.notes.heart.some((n) => n.toLowerCase().includes(q)) ||
        p.notes.base.some((n) => n.toLowerCase().includes(q)),
    ).slice(0, 4);
  }, [query]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setSearchOpen(false);
    navigate({ page: 'search', query: trimmed || undefined });
  };

  const linkClass = (active: boolean) =>
    `text-sm whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b ${
      active
        ? 'border-stone-900 font-medium text-stone-900 dark:border-stone-100 dark:text-stone-100'
        : 'border-transparent text-stone-600 hover:border-stone-400 hover:text-stone-900 dark:text-stone-400 dark:hover:border-stone-500 dark:hover:text-stone-100'
    }`;

  return (
    <header className="liquid-glass-surface sticky top-0 z-40 border-b border-stone-200/80 bg-white/80 transition-colors dark:border-stone-800/80 dark:bg-stone-950/75">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-5 sm:px-6 lg:px-8">
        {/* Zone 1: Brand wordmark (single text element) */}
        <button
          type="button"
          onClick={() => {
            setSearchOpen(false);
            navigate({ page: 'home' });
          }}
          className="font-display shrink-0 whitespace-nowrap text-2xl font-semibold tracking-[0.26em] text-stone-900 transition-opacity hover:opacity-75 dark:text-stone-50"
        >
          {BRAND_NAME}
        </button>

        {/* Zone 2: Clean Patel-inspired single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-8 md:flex">
          <button
            type="button"
            onClick={() => navigate({ page: 'products' })}
            className={linkClass(route.page === 'products' || route.page === 'product')}
          >
            All Products
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'collections' })}
            className={linkClass(route.page === 'collections' || route.page === 'collection')}
          >
            Collections
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'account', tab: 'orders' })}
            className={linkClass(
              route.page === 'account' || route.page === 'login' || route.page === 'register',
            )}
          >
            {currentUser ? 'Account' : 'Orders'}
          </button>
        </nav>

        {/* Zone 3: Quiet utility icons & shopping bag */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Open search"
            aria-expanded={searchOpen}
            className="flex h-10 w-10 items-center justify-center rounded-full text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-950 dark:text-stone-300 dark:hover:bg-stone-900 dark:hover:text-stone-50"
          >
            {searchOpen ? (
              <X className="h-[18px] w-[18px]" strokeWidth={1.6} />
            ) : (
              <Search className="h-[18px] w-[18px]" strokeWidth={1.6} />
            )}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-10 w-10 items-center justify-center rounded-full text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-950 dark:text-stone-300 dark:hover:bg-stone-900 dark:hover:text-stone-50"
          >
            {theme === 'dark' ? (
              <Sun className="h-[18px] w-[18px]" strokeWidth={1.6} />
            ) : (
              <Moon className="h-[18px] w-[18px]" strokeWidth={1.6} />
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              navigate(currentUser ? { page: 'account', tab: 'profile' } : { page: 'login' })
            }
            aria-label="Account"
            className="hidden h-10 w-10 items-center justify-center rounded-full text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-950 sm:flex dark:text-stone-300 dark:hover:bg-stone-900 dark:hover:text-stone-50"
          >
            <User className="h-[18px] w-[18px]" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            id="cart-open-button"
            onClick={() => setCartOpen(true)}
            aria-label={`Cart (${totalQuantity} items)`}
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-stone-800 transition-colors hover:bg-stone-100 hover:text-stone-950 dark:text-stone-200 dark:hover:bg-stone-900 dark:hover:text-stone-50"
          >
            <ShoppingBag className="h-[19px] w-[19px]" strokeWidth={1.6} />
            {totalQuantity > 0 && (
              <span className="absolute top-1 right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-stone-900 px-1 text-[10px] font-semibold text-white tabular-nums dark:bg-[#e5cfa8] dark:text-stone-950">
                {totalQuantity > 9 ? '9+' : totalQuantity}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Liquid Glass Inline Search Drop-down (Patel SearchBar pattern) */}
      {searchOpen && (
        <div className="border-t border-stone-200/80 bg-white/95 px-5 py-5 backdrop-blur-xl sm:px-6 lg:px-8 dark:border-stone-800/80 dark:bg-stone-950/95">
          <div className="mx-auto max-w-4xl">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search fragrances, notes, origins…"
                  aria-label="Search fragrances"
                  className="w-full rounded-full border border-stone-300 bg-stone-50 py-2.5 pr-4 pl-11 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-[#e5cfa8]"
                />
              </div>
              <button
                type="submit"
                className="shrink-0 rounded-full bg-stone-900 px-6 py-2.5 text-xs font-medium whitespace-nowrap text-stone-50 transition-colors hover:bg-[#8a6d46] dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-[#e5cfa8]"
              >
                Search
              </button>
            </form>

            {liveMatches.length > 0 ? (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {liveMatches.map((item) => {
                  const v = getDefaultVariant(item);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate({ page: 'product', handle: item.handle });
                      }}
                      className="group flex flex-col gap-2 text-left"
                    >
                      <div className="aspect-[4/5] w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-900">
                        <ResilientImage
                          src={item.imageUrl}
                          alt={item.imageAlt}
                          title={item.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div>
                        <p className="truncate text-xs font-medium text-stone-900 group-hover:text-[#8a6d46] dark:text-stone-100 dark:group-hover:text-[#e5cfa8]">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-stone-500 tabular-nums dark:text-stone-400">
                          {formatPrice(v.price)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="mt-5 text-sm text-stone-500 dark:text-stone-400">
                No fragrances match &ldquo;{query}&rdquo;.
              </p>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
