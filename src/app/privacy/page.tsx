import PageHeader from "@/components/PageHeader";
import Link from "next/link";

const sections = [
  { title: "1. Purpose and scope", body: "This notice explains how the school proposes to collect, use, store, share and protect personal information about learners, parents and guardians, employees, applicants, visitors and website users. It applies to paper records, the school website, portals, messages, photographs, CCTV where used, and other school systems." },
  { title: "2. Information the school may handle", body: "Depending on the relationship with the school, information may include names and contact details; learner admission, attendance, assessment and progression records; parent or guardian details; payment and fee records; staff employment and professional records; emergency contacts; and health, support or safeguarding information where necessary. The school should collect only information that is relevant and necessary for a stated school purpose." },
  { title: "3. Children’s information", body: "Children’s information requires particular care. The school must identify and document a lawful basis before collecting or using it, including obtaining prior parent or guardian consent where the law requires it. Information about a child must not be used for unrelated purposes or disclosed merely because someone asks for it." },
  { title: "4. Sensitive information", body: "Health, medical, safeguarding, disability, family and other sensitive records must receive stricter access controls. They should be available only to people who need the information to perform an authorised duty, and must not be placed in public areas, ordinary group chats or unsecured devices." },
  { title: "5. Why information is used", body: "School information may be used to provide education and learner support; manage admissions, attendance, assessment and progression; communicate with families; administer fees and payments; protect health and safety; meet legal duties; respond to concerns; and maintain secure school operations. A new or incompatible use must be assessed before it begins." },
  { title: "6. Sharing and disclosure", body: "Information may be shared with a parent or guardian who is authorised to receive it, relevant school personnel, service providers acting under appropriate safeguards, or competent authorities where required or permitted by law. The school should verify identity and authority before disclosure and share only what is necessary." },
  { title: "7. Website, accounts and messaging", body: "Portal access must be role-based and limited to the information needed for each role. Users must protect their login credentials and report suspected account compromise. Private learner information must not be posted on public pages or shared through personal accounts without an approved lawful reason and appropriate safeguards." },
  { title: "8. Photographs, video and publicity", body: "The school should explain the intended use of learner photographs or recordings and obtain the required permission before using identifiable images for publicity or other optional purposes. A refusal for optional publicity must not affect a learner’s access to education. Images must never be used in a degrading, unsafe or misleading way." },
  { title: "9. Security safeguards", body: "The school should use appropriate physical, organisational and technical safeguards, including access permissions, secure authentication, staff confidentiality duties, protected storage, backups, secure disposal and audit records for sensitive actions. No system can be described as completely risk-free." },
  { title: "10. Retention and disposal", body: "Records should be kept only for as long as needed for the purpose for which they were collected, applicable legal or education requirements, legitimate school administration, or the resolution of a claim or safeguarding matter. A documented retention schedule should define periods by record category. Secure disposal must preserve records that are subject to a legal hold or safeguarding need." },
  { title: "11. Individual rights and requests", body: "A person may have rights under applicable law to request access to, correction of, or other action concerning their personal information. Requests should be verified, logged and handled within the time required by law. Requests relating to a child must be considered with the child’s rights, best interests and the requester’s legal authority in mind." },
  { title: "12. Concerns and data incidents", body: "Anyone who suspects loss, unauthorised access, disclosure, alteration or misuse of personal information should report it promptly to the school office or designated data-protection contact. The school should record and assess the incident, contain the risk, preserve relevant evidence, and make any notifications required by law." },
  { title: "13. Responsibilities", body: "The school leadership is responsible for approving this notice, assigning data-protection responsibilities, providing staff guidance and checking compliance. Staff and service providers must use information only for authorised duties, keep it confidential and report concerns. Parents and users should keep their contact details current and use school channels responsibly." },
  { title: "14. Review and contact", body: "This is a working draft for school review. Before adoption, the school must insert and verify its official privacy contact, complaint route, retention schedule, service-provider arrangements and any required registration or regulatory details. The school should review this notice at least annually and whenever relevant law or school systems change." },
];

export default function PrivacyPage() {
  return (
    <main id="main">
      <PageHeader title="Privacy Notice" description="How the school is expected to handle and protect personal information." />
      <div className="mx-auto w-full max-w-4xl min-w-0 space-y-6 px-3 py-7 sm:px-4 sm:py-10">
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <p className="font-bold">Working policy draft — not yet formally approved</p>
          <p className="mt-1">This draft is prepared for school leadership review. It is not a statement that every control described below is already operational. The school must verify its actual practices and obtain appropriate Ugandan legal and data-protection review before formal adoption.</p>
        </div>
        <p className="text-sm leading-7 text-gray-700">Kyenjojo Daycare Nursery and Primary School respects the privacy and dignity of learners, families, staff and visitors. This notice is designed around data minimisation, purpose limitation, confidentiality, security, transparency and the special care required when handling children’s information.</p>
        <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-950">
          <p className="font-semibold">Legal reference</p>
          <p className="mt-1">Uganda Data Protection and Privacy Act, 2019, together with applicable regulations and guidance. This page is a school policy draft and does not replace the Act or professional legal advice.</p>
        </div>
        {sections.map((section) => (
          <section key={section.title} className="border-b border-gray-200 pb-5">
            <h2 className="text-lg font-bold text-primary">{section.title}</h2>
            <p className="mt-2 text-sm leading-7 text-gray-700">{section.body}</p>
          </section>
        ))}
        <div className="flex flex-wrap gap-4 border-t border-gray-200 pt-5 text-sm font-semibold">
          <Link href="/policies" className="text-primary underline underline-offset-4">View all school policies</Link>
          <Link href="/child-protection" className="text-primary underline underline-offset-4">Read child protection policy</Link>
        </div>
      </div>
    </main>
  );
}
