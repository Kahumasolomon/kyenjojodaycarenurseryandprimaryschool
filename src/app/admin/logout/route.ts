import { NextResponse, type NextRequest } from "next/server";
import { destroySession } from "@/lib/session";

export async function POST(request: NextRequest) {
  // 1. Destroy the login session
  await destroySession();
  
  // 2. Redirect the user to the homepage
  return NextResponse.redirect(new URL("/", request.url));
}