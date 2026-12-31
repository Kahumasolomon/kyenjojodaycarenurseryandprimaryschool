import { NextResponse } from "next/server";
import { lookupParentRegistrationAction, registerParentAction } from "@/app/register-parent/actions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status });

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const intent = String(form.get("intent") || "");
    if (intent === "lookup") {
      const result = await lookupParentRegistrationAction(form);
      return json(result, result.learner ? 200 : 400);
    }
    if (intent === "register") {
      const result = await registerParentAction({ error: null, success: false }, form);
      return json(result, result.success ? 201 : 400);
    }
    return json({ error: "Choose a valid registration step." }, 400);
  } catch (error) {
    console.error("Mobile parent registration request failed:", error);
    return json({ error: "We could not process the registration request. Please try again." }, 400);
  }
}
