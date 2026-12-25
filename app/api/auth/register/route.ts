import { NextRequest, NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/User";

const schema = z.object({
  name: z.string().min(2),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(6),
  tenantId: z.string().trim().min(3).max(100),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = schema.parse(body);
    await connectDB();

    await User.init();
    if (await User.exists({ tenantId: data.tenantId })) return NextResponse.json({ error: "Company ID already registered" }, { status: 409 });
    const exists = await User.findOne({ email: data.email });
    if (exists) return NextResponse.json({ error: "Email already registered" }, { status: 400 });

    const hashed = await bcrypt.hash(data.password, 12);
    const user = await User.create({ ...data, password: hashed, role: "tenant_admin" });

    return NextResponse.json({ id: user._id, email: user.email, tenantId: user.tenantId }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && "code" in err && err.code === 11000) return NextResponse.json({ error: "Email or company already registered" }, { status: 409 });
    return NextResponse.json({ error: "Check registration details" }, { status: 400 });
  }
}
