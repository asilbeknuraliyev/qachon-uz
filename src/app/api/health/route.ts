import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "qachon-uz",
    timestamp: new Date().toISOString(),
  });
}
