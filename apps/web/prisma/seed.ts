import path from "node:path";
import { existsSync } from "node:fs";
import dotenv from "dotenv";
import type { PrismaClient } from "@prisma/client";
import { UserRole, EnrollmentStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const envPath = [".env.local", ".env"]
  .map((file) => path.join(process.cwd(), file))
  .find((candidate) => existsSync(candidate));

if (envPath) {
  dotenv.config({ path: envPath });
}

let prisma: PrismaClient;

async function getPrisma() {
  if (!prisma) {
    const prismaModule = await import("../src/lib/prisma");
    prisma = prismaModule.prisma;
  }
  return prisma;
}

async function main() {
  const prisma = await getPrisma();
  console.log("🌱 Seeding database...");

  // 1. Department
  const dept = await prisma.department.upsert({
    where: { code: "CSE" },
    update: {},
    create: { name: "Computer Science & Engineering", code: "CSE" },
  });
  console.log("✅ Department:", dept.code);

  // 2. Admin user
  await prisma.user.upsert({
    where: { email: "admin@faceattend.local" },
    update: {},
    create: {
      email: "admin@faceattend.local",
      passwordHash: await bcrypt.hash("Admin@1234", 10),
      name: "Super Admin",
      role: UserRole.admin,
    },
  });

  // 3. Faculty (5 accounts)
  const facultyData = [
    { name: "Dr. Priya Sharma", email: "priya@faceattend.local" },
    { name: "Dr. Ravi Kumar", email: "ravi@faceattend.local" },
    { name: "Prof. Meena Iyer", email: "meena@faceattend.local" },
    { name: "Dr. Arjun Nair", email: "arjun@faceattend.local" },
    { name: "Prof. Divya Pillai", email: "divya@faceattend.local" },
  ];
  const defaultPass = await bcrypt.hash("Faculty@1234", 10);
  const faculty = [];
  for (const f of facultyData) {
    const u = await prisma.user.upsert({
      where: { email: f.email },
      update: {},
      create: {
        ...f,
        passwordHash: defaultPass,
        role: UserRole.faculty,
        departmentId: dept.id,
      },
    });
    faculty.push(u);
  }
  console.log("✅ Faculty: 5 accounts created");

  // 4. Subjects
  const subjectsData = [
    { code: "CS3401", name: "Operating Systems", semester: 3 },
    { code: "CS3402", name: "Database Management", semester: 3 },
    { code: "CS5501", name: "Machine Learning", semester: 5 },
    { code: "CS5502", name: "Computer Networks", semester: 5 },
    { code: "CS7601", name: "Distributed Systems", semester: 7 },
  ];
  const subjects = [];
  for (const s of subjectsData) {
    const subj = await prisma.subject.upsert({
      where: { code: s.code },
      update: {},
      create: { ...s, departmentId: dept.id, credits: 4 },
    });
    subjects.push(subj);
  }
  console.log("✅ Subjects: 5 created");

  // 5. Classrooms (3)
  const classroomsData = [
    { name: "Block A - 101", building: "Block A", capacity: 60 },
    { name: "Block A - 201", building: "Block A", capacity: 60 },
    { name: "Block B - 301", building: "Block B", capacity: 80 },
  ];
  const classrooms = [];
  for (const c of classroomsData) {
    const existing = await prisma.classroom.findFirst({ where: { name: c.name } });
    if (existing) {
      classrooms.push(existing);
      continue;
    }
    classrooms.push(await prisma.classroom.create({ data: c }));
  }
  console.log("✅ Classrooms: 3 created");

  // 6. Students (30 — sections A and B)
  for (let i = 1; i <= 30; i++) {
    const section = i <= 15 ? "A" : "B";
    const roll = `21CS${String(i).padStart(3, "0")}`;
    await prisma.student.upsert({
      where: { rollNumber: roll },
      update: {},
      create: {
        rollNumber: roll,
        name: `Student ${i}`,
        email: `student${i}@college.edu`,
        departmentId: dept.id,
        semester: 3,
        section,
        enrollmentStatus: EnrollmentStatus.pending,
      },
    });
  }
  console.log("✅ Students: 30 created (15 sec A, 15 sec B)");

  // 7. Timetable slots (sample — Mon to Fri)
  const days = [0, 1, 2, 3, 4];
  for (let i = 0; i < 5; i++) {
    const existing = await prisma.timetableSlot.findFirst({
      where: {
        subjectId: subjects[i].id,
        facultyId: faculty[i].id,
        dayOfWeek: days[i],
        section: "A",
      },
    });
    if (existing) continue;
    await prisma.timetableSlot.create({
      data: {
        subjectId: subjects[i].id,
        facultyId: faculty[i].id,
        classroomId: classrooms[i % 3].id,
        dayOfWeek: days[i],
        startTime: new Date("1970-01-01T09:00:00Z"),
        endTime: new Date("1970-01-01T10:00:00Z"),
        academicYear: "2024-2025",
        section: "A",
      },
    });
  }
  console.log("✅ Timetable: 5 slots created");
  console.log("\n🎉 Seed complete!");
  console.log("   Admin login: admin@faceattend.local / Admin@1234");
  console.log("   Faculty login: priya@faceattend.local / Faculty@1234");
}

main()
  .catch(console.error)
  .finally(() => prisma?.$disconnect());
