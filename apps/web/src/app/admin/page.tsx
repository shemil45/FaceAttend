import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GraduationCap, Users, UserCheck, Building2 } from "lucide-react";

export default async function AdminDashboard() {
  const [totalStudents, enrolledStudents, totalFaculty, departments] =
    await Promise.all([
      prisma.student.count(),
      prisma.student.count({ where: { enrollmentStatus: "enrolled" } }),
      prisma.user.count({ where: { role: "faculty" } }),
      prisma.department.count(),
    ]);

  const stats = [
    { label: "Total students",    value: totalStudents,    icon: GraduationCap },
    { label: "Enrolled (face)",   value: enrolledStudents, icon: UserCheck },
    { label: "Faculty accounts",  value: totalFaculty,     icon: Users },
    { label: "Departments",       value: departments,      icon: Building2 },
  ];

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {label}
              </CardTitle>
              <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {value}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}