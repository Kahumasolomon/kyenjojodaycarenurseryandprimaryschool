"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { logAction } from "@/lib/audit";
import { isConfiguredStream } from "@/lib/streams";
import { admissionIdentityKey } from "@/lib/admission";
import { revalidatePath } from "next/cache";
import { del } from "@vercel/blob";

export async function approveAdmissionApplication(id: string) {
  const admin = await requireAdmin();
  const application = await prisma.admissionApplication.findUnique({ where: { id } });
  if (!application || application.status !== "PENDING" || application.expiresAt <= new Date()) throw new Error("This application is no longer pending or has expired.");
  const data = application.data as Record<string,string>;
  if (!data.firstName || !data.lastName || !data.sex || !data.dateOfBirth || !data.classLevel || !application.photoUrl) throw new Error("The application is missing required learner details.");
  if (data.stream && !(await isConfiguredStream(data.classLevel, data.stream))) throw new Error("The selected stream is not configured. Update the application or configure the stream before approval.");
  const dob = new Date(data.dateOfBirth + "T00:00:00.000Z");
  if (!Number.isFinite(dob.getTime())) throw new Error("The learner date of birth is invalid.");
  const duplicate = await prisma.learnerProfile.findFirst({
    where: { firstName: { equals: data.firstName, mode: "insensitive" }, lastName: { equals: data.lastName, mode: "insensitive" }, dateOfBirth: dob },
    select: { id: true, admissionNo: true },
  });
  if (duplicate) throw new Error(`A learner with matching identity details already exists (${duplicate.admissionNo}). Please review before approving.`);

  const admissionNumbers = await prisma.learnerProfile.findMany({ where: { admissionNo: { startsWith: "KDC" } }, select: { admissionNo: true } });
  const highest = admissionNumbers.reduce((max,row) => {
    const match = row.admissionNo.match(/^KDC(\d+)$/i);
    return match ? Math.max(max,Number(match[1])) : max;
  },0);
  const admissionNo = `KDC${String(highest+1).padStart(3,"0")}`;
  const admissionDate = new Date();
  const calendarYear = await prisma.academicYear.findFirst({ where: { startDate: { lte: admissionDate }, endDate: { gte: admissionDate } }, include: { terms: true } });
  const calendarTerm = calendarYear?.terms.find(term => term.startDate && term.endDate && term.startDate <= admissionDate && term.endDate >= admissionDate);
  const identityKey = admissionIdentityKey({ firstName:data.firstName, lastName:data.lastName, dateOfBirth:data.dateOfBirth });
  const learner = await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${identityKey}, 0))::text AS locked`;
    const duplicateInsideTransaction = await tx.learnerProfile.findFirst({
      where: { firstName: { equals: data.firstName, mode: "insensitive" }, lastName: { equals: data.lastName, mode: "insensitive" }, dateOfBirth: dob },
      select: { id: true, admissionNo: true },
    });
    if (duplicateInsideTransaction) throw new Error(`A learner with matching identity details already exists (${duplicateInsideTransaction.admissionNo}). Please review before approving.`);
    const claimed = await tx.admissionApplication.updateMany({ where: { id, status: "PENDING", expiresAt: { gt: new Date() } }, data: { status: "APPROVING", approvedById: admin.id } });
    if (claimed.count !== 1) throw new Error("This application has already been processed.");
    const created = await tx.learnerProfile.create({ data: {
      admissionNo, firstName:data.firstName, middleName:data.middleName || null, lastName:data.lastName, sex:data.sex,
      dateOfBirth:dob, photoUrl:`/api/learners/photo/upload?pathname=${encodeURIComponent(application.photoUrl)}`, applicationDate:application.submittedAt, admissionDate,
      admissionAcademicYearId:calendarYear?.id || null, admissionTermId:calendarTerm?.id || null,
      classLevel:data.classLevel, stream:data.stream || null, boardingStatus:data.boardingStatus || "DAY",
      busRoute:data.busRoute || null, house:data.house || null, country:data.country || null, region:data.region || null, district:data.district || null, county:data.county || null,
      subcounty:data.subcounty || null, parish:data.parish || null, village:data.village || null, lc1Name:data.lc1Name || null, lc1Contact:data.lc1Contact || null,
      sickness:data.sickness || null, allergies:data.allergies || null, specialNeeds:data.specialNeeds || null, medicalAlert:data.medicalAlert || null, canGoHomeAlone:data.canGoHomeAlone === "true", bloodGroup:data.bloodGroup || null,
      emergencyName:data.emergencyName || null, emergencyPhone:data.emergencyPhone || null,
      fatherName:data.fatherName || null, fatherPhone:data.fatherPhone || null, fatherOccupation:data.fatherOccupation || null,
      motherName:data.motherName || null, motherPhone:data.motherPhone || null, motherOccupation:data.motherOccupation || null,
      previousSchool:data.previousSchool || null, lastClass:data.lastClass || null, reasonForTransfer:data.reasonForTransfer || null,
      religion:data.religion || null, nationality:data.nationality || null, status:"ACTIVE",
    }});
    const contacts = [
      { name:data.fatherName, phone:data.fatherPhone, relationship:"Father / Guardian" },
      { name:data.motherName, phone:data.motherPhone, relationship:"Mother / Guardian" },
    ];
    const seen = new Set<string>();
    for (const contact of contacts) {
      if (!contact.name || !contact.phone) continue;
      const key = contact.name.trim().toLowerCase()+"|"+contact.phone.trim();
      if (seen.has(key)) continue;
      seen.add(key);
      const matches = await tx.guardianProfile.findMany({
        where: { phone:contact.phone.trim(), user:{is:{role:"PARENT",name:{equals:contact.name.trim(),mode:"insensitive"}}} },
        select:{id:true}, take:2,
      });
      if (matches.length===1) await tx.learnerGuardian.create({data:{learnerId:created.id,guardianId:matches[0].id}});
      else await tx.guardianProfile.create({data:{phone:contact.phone.trim(),relationship:contact.relationship,learners:{create:{learner:{connect:{id:created.id}}}}}});
    }
    const currentYear = await tx.academicYear.findFirst({where:{isCurrent:true},select:{id:true}});
    if(currentYear) await tx.enrollment.create({data:{learnerId:created.id,academicYearId:currentYear.id,classLevel:data.classLevel,stream:data.stream || null,status:"ACTIVE"}});
    await tx.admissionApplication.update({where:{id},data:{status:"APPROVED",approvedAt:new Date(),officialLearnerId:created.id,pendingIdentityKey:null}});
    return created;
  });
  await logAction(admin.id,"APPROVE_ADMISSION_APPLICATION",`Approved ${application.applicationNo} as ${admissionNo}`);
  revalidatePath("/admin/learners");
  return { admissionNo, learnerId:learner.id };
}

export async function rejectAdmissionApplication(id: string, reason: string) {
  const admin = await requireAdmin();
  const application = await prisma.admissionApplication.findUnique({where:{id}});
  if(!application || application.status!=="PENDING") throw new Error("This application is no longer pending.");
  const rejected = await prisma.admissionApplication.updateMany({
    where:{id,status:"PENDING",expiresAt:{gt:new Date()}},
    data:{status:"REJECTED",pendingIdentityKey:null,rejectedAt:new Date(),rejectionReason:reason.trim().slice(0,500) || "Not approved by the school."},
  });
  if(rejected.count!==1) throw new Error("This application has already been processed or expired.");
  await logAction(admin.id,"REJECT_ADMISSION_APPLICATION",`Rejected ${application.applicationNo}`);
  revalidatePath("/admin/learners");
}


export async function restoreRejectedAdmissionApplication(id: string) {
  const admin = await requireAdmin();
  const application = await prisma.admissionApplication.findUnique({ where: { id } });
  if (!application || application.status !== "REJECTED") throw new Error("This rejected application is no longer available.");
  await prisma.admissionApplication.update({
    where: { id },
    data: {
      status: "PENDING",
      rejectedAt: null,
      rejectionReason: null,
      expiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      pendingIdentityKey: admissionIdentityKey({
        firstName: String((application.data as Record<string, unknown>).firstName || ""),
        lastName: String((application.data as Record<string, unknown>).lastName || ""),
        dateOfBirth: String((application.data as Record<string, unknown>).dateOfBirth || ""),
      }),
    },
  });
  await logAction(admin.id, "RESTORE_REJECTED_ADMISSION_APPLICATION", `Restored ${application.applicationNo}`);
  revalidatePath("/admin/learners");
  return { applicationNo: application.applicationNo };
}

export async function permanentlyDeleteRejectedAdmissionApplication(id: string) {
  const admin = await requireAdmin();
  const application = await prisma.admissionApplication.findUnique({ where: { id } });
  if (!application || application.status !== "REJECTED") throw new Error("Only rejected applications can be permanently deleted here.");
  await del(application.photoUrl).catch((error) => {
    throw new Error("The learner photo could not be removed from storage. Nothing was deleted; please try again.");
  });
  await prisma.admissionApplication.delete({ where: { id } });
  await logAction(admin.id, "PERMANENTLY_DELETE_REJECTED_ADMISSION_APPLICATION", `Permanently deleted ${application.applicationNo}`);
  revalidatePath("/admin/learners");
  return { applicationNo: application.applicationNo };
}
