import { COLLECTIONS, PRODUCTS } from '@/src/data/catalog';
import ResilientImage from '@/src/components/ResilientImage';
import type { RouteView } from '@/src/types/store';

interface CollectionsPageProps {
  navigate: (next: RouteView) => void;
}

export default function CollectionsPage({ navigate }: CollectionsPageProps) {
  return (
    <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="border-b border-stone-200 pb-8 dark:border-stone-800">
        <p className="text-xs font-medium tracking-[0.18em] text-stone-500 dark:text-stone-400">
          Discover
        </p>
        <h1 className="font-display mt-1 text-4xl font-normal text-stone-900 sm:text-5xl dark:text-stone-50">
          Collections
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-600 dark:text-stone-400">
          Eight distinct moods spanning high-altitude cedar, coastal citrus, sacred temple incense,
          and nocturnal sandalwood.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
        {COLLECTIONS.map((collection) => {
          const count = PRODUCTS.filter((p) => p.collections.includes(collection.handle)).length;
          return (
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
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/82 via-black/30 to-transparent" />
              <div className="absolute right-0 bottom-0 left-0 z-10 p-5 text-white">
                <p className="text-[11px] text-stone-300 tabular-nums">
                  {collection.mood} · {count} {count === 1 ? 'scent' : 'scents'}
                </p>
                <h2 className="font-display mt-0.5 text-2xl font-medium">{collection.title}</h2>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone-300">
                  {collection.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
