import { prisma } from "@/lib/prisma";
import { SubjectsClient } from "./_client";

export default async function SubjectsPage() {
  const [subjects, departments] = await Promise.all([
    prisma.subject.findMany({
      orderBy: { code: "asc" },
      include: { department: { select: { name: true, code: true } } },
    }),
    prisma.department.findMany({ orderBy: { name: "asc" } }),
  ]);
  return <SubjectsClient subjects={subjects} departments={departments} />;
}
