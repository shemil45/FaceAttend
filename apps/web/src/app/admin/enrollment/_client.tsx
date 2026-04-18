"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/admin/page-header";
import { DataTable } from "@/components/admin/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";

type Student = {
  id: string; rollNumber: string; name: string;
  enrollmentStatus: string; semester: number | null; section: string | null;
  department: { name: string; code: string };
  faceEmbeddings: { id: string; createdAt: string }[];
};

const STATUS_VARIANT: Record<string, "default"|"secondary"|"destructive"|"outline"> = {
  enrolled: "default", pending: "secondary", failed: "destructive",
};

export function EnrollmentClient({ students: initial }: { students: Student[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [reEnrolling, setReEnrolling] = useState<string|null>(null);

  const filtered = initial.filter(s =>
    s.name.toLowerCase().includes(query.toLowerCase()) ||
    s.rollNumber.toLowerCase().includes(query.toLowerCase())
  );

  const stats = {
    enrolled: initial.filter(s => s.enrollmentStatus === "enrolled").length,
    pending:  initial.filter(s => s.enrollmentStatus === "pending").length,
    failed:   initial.filter(s => s.enrollmentStatus === "failed").length,
  };

  async function triggerReEnroll(studentId: string) {
    setReEnrolling(studentId);
    try {
      const res = await fetch(`/api/enrollment/${studentId}`, { method: "POST" });
      if (!res.ok) throw new Error("Failed");
      toast.success("Student reset — ready for re-enrollment");
      router.refresh();
    } catch {
      toast.error("Error");
    } finally { setReEnrolling(null); }
  }

  const columns = [
    { key: "rollNumber", label: "Roll no." },
    { key: "name",  label: "Name" },
    { key: "dept",  label: "Dept", render: (s: Student) => s.department.code },
    { key: "status", label: "Status",
      render: (s: Student) => (
        <Badge variant={STATUS_VARIANT[s.enrollmentStatus] ?? "outline"}>
          {s.enrollmentStatus}
        </Badge>
      ),
    },
    { key: "embeddings", label: "Face samples",
      render: (s: Student) => (
        <span className={s.faceEmbeddings.length === 0 ? "text-muted-foreground" : ""}>
          {s.faceEmbeddings.length}
        </span>
      ),
    },
    { key: "actions", label: "",
      render: (s: Student) => (
        <Button size="sm" variant="outline"
          disabled={reEnrolling === s.id}
          onClick={() => triggerReEnroll(s.id)}>
          <RefreshCw className={`h-3 w-3 mr-1.5 ${reEnrolling === s.id ? "animate-spin" : ""}`} />
          Re-enroll
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Enrollment management"
        description={`${stats.enrolled} enrolled · ${stats.pending} pending · ${stats.failed} failed`} />

      {/* Quick stat pills */}
      <div className="flex gap-3 mb-4">
        {[
          { label: "Enrolled",  count: stats.enrolled,  color: "bg-green-100 text-green-800" },
          { label: "Pending",   count: stats.pending,   color: "bg-yellow-100 text-yellow-800" },
          { label: "Failed",    count: stats.failed,    color: "bg-red-100 text-red-800" },
        ].map(({ label, count, color }) => (
          <div key={label} className={`${color} rounded-full px-4 py-1 text-sm font-medium`}>
            {count} {label}
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="relative mb-4 max-w-sm">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search by name or roll..." className="pl-9"
          value={query} onChange={e => setQuery(e.target.value)} />
      </div>

      <DataTable columns={columns} data={filtered} keyField="id"
        emptyMessage="No students match your search." />
    </>
  );
}
