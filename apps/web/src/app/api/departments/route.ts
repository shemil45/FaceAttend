import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(2),
  code: z.string().min(1).max(20).toUpperCase(),
});

export async function GET() {
  const depts = await prisma.department.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json(depts);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = schema.parse(await req.json());
  const dept = await prisma.department.create({ data: body });
  return NextResponse.json(dept, { status: 201 });
}
