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
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

const schema = z.object({
  code:         z.string().min(1),
  name:         z.string().min(2),
  departmentId: z.string().uuid("Select a department"),
  semester:     z.coerce.number().int().min(1).max(8),
  credits:      z.coerce.number().int().min(1).max(6),
});
type FormData = z.infer<typeof schema>;
type Dept = { id: string; name: string; code: string };
type Subject = {
  id: string; code: string; name: string;
  semester: number | null; credits: number | null;
  department: { name: string; code: string };
};
type SubjectFormInput = z.input<typeof schema>;
type SubjectFormData = z.output<typeof schema>;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown error";
}

export function SubjectsClient({
  subjects: initial, departments,
}: { subjects: Subject[]; departments: Dept[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [deleting, setDeleting] = useState<Subject | null>(null);
  const [busy, setBusy] = useState(false);

  const { register, handleSubmit, reset, setValue, formState: { errors } } =
    useForm<SubjectFormInput, undefined, SubjectFormData>({ resolver: zodResolver(schema) });

  function openCreate() {
    setEditing(null);
    reset({ code: "", name: "", departmentId: "", semester: 1, credits: 4 });
    setOpen(true);
  }
  function openEdit(s: Subject) {
    setEditing(s);
    reset({
      code: s.code, name: s.name,
      departmentId: departments.find(d => d.name === s.department.name)?.id ?? "",
      semester: s.semester ?? 1, credits: s.credits ?? 4,
    });
    setOpen(true);
  }

  async function onSubmit(data: FormData) {
    setBusy(true);
    try {
      const res = await fetch(
        editing ? `/api/subjects/${editing.id}` : "/api/subjects",
        { method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data) }
      );
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success(editing ? "Subject updated" : "Subject created");
      setOpen(false); router.refresh();
    } catch (error: unknown) {
      toast.error("Error: " + getErrorMessage(error));
    } finally { setBusy(false); }
  }

  async function onDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/subjects/${deleting.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Subject deleted");
      setDeleting(null); router.refresh();
    } catch (error: unknown) {
      toast.error("Error: " + getErrorMessage(error));
    } finally { setBusy(false); }
  }

  const columns = [
    { key: "code", label: "Code", render: (s: Subject) => <Badge variant="outline">{s.code}</Badge> },
    { key: "name", label: "Name" },
    { key: "dept", label: "Department", render: (s: Subject) => s.department.name },
    { key: "semester", label: "Sem", render: (s: Subject) => s.semester ?? "-" },
    { key: "credits",  label: "Credits", render: (s: Subject) => s.credits ?? "-" },
    { key: "actions", label: "",
      render: (s: Subject) => (
        <div className="flex gap-2 justify-end">
          <Button size="icon" variant="ghost" onClick={() => openEdit(s)}><Pencil className="h-4 w-4" /></Button>
          <Button size="icon" variant="ghost"
            className="text-destructive hover:text-destructive"
            onClick={() => setDeleting(s)}><Trash2 className="h-4 w-4" /></Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Subjects" description="Manage academic subjects"
        action={<Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" />Add subject</Button>} />
      <DataTable columns={columns} data={initial} keyField="id" />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit subject" : "New subject"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Update the subject code, name, department, semester, or credits."
                : "Create a subject so it can be assigned to faculty and timetable slots."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Code</Label>
                <Input {...register("code")} placeholder="CS3401" className="mt-1" />
                {errors.code && <p className="text-xs text-destructive mt-1">{errors.code.message}</p>}
              </div>
              <div>
                <Label>Credits</Label>
                <Input type="number" {...register("credits")} className="mt-1" min={1} max={6} />
              </div>
            </div>
            <div>
              <Label>Name</Label>
              <Input {...register("name")} placeholder="Operating Systems" className="mt-1" />
              {errors.name && <p className="text-xs text-destructive mt-1">{errors.name.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Department</Label>
                <Select
                  key={editing?.id ?? "new-subject"}
                  onValueChange={(value) => setValue("departmentId", value)}
                  defaultValue={(editing
                    ? departments.find((d) => d.name === editing.department.name)?.id
                    : "") ?? ""}
                >
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    {departments.map(d => (
                      <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.departmentId && <p className="text-xs text-destructive mt-1">{errors.departmentId.message}</p>}
              </div>
              <div>
                <Label>Semester</Label>
                <Input type="number" {...register("semester")} className="mt-1" min={1} max={8} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={busy}>{busy ? "Saving..." : "Save"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deleting} onOpenChange={o => !o && setDeleting(null)}
        title={`Delete ${deleting?.name}?`} onConfirm={onDelete} loading={busy} />
    </>
  );
}
