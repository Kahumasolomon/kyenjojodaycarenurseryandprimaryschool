import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-2xl items-center justify-center px-4 py-12 sm:px-6">
      <section
        aria-labelledby="not-found-title"
        className="w-full rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-10"
      >
        <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">
          Error 404
        </p>
        <h1
          id="not-found-title"
          className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
        >
          We couldn’t find that page
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-600 sm:text-base">
          The address may be incorrect, or the page may have moved. Check the
          web address or return to the school homepage.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
        >
          Go to homepage
        </Link>
      </section>
    </main>
  );
}
