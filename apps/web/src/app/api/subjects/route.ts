import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  code:         z.string().min(1).max(20),
  name:         z.string().min(2),
  departmentId: z.string().uuid(),
  semester:     z.coerce.number().int().min(1).max(8),
  credits:      z.coerce.number().int().min(1).max(6),
});

export async function GET() {
  const subjects = await prisma.subject.findMany({
    orderBy: { code: "asc" },
    include: { department: { select: { name: true, code: true } } },
  });
  return NextResponse.json(subjects);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = schema.parse(await req.json());
  const subject = await prisma.subject.create({ data: body });
  return NextResponse.json(subject, { status: 201 });
}
