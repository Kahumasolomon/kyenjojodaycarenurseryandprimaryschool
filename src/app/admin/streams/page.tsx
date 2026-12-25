import { requireAdmin } from "@/lib/session";
import { getSchoolStreams } from "@/lib/streams";
import { createStreamAction, deleteStreamAction, renameStreamAction } from "./actions";

const classes = ["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];

export const dynamic = "force-dynamic";

export default async function AdminStreamsPage({ searchParams }: { searchParams?: { error?: string; success?: string } }) {
  await requireAdmin();
  const streams = await getSchoolStreams();
  return (
    <main className="mx-auto w-full max-w-5xl space-y-5">
      <header>
        <h1 className="font-serif text-2xl font-bold text-primary">Class streams</h1>
        <p className="mt-1 text-sm text-gray-600">Create the official stream names used across admission, learner placement, teacher responsibilities, attendance and reports.</p>
      </header>
      {searchParams?.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{searchParams.error}</p>}
      {searchParams?.success && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{searchParams.success}</p>}
      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="font-semibold text-gray-900">Create a stream</h2>
        <form action={createStreamAction} className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="text-sm font-medium text-gray-700">Class
            <select name="classLevel" required defaultValue="" className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm">
              <option value="" disabled>Select class</option>
              {classes.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-gray-700">Stream name
            <input name="name" required maxLength={40} placeholder="e.g. White or East" className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm" />
          </label>
          <button className="min-h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-dark">Create stream</button>
        </form>
      </section>
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-4 py-3"><h2 className="font-semibold text-gray-900">Existing streams</h2></div>
        {streams.length ? <div className="divide-y divide-gray-100">
          {streams.map((stream) => <details key={stream.id} className="group px-4 py-3">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0"><span className="block text-xs font-semibold uppercase tracking-wide text-gray-500">{stream.classLevel}</span><span className="mt-0.5 block break-words text-sm font-semibold text-gray-900">{stream.name}</span></span>
              <span className="shrink-0 text-xs font-semibold text-primary group-open:hidden">Manage</span>
              <span className="hidden shrink-0 text-xs font-semibold text-gray-500 group-open:inline">Close</span>
            </summary>
            <div className="mt-3 grid gap-3 border-t border-gray-100 pt-3 sm:grid-cols-[120px_1fr_auto] sm:items-center">
              <p className="hidden text-sm font-semibold text-gray-700 sm:block">{stream.classLevel}</p>
              <form action={renameStreamAction} className="flex min-w-0 gap-2">
                <input type="hidden" name="id" value={stream.id} />
                <input name="name" required maxLength={40} defaultValue={stream.name} aria-label={stream.classLevel + " stream name"} className="min-h-10 min-w-0 flex-1 rounded-lg border border-gray-300 px-3 text-sm" />
                <button className="min-h-10 rounded-lg border border-gray-300 px-3 text-xs font-semibold text-gray-700 hover:bg-gray-50">Save</button>
              </form>
              <form action={deleteStreamAction}>
                <input type="hidden" name="id" value={stream.id} />
                <button className="min-h-10 w-full rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50 sm:w-auto">Delete</button>
              </form>
            </div>
          </details>)}
        </div> : <p className="p-6 text-center text-sm text-gray-500">No streams created yet. Add a stream above to make it available in learner and teacher allocation forms.</p>}
      </section>
    </main>
  );
}
