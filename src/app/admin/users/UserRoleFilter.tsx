"use client";

export default function UserRoleFilter({ query, role }: { query: string; role: string }) {
  return (
    <form method="GET">
      <input type="hidden" name="q" value={query} />
      <label className="sr-only" htmlFor="user-role">Filter by role</label>
      <select
        id="user-role"
        name="role"
        defaultValue={role}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
      >
        <option value="ALL">All roles</option>
        <option value="ADMIN">Administrator</option>
        <option value="TEACHER">Teacher</option>
        <option value="PARENT">Parent</option>
        <option value="LEARNER">Learner</option>
        <option value="BURSAR">Bursar</option>
        <option value="GATEKEEPER">Gatekeeper</option>
        <option value="OTHER_STAFF">Other Staff</option>
        <option value="SUB_ADMIN">Sub-Admin</option>
      </select>
    </form>
  );
}
