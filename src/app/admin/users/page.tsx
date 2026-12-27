import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import UserAccountActions from "@/components/admin/UserAccountActions";
import LiveSearchInput from "@/components/shared/LiveSearchInput";
import SubAdminPermissionsEditor from "./SubAdminPermissionsEditor";

export const dynamic = "force-dynamic";

function roleLabel(role: string) {
  return role === "BURSAR" ? "Bursar" : role === "GATEKEEPER" ? "Gatekeeper" : role === "ADMIN" ? "Administrator" : role === "TEACHER" ? "Teacher" : role === "PARENT" ? "Parent" : role === "LEARNER" ? "Learner" : role === "OTHER_STAFF" ? "Other Staff" : role === "SUB_ADMIN" ? "Sub-Admin" : role;
}

function roleStyle(role: string) {
  if (role === "ADMIN") return "bg-indigo-100 text-indigo-800";
  if (role === "TEACHER") return "bg-sky-100 text-sky-800";
  if (role === "PARENT") return "bg-emerald-100 text-emerald-800";
  if (role === "BURSAR") return "bg-amber-100 text-amber-800";
  if (role === "GATEKEEPER") return "bg-violet-100 text-violet-800";
  if (role === "SUB_ADMIN") return "bg-indigo-100 text-indigo-800";
  return "bg-slate-100 text-slate-700";
}

export default async function UsersAdminPage({ searchParams }: { searchParams: { q?: string; role?: string; page?: string } }) {
  const admin = await requireAdmin();
  const query = (searchParams.q || "").trim();
  const requestedRole = searchParams.role || "ALL";
  const roleOptions = ["ADMIN", "TEACHER", "PARENT", "LEARNER", "BURSAR", "GATEKEEPER", "OTHER_STAFF", "SUB_ADMIN"];
  const role = requestedRole === "ALL" || roleOptions.includes(requestedRole) ? requestedRole : "ALL";
  const page = Math.max(1, Number.parseInt(searchParams.page || "1", 10) || 1);
  const pageSize = 30;
  const where: any = {};
  if (query) where.OR = [{ name: { contains: query, mode: "insensitive" } }, { email: { contains: query, mode: "insensitive" } }];
  if (role !== "ALL") where.role = role;
  const [users, totalUsers, activeCount, disabledCount, staffCount] = await Promise.all([
    prisma.user.findMany({
    include: {
      teacherProfile: {
        include: {
          classTeacherAssignment: true,
          subjectAssignments: { include: { subject: { select: { name: true } } } },
        },
      },
      guardianProfile: {
        include: {
          learners: { include: { learner: { select: { id: true, firstName: true, lastName: true, admissionNo: true, classLevel: true } } } },
        },
      },
      learnerProfile: { select: { admissionNo: true, firstName: true, lastName: true, classLevel: true, status: true } },
      subAdminPermissions: { select: { permission: true } },
    },
    where,
    orderBy: [{ role: "asc" }, { name: "asc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
  }),
    prisma.user.count({ where }),
    prisma.user.count({ where: { status: "ACTIVE" } }),
    prisma.user.count({ where: { status: { not: "ACTIVE" } } }),
    prisma.user.count({ where: { role: { in: ["ADMIN", "TEACHER", "BURSAR", "GATEKEEPER", "OTHER_STAFF", "SUB_ADMIN"] } } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(totalUsers / pageSize));

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 px-3 py-5 sm:px-5 sm:py-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">System administration</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Users & security</h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">Manage school sign-in accounts while keeping their teacher, parent and learner records connected.</p>
        </div>
        <Link href="/admin/users/new" className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-slate-900 px-5 text-sm font-bold text-white shadow-sm hover:bg-slate-800 sm:w-auto">+ Create staff account</Link>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-medium text-slate-500">Matching accounts</p><p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{totalUsers}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-medium text-slate-500">Active accounts</p><p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">{activeCount}</p></div>
        <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:col-span-1"><p className="text-xs font-medium text-slate-500">Staff accounts · Disabled</p><p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{staffCount} <span className="text-sm font-medium text-slate-400">· {disabledCount}</span></p></div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="font-bold text-slate-900">School accounts</h2><p className="text-xs text-slate-500">Edit, reset access or deactivate an account. Roles are managed in their relevant staff or family records.</p></div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{totalUsers} matching accounts</span>
      </div>

      <div className="grid gap-2 rounded-2xl border border-slate-200 bg-white p-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <LiveSearchInput placeholder="Search by name or email" ariaLabel="Search accounts" className="min-h-11 min-w-0 rounded-xl border border-slate-300 px-3 text-sm" />
        <form method="GET">
          <input type="hidden" name="q" value={query} />
          <label className="sr-only" htmlFor="user-role">Filter by role</label>
          <select id="user-role" name="role" defaultValue={role} onChange={(event) => event.currentTarget.form?.requestSubmit()} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm">
            <option value="ALL">All roles</option><option value="ADMIN">Administrator</option><option value="TEACHER">Teacher</option><option value="PARENT">Parent</option><option value="LEARNER">Learner</option><option value="BURSAR">Bursar</option><option value="GATEKEEPER">Gatekeeper</option><option value="OTHER_STAFF">Other Staff</option><option value="SUB_ADMIN">Sub-Admin</option>
          </select>
        </form>
      </div>

      <section className="grid gap-3">
        {users.map((u) => {
          const teacher = u.teacherProfile;
          const guardian = u.guardianProfile;
          const learner = u.learnerProfile;
          let linkage = "System account";
          if (teacher) {
            const classText = teacher.classTeacherAssignment
              ? `Class teacher · ${teacher.classTeacherAssignment.classLevel}${teacher.classTeacherAssignment.stream ? " · " + teacher.classTeacherAssignment.stream : ""}`
              : "No class-teacher class";
            const subjects = teacher.subjectAssignments.map((a) => `${a.classLevel}: ${a.subject.name}`);
            linkage = [classText, ...subjects].join(" · ");
          } else if (guardian) {
            linkage = guardian.learners.length
              ? "Linked learners: " + guardian.learners.map((item) => `${item.learner.firstName} ${item.learner.lastName} (${item.learner.classLevel})`).join(", ")
              : "Parent account · no learners linked";
          } else if (learner) {
            linkage = `Learner record · ${learner.admissionNo} · ${learner.classLevel}`;
          }

          return (
            <article key={u.id} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${roleStyle(u.role)}`}>{roleLabel(u.role)}</span>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${u.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{u.status === "ACTIVE" ? "Active" : "Disabled"}</span>
                  </div>
                  <h3 className="mt-2 break-words text-base font-bold text-slate-900">{u.name}</h3>
                  <p className="break-all text-sm text-slate-600">{u.email}</p>
                  <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">{linkage}</p>
                  {u.role === "SUB_ADMIN" && <SubAdminPermissionsEditor userId={u.id} granted={u.subAdminPermissions.map((item) => item.permission)} />}
                  {u.id === admin.id && <p className="mt-2 text-xs font-semibold text-indigo-700">Your current administrator account</p>}
                </div>
                <div className="sm:max-w-[360px] sm:shrink-0">
                  <UserAccountActions userId={u.id} name={u.name} email={u.email} status={u.status} isCurrentUser={u.id === admin.id} />
                </div>
              </div>
            </article>
          );
        })}
        {users.length === 0 && <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No user accounts match this search.</div>}
      </section>
      <nav aria-label="User account pages" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm">
        <p className="text-slate-600">Page {Math.min(page, totalPages)} of {totalPages} · Showing {users.length} of {totalUsers}</p>
        <div className="flex gap-2">
          <a aria-disabled={page <= 1} className={`rounded-lg border px-4 py-2 font-semibold ${page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-slate-50"}`} href={`?q=${encodeURIComponent(query)}&role=${encodeURIComponent(role)}&page=${Math.max(1, page - 1)}`}>Previous</a>
          <a aria-disabled={page >= totalPages} className={`rounded-lg border px-4 py-2 font-semibold ${page >= totalPages ? "pointer-events-none opacity-40" : "hover:bg-slate-50"}`} href={`?q=${encodeURIComponent(query)}&role=${encodeURIComponent(role)}&page=${Math.min(totalPages, page + 1)}`}>Next</a>
        </div>
      </nav>

      <aside className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
        <p className="font-bold">Important account safety</p>
        <p className="mt-1">Deactivating blocks sign-in and signs out existing sessions, but preserves school history and links. You can reactivate the account later. Editing a name or email updates the shared account used across the relevant portals. Every sensitive change requires your administrator password and is recorded in the audit log.</p>
      </aside>
    </main>
  );
}
