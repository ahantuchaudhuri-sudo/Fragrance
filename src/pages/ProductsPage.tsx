import { useMemo, useState } from 'react';
import { COLLECTIONS, PRODUCTS, getDefaultVariant } from '@/src/data/catalog';
import ProductCard from '@/src/components/ProductCard';
import type { Audience, CollectionHandle, RouteView } from '@/src/types/store';

interface ProductsPageProps {
  activeCollection?: CollectionHandle;
  navigate: (next: RouteView) => void;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'newest';

export default function ProductsPage({ activeCollection, navigate }: ProductsPageProps) {
  const [audienceFilter, setAudienceFilter] = useState<'All' | Audience>('All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const collectionInfo = activeCollection
    ? COLLECTIONS.find((c) => c.handle === activeCollection)
    : undefined;

  const filtered = useMemo(() => {
    let list = activeCollection
      ? PRODUCTS.filter((p) => p.collections.includes(activeCollection))
      : [...PRODUCTS];

    if (audienceFilter !== 'All') {
      list = list.filter((p) => p.audience === audienceFilter);
    }

    switch (sortBy) {
      case 'price-asc':
        list.sort((a, b) => getDefaultVariant(a).price - getDefaultVariant(b).price);
        break;
      case 'price-desc':
        list.sort((a, b) => getDefaultVariant(b).price - getDefaultVariant(a).price);
        break;
      case 'newest':
        list.sort((a, b) => b.releaseOrder - a.releaseOrder);
        break;
      default:
        list.sort((a, b) => Number(b.featured) - Number(a.featured) || a.releaseOrder - b.releaseOrder);
    }
    return list;
  }, [activeCollection, audienceFilter, sortBy]);

  return (
    <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="border-b border-stone-200 pb-8 dark:border-stone-800">
        <p className="text-xs font-medium tracking-[0.18em] text-stone-500 dark:text-stone-400">
          {collectionInfo ? 'Collection' : 'Catalog'}
        </p>
        <h1 className="font-display mt-1 text-4xl font-normal text-stone-900 sm:text-5xl dark:text-stone-50">
          {collectionInfo ? collectionInfo.title : 'All Products'}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-600 dark:text-stone-400">
          {collectionInfo
            ? collectionInfo.description
            : 'Small-batch Eau de Parfum and Extrait de Parfum compounded in numbered runs across Indian single-origin botanicals.'}
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-5 dark:border-stone-800">
        <div className="flex flex-wrap items-center gap-2">
          {(['All', 'For Him', 'For Her', 'Unisex'] as const).map((aud) => {
            const active = audienceFilter === aud;
            return (
              <button
                key={aud}
                type="button"
                onClick={() => setAudienceFilter(aud)}
                className={`rounded-full px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-stone-900 text-stone-50 dark:bg-stone-100 dark:text-stone-950'
                    : 'border border-stone-200 bg-transparent text-stone-700 hover:border-stone-400 dark:border-stone-800 dark:text-stone-300 dark:hover:border-stone-600'
                }`}
              >
                {aud}
              </button>
            );
          })}

          {activeCollection && (
            <button
              type="button"
              onClick={() => navigate({ page: 'products' })}
              className="ml-2 text-xs font-medium text-[#8a6d46] underline hover:text-stone-900 dark:text-[#e5cfa8] dark:hover:text-stone-100"
            >
              Clear filter
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-stone-500 tabular-nums dark:text-stone-400">
            {filtered.length} {filtered.length === 1 ? 'fragrance' : 'fragrances'}
          </span>
          <label htmlFor="products-sort" className="sr-only">
            Sort fragrances
          </label>
          <select
            id="products-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
          >
            <option value="featured">Featured</option>
            <option value="newest">Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-display text-2xl text-stone-900 dark:text-stone-100">
            No fragrances match these filters
          </p>
          <button
            type="button"
            onClick={() => {
              setAudienceFilter('All');
              navigate({ page: 'products' });
            }}
            className="mt-5 rounded-full bg-stone-900 px-6 py-2.5 text-xs font-medium text-stone-50 dark:bg-stone-100 dark:text-stone-950"
          >
            Show All Products
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelect={(handle) => navigate({ page: 'product', handle })}
            />
          ))}
        </div>
      )}
    </div>
  );
}
