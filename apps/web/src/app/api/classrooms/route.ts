import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  name:     z.string().min(2),
  building: z.string().optional(),
  capacity: z.coerce.number().int().min(1).optional(),
});

export async function GET() {
  const classrooms = await prisma.classroom.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json(classrooms);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = schema.parse(await req.json());
  const classroom = await prisma.classroom.create({ data: body });
  return NextResponse.json(classroom, { status: 201 });
}
