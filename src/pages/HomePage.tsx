import { ArrowRight, ChevronRight } from 'lucide-react';
import {
  COLLECTIONS,
  CREATOR_NAME,
  PRODUCTS,
  getBlackEditionProduct,
} from '@/src/data/catalog';
import BlackEditionSpotlight from '@/src/components/BlackEditionSpotlight';
import MonthlyDropsSection from '@/src/components/MonthlyDropsSection';
import ProductCard from '@/src/components/ProductCard';
import ResilientImage from '@/src/components/ResilientImage';
import type { RouteView } from '@/src/types/store';

interface HomePageProps {
  navigate: (next: RouteView) => void;
}

export default function HomePage({ navigate }: HomePageProps) {
  const heroBottle = PRODUCTS[0];
  const blackEdition = getBlackEditionProduct();

  return (
    <div>
      {/* 1. Patel-style Full-Bleed Atmospheric Hero with Liquid Retina Aurora */}
      <section className="relative flex min-h-[82vh] items-end overflow-hidden bg-stone-950 px-5 pt-20 pb-20 sm:px-10 lg:px-16">
        {/* Background moody radial glass field + bottle visual */}
        <div
          aria-hidden="true"
          className="liquid-hero-aurora pointer-events-none absolute inset-0"
        />
        <div
          data-retina-media="true"
          data-retina-tilt="none"
          className="absolute inset-y-0 right-0 hidden w-[56%] overflow-hidden opacity-75 lg:block"
        >
          <ResilientImage
            src={heroBottle.imageUrl}
            alt={heroBottle.imageAlt}
            title={heroBottle.title}
            loading="eager"
            className="h-full w-full object-cover object-center brightness-[0.82] contrast-[1.08]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-stone-950 via-stone-950/60 to-stone-950/15" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-stone-950/90 via-transparent to-stone-950/40" />
        </div>

        {/* Mobile background bottle layer */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-35 lg:hidden">
          <ResilientImage
            src={heroBottle.imageUrl}
            alt=""
            title={heroBottle.title}
            loading="eager"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/80 to-stone-950/55" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl">
          <div className="max-w-2xl space-y-6 text-white">
            <p className="text-xs font-medium tracking-[0.28em] text-[#e5cfa8]">
              New Collection — 2026
            </p>
            <h1 className="font-display text-[clamp(3.1rem,6vw,5.4rem)] font-normal leading-[1.04] tracking-tight text-stone-50">
              Scent is the gateway to memory.
            </h1>
            <p className="max-w-md text-base leading-relaxed text-stone-300">
              Rare ingredients. Timeless compositions by {CREATOR_NAME}. Curated for those who
              refuse the ordinary.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-3">
              <button
                type="button"
                onClick={() => navigate({ page: 'products' })}
                className="liquid-btn-sheen rounded-full bg-white px-8 py-3.5 text-sm font-medium tracking-wider text-stone-950 transition-colors hover:bg-[#e5cfa8]"
              >
                Shop Now
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'collections' })}
                className="liquid-glass-surface liquid-btn-sheen rounded-full border border-white/30 bg-white/8 px-8 py-3.5 text-sm font-medium tracking-wider text-white transition-colors hover:border-[#e5cfa8]/70 hover:bg-white/14"
              >
                Explore Collections
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Collection (Patel 4-card square grid, enhanced with real photography) */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-6 lg:px-8">
        <div className="mb-10 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] text-stone-500 dark:text-stone-400">
              Discover
            </p>
            <h2 className="font-display mt-1 text-3xl font-normal text-stone-900 sm:text-4xl dark:text-stone-50">
              Shop by Collection
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'collections' })}
            className="inline-flex shrink-0 items-center gap-1 text-sm text-stone-600 transition-colors hover:text-stone-950 dark:text-stone-400 dark:hover:text-stone-50"
          >
            <span>View all</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {COLLECTIONS.slice(0, 4).map((collection) => (
            <button
              key={collection.handle}
              type="button"
              data-retina-media="true"
              onClick={() => navigate({ page: 'collection', handle: collection.handle })}
              className="group relative aspect-square w-full overflow-hidden rounded-sm bg-stone-900 text-left"
            >
              <ResilientImage
                src={collection.previewImage}
                alt={`${collection.title} collection`}
                title={collection.title}
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <div className="absolute right-0 bottom-0 left-0 z-10 p-5 text-white">
                <p className="text-[11px] text-stone-300">{collection.subtitle}</p>
                <p className="font-display mt-0.5 text-2xl font-medium">{collection.title}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Latest Fragrances (Patel 4-column grid: all 7 fragrances + editorial collection card) */}
      <section className="border-t border-stone-200/80 dark:border-stone-800/80">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-6 lg:px-8">
          <div className="mb-10 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium tracking-[0.18em] text-stone-500 dark:text-stone-400">
                New arrivals
              </p>
              <h2 className="font-display mt-1 text-3xl font-normal text-stone-900 sm:text-4xl dark:text-stone-50">
                Latest Fragrances
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'products' })}
              className="inline-flex shrink-0 items-center gap-1 text-sm text-stone-600 transition-colors hover:text-stone-950 dark:text-stone-400 dark:hover:text-stone-50"
            >
              <span>View all</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
            {PRODUCTS.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelect={(handle) => navigate({ page: 'product', handle })}
              />
            ))}

            {/* 8th balanced grid cell: editorial discovery card */}
            <button
              type="button"
              data-retina-media="true"
              onClick={() => navigate({ page: 'collections' })}
              className="group flex flex-col text-left"
            >
              <div className="relative flex aspect-[4/5] w-full flex-col justify-between overflow-hidden rounded-sm border border-stone-200 bg-gradient-to-br from-stone-900 via-stone-950 to-[#24302d] p-6 text-stone-50 dark:border-stone-800">
                <p className="text-[11px] tracking-[0.18em] text-[#e5cfa8]">
                  {COLLECTIONS.length} Chapters
                </p>
                <div>
                  <h3 className="font-display text-3xl font-normal leading-tight text-stone-50">
                    Explore every mood &amp; accord.
                  </h3>
                  <span className="mt-5 inline-flex items-center gap-2 border-b border-[#e5cfa8]/70 pb-0.5 text-xs font-medium text-[#e5cfa8] transition-colors group-hover:border-white group-hover:text-white">
                    <span>Browse collections</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
              <div className="mt-3.5 flex flex-col gap-0.5">
                <p className="text-[11px] tracking-[0.14em] text-stone-500 dark:text-stone-400">
                  Archive
                </p>
                <p className="font-display text-xl font-medium text-stone-900 group-hover:text-[#8a6d46] dark:text-stone-50 dark:group-hover:text-[#e5cfa8]">
                  Full Scent Library
                </p>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* 4. Monthly New Stock & Upcoming Drops */}
      <MonthlyDropsSection navigate={navigate} />

      {/* 5. Signature Black Edition Spotlight */}
      {blackEdition && (
        <BlackEditionSpotlight
          product={blackEdition}
          onSelect={(handle) => navigate({ page: 'product', handle })}
        />
      )}
    </div>
  );
}
