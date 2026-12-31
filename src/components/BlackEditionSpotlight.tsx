import { ArrowRight } from 'lucide-react';
import { formatPrice, getDefaultVariant } from '@/src/data/catalog';
import { useStore } from '@/src/context/StoreContext';
import ResilientImage from '@/src/components/ResilientImage';
import type { Product } from '@/src/types/store';

interface BlackEditionSpotlightProps {
  product: Product;
  onSelect: (handle: string) => void;
}

export default function BlackEditionSpotlight({ product, onSelect }: BlackEditionSpotlightProps) {
  const { addToCart } = useStore();
  const variant = getDefaultVariant(product);

  return (
    <section className="relative overflow-hidden border-t border-stone-800 bg-[#121110] text-stone-100">
      <div aria-hidden="true" className="liquid-hero-aurora pointer-events-none absolute inset-0 opacity-45" />
      <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-12 px-5 py-20 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="text-xs font-medium tracking-[0.22em] text-[#e5cfa8]">
            Black Edition · {product.concentration}
          </p>
          <h2 className="font-display mt-3 text-4xl font-normal leading-tight text-stone-50 sm:text-5xl">
            {product.title}
          </h2>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-stone-300">
            {product.story}
          </p>

          <div className="mt-7 grid grid-cols-3 gap-4 border-t border-stone-800 pt-6 text-xs">
            <div>
              <p className="text-stone-400">Top</p>
              <p className="mt-1 text-stone-200">{product.notes.top.join(', ')}</p>
            </div>
            <div>
              <p className="text-stone-400">Heart</p>
              <p className="mt-1 text-stone-200">{product.notes.heart.join(', ')}</p>
            </div>
            <div>
              <p className="text-stone-400">Base</p>
              <p className="mt-1 text-stone-200">{product.notes.base.join(', ')}</p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => addToCart(product, variant, 1)}
              className="liquid-btn-sheen rounded-full bg-[#e5cfa8] px-7 py-3.5 text-sm font-medium text-stone-950 transition-colors hover:bg-white"
            >
              Add {variant.size} — {formatPrice(variant.price)}
            </button>
            <button
              type="button"
              onClick={() => onSelect(product.handle)}
              className="group inline-flex items-center gap-2 border-b border-stone-600 pb-1 text-sm text-stone-200 transition-colors hover:border-[#e5cfa8] hover:text-[#e5cfa8]"
            >
              <span>Inspect Flacon</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>

        <div
          data-retina-media="true"
          className="overflow-hidden rounded-sm bg-stone-900 lg:col-span-6"
        >
          <ResilientImage
            src={product.imageUrl}
            alt={product.imageAlt}
            title={product.title}
            className="h-full min-h-[360px] w-full object-cover"
          />
        </div>
      </div>
    </section>
  );
}
