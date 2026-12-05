import Link from "next/link";
import { requireAdmin } from "@/lib/session";

export default async function AdminHome() {
  const admin = await requireAdmin();

  const sections = [
    { href: "/admin/learners", title: "Learner Records", desc: "Admit and manage learners, classes and streams." },
    { href: "/admin/parents", title: "Parent Accounts", desc: "Create parent logins and link them to learners." },
    { href: "/admin/teachers", title: "Teacher Accounts", desc: "Create teacher logins and assign them to classes." },
    { href: "/admin/finance", title: "Fees & Finance", desc: "Create invoices and record payments." },
    { href: "/admin/exams", title: "Exams & Subjects", desc: "Set up exams and subjects for grading." },
    { href: "/admin/timetable", title: "Timetable", desc: "Manage class schedules and subjects." },
    { href: "/reports", title: "Report Cards", desc: "Generate and print learner reports." },
    { href: "/admin/settings", title: "School settings", desc: "Name, motto, contacts, social links." },
    { href: "/admin/news", title: "News & events", desc: "Publish news shown on the homepage." },
    { href: "/admin/staff", title: "Staff & Prefects", desc: "Manage Management, Teachers, and Prefects." },
    { href: "/admin/gallery", title: "Gallery", desc: "Upload and manage school photos." },
  ];

  return (
    <div>
      <h1 className="font-serif text-2xl font-bold text-primary">Welcome, {admin.name}</h1>
      <p className="mt-1 text-sm text-gray-600">This is the management dashboard.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sections.map((s) => (
          <Link key={s.href} href={s.href} className="rounded-lg border border-primary/20 bg-white p-4 transition hover:border-primary">
            <h2 className="text-sm font-semibold text-primary">{s.title}</h2>
            <p className="mt-1 text-xs text-gray-600">{s.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}