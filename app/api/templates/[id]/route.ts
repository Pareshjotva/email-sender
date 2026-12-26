import { NextRequest, NextResponse } from "next/server";
export const dynamic = "force-dynamic";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { EmailTemplate } from "@/lib/models/EmailTemplate";

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  await connectDB();
  const removed = await EmailTemplate.findOneAndDelete({ _id: id, tenantId: session.user.tenantId });
  if (!removed) return NextResponse.json({ error: "Template not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}
