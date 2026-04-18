import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(2),
  code: z.string().min(1).max(20).toUpperCase(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const body = schema.parse(await req.json());
  const dept = await prisma.department.update({
    where: { id }, data: body,
  });
  return NextResponse.json(dept);
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  // Guard: block if students/subjects exist
  const [students, subjects] = await Promise.all([
    prisma.student.count({ where: { departmentId: id } }),
    prisma.subject.count({ where: { departmentId: id } }),
  ]);
  if (students > 0 || subjects > 0)
    return NextResponse.json(
      { error: "Cannot delete: department has students or subjects assigned." },
      { status: 409 }
    );

  await prisma.department.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
