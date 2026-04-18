import { prisma } from "@/lib/prisma";
import { DepartmentsClient } from "./_client";

export default async function DepartmentsPage() {
  const departments = await prisma.department.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { students: true, subjects: true, users: true } },
    },
  });
  return <DepartmentsClient departments={departments} />;
}
