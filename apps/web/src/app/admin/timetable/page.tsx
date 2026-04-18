import { prisma } from "@/lib/prisma";
import { TimetableClient } from "./_client";

export default async function TimetablePage() {
  const [slotRecords, subjects, faculty, classrooms] = await Promise.all([
    prisma.timetableSlot.findMany({
      where: { academicYear: "2024-2025" },
      include: {
        subject:   { select: { name: true, code: true } },
        faculty:   { select: { name: true } },
        classroom: { select: { name: true } },
      },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    }),
    prisma.subject.findMany({ orderBy: { code: "asc" } }),
    prisma.user.findMany({
      where: { role: "faculty", isActive: true }, orderBy: { name: "asc" },
    }),
    prisma.classroom.findMany({ orderBy: { name: "asc" } }),
  ]);
  const slots = slotRecords.map((slot) => ({
    ...slot,
    section: slot.section ?? "",
    academicYear: slot.academicYear ?? "2024-2025",
    startTime: slot.startTime.toISOString(),
    endTime: slot.endTime.toISOString(),
  }));
  return <TimetableClient slots={slots} subjects={subjects} faculty={faculty} classrooms={classrooms} />;
}
