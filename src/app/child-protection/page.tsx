import PageHeader from "@/components/PageHeader";
import Link from "next/link";

const sections = [
  { title: "1. Commitment and guiding principles", body: "The school is committed to protecting every learner from abuse, neglect, exploitation, violence, degrading treatment and avoidable harm. The child’s safety, dignity, participation, equality and best interests must guide decisions. Safeguarding is everyone’s responsibility and applies during school activities, trips, transport, online learning and school-related communication." },
  { title: "2. Who and what this policy covers", body: "This policy applies to proprietors and governors, the Head Teacher, administrators, teachers, Other Staff, volunteers, contractors, visitors, parents and any person acting on behalf of the school. It covers all learners, including children with disabilities and children who may need additional support." },
  { title: "3. Expected adult conduct", body: "Adults must maintain professional boundaries, treat learners respectfully, use age-appropriate language, avoid humiliating or discriminatory conduct, and follow school supervision rules. Adults must not form secret relationships with learners, request or exchange inappropriate images, use private messaging to bypass school oversight, or meet a learner alone in an unauthorised or hidden setting. Necessary one-to-one support must be visible, accountable and consistent with school procedures." },
  { title: "4. Prohibited conduct", body: "The school prohibits physical punishment, cruel or degrading treatment, sexual abuse or exploitation, grooming, neglect, intimidation, bullying, discriminatory harassment, child labour, exploitation, trafficking, and any retaliation against a learner or person who raises a concern. No cultural, religious, disciplinary or other justification makes abuse acceptable." },
  { title: "5. Safer recruitment and suitability", body: "Before appointment or engagement, the school should verify identity, qualifications, employment history and references, assess suitability to work with children, and obtain lawful background or safeguarding checks where available and appropriate. Safeguarding expectations must be included in induction, contracts and volunteer or contractor arrangements. Concerns arising during employment must be assessed and acted upon fairly and promptly." },
  { title: "6. Supervision and safer environments", body: "The school should maintain appropriate supervision in classrooms, play areas, toilets, changing spaces, arrival and departure areas, transport and off-site activities. Risk assessments should consider age, disability, activity, location and staffing. Visitors and contractors must sign in, state their purpose, wear identification where used and remain supervised unless formally authorised." },
  { title: "7. Positive discipline and peer safety", body: "Discipline must be fair, proportionate, age-appropriate and non-violent. Staff should teach expected behaviour, use calm correction and restorative approaches, and record significant incidents. Bullying, including online bullying and discriminatory behaviour, must be taken seriously, addressed promptly and followed up to prevent recurrence." },
  { title: "8. Safe arrival, collection and departure", body: "The school must follow its approved gate and learner-release procedures, verify authorised collectors where a learner is being collected by another person, and record departures accurately. A learner approved to travel home independently may be released under the school’s documented permission and risk-check process without inventing a collector. Any uncertainty about collection authority or a learner’s safety must be escalated to the designated school leader before release." },
  { title: "9. Trips, transport and activities", body: "Off-site activities require prior approval, documented risk assessment, appropriate supervision, emergency contacts, attendance checks and clear collection arrangements. Transport providers and accompanying adults must be suitable and briefed on safeguarding expectations. Staff must account for learners throughout the activity and report incidents immediately." },
  { title: "10. Digital safeguarding and images", body: "School accounts and devices must be used responsibly. Adults must not privately solicit personal details or images from learners, share learner information in unauthorised groups, or publish identifiable images without the required permission. Online concerns, cyberbullying, inappropriate contact and suspected exploitation must be reported through the safeguarding route." },
  { title: "11. Recognising and responding to a concern", body: "A concern may arise from a learner’s disclosure, an observation, a report from another person, an injury or behaviour that causes reasonable concern. Listen calmly, take the learner seriously, avoid leading questions or promises of secrecy, do not investigate the allegation yourself, and make a factual record of the learner’s words and relevant observations as soon as possible. Share the information only with people who need it to protect the child." },
  { title: "12. Reporting and escalation", body: "Report a safeguarding concern immediately to the school’s designated safeguarding lead (DSL) or, if no DSL has yet been formally appointed, directly to the Head Teacher or school leadership. If the concern involves that person, report to the proprietor or governing authority and an appropriate external child-protection authority. Where a child faces immediate danger or needs urgent medical help, contact the appropriate emergency service without delay. Teachers and other persons with statutory reporting duties must comply with the Children Act and report to the relevant authorities; an internal school report does not replace a legal reporting duty." },
  { title: "13. Confidentiality, records and protection from retaliation", body: "Safeguarding records must be factual, dated, stored securely and access-restricted. Information is shared on a need-to-know basis and where necessary to protect a child or meet legal duties. The school must not promise absolute confidentiality. No learner, parent, staff member or reporter may be punished or intimidated for raising a concern in good faith." },
  { title: "14. Allegations involving staff or volunteers", body: "The school leadership must take immediate steps to protect learners, preserve relevant records and refer allegations to the appropriate external authorities where required. Any interim workplace measure must be risk-based, fair and must not interfere with a proper external investigation. The school must not conduct an informal process that exposes a child to pressure or repeated questioning." },
  { title: "15. Support, review and accountability", body: "The school should consider the learner’s immediate safety, health, emotional support, education continuity and accessibility needs. The designated lead should track actions and referrals without delaying external reporting. The school should train staff at induction and regularly thereafter, review incidents and near misses, assess safeguarding risks annually, and update procedures when laws or circumstances change." },
];

export default function ChildProtectionPage() {
  return (
    <main id="main">
      <PageHeader title="Child Protection & Safeguarding Policy" description="The school’s proposed standards for keeping every learner safe." />
      <div className="mx-auto w-full max-w-4xl min-w-0 space-y-6 px-3 py-7 sm:px-4 sm:py-10">
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <p className="font-bold">Working policy draft — not yet formally approved</p>
          <p className="mt-1">The school must formally appoint a Designated Safeguarding Lead (DSL), publish verified reporting contacts, train all relevant personnel and approve the accompanying procedures before this policy is treated as fully operational.</p>
        </div>
        <p className="text-sm leading-7 text-gray-700">Every learner has the right to learn in a safe environment. This policy establishes a zero-tolerance approach to abuse and exploitation, and requires prevention, safe reporting, appropriate referral, careful record keeping and accountability.</p>
        <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-950">
          <p className="font-semibold">Legal and standards foundation</p>
          <p className="mt-1">Uganda Children Act (as amended), including child-protection and reporting provisions; the UN Convention on the Rights of the Child; and recognised child-safeguarding good practice. The school should have the final text checked against current Ugandan law and local referral arrangements before approval.</p>
        </div>
        {sections.map((section) => (
          <section key={section.title} className="border-b border-gray-200 pb-5">
            <h2 className="text-lg font-bold text-primary">{section.title}</h2>
            <p className="mt-2 text-sm leading-7 text-gray-700">{section.body}</p>
          </section>
        ))}
        <div className="flex flex-wrap gap-4 border-t border-gray-200 pt-5 text-sm font-semibold">
          <Link href="/policies" className="text-primary underline underline-offset-4">View all school policies</Link>
          <Link href="/privacy" className="text-primary underline underline-offset-4">Read privacy notice</Link>
        </div>
      </div>
    </main>
  );
}
