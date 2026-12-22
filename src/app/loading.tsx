/** Shown the moment a tab is tapped, while its data loads. */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="mx-auto w-full max-w-6xl animate-pulse px-4 pt-5 sm:px-6 sm:pt-8">
      <div className="mb-6 h-9 w-36 rounded-xl bg-raised" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="aspect-square rounded-2xl bg-raised" />
        ))}
      </div>
    </div>
  );
}
