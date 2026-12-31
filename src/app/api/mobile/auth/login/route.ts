"import { NextResponse } from \"next/server\";
import type { Role, User } from \"@prisma/client\";
import { prisma } from \"@/lib/db\";
import { verifyPassword } from \"@/lib/auth\";
import { createSession, signSessionToken } from \"@/lib/session\";

type LoginUser = Pick<User, \"id\" | \"email\" | \"name\" | \"role\" | \"status\" | \"passwordHash\">;

export async function POST(request: Request) {
  let body: { identifier?: unknown; password?: unknown };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: \"Enter your login details.\" }, { status: 400 });
  }

  const identifier = typeof body.identifier === \"string\" ? body.identifier.trim() : \"\";
  const password = typeof body.password === \"string\" ? body.password : \"\";
  if (!identifier || !password || identifier.length > 254 || password.length > 1024) {
    return NextResponse.json({ error: \"Enter your login details.\" }, { status: 400 });
  }

  let user: LoginUser | null = null;

  try {
    if (identifier.includes(\"@\")) {
      user = await prisma.user.findUnique({
        where: { email: identifier.toLowerCase() },
        select: { id: true, email: true, name: true, role: true, status: true, passwordHash: true },
      });
    } else {
      // Admission numbers are aliases for an already-linked parent account only.
      // Login never creates users or links children.
      const learner = await prisma.learnerProfile.findUnique({
        where: { admissionNo: identifier.toUpperCase() },
        select: {
          guardians: {
            select: {
              guardian: {
                select: {
                  user: {
                    select: { id: true, email: true, name: true, role: true, status: true, passwordHash: true },
                  },
                },
              },
            },
          },
        },
      });

      const linkedParentUsers = learner?.guardians
        .map((link) => link.guardian.user)
        .filter((candidate) => candidate?.role === \"PARENT\") ?? [];
      const uniqueParentUsers = Array.from(
        new Map(linkedParentUsers.filter((candidate) => candidate !== null).map((candidate) => [candidate!.id, candidate!])).values(),
      );
      if (uniqueParentUsers.length === 1) user = uniqueParentUsers[0];
    }
  } catch {
    return NextResponse.json({ error: \"We could not sign you in right now. Please try again shortly.\" }, { status: 503 });
  }

  if (!user || user.status !== \"ACTIVE\" || !(await verifyPassword(password, user.passwordHash))) {
    return NextResponse.json({ error: \"Invalid login details, or the account is inactive. Please contact the school office.\" }, { status: 401 });
  }

  try {
    const forwardedFor = request.headers.get(\"x-forwarded-for\");
    const ip = forwardedFor?.split(\",\")[0]?.trim() || null;
    const userAgent = request.headers.get(\"user-agent\");
    const sessionId = await createSession(user.id, ip, userAgent);
    const accessToken = signSessionToken(sessionId);

    return NextResponse.json(
      {
        accessToken,
        tokenType: \"Bearer\",
        expiresInSeconds: 1800,
        user: { id: user.id, name: user.name, email: user.email, role: user.role as Role },
      },
      { headers: { \"Cache-Control\": \"no-store\", Pragma: \"no-cache\" } },
    );
  } catch {
    return NextResponse.json({ error: \"We could not complete sign-in. Please try again shortly.\" }, { status: 503 });
  }
}
