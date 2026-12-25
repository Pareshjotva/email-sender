import { NextRequest, NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
import { connectDB } from "@/lib/db";
import { Contact } from "@/lib/models/Contact";
import { auth } from "@/auth";
import { z } from "zod";
import Papa from "papaparse";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = session.user.tenantId;

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });

    const text = await file.text();
    const { data } = Papa.parse<Record<string, string>>(text, { header: true, transformHeader: h => h.trim().toLowerCase(), skipEmptyLines: true });

    await connectDB();
    let imported = 0, skipped = 0;

    for (const row of data) {
      const email = row.email?.trim().toLowerCase();
      if (!z.email().safeParse(email).success) { skipped++; continue; }
      const customFields = Object.fromEntries(Object.entries(row).filter(([key, value]) =>
        value && !["email", "name", "__proto__", "constructor", "prototype"].includes(key)
        && !key.startsWith("$") && !key.includes(".")));

      await Contact.findOneAndUpdate(
        { tenantId, email },
        { tenantId, email, name: row.name || row.Name || "", customFields },
        { upsert: true }
      );
      imported++;
    }

    return NextResponse.json({ imported, skipped });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Request failed" }, { status: 400 });
  }
}
