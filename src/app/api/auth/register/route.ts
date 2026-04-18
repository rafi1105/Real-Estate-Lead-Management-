import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { applySessionCookie } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { connectToDatabase } from "@/lib/mongodb";
import { ProfileModel } from "@/models/Profile";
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
    const body = await request.json();

    const fullName = normalizeString(body.fullName);
    const email = normalizeString(body.email).toLowerCase();
    const phone = normalizeString(body.phone);
    const password = normalizeString(body.password);

    if (!fullName || fullName.length < 2) {
      return NextResponse.json(
        { error: "fullName is required and must be at least 2 characters." },
        { status: 400 },
      );
    }

    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "A valid email is required." }, { status: 400 });
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "password is required and must be at least 8 characters." },
        { status: 400 },
      );
    }

    await connectToDatabase();

    const existingUser = await UserModel.findOne({ email }).lean();
    if (existingUser) {
      return NextResponse.json({ error: "Email is already registered." }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);

    const user = await UserModel.create({
      email,
      phone: phone || undefined,
      passwordHash,
      role: "customer",
      status: "active",
    });

    await ProfileModel.create({
      userId: user._id,
      fullName,
      preferredLocations: [],
      languages: [],
      verificationStatus: "unverified",
    });

    const response = NextResponse.json(
      {
        message: "Registration successful.",
        data: {
          id: user._id.toString(),
          email: user.email,
          role: user.role,
        },
      },
      { status: 201 },
    );

    await applySessionCookie(response, {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    return response;
  } catch (error) {
    if (error instanceof mongoose.Error && "code" in error && error.code === 11000) {
      return NextResponse.json({ error: "Email is already registered." }, { status: 409 });
    }

    console.error("Register failed", error);
    return NextResponse.json({ error: "Unable to register user." }, { status: 500 });
  }
}
