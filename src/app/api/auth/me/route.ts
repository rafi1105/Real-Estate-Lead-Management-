import { NextResponse } from "next/server";

import { requireSession } from "@/lib/auth/access";
import { clearSessionCookie } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb";
import { ProfileModel } from "@/models/Profile";
import { UserModel } from "@/models/User";

export async function GET(request: Request) {
  const auth = await requireSession(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();

    const [user, profile] = await Promise.all([
      UserModel.findById(auth.session.userId)
        .select({ email: 1, phone: 1, role: 1, status: 1, createdAt: 1, lastLoginAt: 1 })
        .lean(),
      ProfileModel.findOne({ userId: auth.session.userId })
        .select({ fullName: 1, avatar: 1, languages: 1, preferredLocations: 1 })
        .lean(),
    ]);

    if (!user) {
      const response = NextResponse.json({ error: "Session no longer valid." }, { status: 401 });
      clearSessionCookie(response);
      return response;
    }

    return NextResponse.json({
      data: {
        id: user._id.toString(),
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
        fullName: profile?.fullName || "",
        avatar: profile?.avatar || "",
        languages: profile?.languages || [],
        preferredLocations: profile?.preferredLocations || [],
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      },
    });
  } catch (error) {
    console.error("Fetch profile failed", error);
    return NextResponse.json({ error: "Unable to fetch user profile." }, { status: 500 });
  }
}
