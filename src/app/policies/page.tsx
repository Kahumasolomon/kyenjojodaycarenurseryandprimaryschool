import PageHeader from "@/components/PageHeader";
import Link from "next/link";

type DraftPolicy = { id: string; title: string; purpose: string; owner: string; sections: { heading: string; text: string }[] };

const draftPolicies: DraftPolicy[] = [
  {
    id: "staff-code-of-conduct",
    title: "Staff Code of Conduct",
    purpose: "Sets minimum professional standards for every adult working for, volunteering with or representing the school.",
    owner: "Proposed owner: Head Teacher / school leadership [confirm]",
    sections: [
      { heading: "Expected conduct", text: "All staff must act honestly, respectfully, fairly and in the best interests of learners. Staff must follow lawful school instructions, perform assigned duties diligently, maintain professional boundaries, use respectful language, protect school property and cooperate with safeguarding and safety procedures." },
      { heading: "Learner relationships and boundaries", text: "Adults must not bully, threaten, humiliate, exploit, groom, discriminate against or form secret or inappropriate relationships with learners. Physical punishment and cruel or degrading treatment are prohibited. One-to-one support must be necessary, visible, accountable and consistent with safeguarding procedures. Staff must not request or exchange inappropriate images or use private communication to evade school oversight." },
      { heading: "Confidentiality and conflicts", text: "Staff may access learner, parent, finance, personnel and school information only for authorised duties. They must not disclose records, passwords, photographs or confidential discussions to unauthorised people. Actual or potential conflicts of interest, gifts that may influence decisions, suspected fraud and misuse of school resources must be declared to the appropriate supervisor." },
      { heading: "Attendance, communication and technology", text: "Staff must follow approved attendance, leave, lesson, assessment, communication and information-security procedures. School systems and devices must be used responsibly. Staff must not falsify registers, marks, payments, approvals or other records. Passwords must not be shared." },
      { heading: "Reporting and fair action", text: "Staff must promptly report safeguarding concerns, serious misconduct, safety hazards, suspected fraud, data incidents and retaliation through the appropriate school route. Reports must be handled fairly, confidentially and without retaliation. Any investigation or employment action must follow applicable law, contracts and fair procedure; this draft does not create automatic disciplinary penalties." },
      { heading: "Acknowledgement and training", text: "The school should provide induction, refresher guidance and an acknowledgement form. Before approval, leadership must confirm the code's application to employees, volunteers, contractors and other categories, and align disciplinary processes with employment law." }
    ]
  },
  {
    id: "anti-bullying",
    title: "Anti-Bullying, Harassment and Peer Respect",
    purpose: "Prevents bullying and responds consistently to conduct that harms a learner's safety, dignity or ability to learn.",
    owner: "Proposed owner: Head Teacher with designated learner-welfare lead [confirm]",
    sections: [
      { heading: "What is covered", text: "Bullying may be repeated or serious harmful behaviour involving a real or perceived imbalance of power. It may be physical, verbal, social, discriminatory, sexualised, written or online. A single serious incident, threat, harassment or discriminatory act must still be addressed even if it does not meet a narrow definition of repeated bullying." },
      { heading: "Prevention", text: "The school should teach respectful behaviour, inclusion, safe reporting and responsible digital conduct. Staff should supervise known risk areas and activities, watch for patterns and changes in learner wellbeing, and make reasonable adjustments for learners who need additional support." },
      { heading: "Reporting and response", text: "A learner, parent or staff member may report to a teacher, the Head Teacher or the designated safeguarding lead. Staff receiving a report must listen, make a factual record, assess immediate safety and refer safeguarding concerns under the Child Protection Policy. The school should speak to involved learners separately and sensitively, avoid public confrontation, assess power imbalance and take proportionate steps to stop the behaviour." },
      { heading: "Support and follow-up", text: "The school should support the affected learner, address the behaviour of the learner who caused harm, inform parents or guardians where appropriate and safe, monitor for retaliation or recurrence, and document actions. Mediation or restorative approaches must not be forced where there is intimidation, abuse, exploitation or an unsafe power imbalance." },
      { heading: "Records and review", text: "Records should be factual, access-restricted and retained under the approved records schedule. The school should review patterns without labelling children permanently and should use findings to improve supervision and prevention." }
    ]
  },
  {
    id: "positive-discipline",
    title: "Positive Discipline and Learner Behaviour",
    purpose: "Provides a safe, fair and developmentally appropriate approach to behaviour and classroom management.",
    owner: "Proposed owner: Head Teacher and teaching staff [confirm]",
    sections: [
      { heading: "Core principles", text: "Discipline must protect dignity, promote learning, be non-violent, proportionate, consistent and appropriate to the learner's age, development, disability and circumstances. Physical punishment, threats, degrading language, public shaming, discriminatory treatment and withholding basic needs are prohibited." },
      { heading: "Preventive practice", text: "Staff should teach clear routines and expectations, reinforce positive behaviour, use calm reminders, provide reasonable choices, identify unmet learning or support needs and work with families where useful. Rules and consequences should be explained in language learners can understand." },
      { heading: "Responding to incidents", text: "Staff should de-escalate, protect learners from immediate harm, hear the learner's account, establish relevant facts and use the least intrusive effective response. Serious or repeated incidents should be recorded and referred to school leadership. Suspected abuse, bullying, discrimination or a safety threat must also be handled under the relevant policy." },
      { heading: "Fairness and support", text: "Consequences must not be arbitrary or collective. The school should consider disability, age, trauma, communication needs and other relevant circumstances, and provide reasonable support. Parents or guardians should be involved for significant or repeated concerns where appropriate." },
      { heading: "Prohibited responses", text: "No staff member may use corporal punishment, painful or humiliating tasks, food or water deprivation, threats, discriminatory insults, intimidation, or punishment that interferes with a learner's safety or access to education." }
    ]
  },
  {
    id: "visitor-contractor-management",
    title: "Visitor and Contractor Management",
    purpose: "Controls access to school premises and reduces risks to learners, staff and property.",
    owner: "Proposed owner: School administrator / designated gate supervisor [confirm]",
    sections: [
      { heading: "Entry and identification", text: "Visitors and contractors should enter through the approved access point, state their identity and purpose, record arrival and departure, and receive a visitor identification method where used. The school should verify appointments and contact the host before granting access." },
      { heading: "Supervision and restricted areas", text: "Visitors must remain with an authorised staff host unless a specific written authorisation permits otherwise. Visitors must not access learner records, classrooms, toilets, changing areas, staff-only spaces or learner photographs without a legitimate authorised purpose and appropriate safeguards." },
      { heading: "Contractors and service providers", text: "Work affecting learner areas should be scheduled and risk-assessed. Contractors must receive safety and safeguarding instructions, use agreed work areas and avoid unsupervised contact with learners. Suitability checks should be completed where legally appropriate to the role and level of access." },
      { heading: "Concerns and incidents", text: "Staff should challenge or report unidentified or unauthorised persons through the approved safe procedure, without placing themselves or learners at unnecessary risk. Any incident involving a learner must be referred under the Child Protection Policy and recorded." },
      { heading: "Registers and privacy", text: "Visitor logs should collect only necessary information, be stored securely and be retained according to the approved schedule. Public display of visitor details is not permitted." }
    ]
  },
  {
    id: "health-safety-emergencies",
    title: "Health, First Aid and Emergency Preparedness",
    purpose: "Establishes a framework for preventing accidents and responding to illness, injury, fire, severe weather and other emergencies.",
    owner: "Proposed owner: Head Teacher with appointed safety/first-aid personnel [confirm]",
    sections: [
      { heading: "Prevention and inspection", text: "The school should conduct and document periodic checks of classrooms, playgrounds, sanitation, drinking water, kitchens, electrical installations, boundaries, gates, furniture and learning equipment. Hazards should be isolated where safe, reported promptly and corrected by competent persons." },
      { heading: "Illness and first aid", text: "The school should identify trained first-aid personnel, maintain accessible first-aid supplies, keep emergency contact information current and follow an approved process for illness, injury, medication and referral. Staff must not provide treatment beyond their competence. Parents or guardians should be contacted as appropriate, without delaying urgent medical assistance." },
      { heading: "Emergency response", text: "A site-specific emergency plan should identify alarms or warning methods, safe evacuation routes, assembly areas, attendance/headcount checks, assistance for learners with disabilities, emergency contacts and responsibilities. Drills should be age-appropriate and recorded. Staff must follow directions from competent emergency responders." },
      { heading: "Food, water and sanitation", text: "The school should maintain safe food handling, clean preparation and eating areas, safe drinking water, handwashing facilities, adequate toilets and a process for reporting suspected contamination or outbreaks. Food allergies and relevant health needs should be handled confidentially and with appropriate care." },
      { heading: "Incident recording and review", text: "Accidents, illness events, hazards, near misses and emergency drills should be recorded factually, reviewed for prevention lessons and referred to authorities where required. Medical and health information must be access-restricted." }
    ]
  },
  {
    id: "trips-transport",
    title: "School Trips, Transport and Off-site Activities",
    purpose: "Ensures activities away from the normal school site are planned, supervised and conducted with learner safety as the priority.",
    owner: "Proposed owner: Head Teacher / trip leader [confirm]",
    sections: [
      { heading: "Approval and planning", text: "Every trip or off-site activity should have prior written approval, a stated educational purpose, itinerary, participant list, staff responsibilities, emergency contacts, transport plan and documented risk assessment. The assessment should consider age, number of learners, disability, location, weather, activity and foreseeable hazards." },
      { heading: "Parent information and permission", text: "Parents or guardians should receive clear information about destination, timing, transport, costs where applicable, supervision, required items and emergency arrangements. Required permission must be obtained before participation. A learner must not be pressured to participate where permission is absent." },
      { heading: "Supervision and accounting", text: "The trip leader should maintain attendance checks at departure, arrival, transitions and return. Learners should know the adults responsible and how to seek help. Supervision arrangements must avoid isolated or unauthorised one-to-one situations and must accommodate learners requiring additional support." },
      { heading: "Transport safety", text: "Vehicles and drivers should be suitable and lawfully authorised. The school should confirm passenger capacity, seat belts and other applicable safety requirements, safe boarding and drop-off arrangements, and contingency plans. Learners must not be left unattended in vehicles." },
      { heading: "Incidents and return", text: "The trip leader must respond to emergencies, contact emergency services where needed, notify school leadership and parents or guardians as appropriate, and complete an incident report. Learners must be handed over according to the approved collection arrangements." }
    ]
  },
  {
    id: "complaints-whistleblowing",
    title: "Complaints, Concerns and Whistleblowing",
    purpose: "Provides accessible routes for learners, parents, staff and other stakeholders to raise concerns safely and receive fair follow-up.",
    owner: "Proposed owner: Head Teacher; escalation to proprietor/governing authority [confirm]",
    sections: [
      { heading: "Who may raise a concern", text: "Learners, parents or guardians, employees, volunteers, contractors and community members may raise a complaint or report suspected misconduct, unsafe practice, discrimination, financial irregularity, data misuse or safeguarding concern. Children should be offered an age-appropriate and accessible way to speak up." },
      { heading: "How to report", text: "Concerns may be raised in person or in writing through the school office, Head Teacher or designated contact. If the concern involves the person normally receiving reports, it should be sent to the proprietor or governing authority or the appropriate external authority. Safeguarding reports must follow the Child Protection Policy and must not wait for an ordinary complaint process." },
      { heading: "Acknowledgement and handling", text: "The school should log the date, issue, preferred contact method and immediate risk; acknowledge receipt where possible; assign an impartial handler; and explain the next steps and expected updates. The person handling the complaint should gather relevant information fairly and avoid conflicts of interest." },
      { heading: "Confidentiality and protection", text: "Information should be shared only with those who need it to assess or resolve the concern. Retaliation, intimidation or disadvantage for raising a concern in good faith is prohibited. Anonymous reports should be considered on the information available, while recognising that limited details may restrict follow-up." },
      { heading: "Outcome and review", text: "The school should record findings, actions, reasons and any appeal or escalation route. The person raising the concern should receive an appropriate outcome update, subject to privacy and legal restrictions. Serious allegations or matters outside the school's authority should be referred to competent external bodies." }
    ]
  },
  {
    id: "digital-safety",
    title: "Digital Safety, Acceptable Use and School Communications",
    purpose: "Sets safe and responsible rules for school accounts, devices, online learning, photographs and communication platforms.",
    owner: "Proposed owner: School leadership with designated system administrator [confirm]",
    sections: [
      { heading: "Account and device safety", text: "Each user must use their own authorised account, protect credentials, sign out of shared devices and promptly report suspected compromise. Access must be role-based and limited to school duties. Users must not bypass access controls, share passwords or use another person's account." },
      { heading: "Learner protection online", text: "Adults must maintain professional boundaries in all digital contact with learners. Personal or private communication that bypasses school oversight is prohibited. Staff must not request inappropriate images, disclose learner details in unauthorised groups or publish identifiable learner content without the required permission and lawful basis." },
      { heading: "School messaging rules", text: "The shared Messages module should be used according to role permissions. Other Staff accounts are created and assigned manually by authorised Admin personnel; the system must not automatically create or assign Other Staff users. Other Staff may use Messages only. Their private-message permissions exclude Teachers, while mixed group conversations that include Teachers are permitted. Other Staff must not gain access to other portals through group membership." },
      { heading: "Ticket handling", text: "School tickets are handled centrally by Admin within the shared Messages module. Parents and Teachers must not be given ticket-submission or ticket-management interfaces. When Admin takes over a ticket conversation, the existing message history should be preserved, the conversation moved to the School Office group with the Parent and Admin, the Teacher removed from that ticket conversation, the former Teacher assignment cleared and only obsolete notifications for that conversation removed. Unrelated school records must not be deleted." },
      { heading: "Online incidents and content", text: "Cyberbullying, inappropriate contact, impersonation, harmful content, account compromise or accidental disclosure must be reported promptly to school leadership and the relevant safeguarding or data-protection contact. The school should preserve relevant evidence securely, avoid circulating harmful content and refer matters externally where required." },
      { heading: "Monitoring and transparency", text: "Any school monitoring of accounts, devices or networks must be lawful, proportionate, transparent and limited to legitimate school purposes. The school should explain applicable monitoring and privacy arrangements to users." }
    ]
  },
  {
    id: "records-retention",
    title: "Records Management, Retention and Information Security",
    purpose: "Ensures school records are accurate, protected, accessible to authorised people and disposed of responsibly.",
    owner: "Proposed owner: School leadership with records/data-protection lead [confirm]",
    sections: [
      { heading: "Record categories and ownership", text: "The school should maintain an inventory covering learner admission, attendance, assessment, progression, safeguarding, health, parent contacts, finance, staff, visitor, communication, incident and system records. Each category should have a defined purpose, responsible owner, access group, storage location and retention rule." },
      { heading: "Accuracy and access", text: "Records should be accurate, relevant, dated where appropriate and corrected through an auditable process. Access must follow role-based permissions and the minimum-necessary principle. Sensitive learner, health, safeguarding, financial and personnel information requires stricter controls." },
      { heading: "Retention schedule — approval required", text: "The school must approve a retention schedule by record category after checking current Ugandan legal, education, employment, tax, safeguarding and limitation requirements. No fixed retention period is set by this draft. Until the schedule is approved, staff must not independently destroy records; they should preserve records securely and refer proposed disposal to school leadership. A legal hold, active complaint, audit, investigation or safeguarding need suspends routine disposal." },
      { heading: "Secure disposal and generated reports", text: "When an approved retention period expires and no hold applies, records should be securely destroyed or irreversibly anonymised, with disposal documented. Reports generated dynamically from stored results should not be treated as permanent stored PDFs unless the school deliberately adopts a separate lawful process; retention rules apply to the underlying assessment and result records." },
      { heading: "Backups, incidents and vendors", text: "The school should maintain appropriate backups, test restoration, restrict administrator access and review service-provider safeguards. Suspected loss, unauthorised access, alteration or disclosure must be reported promptly, assessed, contained and notified to authorities or affected persons where legally required." }
    ]
  },
  {
    id: "inclusion-equal-opportunity",
    title: "Inclusion, Equality and Learner Support",
    purpose: "Promotes fair access, dignity, participation and reasonable support for every learner.",
    owner: "Proposed owner: Head Teacher / learner-support coordinator [confirm]",
    sections: [
      { heading: "Commitment", text: "The school should treat learners fairly and without unlawful discrimination. Differences in disability, learning needs, language, family circumstances, sex, health or background must not be used to humiliate, exclude or deny a learner fair access to education." },
      { heading: "Identifying and arranging support", text: "Staff should raise concerns about barriers to learning with school leadership and parents or guardians, while respecting privacy. Support should be based on the learner's needs and may include reasonable adjustments, accessible communication, referral to qualified services or adapted learning arrangements where practicable." },
      { heading: "Participation and safety", text: "Learners should be included in school life as far as reasonably possible. Risk assessments for trips, activities and emergencies should consider accessibility and individual support needs. Bullying or exclusion related to disability or other protected characteristics must be addressed under the Anti-Bullying Policy." },
      { heading: "Confidentiality and review", text: "Support and health information must be shared only with people who need it. Arrangements should be reviewed with the learner's parent or guardian and relevant professionals where appropriate." }
    ]
  },
  {
    id: "food-water-sanitation",
    title: "Food, Drinking Water and Sanitation",
    purpose: "Sets expectations for safe food handling, clean facilities, hygiene and learner wellbeing.",
    owner: "Proposed owner: School administrator / person responsible for meals and facilities [confirm]",
    sections: [
      { heading: "Food handling", text: "Food preparation, storage, serving and cleaning should be carried out hygienically by appropriately instructed persons. The school should check cleanliness, safe storage, pest control, handwashing and the condition of utensils and food areas. Suspected unsafe food must be withdrawn and reported." },
      { heading: "Water and sanitation", text: "The school should provide access to safe drinking water, functioning and clean toilets, handwashing facilities and appropriate waste disposal. Facilities should be checked regularly and faults addressed promptly." },
      { heading: "Health needs and incidents", text: "Known food allergies or relevant health needs should be handled confidentially and communicated to staff who need the information to keep the learner safe. Suspected contamination, illness clusters or sanitation hazards must be escalated promptly and documented." }
    ]
  },
  {
    id: "school-governance-financial-controls",
    title: "School Governance, Financial Integrity and Internal Controls",
    purpose: "Supports accountable decisions, accurate records and responsible handling of school funds and assets.",
    owner: "Proposed owner: Proprietor / governing authority with Admin and Bursar [confirm]",
    sections: [
      { heading: "Authority and separation of duties", text: "The school should document who may approve expenditure, set fees, issue invoices, receive payments, authorise refunds, change learner records, approve progression and access sensitive information. Where practicable, the person initiating a transaction should not be the only person approving and reconciling it." },
      { heading: "Financial records", text: "Invoices, receipts, payments, waivers, refunds, bank records and reconciliations must be recorded accurately and supported by evidence. Users must not alter or delete transactions to conceal errors. Corrections should preserve an audit trail and require appropriate authorisation." },
      { heading: "Procurement and assets", text: "Purchases should follow documented approval limits and be supported by quotations or other evidence appropriate to the purchase. School assets should be recorded, safeguarded and used for authorised purposes. Conflicts of interest must be declared." },
      { heading: "Learner progression and assessment", text: "Only Class Teachers, Admin and the Head Teacher may access promotion/repeating controls and make approved progression decisions. Subject Teachers may enter subject marks/results but must not see or use promotion controls or make progression recommendations. Results and progression decisions must be traceable to authorised users." },
      { heading: "Review and reporting", text: "The school should conduct periodic reconciliation and management review, investigate discrepancies and refer suspected fraud or serious misconduct through the Complaints and Whistleblowing Policy. Access to financial and learner records must be restricted by role." }
    ]
  }
];

const categories = [
  { title: "Child safety and wellbeing", description: "Learner protection, respectful behaviour and safe school activities.", links: [
    { title: "Child Protection & Safeguarding", href: "/child-protection", summary: "Prevention, staff conduct, reporting, referral and learner support." },
    { title: "Anti-Bullying, Harassment and Peer Respect", href: "#anti-bullying", summary: "Prevent and respond to bullying, harassment and peer harm." },
    { title: "Positive Discipline", href: "#positive-discipline", summary: "Fair, age-appropriate and non-violent behaviour support." },
    { title: "Inclusion and Learner Support", href: "#inclusion-equal-opportunity", summary: "Fair participation and support for individual learning needs." },
    { title: "Safe Arrival, Collection and Departure", href: "/child-protection#8-safe-arrival-collection-and-departure", summary: "Authorised collection, independent departure and release records." },
    { title: "Trips, Transport and Off-site Activities", href: "#trips-transport", summary: "Planning, permission, supervision and safe transport." }
  ]},
  { title: "People, premises and wellbeing", description: "Professional conduct, visitors, facilities, health and emergency arrangements.", links: [
    { title: "Staff Code of Conduct", href: "#staff-code-of-conduct", summary: "Professional behaviour, boundaries, confidentiality and accountability." },
    { title: "Visitor and Contractor Management", href: "#visitor-contractor-management", summary: "Entry, identification, supervision and restricted access." },
    { title: "Health, First Aid and Emergencies", href: "#health-safety-emergencies", summary: "Hazard prevention, first aid, evacuation and incident response." },
    { title: "Food, Water and Sanitation", href: "#food-water-sanitation", summary: "Hygiene, safe meals, drinking water and clean facilities." }
  ]},
  { title: "Information, communication and governance", description: "Privacy, technology, records, complaints and responsible management.", links: [
    { title: "Privacy Notice and Data Protection", href: "/privacy", summary: "Personal information, children’s data, access, sharing and security." },
    { title: "Digital Safety and School Communications", href: "#digital-safety", summary: "Accounts, messaging, photographs and role-based access." },
    { title: "Complaints and Whistleblowing", href: "#complaints-whistleblowing", summary: "Safe reporting, fair handling and protection from retaliation." },
    { title: "Records Management and Retention", href: "#records-retention", summary: "Record ownership, access, preservation and approved disposal." },
    { title: "Governance and Financial Integrity", href: "#school-governance-financial-controls", summary: "Approvals, financial controls, audit trails and role separation." }
  ]}
];

export default function PoliciesPage() {
  return (
    <main id="main">
      <PageHeader title="School Policies & Protection" description="A complete working framework for learner safety, responsible school operations and protection of personal information." />
      <div className="mx-auto w-full max-w-6xl space-y-8 px-3 py-7 sm:px-4 sm:py-10">
        <div className="rounded-xl border-2 border-amber-400 bg-amber-50 p-4 text-sm text-amber-950">
          <p className="font-bold">DRAFT — FOR SCHOOL REVIEW — NOT YET APPROVED</p>
          <p className="mt-1">All policies on this page are working drafts. They are not evidence that every procedure or control is already operational. The school must review, adapt, approve, assign responsible people, train staff and confirm external contacts before implementation. Do not treat a draft as a final school rule.</p>
        </div>
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-primary">How to use this draft framework</h2>
          <p className="mt-2 text-sm leading-7 text-gray-700">Each policy identifies its purpose, a proposed owner and practical expectations. The named roles are suggestions only and must be confirmed by school leadership. Where a legal requirement, contact, school-specific fact or retention period needs confirmation, it is explicitly left for review rather than guessed.</p>
          <p className="mt-2 text-sm leading-7 text-gray-700">Suggested approval route: review by the proprietor or authorised governing body and Head Teacher, consultation with staff and parent representatives where appropriate, legal and regulatory check, formal approval record, staff induction, publication of the approved version and periodic review.</p>
        </section>
        {categories.map((category) => (
          <section key={category.title}>
            <div className="mb-3">
              <h2 className="text-xl font-bold text-primary">{category.title}</h2>
              <p className="mt-1 text-sm text-gray-600">{category.description}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {category.links.map((item) => (
                <Link key={item.title} href={item.href} className="rounded-xl border border-gray-200 bg-white p-4 transition hover:border-blue-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
                  <span className="text-base font-bold text-primary">{item.title}</span>
                  <span className="mt-2 block text-sm leading-6 text-gray-600">{item.summary}</span>
                  <span className="mt-3 inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">Draft</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-primary">Full policy drafts</h2>
            <p className="mt-1 text-sm text-gray-600">Open each section to review the full draft text. The Child Protection and Privacy drafts remain available on their dedicated pages.</p>
          </div>
          {draftPolicies.map((policy) => (
            <details key={policy.id} id={policy.id} className="scroll-mt-24 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-base font-bold text-primary">{policy.title}</span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">Draft</span>
                </span>
                <span className="mt-2 block text-sm text-gray-600">{policy.purpose}</span>
              </summary>
              <div className="mt-4 border-t border-gray-100 pt-4">
                <p className="mb-4 text-xs font-semibold text-gray-500">{policy.owner}</p>
                {policy.sections.map((section) => (
                  <section key={section.heading} className="mb-4 last:mb-0">
                    <h3 className="text-sm font-bold text-gray-900">{section.heading}</h3>
                    <p className="mt-1 text-sm leading-7 text-gray-700">{section.text}</p>
                  </section>
                ))}
              </div>
            </details>
          ))}
        </section>
        <section className="rounded-xl border border-amber-300 bg-amber-50 p-5">
          <h2 className="text-lg font-bold text-amber-950">Items that must be confirmed before approval</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-amber-950">
            <li>Name and contact details of the Designated Safeguarding Lead and an alternate; escalation contact if an allegation involves the Head Teacher or proprietor.</li>
            <li>Verified local referral and emergency contacts, including the relevant district probation and social welfare contact and competent authorities.</li>
            <li>Who has formal authority to approve policies, staff discipline, expenditure and emergency decisions.</li>
            <li>Actual first-aid training, emergency equipment, evacuation routes, assembly points, trip arrangements and visitor-control resources.</li>
            <li>Approved records-retention periods by record category after legal and regulatory review. This draft deliberately sets no invented periods.</li>
            <li>Any additional statutory registration, notification, consent, employment, health, education or data-protection requirements applicable to the school.</li>
            <li>Uganda P1–P7 grading boundaries and Day Care–Top Class B, C, D and E ranges remain separate academic configuration decisions and are not set by these policies.</li>
          </ul>
        </section>
        <section className="rounded-xl border border-blue-100 bg-blue-50 p-5">
          <h2 className="text-lg font-bold text-primary">Legal and standards references for review</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-gray-700">
            <li><a className="font-semibold text-primary underline" href="https://ulii.org/en/akn/ug/act/statute/1996/6/eng%402024-08-16" target="_blank" rel="noreferrer">Uganda Children Act (consolidated text)</a> — child protection, reporting and protective services.</li>
            <li><a className="font-semibold text-primary underline" href="https://www.education.go.ug/wp-content/uploads/2025/03/RTRR-GUIDELINES.pdf" target="_blank" rel="noreferrer">Ministry of Education and Sports: Guidelines on Reporting, Tracking, Referral and Response to Violence Against Children in Schools</a>.</li>
            <li><a className="font-semibold text-primary underline" href="https://ict.go.ug/site/documents/Data-Protection-and-Privacy-Act-2019.pdf" target="_blank" rel="noreferrer">Uganda Data Protection and Privacy Act, 2019</a>.</li>
            <li><a className="font-semibold text-primary underline" href="https://ulii.org/en/akn/ug/act/2008/13/eng%402026-06-05" target="_blank" rel="noreferrer">Education (Pre-Primary, Primary and Post-Primary) Act, 2008</a>.</li>
          </ul>
          <p className="mt-3 text-xs leading-5 text-gray-600">These are reference materials, not a legal certification. Leadership should verify the current law, regulations and local referral arrangements and obtain qualified Ugandan legal advice before formal adoption.</p>
        </section>
        <div className="flex flex-wrap gap-4 border-t border-gray-200 pt-5 text-sm font-semibold">
          <Link href="/child-protection" className="text-primary underline underline-offset-4">Read Child Protection draft</Link>
          <Link href="/privacy" className="text-primary underline underline-offset-4">Read Privacy draft</Link>
        </div>
      </div>
    </main>
  );
}
