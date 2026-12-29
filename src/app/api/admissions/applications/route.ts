import { NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { admissionIdentityKey } from "@/lib/admission";
import { put, del } from "@vercel/blob";
import { prisma } from "@/lib/db";
import { sendNotificationToAdmins } from "@/lib/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fields = [
  "firstName","middleName","lastName","sex","dateOfBirth","religion","nationality",
  "classLevel","stream","boardingStatus","busRoute","house","country","region","district","county",
  "subcounty","parish","village","lc1Name","lc1Contact","sickness","allergies",
  "specialNeeds","medicalAlert","canGoHomeAlone","bloodGroup","emergencyName","emergencyPhone","fatherName",
  "fatherPhone","fatherOccupation","motherName","motherPhone","motherOccupation",
  "previousSchool","lastClass","reasonForTransfer"
] as const;

function cleanData(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Enter the learner details.");
  const raw = input as Record<string, unknown>;
  const data: Record<string, string> = {};
  for (const key of fields) data[key] = typeof raw[key] === "string" ? String(raw[key]).trim().slice(0, 500) : "";
  if (!data.firstName || !data.lastName || !data.sex || !data.dateOfBirth || !data.classLevel) throw new Error("Complete the learner's name, sex, date of birth and class.");
  if (!["Male", "Female"].includes(data.sex)) throw new Error("Choose a valid sex.");
  if (data.boardingStatus && !["DAY","BOARDER"].includes(data.boardingStatus)) throw new Error("Choose a valid boarding status.");
  if (data.canGoHomeAlone && !["true","false"].includes(data.canGoHomeAlone)) throw new Error("Choose yes or no for independent departure permission.");
  if (!["Daycare","Baby Class","Middle Class","Top Class","P1","P2","P3","P4","P5","P6","P7"].includes(data.classLevel)) throw new Error("Choose a valid class.");
  const dob = new Date(data.dateOfBirth + "T00:00:00.000Z");
  if (!Number.isFinite(dob.getTime()) || dob.toISOString().slice(0,10) !== data.dateOfBirth || dob > new Date()) throw new Error("Enter a valid date of birth.");
  const phones = [data.fatherPhone,data.motherPhone,data.emergencyPhone,data.lc1Contact].filter(Boolean);
  if (phones.some((phone) => !/^\\d{10}$/.test(phone))) throw new Error("Phone numbers must contain 10 digits.");
  if (!(data.fatherName && data.fatherPhone) && !(data.motherName && data.motherPhone)) throw new Error("Enter at least one guardian name and their 10-digit phone number.");
  if (Boolean(data.fatherName) !== Boolean(data.fatherPhone) || Boolean(data.motherName) !== Boolean(data.motherPhone)) throw new Error("Complete each guardian name and phone number together.");
  if (Boolean(data.emergencyName) !== Boolean(data.emergencyPhone)) throw new Error("Complete both emergency contact fields or leave both blank.");
  return data;
}
const digest = (value: string) => createHash("sha256").update(value).digest("hex");
function publicError(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "code" in error && (error as {code?:string}).code === "P2002") return "A similar application is already waiting for review. Please contact the school office.";
  return error instanceof Error ? error.message : fallback;
}
async function storePhoto(file: File) {
  if (!file || file.type !== "image/jpeg" || file.size > 200 * 1024) throw new Error("Choose a cropped JPEG photo no larger than 200 KB.");
  const bytes = await file.arrayBuffer();
  if (bytes.byteLength < 4) throw new Error("The photo is empty.");
  const signature = new Uint8Array(bytes.slice(0, 3));
  if (signature[0] !== 0xff || signature[1] !== 0xd8 || signature[2] !== 0xff) throw new Error("The photo must be a valid JPEG image.");
  const blob = await put(`admission-applications/${randomBytes(16).toString("hex")}.jpg`, new Blob([bytes], { type: "image/jpeg" }), {
    access: "private", addRandomSuffix: false, contentType: "image/jpeg",
  });
  return blob.pathname;
}

export async function POST(request: Request) {
  let photoUrl: string | null = null;
  try {
    const form = await request.formData();
    const data = cleanData(JSON.parse(String(form.get("data") || "{}")));
    const photo = form.get("photo");
    if (!(photo instanceof File)) throw new Error("A learner photo is required.");
    const uploadedPhotoUrl = await storePhoto(photo);
    photoUrl = uploadedPhotoUrl;

    const identityKey = admissionIdentityKey({ firstName:data.firstName, lastName:data.lastName, dateOfBirth:data.dateOfBirth });
    const applicationNo = `TMP-${new Date().getFullYear()}-${randomBytes(4).toString("hex").toUpperCase()}`;
    const accessCode = randomBytes(18).toString("base64url");
    const application = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${identityKey}, 0))::text AS locked`;
      const activeDuplicate = await tx.learnerProfile.findFirst({
        where: { firstName: { equals: data.firstName, mode: "insensitive" }, lastName: { equals: data.lastName, mode: "insensitive" }, dateOfBirth: new Date(data.dateOfBirth + "T00:00:00.000Z") },
        select: { id: true },
      });
      if (activeDuplicate) throw new Error("A learner with these identity details is already in the school records. Please contact the school office.");
      return tx.admissionApplication.create({
        data: { applicationNo, accessTokenHash: digest(accessCode), pendingIdentityKey: identityKey, data, photoUrl: uploadedPhotoUrl, expiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000) },
        select: { id: true, applicationNo: true, submittedAt: true, expiresAt: true },
      });
    });
    await sendNotificationToAdmins(
      "New learner admission application",
      `${data.firstName} ${data.lastName} has been submitted for ${data.classLevel}. Temporary application number: ${applicationNo}.`,
      "/admin/learners?view=applications",
    );
    return NextResponse.json({ ...application, accessCode }, { status: 201 });
  } catch (error) {
    if (photoUrl) await del(photoUrl).catch(() => undefined);
    const message = publicError(error, "Could not submit the application.");
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  let replacementPhoto: string | null = null;
  try {
    const form = await request.formData();
    const applicationNo = String(form.get("applicationNo") || "");
    const accessCode = String(form.get("accessCode") || "");
    if (!/^TMP-\\d{4}-[A-F0-9]{8}$/.test(applicationNo) || accessCode.length < 20) throw new Error("Application details could not be verified.");
    const application = await prisma.admissionApplication.findUnique({ where: { applicationNo } });
    if (!application || application.status !== "PENDING" || application.expiresAt <= new Date() || application.accessTokenHash !== digest(accessCode)) throw new Error("Application details could not be verified or the application has expired.");
    const data = cleanData(JSON.parse(String(form.get("data") || "{}")));
    const photo = form.get("photo");
    const photoUrl = photo instanceof File && photo.size ? (replacementPhoto = await storePhoto(photo)) : application.photoUrl;
    const identityKey = admissionIdentityKey({ firstName:data.firstName, lastName:data.lastName, dateOfBirth:data.dateOfBirth });
    await prisma.admissionApplication.update({ where: { id: application.id }, data: { pendingIdentityKey: identityKey, data, photoUrl, pdfVersion: { increment: 1 }, expiresAt: application.expiresAt } });
    if (replacementPhoto) await del(application.photoUrl).catch(() => undefined);
    return NextResponse.json({ applicationNo, photoUrl, pdfVersion: application.pdfVersion + 1, expiresAt: application.expiresAt });
  } catch (error) {
    if (replacementPhoto) await del(replacementPhoto).catch(() => undefined);
    return NextResponse.json({ error: publicError(error, "Could not update the application.") }, { status: 400 });
  }
}
