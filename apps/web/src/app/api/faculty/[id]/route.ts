import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  name:         z.string().min(2),
  departmentId: z.string().uuid(),
  role:         z.enum(["faculty", "enrollment_officer"]),
  isActive:     z.boolean(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = schema.parse(await req.json());
  const user = await prisma.user.update({ where: { id }, data: body });
  return NextResponse.json(user);
}
