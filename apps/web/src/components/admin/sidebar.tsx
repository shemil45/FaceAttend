"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard, Building2, Users, GraduationCap,
  BookOpen, DoorOpen, CalendarDays, UserCheck, BarChart3,
  LogOut, Camera,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/admin",              label: "Dashboard",   icon: LayoutDashboard },
  { href: "/admin/departments",  label: "Departments", icon: Building2 },
  { href: "/admin/faculty",      label: "Faculty",     icon: Users },
  { href: "/admin/students",     label: "Students",    icon: GraduationCap },
  { href: "/admin/subjects",     label: "Subjects",    icon: BookOpen },
  { href: "/admin/classrooms",   label: "Classrooms",  icon: DoorOpen },
  { href: "/admin/timetable",    label: "Timetable",   icon: CalendarDays },
  { href: "/admin/enrollment",   label: "Enrollment",  icon: UserCheck },
  { href: "/admin/reports",      label: "Reports",     icon: BarChart3 },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <div className="flex flex-col h-full p-4">
      <div className="mb-8">
        <div className="flex items-center gap-2">
          <Camera className="h-6 w-6" />
          <div>
            <div className="font-bold text-lg">FaceAttend</div>
            <div className="text-xs text-muted-foreground">Admin</div>
          </div>
        </div>
      </div>

      <nav className="flex-1">
        <div className="space-y-2">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(href);
            return (
              <Link key={href} href={href}>
                <Button
                  variant={active ? "default" : "ghost"}
                  className="w-full justify-start"
                >
                  <Icon className="h-4 w-4 mr-2" />
                  {label}
                </Button>
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="border-t pt-4">
        <Button
          variant="ghost"
          className="w-full justify-start text-destructive hover:text-destructive"
          onClick={() => signOut({ callbackUrl: "/login" })}
        >
          <LogOut className="h-4 w-4 mr-2" />
          Sign out
        </Button>
      </div>
    </div>
  );
}