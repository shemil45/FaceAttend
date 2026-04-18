import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import bcrypt from "bcryptjs";

const schema = z.object({
  name:         z.string().min(2),
  email:        z.string().email(),
  departmentId: z.string().uuid(),
  role:         z.enum(["faculty", "enrollment_officer"]),
});

export async function GET() {
  const faculty = await prisma.user.findMany({
    where: { role: { in: ["faculty", "enrollment_officer"] } },
    orderBy: { name: "asc" },
    include: { department: { select: { name: true, code: true } } },
  });
  return NextResponse.json(faculty);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = schema.parse(await req.json());
  // Auto-generate a temporary password
  const tempPassword = Math.random().toString(36).slice(-10) + "A1!";
  const passwordHash = await bcrypt.hash(tempPassword, 10);

  const user = await prisma.user.create({
    data: { ...body, passwordHash },
  });

  // In production: send tempPassword by email here
  return NextResponse.json({ ...user, tempPassword }, { status: 201 });
}
