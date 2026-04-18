import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const students = await prisma.student.findMany({
    orderBy: [{ enrollmentStatus: "asc" }, { name: "asc" }],
    include: {
      department: { select: { name: true, code: true } },
      faceEmbeddings: { select: { id: true, createdAt: true } },
    },
  });
  return NextResponse.json(students);
}
