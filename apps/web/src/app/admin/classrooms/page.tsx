import { prisma } from "@/lib/prisma";
import { ClassroomsClient } from "./_client";

export default async function ClassroomsPage() {
  const classrooms = await prisma.classroom.findMany({ orderBy: { name: "asc" } });
  return <ClassroomsClient classrooms={classrooms} />;
}
