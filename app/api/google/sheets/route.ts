import { NextRequest, NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
import { auth } from "@/auth";
import { listSpreadsheets, getSheetData } from "@/lib/services/googleService";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = session.user.tenantId;

  const spreadsheetId = req.nextUrl.searchParams.get("spreadsheetId");
  const range = req.nextUrl.searchParams.get("range") || "Sheet1";

  try {
    if (spreadsheetId) {
      const rows = await getSheetData(tenantId, spreadsheetId, range);
      return NextResponse.json({ rows });
    }
    const files = await listSpreadsheets(tenantId);
    return NextResponse.json({ files });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Request failed" }, { status: 400 });
  }
}
