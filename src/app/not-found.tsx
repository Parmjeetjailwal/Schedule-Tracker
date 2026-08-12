import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <div className="panel w-full max-w-md p-6">
        <p className="text-[13px] font-medium text-muted">404</p>
        <h1 className="mt-1 text-lg font-semibold text-ink">Page not found</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          That route does not exist in this workspace.
        </p>
        <Link
          href="/today"
          className="mt-4 inline-flex h-9 items-center rounded-[8px] border border-accent bg-accent px-3 text-sm font-medium text-white dark:text-canvas"
        >
          Go to Today
        </Link>
      </div>
    </main>
  );
}
