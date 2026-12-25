import { NextRequest, NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { Campaign } from "@/lib/models/Campaign";
import { Contact } from "@/lib/models/Contact";
import { auth } from "@/auth";

const schema = z.object({
  name: z.string().min(1),
  subject: z.string().min(1),
  body: z.string().min(1),
  senderName: z.string().min(1),
  senderEmail: z.string().email(),
  scheduledAt: z.string().datetime({ offset: true }).refine(value => Date.parse(value) > Date.now(), "Select a future time").optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = session.user.tenantId;

  await connectDB();
  const campaigns = await Campaign.find({ tenantId }).sort({ createdAt: -1 });
  return NextResponse.json(campaigns);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = session.user.tenantId;

  try {
    const body = await req.json();
    const data = schema.parse(body);
    await connectDB();

    const contacts = await Contact.find({ tenantId }, { email: 1, name: 1 });
    if (!contacts.length) return NextResponse.json({ error: "Add contacts first" }, { status: 400 });
    const status = data.scheduledAt ? "scheduled" : "queued";

    const campaign = await Campaign.create({
      ...data,
      tenantId,
      status,
      recipients: contacts.map(({ email, name }) => ({ email, name })),
      totalContacts: contacts.length,
      createdBy: session.user.id,
      scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : undefined,
    });

    return NextResponse.json(campaign.toObject({ useProjection: true }), { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Request failed" }, { status: 400 });
  }
}
