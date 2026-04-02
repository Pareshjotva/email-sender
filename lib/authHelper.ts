import { auth } from "@/auth";
import { NextResponse } from "next/server";

export async function getTenantId(): Promise<string> {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  return (session.user as any).tenantId;
}

export async function requireAuth() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return null;
}
