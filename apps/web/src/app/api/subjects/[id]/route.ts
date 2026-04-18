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

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = schema.parse(await req.json());
  const subject = await prisma.subject.update({ where: { id }, data: body });
  return NextResponse.json(subject);
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.subject.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
