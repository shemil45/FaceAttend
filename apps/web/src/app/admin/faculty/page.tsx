import { prisma } from "@/lib/prisma";
import { FacultyClient } from "./_client";

export default async function FacultyPage() {
  const [faculty, departments] = await Promise.all([
    prisma.user.findMany({
      where: { role: { in: ["faculty", "enrollment_officer"] } },
      orderBy: { name: "asc" },
      include: { department: { select: { name: true, code: true } } },
    }),
    prisma.department.findMany({ orderBy: { name: "asc" } }),
  ]);
  return <FacultyClient faculty={faculty} departments={departments} />;
}
