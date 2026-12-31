import { BRAND_NAME, LAB_NAME } from '@/src/data/catalog';
import { useStore } from '@/src/context/StoreContext';
import type { RouteView } from '@/src/types/store';

interface FooterProps {
  navigate: (next: RouteView) => void;
}

export default function Footer({ navigate }: FooterProps) {
  const { openPolicy, currentUser, liquidVfx, toggleLiquidVfx } = useStore();

  return (
    <footer className="mt-20 border-t border-stone-200 bg-white text-stone-700 transition-colors dark:border-stone-800 dark:bg-stone-950 dark:text-stone-400">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          {/* Brand */}
          <div className="space-y-3">
            <p className="font-display text-2xl font-semibold tracking-[0.26em] text-stone-900 dark:text-stone-50">
              {BRAND_NAME}
            </p>
            <p className="max-w-xs text-sm leading-relaxed text-stone-600 dark:text-stone-400">
              Curated fragrances for the discerning individual. Crafted with rare ingredients by{' '}
              {LAB_NAME}, designed to last.
            </p>
          </div>

          {/* Shop links */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold tracking-[0.18em] text-stone-500 dark:text-stone-400">
              Shop
            </h3>
            <ul className="space-y-2.5 text-sm text-stone-600 dark:text-stone-300">
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'products' })}
                  className="transition-colors hover:text-stone-950 dark:hover:text-stone-50"
                >
                  All Products
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'collections' })}
                  className="transition-colors hover:text-stone-950 dark:hover:text-stone-50"
                >
                  Collections
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'search' })}
                  className="transition-colors hover:text-stone-950 dark:hover:text-stone-50"
                >
                  Search
                </button>
              </li>
            </ul>
          </div>

          {/* Account links */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold tracking-[0.18em] text-stone-500 dark:text-stone-400">
              Account
            </h3>
            <ul className="space-y-2.5 text-sm text-stone-600 dark:text-stone-300">
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'account', tab: 'orders' })}
                  className="transition-colors hover:text-stone-950 dark:hover:text-stone-50"
                >
                  My Account
                </button>
              </li>
              {!currentUser && (
                <>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'login' })}
                      className="transition-colors hover:text-stone-950 dark:hover:text-stone-50"
                    >
                      Login
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'register' })}
                      className="transition-colors hover:text-stone-950 dark:hover:text-stone-50"
                    >
                      Register
                    </button>
                  </li>
                </>
              )}
              <li>
                <button
                  type="button"
                  onClick={toggleLiquidVfx}
                  aria-pressed={liquidVfx}
                  className="transition-colors hover:text-stone-950 dark:hover:text-[#e5cfa8]"
                >
                  Liquid Effects: {liquidVfx ? 'On' : 'Off'}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-stone-200 pt-6 text-xs text-stone-500 sm:flex-row dark:border-stone-800 dark:text-stone-500">
          <p>
            © {new Date().getFullYear()} {BRAND_NAME} · {LAB_NAME}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => openPolicy('privacy')}
              className="transition-colors hover:text-stone-950 dark:hover:text-stone-100"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => openPolicy('terms')}
              className="transition-colors hover:text-stone-950 dark:hover:text-stone-100"
            >
              Terms of Service
            </button>
            <button
              type="button"
              onClick={() => openPolicy('returns')}
              className="transition-colors hover:text-stone-950 dark:hover:text-stone-100"
            >
              Returns &amp; Refunds
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
