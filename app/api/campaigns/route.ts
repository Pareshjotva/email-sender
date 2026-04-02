import { NextRequest, NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { Campaign } from "@/lib/models/Campaign";
import { Contact } from "@/lib/models/Contact";
import { auth } from "@/auth";
import { addEmailJob } from "@/lib/queue/emailQueue";

const schema = z.object({
  name: z.string().min(1),
  subject: z.string().min(1),
  body: z.string().min(1),
  senderName: z.string().min(1),
  senderEmail: z.string().email(),
  scheduledAt: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId;

  await connectDB();
  const campaigns = await Campaign.find({ tenantId }).sort({ createdAt: -1 });
  return NextResponse.json(campaigns);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId;

  try {
    const body = await req.json();
    const data = schema.parse(body);
    await connectDB();

    const contacts = await Contact.find({ tenantId }, { email: 1, name: 1 });
    const status = data.scheduledAt ? "scheduled" : "sending";

    const campaign = await Campaign.create({
      ...data,
      tenantId,
      status,
      totalContacts: contacts.length,
      createdBy: (session.user as any).id,
      scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : undefined,
    });

    await addEmailJob({
      tenantId,
      campaignId: campaign._id.toString(),
      contacts: contacts.map((c: any) => ({ email: c.email, name: c.name })),
      subject: data.subject,
      body: data.body,
      senderName: data.senderName,
      senderEmail: data.senderEmail,
      scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : undefined,
    });

    return NextResponse.json(campaign, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
