import { NextRequest, NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
import { connectDB } from "@/lib/db";
import { Campaign } from "@/lib/models/Campaign";
import { auth } from "@/auth";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1).optional(),
  subject: z.string().min(1).optional(),
  body: z.string().min(1).optional(),
  senderName: z.string().min(1).optional(),
  senderEmail: z.string().email().optional(),
  scheduledAt: z.string().optional(),
});

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = session.user.tenantId;
  const { id } = await params;

  await connectDB();
  const campaign = await Campaign.findOne({ _id: id, tenantId });
  if (!campaign) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(campaign);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = session.user.tenantId;
  const { id } = await params;

  try {
    const body = await req.json();
    const data = schema.parse(body);
    await connectDB();

    const campaign = await Campaign.findOneAndUpdate(
      { _id: id, tenantId, status: "draft" },
      { ...data, updatedAt: new Date() },
      { returnDocument: "after" }
    );
    if (!campaign) return NextResponse.json({ error: "Not found or not editable" }, { status: 404 });
    return NextResponse.json(campaign);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Request failed" }, { status: 400 });
  }
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = session.user.tenantId;
  const { id } = await params;

  await connectDB();
  const removed = await Campaign.findOneAndDelete({ _id: id, tenantId, status: { $ne: "sending" } });
  if (!removed) return NextResponse.json({ error: "Unavailable or already sending" }, { status: 409 });
  return NextResponse.json({ success: true });
}
