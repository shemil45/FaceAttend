import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  subjectId:    z.string().uuid(),
  facultyId:    z.string().uuid(),
  classroomId:  z.string().uuid(),
  dayOfWeek:    z.coerce.number().int().min(0).max(6),
  startTime:    z.string().regex(/^\d{2}:\d{2}$/),
  endTime:      z.string().regex(/^\d{2}:\d{2}$/),
  section:      z.string().max(5),
  academicYear: z.string().min(4),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const academicYear = searchParams.get("year") ?? "2024-2025";
  const slots = await prisma.timetableSlot.findMany({
    where: { academicYear },
    include: {
      subject:   { select: { name: true, code: true } },
      faculty:   { select: { name: true } },
      classroom: { select: { name: true } },
    },
    orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
  });
  return NextResponse.json(slots);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = schema.parse(await req.json());

  // Build ISO date strings for time comparison
  const toTime = (t: string) => new Date(`1970-01-01T${t}:00Z`);
  const newStart = toTime(body.startTime);
  const newEnd   = toTime(body.endTime);

  if (newEnd <= newStart)
    return NextResponse.json({ error: "End time must be after start time" }, { status: 400 });

  // Conflict detection: same day, overlapping time, same faculty OR same classroom
  const conflicts = await prisma.timetableSlot.findMany({
    where: {
      dayOfWeek:    body.dayOfWeek,
      academicYear: body.academicYear,
      OR: [{ facultyId: body.facultyId }, { classroomId: body.classroomId }],
    },
    include: { subject: true, faculty: true, classroom: true },
  });

  for (const slot of conflicts) {
    const slotStart = new Date(slot.startTime);
    const slotEnd   = new Date(slot.endTime);
    const overlaps  = newStart < slotEnd && newEnd > slotStart;
    if (overlaps) {
      const who = slot.facultyId === body.facultyId
        ? `Faculty: ${slot.faculty.name}` : `Classroom: ${slot.classroom.name}`;
      return NextResponse.json(
        { error: `Conflict: ${who} is already booked ${body.startTime}–${body.endTime} on this day (${slot.subject.name})` },
        { status: 409 }
      );
    }
  }

  const slot = await prisma.timetableSlot.create({
    data: {
      ...body,
      startTime: toTime(body.startTime),
      endTime:   toTime(body.endTime),
    },
    include: {
      subject:   { select: { name: true, code: true } },
      faculty:   { select: { name: true } },
      classroom: { select: { name: true } },
    },
  });
  return NextResponse.json(slot, { status: 201 });
}
