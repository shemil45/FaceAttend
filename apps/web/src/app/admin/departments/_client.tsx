"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { PageHeader } from "@/components/admin/page-header";
import { DataTable } from "@/components/admin/data-table";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader,
  DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

const schema = z.object({
  name: z.string().min(2, "Name required"),
  code: z.string().min(1).max(20),
});
type FormData = z.infer<typeof schema>;

type Dept = {
  id: string; name: string; code: string;
  _count: { students: number; subjects: number; users: number };
};

export function DepartmentsClient({ departments: initial }: { departments: Dept[] }) {
  const router = useRouter();
  const [depts] = useState(initial);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Dept | null>(null);
  const [deleting, setDeleting] = useState<Dept | null>(null);
  const [busy, setBusy] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  function openCreate() { setEditing(null); reset({ name: "", code: "" }); setOpen(true); }
  function openEdit(d: Dept) { setEditing(d); reset({ name: d.name, code: d.code }); setOpen(true); }

  function getErrorMessage(error: unknown) {
    return error instanceof Error ? error.message : "Unknown error";
  }

  async function onSubmit(data: FormData) {
    setBusy(true);
    try {
      const res = await fetch(
        editing ? `/api/departments/${editing.id}` : "/api/departments",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      );
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success(editing ? "Department updated" : "Department created");
      setOpen(false);
      router.refresh();
    } catch (error: unknown) {
      toast.error("Error: " + getErrorMessage(error));
    } finally { setBusy(false); }
  }

  async function onDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/departments/${deleting.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Department deleted");
      setDeleting(null);
      router.refresh();
    } catch (error: unknown) {
      toast.error("Error: " + getErrorMessage(error));
    } finally { setBusy(false); }
  }

  const columns = [
    { key: "name",  label: "Name" },
    { key: "code",  label: "Code", render: (d: Dept) => <Badge variant="outline">{d.code}</Badge> },
    { key: "students", label: "Students", render: (d: Dept) => d._count.students },
    { key: "faculty",  label: "Faculty",  render: (d: Dept) => d._count.users },
    { key: "actions",  label: "",
      render: (d: Dept) => (
        <div className="flex gap-2 justify-end">
          <Button size="icon" variant="ghost" onClick={() => openEdit(d)}>
            <Pencil className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost"
            className="text-destructive hover:text-destructive"
            onClick={() => setDeleting(d)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Departments"
        description="Manage college departments"
        action={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4 mr-2" /> Add department
          </Button>
        }
      />
      <DataTable columns={columns} data={depts} keyField="id" emptyMessage="No departments yet." />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit department" : "New department"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Update the department name or code."
                : "Add a new academic department to organize students, faculty, and subjects."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
            <div>
              <Label>Name</Label>
              <Input {...register("name")} placeholder="Computer Science" className="mt-1" />
              {errors.name && <p className="text-xs text-destructive mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <Label>Code</Label>
              <Input {...register("code")} placeholder="CSE" className="mt-1 uppercase" />
              {errors.code && <p className="text-xs text-destructive mt-1">{errors.code.message}</p>}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={busy}>{busy ? "Saving..." : "Save"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description="This will be blocked if students or subjects are assigned."
        onConfirm={onDelete}
        loading={busy}
      />
    </>
  );
}
