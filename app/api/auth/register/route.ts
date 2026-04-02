import { NextRequest, NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/User";

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  tenantId: z.string().min(3),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = schema.parse(body);
    await connectDB();

    const exists = await User.findOne({ email: data.email });
    if (exists) return NextResponse.json({ error: "Email already registered" }, { status: 400 });

    const hashed = await bcrypt.hash(data.password, 12);
    const user = await User.create({ ...data, password: hashed, role: "tenant_admin" });

    return NextResponse.json({ id: user._id, email: user.email, tenantId: user.tenantId }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
