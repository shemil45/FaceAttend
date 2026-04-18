import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  rollNumber:   z.string().min(1),
  name:         z.string().min(2),
  email:        z.string().email().optional().or(z.literal("")),
  departmentId: z.string().uuid(),
  semester:     z.coerce.number().int().min(1).max(8).optional(),
  section:      z.string().max(5).optional(),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("q");
  const students = await prisma.student.findMany({
    where: search ? {
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { rollNumber: { contains: search, mode: "insensitive" } },
      ],
    } : undefined,
    orderBy: { rollNumber: "asc" },
    include: { department: { select: { name: true, code: true } } },
    take: 100,
  });
  return NextResponse.json(students);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = schema.parse(await req.json());
  const student = await prisma.student.create({
    data: { ...body, email: body.email || undefined },
  });
  return NextResponse.json(student, { status: 201 });
}
