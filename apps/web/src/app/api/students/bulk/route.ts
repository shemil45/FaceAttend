import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const rowSchema = z.object({
  roll_number:   z.string().min(1),
  name:          z.string().min(2),
  email:         z.string().email().optional().or(z.literal("")).optional(),
  department:    z.string().min(1), // code e.g. "CSE"
  semester:      z.coerce.number().int().min(1).max(8).optional(),
  section:       z.string().max(5).optional(),
});

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { rows } = await req.json() as { rows: unknown[] };
  if (!rows?.length)
    return NextResponse.json({ error: "No rows received" }, { status: 400 });

  // Fetch all departments once
  const departments = await prisma.department.findMany();
  const deptMap = Object.fromEntries(departments.map(d => [d.code.toUpperCase(), d.id]));

  const results = { created: 0, skipped: 0, errors: [] as string[] };

  for (let i = 0; i < rows.length; i++) {
    try {
      const row = rowSchema.parse(rows[i]);
      const departmentId = deptMap[row.department.toUpperCase()];
      if (!departmentId) { results.errors.push(`Row ${i+1}: unknown department "${row.department}"`); results.skipped++; continue; }

      await prisma.student.upsert({
        where: { rollNumber: row.roll_number },
        create: {
          rollNumber: row.roll_number, name: row.name,
          email: row.email || undefined,
          departmentId, semester: row.semester, section: row.section,
        },
        update: { name: row.name, departmentId, semester: row.semester, section: row.section },
      });
      results.created++;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Unknown error";
      results.errors.push(`Row ${i+1}: ${message}`);
      results.skipped++;
    }
  }

  return NextResponse.json(results, { status: 207 });
}
