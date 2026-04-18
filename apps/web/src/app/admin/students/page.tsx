import { prisma } from "@/lib/prisma";
import { StudentsClient } from "./_client";

export default async function StudentsPage() {
  const [students, departments] = await Promise.all([
    prisma.student.findMany({
      orderBy: { rollNumber: "asc" },
      include: { department: { select: { name: true, code: true } } },
      take: 100,
    }),
    prisma.department.findMany({ orderBy: { name: "asc" } }),
  ]);
  return <StudentsClient students={students} departments={departments} />;
}
