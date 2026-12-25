import { NextRequest, NextResponse } from "next/server";
export const dynamic = "force-dynamic";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { SenderEmail } from "@/lib/models/SenderEmail";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = session.user.tenantId;
  await connectDB();
  const emails = await SenderEmail.find({ tenantId }).sort({ createdAt: -1 });
  return NextResponse.json(emails);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = session.user.tenantId;
  try {
    const data = schema.parse(await req.json());
    await connectDB();
    const sender = await SenderEmail.create({ ...data, tenantId });
    return NextResponse.json(sender, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Request failed" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = session.user.tenantId;
  const { id } = await req.json();
  await connectDB();
  await SenderEmail.findOneAndDelete({ _id: id, tenantId });
  return NextResponse.json({ success: true });
}
