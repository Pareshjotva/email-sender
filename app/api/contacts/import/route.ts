import { NextRequest, NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
import { connectDB } from "@/lib/db";
import { Contact } from "@/lib/models/Contact";
import { auth } from "@/auth";
import Papa from "papaparse";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId;

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });

    const text = await file.text();
    const { data } = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true });

    await connectDB();
    let imported = 0, skipped = 0;

    for (const row of data) {
      const email = row.email || row.Email || row.EMAIL;
      if (!email) { skipped++; continue; }

      const { email: _, name: __, ...rest } = row;
      const customFields = Object.fromEntries(Object.entries(rest).filter(([, v]) => v));

      await Contact.findOneAndUpdate(
        { tenantId, email },
        { tenantId, email, name: row.name || row.Name || "", customFields },
        { upsert: true }
      );
      imported++;
    }

    return NextResponse.json({ imported, skipped });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
