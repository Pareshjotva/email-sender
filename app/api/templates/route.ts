import { NextRequest, NextResponse } from "next/server";
export const dynamic = "force-dynamic";
import { z } from "zod";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { EmailTemplate } from "@/lib/models/EmailTemplate";

const schema = z.object({
  name: z.string().trim().min(1),
  subject: z.string().trim().min(1),
  body: z.string().min(1),
});

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();
  const templates = await EmailTemplate.find({ tenantId: session.user.tenantId }).sort({ updatedAt: -1 });
  return NextResponse.json(templates);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const data = schema.parse(await req.json());
    await connectDB();
    const template = await EmailTemplate.findOneAndUpdate(
      { tenantId: session.user.tenantId, name: data.name },
      { ...data, tenantId: session.user.tenantId, createdBy: session.user.id, updatedAt: new Date() },
      { upsert: true, returnDocument: "after" }
    );
    return NextResponse.json(template, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Request failed" }, { status: 400 });
  }
}
