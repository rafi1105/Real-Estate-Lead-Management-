import { NextResponse } from "next/server";

import { verifyPassword } from "@/lib/auth/password";
import { applySessionCookie } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb";
import { UserModel } from "@/models/User";

function normalizeString(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const payload = typeof body === "object" && body !== null ? body : {};

    const email = normalizeString((payload as { email?: unknown }).email).toLowerCase();
    const password = normalizeString((payload as { password?: unknown }).password);

    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "A valid email is required." }, { status: 400 });
    }

    if (!password) {
      return NextResponse.json({ error: "password is required." }, { status: 400 });
    }

    await connectToDatabase();

    const user = await UserModel.findOne({ email });

    if (!user || !user.passwordHash) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    if (user.status !== "active") {
      return NextResponse.json({ error: "Account is not active." }, { status: 403 });
    }

    const isMatch = await verifyPassword(password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const response = NextResponse.json({
      message: "Login successful.",
      data: {
        id: user._id.toString(),
        email: user.email,
        role: user.role,
      },
    });

    await applySessionCookie(response, {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    return response;
  } catch (error) {
    console.error("Login failed", error);

    if (error instanceof Error) {
      if (error.message.includes("MONGODB_URI is not set")) {
        return NextResponse.json(
          {
            error: "Server database configuration is missing (MONGODB_URI).",
          },
          { status: 500 },
        );
      }

      if (error.message.includes("AUTH_SECRET must be set")) {
        return NextResponse.json(
          {
            error: "Server auth configuration is invalid (AUTH_SECRET).",
          },
          { status: 500 },
        );
      }
    }

    return NextResponse.json({ error: "Unable to login." }, { status: 500 });
  }
}
