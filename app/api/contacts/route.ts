import { NextRequest, NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { Contact } from "@/lib/models/Contact";
import { auth } from "@/auth";

const schema = z.object({
  email: z.string().email(),
  name: z.string().optional(),
  customFields: z.record(z.string(), z.string()).optional(),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId;

  const { searchParams } = new URL(req.url);
  const page = Number(searchParams.get("page") || 1);
  const limit = Number(searchParams.get("limit") || 50);

  await connectDB();
  const [contacts, total] = await Promise.all([
    Contact.find({ tenantId }).skip((page - 1) * limit).limit(limit).sort({ createdAt: -1 }),
    Contact.countDocuments({ tenantId }),
  ]);
  return NextResponse.json({ contacts, total, page, pages: Math.ceil(total / limit) });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId;

  try {
    const body = await req.json();
    const data = schema.parse(body);
    await connectDB();

    const contact = await Contact.findOneAndUpdate(
      { tenantId, email: data.email },
      { ...data, tenantId },
      { upsert: true, new: true }
    );
    return NextResponse.json(contact, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
