import { Heart } from 'lucide-react';
import { LAB_NAME, formatPrice, getDefaultVariant } from '@/src/data/catalog';
import { useStore } from '@/src/context/StoreContext';
import ResilientImage from '@/src/components/ResilientImage';
import type { Product } from '@/src/types/store';

interface ProductCardProps {
  product: Product;
  onSelect: (handle: string) => void;
}

export default function ProductCard({ product, onSelect }: ProductCardProps) {
  const { toggleWishlist, isWishlisted, addToCart } = useStore();
  const variant = getDefaultVariant(product);
  const saved = isWishlisted(product.id);
  const onSale =
    typeof variant.compareAtPrice === 'number' && variant.compareAtPrice > variant.price;

  return (
    <article className="group flex flex-col">
      <div
        data-retina-media="true"
        className="relative aspect-[4/5] w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-900"
      >
        <button
          type="button"
          onClick={() => onSelect(product.handle)}
          className="relative block h-full w-full text-left"
          aria-label={`View ${product.title}`}
        >
          {/* Primary studio frame */}
          <ResilientImage
            src={product.imageUrl}
            alt={product.imageAlt}
            title={product.title}
            className="h-full w-full object-cover transition-all duration-700 ease-out group-hover:scale-105 group-hover:opacity-0"
          />
          {/* Secondary macro/evening hover view (Patel dual-image crossfade effect) */}
          <ResilientImage
            src={product.imageUrl}
            alt={`${product.title} close-up view`}
            title={product.title}
            className="absolute inset-0 h-full w-full scale-[1.28] object-cover object-[50%_58%] opacity-0 brightness-95 contrast-110 saturate-115 transition-all duration-700 ease-out group-hover:scale-[1.36] group-hover:opacity-100"
          />
        </button>

        {/* Single quiet status tag matching Patel's ProductCard */}
        {(onSale || product.edition === 'black') && (
          <span className="pointer-events-none absolute top-3 left-3 z-10 bg-stone-950/78 px-2.5 py-1 text-[10px] font-medium tracking-wider text-stone-50 backdrop-blur-sm dark:bg-stone-50/90 dark:text-stone-950">
            {product.edition === 'black' ? 'Black Edition' : 'Sale'}
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={
            saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`
          }
          className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-stone-700 backdrop-blur-md transition-colors hover:text-[#8a6d46] dark:bg-stone-950/75 dark:text-stone-200 dark:hover:text-[#e5cfa8]"
        >
          <Heart
            className={`h-4 w-4 ${saved ? 'fill-[#8a6d46] text-[#8a6d46] dark:fill-[#e5cfa8] dark:text-[#e5cfa8]' : ''}`}
            strokeWidth={1.6}
          />
        </button>

        <button
          type="button"
          onClick={() => addToCart(product, variant, 1)}
          className="liquid-btn-sheen absolute right-3 bottom-3 left-3 z-10 translate-y-2 rounded-full bg-stone-900/92 px-4 py-2.5 text-xs font-medium text-stone-50 opacity-0 backdrop-blur-md transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 hover:bg-[#8a6d46] focus:translate-y-0 focus:opacity-100 dark:bg-stone-100/95 dark:text-stone-950 dark:hover:bg-[#e5cfa8]"
        >
          Quick Add · {variant.size}
        </button>
      </div>

      {/* Clean Patel-style metadata block */}
      <div className="mt-3.5 flex flex-1 flex-col gap-0.5">
        <p className="text-[11px] tracking-[0.14em] text-stone-500 dark:text-stone-400">
          {LAB_NAME}
        </p>

        <button
          type="button"
          onClick={() => onSelect(product.handle)}
          className="text-left"
        >
          <h3 className="font-display text-xl font-medium leading-snug text-stone-900 transition-colors group-hover:text-[#8a6d46] dark:text-stone-50 dark:group-hover:text-[#e5cfa8]">
            {product.title}
          </h3>
        </button>

        <div className="mt-auto flex items-center gap-2 pt-1 text-sm tabular-nums">
          <span className="font-medium text-stone-900 dark:text-stone-100">
            {formatPrice(variant.price)}
          </span>
          {onSale && variant.compareAtPrice && (
            <span className="text-xs text-stone-400 line-through dark:text-stone-500">
              {formatPrice(variant.compareAtPrice)}
            </span>
          )}
          <span className="ml-auto text-[11px] text-stone-500 dark:text-stone-400">
            {variant.size}
          </span>
        </div>
      </div>
    </article>
  );
}
