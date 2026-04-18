import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _: Request,
  { params }: { params: Promise<{ studentId: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !["admin", "enrollment_officer"].includes(session.user.role))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { studentId } = await params;

  // Delete existing embeddings and reset status to pending
  await prisma.$transaction([
    prisma.faceEmbedding.deleteMany({ where: { studentId } }),
    prisma.student.update({
      where: { id: studentId },
      data: { enrollmentStatus: "pending" },
    }),
  ]);

  return NextResponse.json({ success: true, message: "Student queued for re-enrollment" });
}
