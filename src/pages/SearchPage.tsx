import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { PRODUCTS } from '@/src/data/catalog';
import ProductCard from '@/src/components/ProductCard';
import type { RouteView } from '@/src/types/store';

interface SearchPageProps {
  initialQuery?: string;
  navigate: (next: RouteView) => void;
}

export default function SearchPage({ initialQuery = '', navigate }: SearchPageProps) {
  const [query, setQuery] = useState(initialQuery);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PRODUCTS;
    return PRODUCTS.filter((p) => {
      const haystack = [
        p.title,
        p.subtitle,
        p.description,
        p.scentFamily,
        p.origin,
        p.audience,
        ...p.notes.top,
        ...p.notes.heart,
        ...p.notes.base,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [query]);

  return (
    <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-[0.18em] text-stone-500 dark:text-stone-400">
          Catalog Lookup
        </p>
        <h1 className="font-display mt-1 text-4xl font-normal text-stone-900 sm:text-5xl dark:text-stone-50">
          Search
        </h1>
        <div className="relative mt-6">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by scent note, region, or name (e.g., cardamom, vetiver, Mysore)"
            aria-label="Search fragrances by name, note, or origin"
            className="w-full rounded-full border border-stone-300 bg-white py-3.5 pr-4 pl-11 text-sm text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:focus:border-[#e5cfa8]"
          />
        </div>
        <p className="mt-3 text-xs text-stone-500 tabular-nums dark:text-stone-400">
          {results.length} {results.length === 1 ? 'product' : 'products'} found
        </p>
      </div>

      {results.length === 0 ? (
        <div className="mt-14 border-t border-stone-200 pt-14 text-center dark:border-stone-800">
          <p className="font-display text-2xl text-stone-900 dark:text-stone-100">
            No products match &ldquo;{query}&rdquo;
          </p>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
            Try searching for sandalwood, citrus, cedar, oud, or jasmine.
          </p>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
          {results.map((product) => (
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
