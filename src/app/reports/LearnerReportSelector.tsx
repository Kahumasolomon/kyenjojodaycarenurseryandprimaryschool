"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Learner = {
  id: string;
  firstName: string;
  lastName: string;
  admissionNo: string;
  classLevel: string;
};

const PAGE_SIZE = 25;

export default function LearnerReportSelector({ learners }: { learners: Learner[] }) {
  const [search, setSearch] = useState("");
  const [selectedClass, setSelectedClass] = useState("ALL");
  const [page, setPage] = useState(1);

  const classes = useMemo(
    () => [...new Set(learners.map((learner) => learner.classLevel).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [learners],
  );
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return learners.filter((learner) => {
      const matchesClass = selectedClass === "ALL" || learner.classLevel === selectedClass;
      const fullName = (learner.firstName + " " + learner.lastName).toLocaleLowerCase();
      const matchesSearch = !term || fullName.includes(term) || learner.admissionNo.toLocaleLowerCase().includes(term);
      return matchesClass && matchesSearch;
    });
  }, [learners, search, selectedClass]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function updateSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function updateClass(value: string) {
    setSelectedClass(value);
    setPage(1);
  }

  return (
    <section>
      <div className="mb-4 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-[minmax(0,1fr)_220px_auto] sm:items-end">
        <label className="block text-xs font-semibold text-slate-700">
          Search learner
          <input
            type="search"
            value={search}
            onChange={(event) => updateSearch(event.target.value)}
            placeholder="Name or admission number"
            className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal"
          />
        </label>
        <label className="block text-xs font-semibold text-slate-700">
          Filter by class
          <select
            value={selectedClass}
            onChange={(event) => updateClass(event.target.value)}
            className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal"
          >
            <option value="ALL">All classes</option>
            {classes.map((classLevel) => <option key={classLevel} value={classLevel}>{classLevel}</option>)}
          </select>
        </label>
        <button
          type="button"
          onClick={() => { updateSearch(""); updateClass("ALL"); }}
          className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          Clear filters
        </button>
        <p className="text-xs text-slate-500 sm:col-span-3">
          Showing {filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length} matching learners.
        </p>
      </div>

      <div className="space-y-2 sm:hidden">
        {visible.map((learner) => (
          <article key={learner.id} className="rounded-xl border border-slate-200 bg-white px-3 py-3 shadow-sm">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{learner.firstName} {learner.lastName}</p>
              <p className="mt-0.5 text-xs text-slate-500">{learner.admissionNo} · {learner.classLevel}</p>
            </div>
            <Link href={`/reports/${learner.id}`} className="mt-3 inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-primary px-3 text-sm font-semibold text-white hover:bg-primary-dark">
              View Report Card
            </Link>
          </article>
        ))}
      </div>

      <div className="hidden overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm sm:block">
        <div className="overflow-x-auto overscroll-x-contain">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Adm No</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {visible.map((learner) => (
                <tr key={learner.id}>
                  <td className="px-4 py-3 font-medium text-primary">{learner.admissionNo}</td>
                  <td className="px-4 py-3">{learner.firstName} {learner.lastName}</td>
                  <td className="px-4 py-3">{learner.classLevel}</td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/reports/${learner.id}`} className="rounded bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-dark">
                      View Report
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {visible.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No learners match this search and class filter.
        </p>
      )}

      <div className="mt-4 flex items-center justify-between gap-3">
        <button type="button" disabled={currentPage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}
          className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40">
          Previous
        </button>
        <span className="text-xs text-slate-600">Page {currentPage} of {pageCount}</span>
        <button type="button" disabled={currentPage >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
          className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40">
          Next
        </button>
      </div>
    </section>
  );
}
