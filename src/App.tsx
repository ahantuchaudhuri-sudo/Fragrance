import { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { StoreProvider, useStore } from '@/src/context/StoreContext';
import { GOOGLE_MAPS_API_KEY, MAPS_QUOTA_EXCEEDED_EVENT } from '@/src/utils/googleMaps';
import Navbar from '@/src/components/Navbar';
import Footer from '@/src/components/Footer';
import CartDrawer from '@/src/components/CartDrawer';
import PolicyModal from '@/src/components/PolicyModal';
import LiquidRetinaCursor from '@/src/components/LiquidRetinaCursor';
import LiquidRetinaAtmosphere from '@/src/components/LiquidRetinaAtmosphere';
import HomePage from '@/src/pages/HomePage';
import ProductsPage from '@/src/pages/ProductsPage';
import CollectionsPage from '@/src/pages/CollectionsPage';
import ProductDetailPage from '@/src/pages/ProductDetailPage';
import SearchPage from '@/src/pages/SearchPage';
import {
  AccountDashboard,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
} from '@/src/pages/AccountPages';
import CheckoutPage from '@/src/pages/CheckoutPage';
import OrderConfirmationPage from '@/src/pages/OrderConfirmationPage';
import type { CollectionHandle, RouteView } from '@/src/types/store';

function routeToHash(route: RouteView): string {
  switch (route.page) {
    case 'home':
      return '#/';
    case 'products':
      return '#/products';
    case 'collections':
      return '#/collections';
    case 'collection':
      return `#/collections/${route.handle}`;
    case 'product':
      return `#/products/${route.handle}`;
    case 'search':
      return route.query ? `#/search?q=${encodeURIComponent(route.query)}` : '#/search';
    case 'account':
      return `#/account/${route.tab ?? 'profile'}`;
    case 'login':
      return '#/account/login';
    case 'register':
      return '#/account/register';
    case 'forgot-password':
      return '#/account/forgot-password';
    case 'checkout':
      return '#/checkout';
    case 'order-confirmation':
      return `#/order-confirmation/${route.orderNumber}`;
  }
}

function parseLocationString(raw: string): RouteView {
  const clean = raw.replace(/^#/, '').replace(/^\//, '') || '';
  const [pathPart, queryPart] = clean.split('?');
  const parts = pathPart.split('/').filter(Boolean);

  if (parts.length === 0) return { page: 'home' };
  if (parts[0] === 'products' && parts[1]) return { page: 'product', handle: parts[1] };
  if (parts[0] === 'products') return { page: 'products' };
  if (parts[0] === 'collections' && parts[1]) {
    return { page: 'collection', handle: parts[1] as CollectionHandle };
  }
  if (parts[0] === 'collections') return { page: 'collections' };
  if (parts[0] === 'search') {
    const params = new URLSearchParams(queryPart ?? '');
    return { page: 'search', query: params.get('q') ?? undefined };
  }
  if (parts[0] === 'account') {
    if (parts[1] === 'login') return { page: 'login' };
    if (parts[1] === 'register') return { page: 'register' };
    if (parts[1] === 'forgot-password') return { page: 'forgot-password' };
    if (
      parts[1] === 'orders' ||
      parts[1] === 'wishlist' ||
      parts[1] === 'profile' ||
      parts[1] === 'drops'
    ) {
      return { page: 'account', tab: parts[1] };
    }
    return { page: 'account', tab: 'profile' };
  }
  if (parts[0] === 'checkout') return { page: 'checkout' };
  if (parts[0] === 'order-confirmation' && parts[1]) {
    return { page: 'order-confirmation', orderNumber: parts[1] };
  }
  return { page: 'home' };
}

function parseCurrentLocation(): RouteView {
  const hash = window.location.hash;
  if (hash && hash !== '#/' && hash !== '#') {
    return parseLocationString(hash);
  }
  const pathname = window.location.pathname;
  if (pathname && pathname !== '/') {
    return parseLocationString(`${pathname}${window.location.search}`);
  }
  return { page: 'home' };
}

function ToastNotice() {
  const { toast, dismissToast } = useStore();
  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 bg-stone-900 px-5 py-3 text-xs font-medium text-stone-50 shadow-xl dark:border dark:border-stone-700 dark:bg-stone-100 dark:text-stone-950"
    >
      <span>{toast}</span>
      <button
        type="button"
        onClick={dismissToast}
        aria-label="Dismiss notification"
        className="text-stone-400 hover:text-stone-50 dark:text-stone-600 dark:hover:text-stone-950"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function StoreShell() {
  const [route, setRoute] = useState<RouteView>(() => parseCurrentLocation());

  const navigate = useCallback((next: RouteView) => {
    const targetHash = routeToHash(next);
    if (window.location.pathname !== '/') {
      window.history.replaceState(null, '', `/${targetHash}`);
    } else if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseCurrentLocation());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  let pageView = <HomePage navigate={navigate} />;
  switch (route.page) {
    case 'home':
      pageView = <HomePage navigate={navigate} />;
      break;
    case 'products':
      pageView = <ProductsPage navigate={navigate} />;
      break;
    case 'collections':
      pageView = <CollectionsPage navigate={navigate} />;
      break;
    case 'collection':
      pageView = <ProductsPage activeCollection={route.handle} navigate={navigate} />;
      break;
    case 'product':
      pageView = <ProductDetailPage handle={route.handle} navigate={navigate} />;
      break;
    case 'search':
      pageView = <SearchPage initialQuery={route.query} navigate={navigate} />;
      break;
    case 'account':
      pageView = <AccountDashboard initialTab={route.tab} navigate={navigate} />;
      break;
    case 'login':
      pageView = <LoginPage navigate={navigate} />;
      break;
    case 'register':
      pageView = <RegisterPage navigate={navigate} />;
      break;
    case 'forgot-password':
      pageView = <ForgotPasswordPage navigate={navigate} />;
      break;
    case 'checkout':
      pageView = <CheckoutPage navigate={navigate} />;
      break;
    case 'order-confirmation':
      pageView = <OrderConfirmationPage orderNumber={route.orderNumber} navigate={navigate} />;
      break;
  }

  const isCheckout = route.page === 'checkout';

  return (
    <div
      className={
        isCheckout
          ? 'flex min-h-screen flex-col bg-[#3e524e] text-white'
          : 'flex min-h-screen flex-col bg-stone-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100'
      }
    >
      {!isCheckout && <LiquidRetinaAtmosphere />}
      {!isCheckout && <LiquidRetinaCursor />}
      {!isCheckout && <Navbar route={route} navigate={navigate} />}
      <main className="relative z-[2] flex-1">{pageView}</main>
      {!isCheckout && (
        <div className="relative z-[2]">
          <Footer navigate={navigate} />
        </div>
      )}
      {!isCheckout && <CartDrawer navigate={navigate} />}
      <PolicyModal />
      <ToastNotice />
    </div>
  );
}

function MapsQuotaBanner({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-900 shadow-sm md:text-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-amber-950 underline hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  );
}

export default function App() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener(MAPS_QUOTA_EXCEEDED_EVENT, onQuotaExceeded);
    return () => window.removeEventListener(MAPS_QUOTA_EXCEEDED_EVENT, onQuotaExceeded);
  }, []);

  const content = (
    <StoreProvider>
      <MapsQuotaBanner visible={mapsQuotaExceeded} />
      <StoreShell />
    </StoreProvider>
  );

  if (!GOOGLE_MAPS_API_KEY) {
    return content;
  }

  return (
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY} language="en" region="IN">
      {content}
    </APIProvider>
  );
}
