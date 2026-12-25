import { NextRequest, NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
import { connectDB } from "@/lib/db";
import { Contact } from "@/lib/models/Contact";
import { auth } from "@/auth";
import { z } from "zod";

const schema = z.object({
  email: z.string().email().optional(),
  name: z.string().optional(),
  customFields: z.record(z.string(), z.string()).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = session.user.tenantId;
  const { id } = await params;

  try {
    const body = await req.json();
    const data = schema.parse(body);
    await connectDB();
    const contact = await Contact.findOneAndUpdate({ _id: id, tenantId }, data, { returnDocument: "after" });
    if (!contact) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(contact);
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
  await Contact.findOneAndDelete({ _id: id, tenantId });
  return NextResponse.json({ success: true });
}
