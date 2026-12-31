import { useEffect, useState, type PointerEvent } from 'react';
import { ArrowLeft, Check, Heart, Minus, Plus, ShieldCheck, Truck } from 'lucide-react';
import { LAB_NAME, PRODUCTS, formatPrice, getDefaultVariant } from '@/src/data/catalog';
import { useStore } from '@/src/context/StoreContext';
import {
  PRODUCT_GALLERY_PRESETS,
  computeMagnifierCoords,
} from '@/src/utils/liquidRetina';
import ProductCard from '@/src/components/ProductCard';
import ResilientImage from '@/src/components/ResilientImage';
import type { RouteView } from '@/src/types/store';

interface ProductDetailPageProps {
  handle: string;
  navigate: (next: RouteView) => void;
}

export default function ProductDetailPage({ handle, navigate }: ProductDetailPageProps) {
  const { addToCart, toggleWishlist, isWishlisted, liquidVfx } = useStore();
  const product = PRODUCTS.find((p) => p.handle === handle);

  const [selectedVariantId, setSelectedVariantId] = useState<string>(() =>
    product ? getDefaultVariant(product).id : '',
  );
  const [selectedViewIdx, setSelectedViewIdx] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);
  const [addedFeedback, setAddedFeedback] = useState<boolean>(false);
  const [loupe, setLoupe] = useState<{
    active: boolean;
    bgX: number;
    bgY: number;
    x: number;
    y: number;
  }>({ active: false, bgX: 50, bgY: 50, x: 0, y: 0 });

  useEffect(() => {
    if (product) {
      setSelectedVariantId(getDefaultVariant(product).id);
      setSelectedViewIdx(0);
      setQuantity(1);
      setAddedFeedback(false);
    }
  }, [product]);

  useEffect(() => {
    if (!addedFeedback) return;
    const t = window.setTimeout(() => setAddedFeedback(false), 1800);
    return () => window.clearTimeout(t);
  }, [addedFeedback]);

  if (!product) {
    return (
      <div className="mx-auto max-w-7xl px-6 py-24 text-center lg:px-8">
        <h1 className="font-display text-4xl text-stone-900 dark:text-stone-50">
          Fragrance not found
        </h1>
        <p className="mt-3 text-sm text-stone-600 dark:text-stone-400">
          This composition may have moved or been retired from the collection.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'products' })}
          className="mt-8 rounded-full bg-stone-900 px-8 py-3 text-sm font-medium text-stone-50 dark:bg-stone-100 dark:text-stone-950"
        >
          Back to Shop
        </button>
      </div>
    );
  }

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? getDefaultVariant(product);
  const saved = isWishlisted(product.id);
  const onSale =
    typeof selectedVariant.compareAtPrice === 'number' &&
    selectedVariant.compareAtPrice > selectedVariant.price;
  const activePreset = PRODUCT_GALLERY_PRESETS[selectedViewIdx] ?? PRODUCT_GALLERY_PRESETS[0];
  const canUseLoupe = liquidVfx && !product.imageUrl.startsWith('svg://');

  const minPrice = Math.min(...product.variants.map((v) => v.price));
  const maxPrice = Math.max(...product.variants.map((v) => v.price));
  const priceRangeDisplay =
    minPrice === maxPrice ? formatPrice(minPrice) : `${formatPrice(minPrice)} – ${formatPrice(maxPrice)}`;

  // 4-card "You may also like" grid matching Patel's PDP
  const recommendations = PRODUCTS.filter((p) => p.id !== product.id).slice(0, 4);

  const handleLoupeMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!canUseLoupe || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const coords = computeMagnifierCoords(e.clientX, e.clientY, rect);
    setLoupe({
      active: coords.inside,
      bgX: coords.bgXPercent,
      bgY: coords.bgYPercent,
      x: coords.localX,
      y: coords.localY,
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-6 lg:px-8 lg:py-14">
      <button
        type="button"
        onClick={() => navigate({ page: 'products' })}
        className="mb-8 inline-flex items-center gap-2 text-sm text-stone-600 transition-colors hover:text-stone-950 dark:text-stone-400 dark:hover:text-stone-100"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>All Products</span>
      </button>

      {/* Patel 2-column PDP layout: Vertical Thumbnail Gallery left, Purchase details right */}
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-2 lg:gap-14">
        {/* Left: Vertical thumbnails + Main Liquid Retina inspection stage */}
        <div className="flex flex-col-reverse gap-3 md:flex-row-reverse">
          <div
            data-retina-media="true"
            data-retina-tilt="none"
            data-retina-loupe="true"
            onPointerMove={handleLoupeMove}
            onPointerLeave={() => setLoupe((prev) => ({ ...prev, active: false }))}
            className="relative aspect-[4/5] flex-1 cursor-none overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-900"
          >
            <ResilientImage
              src={product.imageUrl}
              alt={`${product.title} — ${activePreset.label}`}
              title={product.title}
              loading="eager"
              style={{
                transform: activePreset.transform,
                transformOrigin: activePreset.origin,
                filter: activePreset.filter,
              }}
              className="h-full w-full object-cover transition-all duration-500 ease-out"
            />

            {/* Live Liquid Retina Optical Magnifier Loupe */}
            {canUseLoupe && loupe.active && (
              <div
                aria-hidden="true"
                data-testid="pdp-retina-loupe"
                className="pointer-events-none hidden h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/75 bg-no-repeat shadow-[0_20px_50px_rgba(0,0,0,0.45),inset_0_1px_4px_rgba(255,255,255,0.65)] ring-1 ring-[#e5cfa8]/35 lg:block"
                style={{
                  position: 'absolute',
                  left: `${loupe.x}px`,
                  top: `${loupe.y}px`,
                  backgroundImage: `url("${product.imageUrl}")`,
                  backgroundSize: '235%',
                  backgroundPosition: `${loupe.bgX}% ${loupe.bgY}%`,
                  filter: 'contrast(1.06) saturate(1.1)',
                }}
              />
            )}

            {canUseLoupe && (
              <span className="pointer-events-none absolute right-3 bottom-3 hidden bg-stone-950/65 px-2.5 py-1 text-[10px] tracking-[0.16em] text-stone-100 backdrop-blur-sm lg:inline-block">
                Hover to zoom
              </span>
            )}
          </div>

          {/* Vertical thumbnail selector (matching Patel ProductImages.tsx) */}
          <div className="flex flex-row gap-2 overflow-x-auto md:w-20 md:flex-col md:overflow-visible">
            {PRODUCT_GALLERY_PRESETS.map((preset, idx) => {
              const active = idx === selectedViewIdx;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setSelectedViewIdx(idx)}
                  aria-label={`${product.title} — ${preset.label}`}
                  aria-pressed={active}
                  className={`relative aspect-square w-16 shrink-0 overflow-hidden rounded-sm border-2 transition-all md:w-full ${
                    active
                      ? 'border-stone-900 dark:border-[#e5cfa8]'
                      : 'border-transparent opacity-70 hover:border-stone-400 hover:opacity-100 dark:hover:border-stone-600'
                  }`}
                >
                  <ResilientImage
                    src={product.imageUrl}
                    alt={`${product.title} — view ${idx + 1}`}
                    title={product.title}
                    style={{
                      transform: preset.transform,
                      transformOrigin: preset.origin,
                      filter: preset.filter,
                    }}
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Clean Purchase Column */}
        <div className="flex flex-col gap-6 lg:sticky lg:top-24">
          <div>
            <p className="text-xs tracking-[0.18em] text-stone-500 dark:text-stone-400">
              {LAB_NAME} · {product.origin}
            </p>
            <h1 className="font-display mt-1.5 text-4xl font-normal text-stone-900 sm:text-5xl dark:text-stone-50">
              {product.title}
            </h1>
            <p className="mt-3 text-xl font-medium text-stone-800 tabular-nums dark:text-stone-200">
              {priceRangeDisplay}
            </p>
          </div>

          {/* Unboxed metadata row (clean typographic discipline) */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
            {product.edition === 'black' && (
              <>
                <span className="font-medium text-[#8a6d46] dark:text-[#e5cfa8]">
                  Black Edition
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{product.concentration}</span>
            <span aria-hidden="true">·</span>
            <span>{product.scentFamily}</span>
            <span aria-hidden="true">·</span>
            <span>{product.audience}</span>
          </div>

          {/* Variant Picker (Patel rounded buttons) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold tracking-wider text-stone-900 dark:text-stone-100">
                Size
              </span>
              <span className="text-stone-500 tabular-nums dark:text-stone-400">
                {selectedVariant.sku} ·{' '}
                {selectedVariant.inventoryQty > 0
                  ? `${selectedVariant.inventoryQty} in stock`
                  : 'Sold out'}
              </span>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {product.variants.map((variant) => {
                const active = variant.id === selectedVariant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariantId(variant.id);
                      setQuantity(1);
                    }}
                    className={`rounded-full px-5 py-2.5 text-sm font-medium transition-colors tabular-nums ${
                      active
                        ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-950'
                        : 'border border-stone-300 bg-transparent text-stone-800 hover:border-stone-900 dark:border-stone-700 dark:text-stone-200 dark:hover:border-[#e5cfa8]'
                    }`}
                  >
                    {variant.size}
                  </button>
                );
              })}
            </div>

            <div className="flex items-baseline gap-3 pt-1 tabular-nums">
              {onSale && selectedVariant.compareAtPrice && (
                <span className="text-sm text-stone-400 line-through dark:text-stone-500">
                  {formatPrice(selectedVariant.compareAtPrice)}
                </span>
              )}
              <span
                className={`text-lg font-medium ${
                  onSale
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-stone-900 dark:text-stone-100'
                }`}
              >
                {formatPrice(selectedVariant.price)}
              </span>
            </div>
          </div>

          {/* Quantity Stepper + Rounded Add to Cart CTA */}
          <div className="flex items-center gap-3">
            <div className="flex h-12 items-center rounded-full border border-stone-300 bg-transparent px-1 dark:border-stone-700">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="flex h-10 w-10 items-center justify-center rounded-full text-stone-600 hover:text-stone-950 disabled:opacity-40 dark:text-stone-300 dark:hover:text-white"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span
                aria-label={`Quantity ${quantity}`}
                className="w-7 text-center text-sm font-medium tabular-nums text-stone-900 dark:text-stone-100"
              >
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(selectedVariant.inventoryQty, q + 1))}
                disabled={quantity >= selectedVariant.inventoryQty}
                aria-label="Increase quantity"
                className="flex h-10 w-10 items-center justify-center rounded-full text-stone-600 hover:text-stone-950 disabled:opacity-40 dark:text-stone-300 dark:hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={selectedVariant.inventoryQty === 0}
              onClick={() => {
                addToCart(product, selectedVariant, quantity);
                setAddedFeedback(true);
              }}
              className="liquid-btn-sheen flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-stone-900 px-6 text-sm font-medium tracking-wider whitespace-nowrap text-white transition-colors hover:bg-[#8a6d46] disabled:cursor-not-allowed disabled:bg-stone-300 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-[#e5cfa8]"
            >
              {selectedVariant.inventoryQty === 0 ? (
                'Sold Out'
              ) : addedFeedback ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Added to cart</span>
                </>
              ) : (
                `Add to Cart — ${formatPrice(selectedVariant.price * quantity)}`
              )}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-stone-300 text-stone-700 transition-colors hover:border-stone-900 hover:text-stone-950 dark:border-stone-700 dark:text-stone-200 dark:hover:border-[#e5cfa8]"
            >
              <Heart
                className={`h-5 w-5 ${saved ? 'fill-[#8a6d46] text-[#8a6d46] dark:fill-[#e5cfa8] dark:text-[#e5cfa8]' : ''}`}
                strokeWidth={1.6}
              />
            </button>
          </div>

          {/* Description + Olfactory Notes */}
          <div className="space-y-6 border-t border-stone-200 pt-6 dark:border-stone-800">
            <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
              {product.description} {product.story}
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#8a6d46] dark:text-[#e5cfa8]">
                  Top Notes
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                  {product.notes.top.join(', ')}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#8a6d46] dark:text-[#e5cfa8]">
                  Heart Notes
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                  {product.notes.heart.join(', ')}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#8a6d46] dark:text-[#e5cfa8]">
                  Base Notes
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                  {product.notes.base.join(', ')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-stone-200 pt-5 text-xs dark:border-stone-800">
              <div>
                <p className="text-stone-500 dark:text-stone-400">Longevity</p>
                <p className="mt-0.5 font-medium text-stone-900 tabular-nums dark:text-stone-100">
                  {product.longevity}
                </p>
              </div>
              <div>
                <p className="text-stone-500 dark:text-stone-400">Sillage</p>
                <p className="mt-0.5 font-medium text-stone-900 dark:text-stone-100">
                  {product.sillage}
                </p>
              </div>
              <div>
                <p className="text-stone-500 dark:text-stone-400">Wear</p>
                <p className="mt-0.5 font-medium text-stone-900 dark:text-stone-100">
                  {product.season}
                </p>
              </div>
            </div>

            <div className="space-y-2 border-t border-stone-200 pt-5 text-xs text-stone-600 dark:border-stone-800 dark:text-stone-400">
              <div className="flex items-center gap-2.5">
                <Truck className="h-4 w-4 shrink-0 text-[#8a6d46] dark:text-[#e5cfa8]" strokeWidth={1.6} />
                <span>Complimentary shipping over ₹2,999 · Razorpay &amp; COD</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#8a6d46] dark:text-[#e5cfa8]" strokeWidth={1.6} />
                <span>Includes a 2 ml trial vial for risk-free skin testing</span>
              </div>
              <p className="pt-2 text-[11px] leading-relaxed text-stone-500 dark:text-stone-500">
                <span className="font-medium text-stone-700 dark:text-stone-300">Ingredients:</span>{' '}
                {product.ingredients}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Patel 4-column "You may also like" */}
      <section className="mt-24 border-t border-stone-200 pt-16 dark:border-stone-800">
        <h2 className="font-display mb-10 text-3xl font-normal text-stone-900 dark:text-stone-50">
          You may also like
        </h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
          {recommendations.map((item) => (
            <ProductCard
              key={item.id}
              product={item}
              onSelect={(nextHandle) => navigate({ page: 'product', handle: nextHandle })}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
