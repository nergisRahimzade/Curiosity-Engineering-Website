// W2D2-BE: Public registration creates a member account with a hashed password.
// W5D5-BE: same-site check like login, and a per-IP limit (see login-limit.js).
import { hashPassword, isSameOrigin } from "@/lib/auth";
import { databaseUrlMissing, prisma } from "@/lib/db";
import { countAttempt, registerKeys, secondsUntilAllowed } from "@/lib/login-limit";
import { registerSchema } from "@/lib/validation";

export async function POST(request) {
  // Only this site's own sign-up form may create accounts.
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Register on this site." }, { status: 403 });
  }

  // Too many sign-ups from one IP address recently → 429 before any work.
  const limitKeys = registerKeys(request);
  const wait = secondsUntilAllowed(limitKeys);
  if (wait > 0) {
    return Response.json(
      { error: `Too many sign-ups from this network. Try again in ${Math.ceil(wait / 60)} minute(s).` },
      { status: 429, headers: { "Retry-After": String(wait) } },
    );
  }

  if (databaseUrlMissing("POST /api/auth/register")) {
    return Response.json(
      { error: "Unable to create your account. Please try again later." },
      { status: 500 },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send a valid JSON body." }, { status: 400 });
  }

  const result = registerSchema.safeParse(body);
  if (!result.success) {
    return Response.json(
      { error: "Invalid registration details.", errors: result.error.issues },
      { status: 400 },
    );
  }

  const { name, email, password } = result.data;
  // Counted before hashing, so many requests at once can't all slip past the limit.
  countAttempt(limitKeys);
  try {
    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      // Never accept a role or other database fields from the submitted body.
      data: { name, email, passwordHash, role: "member" },
      select: { id: true, name: true, email: true, role: true },
    });
    return Response.json({ user }, { status: 201 });
  } catch (error) {
    // The database unique key also catches two registrations arriving together.
    if (error?.code === "P2002") {
      return Response.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }

    // Log only the code/name: full errors can contain queries and password hashes.
    console.error("POST /api/auth/register failed:", error?.code ?? error?.name);
    return Response.json(
      { error: "Unable to create your account. Please try again later." },
      { status: 500 },
    );
  }
}
