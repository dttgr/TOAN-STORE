export default function ProductPageLoading() {
  return (
    <div className="pb-20 animate-pulse">
      {/* Breadcrumb skeleton */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="h-4 w-64 bg-zinc-100 rounded-lg mb-6" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Image Gallery Skeleton */}
          <div className="space-y-4">
            <div className="aspect-square bg-zinc-100 rounded-3xl" />
            <div className="grid grid-cols-4 gap-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="aspect-square bg-zinc-100 rounded-2xl" />
              ))}
            </div>
          </div>

          {/* Product Info Skeleton */}
          <div className="space-y-5 pt-2">
            <div className="h-4 w-24 bg-zinc-100 rounded-full" />
            <div className="space-y-2">
              <div className="h-8 bg-zinc-100 rounded-xl w-full" />
              <div className="h-8 bg-zinc-100 rounded-xl w-3/4" />
            </div>
            <div className="h-6 w-32 bg-zinc-100 rounded-xl" />
            <div className="h-10 w-48 bg-zinc-100 rounded-xl" />

            {/* Size grid skeleton */}
            <div className="border-t pt-6 space-y-4">
              <div className="h-4 w-24 bg-zinc-100 rounded" />
              <div className="grid grid-cols-5 gap-2">
                {[...Array(10)].map((_, i) => (
                  <div key={i} className="h-12 bg-zinc-100 rounded-xl" />
                ))}
              </div>
            </div>

            {/* Button skeletons */}
            <div className="flex gap-3 pt-2">
              <div className="flex-1 h-14 bg-zinc-100 rounded-full" />
              <div className="flex-1 h-14 bg-zinc-100 rounded-full" />
            </div>
          </div>
        </div>

        {/* Similar Products skeleton */}
        <div className="mt-16">
          <div className="h-6 w-48 bg-zinc-100 rounded-xl mb-6" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-square bg-zinc-100 rounded-2xl" />
                <div className="h-4 bg-zinc-100 rounded w-3/4" />
                <div className="h-4 bg-zinc-100 rounded w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
