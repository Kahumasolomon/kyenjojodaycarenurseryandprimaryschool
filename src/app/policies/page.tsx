import PageHeader from "@/components/PageHeader";
import Link from "next/link";

const policyGroups = [
  {
    title: "Child safety and wellbeing",
    description: "Policies that protect learners and guide safe conduct across school activities.",
    items: [
      { title: "Child Protection & Safeguarding", href: "/child-protection", summary: "Prevention, staff conduct, safer recruitment, supervision, reporting and referral." },
      { title: "Anti-Bullying & Peer Respect", href: "/child-protection#7-peer-safety", summary: "A respectful environment and a consistent response to bullying and harassment." },
      { title: "Positive Discipline", href: "/child-protection#7-peer-safety", summary: "Fair, age-appropriate and non-violent approaches to behaviour." },
      { title: "Safe Arrival, Collection & Departure", href: "/child-protection#8-safe-arrival-collection-and-departure", summary: "Authorised collection, independent departure and accurate release records." },
    ],
  },
  {
    title: "Privacy and digital protection",
    description: "Rules for protecting personal information and school systems.",
    items: [
      { title: "Privacy Notice & Data Protection", href: "/privacy", summary: "Personal information, children’s data, access, sharing, retention and incidents." },
      { title: "Digital Safety & Responsible Use", href: "/privacy#7-website-accounts-and-messaging", summary: "Safe use of portals, messaging, accounts and learner information." },
    ],
  },
  {
    title: "School operations and governance",
    description: "Additional policies to be developed and approved as part of the school framework.",
    items: [
      { title: "Staff Code of Conduct", href: "/policies#development-register", summary: "Professional behaviour, boundaries, confidentiality and accountability." },
      { title: "Visitor & Contractor Management", href: "/policies#development-register", summary: "Identification, sign-in, supervision and access restrictions." },
      { title: "Health, First Aid & Emergencies", href: "/policies#development-register", summary: "Incident response, first aid, fire safety and emergency preparedness." },
      { title: "Trips, Transport & Off-site Activities", href: "/policies#development-register", summary: "Risk assessment, supervision, attendance and emergency arrangements." },
      { title: "Complaints & Whistleblowing", href: "/policies#development-register", summary: "Accessible reporting, fair handling and protection from retaliation." },
      { title: "Records Retention & Information Security", href: "/policies#development-register", summary: "Access control, secure storage, backups and appropriate disposal." },
    ],
  },
];

export default function PoliciesPage() {
  return (
    <main id="main">
      <PageHeader title="School Policies & Protection" description="Our framework for learner safety, responsible school operations and protection of personal information." />
      <div className="mx-auto w-full max-w-6xl space-y-8 px-3 py-7 sm:px-4 sm:py-10">
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <p className="font-bold">Policy publication status</p>
          <p className="mt-1">This is the school’s working policy centre. The Child Protection Policy and Privacy Notice are published here as drafts for leadership review. Other policy topics are listed in the development register and are not yet approved policies. Do not treat a draft as evidence that the school has already implemented every procedure described.</p>
        </div>
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-primary">Our approach</h2>
          <p className="mt-2 text-sm leading-7 text-gray-700">The framework is being developed with reference to Ugandan law and recognised international principles, including children’s rights, the child’s best interests, non-discrimination, prevention of harm, accountability, privacy and proportionate security. Each policy will have an owner, approval authority, effective date, review date, reporting route and implementation checklist.</p>
        </section>
        {policyGroups.slice(0, 2).map((group) => (
          <section key={group.title}>
            <div className="mb-4">
              <h2 className="text-xl font-bold text-primary">{group.title}</h2>
              <p className="mt-1 text-sm text-gray-600">{group.description}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {group.items.map((item) => (
                <Link key={item.title} href={item.href} className="group rounded-xl border border-gray-200 bg-white p-4 transition hover:border-blue-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
                  <span className="text-base font-bold text-primary group-hover:text-accent">{item.title}</span>
                  <span className="mt-2 block text-sm leading-6 text-gray-600">{item.summary}</span>
                  <span className="mt-3 inline-block text-sm font-semibold text-accent underline underline-offset-4">Read policy</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
        <section id="development-register">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-primary">{policyGroups[2].title}</h2>
            <p className="mt-1 text-sm text-gray-600">{policyGroups[2].description}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {policyGroups[2].items.map((item) => (
              <article key={item.title} className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4">
                <span className="text-base font-bold text-gray-800">{item.title}</span>
                <span className="mt-2 block text-sm leading-6 text-gray-600">{item.summary}</span>
                <span className="mt-3 inline-flex rounded-full bg-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700">In development</span>
              </article>
            ))}
          </div>
        </section>
        <section className="rounded-xl border border-blue-100 bg-blue-50 p-5">
          <h2 className="text-lg font-bold text-primary">Legal and standards references</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-gray-700">
            <li><a className="font-semibold text-primary underline" href="https://ulii.org/en/akn/ug/act/statute/1996/6/eng%402024-08-16" target="_blank" rel="noreferrer">Uganda Children Act (current consolidated text)</a></li>
            <li><a className="font-semibold text-primary underline" href="https://ict.go.ug/site/documents/Data-Protection-and-Privacy-Act-2019.pdf" target="_blank" rel="noreferrer">Uganda Data Protection and Privacy Act, 2019</a></li>
            <li><a className="font-semibold text-primary underline" href="https://ulii.org/en/akn/ug/act/2008/13/eng%402026-06-05" target="_blank" rel="noreferrer">Education (Pre-Primary, Primary and Post-Primary) Act, 2008</a></li>
          </ul>
          <p className="mt-3 text-xs leading-5 text-gray-600">These links are provided as reference materials. The school should verify the current law, regulations and local reporting arrangements before approving policies.</p>
        </section>
      </div>
    </main>
  );
}
