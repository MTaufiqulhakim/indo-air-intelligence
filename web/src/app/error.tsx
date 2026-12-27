"use client";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorBoundary({ error, reset }: ErrorProps) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="editorial-rule mb-6" />
      <h1 className="font-editorial text-3xl font-semibold">
        Unable to load observatory datasets
      </h1>
      <p className="mt-3 text-base text-[var(--ink-secondary)]">
        The dashboard could not read the published Gold JSON marts or the bundled fallback
        snapshot. Cause: {error.message || "Unexpected data loading failure."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="btn-accent mt-6 min-h-[44px] rounded-sm px-5 py-2.5 text-sm font-medium"
      >
        Retry loading observatory data
      </button>
    </main>
  );
}
