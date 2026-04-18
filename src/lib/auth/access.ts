import { NextResponse } from "next/server";

import type { UserRole } from "@/models/User";

import { getSessionFromRequest, type SessionPayload } from "./session";

type AuthSuccess = {
  session: SessionPayload;
};

type AuthFailure = {
  response: NextResponse;
};

const STAFF_ROLES: UserRole[] = ["agent", "brokerAdmin", "superAdmin"];

export async function requireSession(request: Request): Promise<AuthSuccess | AuthFailure> {
  const session = await getSessionFromRequest(request);

  if (!session) {
    return {
      response: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    };
  }

  return { session };
}

export async function requireRole(
  request: Request,
  roles: UserRole[],
): Promise<AuthSuccess | AuthFailure> {
  const auth = await requireSession(request);

  if ("response" in auth) {
    return auth;
  }

  if (!roles.includes(auth.session.role)) {
    return {
      response: NextResponse.json({ error: "Insufficient permissions." }, { status: 403 }),
    };
  }

  return auth;
}

export async function requireStaffRole(request: Request): Promise<AuthSuccess | AuthFailure> {
  return requireRole(request, STAFF_ROLES);
}

export type { AuthFailure, AuthSuccess };
