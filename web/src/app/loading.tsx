export default function Loading() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8" aria-busy="true">
      <div className="editorial-rule mb-6" />
      <p className="font-editorial text-2xl font-semibold">
        Loading 180-day observatory marts across 15 Indonesian cities...
      </p>
      <p className="mt-2 text-sm text-[var(--ink-secondary)]">
        Reading verified Gold JSON artifacts from the published data branch.
      </p>
    </main>
  );
}
