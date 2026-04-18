import { NextResponse } from "next/server";

import { connectToDatabase } from "@/lib/mongodb";

export async function GET() {
  const timestamp = new Date().toISOString();

  try {
    await connectToDatabase();

    return NextResponse.json({
      status: "ok",
      database: "connected",
      timestamp,
    });
  } catch (error) {
    console.error("Health check failed", error);

    return NextResponse.json(
      {
        status: "degraded",
        database: "disconnected",
        timestamp,
      },
      { status: 503 },
    );
  }
}
