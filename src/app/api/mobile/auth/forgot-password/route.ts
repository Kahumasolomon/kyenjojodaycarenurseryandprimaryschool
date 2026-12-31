import { NextResponse } from "next/server";
import { verifyParentRecoveryDetailsAction, verifyParentRecoveryAnswersAction } from "@/app/forgot-password/actions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const form = new FormData();
    const intent = String(body.intent || "");
    for (const key of ["admissionNo", "dateOfBirth", "parentName", "phone", "challengeToken", "answerOne", "answerTwo"]) {
      if (typeof body[key] === "string") form.set(key, body[key] as string);
    }
    if (intent === "verify-details") {
      const result = await verifyParentRecoveryDetailsAction({ error: null }, form);
      return NextResponse.json(result, { status: result.error ? 400 : 200 });
    }
    if (intent === "verify-answers") {
      const result = await verifyParentRecoveryAnswersAction({ error: null }, form);
      return NextResponse.json(result, { status: result.error ? 400 : 200 });
    }
    return NextResponse.json({ error: "Choose a valid recovery step." }, { status: 400 });
  } catch (error) {
    console.error("Mobile password recovery request failed:", error);
    return NextResponse.json({ error: "We could not process password recovery. Please try again." }, { status: 400 });
  }
}
