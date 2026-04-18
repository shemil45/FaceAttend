"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { PageHeader } from "@/components/admin/page-header";
import { DataTable } from "@/components/admin/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Plus, MoreHorizontal, UserX, UserCheck } from "lucide-react";
import { toast } from "sonner";

const createSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  departmentId: z.string().uuid("Select department"),
  role: z.enum(["faculty", "enrollment_officer"]),
});
type CreateData = z.infer<typeof createSchema>;

type Dept = { id: string; name: string; code: string };
type FacultyMember = {
  id: string; name: string; email: string; role: string;
  isActive: boolean; department: { name: string; code: string } | null;
};
type Role = CreateData["role"];

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown error";
}

export function FacultyClient({
  faculty: initial, departments,
}: { faculty: FacultyMember[]; departments: Dept[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [createdCreds, setCreatedCreds] = useState<{email:string;password:string}|null>(null);

  const { register, handleSubmit, reset, setValue, formState: { errors } } =
    useForm<CreateData>({ resolver: zodResolver(createSchema), defaultValues: { role: "faculty" } });

  async function onCreate(data: CreateData) {
    setBusy(true);
    try {
      const res = await fetch("/api/faculty", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      const result = await res.json();
      setCreatedCreds({ email: result.email, password: result.tempPassword });
      setOpen(false);
      reset();
      router.refresh();
    } catch (error: unknown) {
      toast.error("Error: " + getErrorMessage(error));
    } finally { setBusy(false); }
  }

  async function toggleActive(member: FacultyMember) {
    try {
      const res = await fetch(`/api/faculty/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: member.name,
          departmentId: departments.find(d => d.name === member.department?.name)?.id ?? "",
          role: member.role,
          isActive: !member.isActive,
        }),
      });
      if (!res.ok) throw new Error("Update failed");
      toast.success(member.isActive ? "Account deactivated" : "Account reactivated");
      router.refresh();
    } catch (error: unknown) {
      toast.error("Error: " + getErrorMessage(error));
    }
  }

  const columns = [
    { key: "name",  label: "Name" },
    { key: "email", label: "Email" },
    { key: "role",  label: "Role",
      render: (f: FacultyMember) => (
        <Badge variant={f.role === "faculty" ? "default" : "secondary"}>
          {f.role === "enrollment_officer" ? "Enrollment Officer" : "Faculty"}
        </Badge>
      ),
    },
    { key: "dept",  label: "Department", render: (f: FacultyMember) => f.department?.name ?? "-" },
    { key: "status", label: "Status",
      render: (f: FacultyMember) => (
        <Badge variant={f.isActive ? "outline" : "destructive"}>
          {f.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    { key: "actions", label: "",
      render: (f: FacultyMember) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost"><MoreHorizontal className="h-4 w-4" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => toggleActive(f)}>
              {f.isActive
                ? <><UserX className="h-4 w-4 mr-2" />Deactivate</>
                : <><UserCheck className="h-4 w-4 mr-2" />Reactivate</>}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Faculty" description="Manage faculty accounts"
        action={<Button onClick={() => { reset(); setOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />Add faculty
        </Button>} />
      <DataTable columns={columns} data={initial} keyField="id" />

      {/* Create dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add faculty account</DialogTitle>
            <DialogDescription>
              Create a faculty or enrollment officer account and assign it to a department.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onCreate)} className="space-y-4 mt-2">
            <div><Label>Full name</Label><Input {...register("name")} className="mt-1" />
              {errors.name && <p className="text-xs text-destructive mt-1">{errors.name.message}</p>}</div>
            <div><Label>Email</Label><Input type="email" {...register("email")} className="mt-1" />
              {errors.email && <p className="text-xs text-destructive mt-1">{errors.email.message}</p>}</div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Department</Label>
                <Select onValueChange={v => setValue("departmentId", v)}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    {departments.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                {errors.departmentId && <p className="text-xs text-destructive mt-1">{errors.departmentId.message}</p>}</div>
              <div>
                <Label>Role</Label>
                <Select defaultValue="faculty" onValueChange={(value) => setValue("role", value as Role)}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="faculty">Faculty</SelectItem>
                    <SelectItem value="enrollment_officer">Enrollment Officer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={busy}>{busy ? "Creating..." : "Create account"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Temp password reveal dialog */}
      <Dialog open={!!createdCreds} onOpenChange={() => setCreatedCreds(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Account created — share credentials</DialogTitle>
            <DialogDescription>
              These temporary credentials should be shared securely with the newly created staff member.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            <p className="text-sm text-muted-foreground">Share these with the faculty member. They will be prompted to change their password on first login.</p>
            <div className="bg-muted rounded-md p-3 font-mono text-sm space-y-1">
              <div>Email: {createdCreds?.email}</div>
              <div>Password: {createdCreds?.password}</div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setCreatedCreds(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
