import { prisma } from "@/lib/prisma";
import { EnrollmentClient } from "./_client";

export default async function EnrollmentPage() {
  const studentRecords = await prisma.student.findMany({
    orderBy: [{ enrollmentStatus: "asc" }, { name: "asc" }],
    include: {
      department: { select: { name: true, code: true } },
      faceEmbeddings: { select: { id: true, createdAt: true } },
    },
  });
  const students = studentRecords.map((student) => ({
    ...student,
    faceEmbeddings: student.faceEmbeddings.map((embedding) => ({
      ...embedding,
      createdAt: embedding.createdAt.toISOString(),
    })),
  }));
  return <EnrollmentClient students={students} />;
}
