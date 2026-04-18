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
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

const schema = z.object({
  name: z.string().min(2),
  building: z.string(),
  capacity: z.string(),
});
type FormData = z.infer<typeof schema>;
type Room = { id: string; name: string; building: string | null; capacity: number | null };

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown error";
}

export function ClassroomsClient({ classrooms: initial }: { classrooms: Room[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Room | null>(null);
  const [deleting, setDeleting] = useState<Room | null>(null);
  const [busy, setBusy] = useState(false);

  const { register, handleSubmit, reset } =
    useForm<FormData>({ resolver: zodResolver(schema) });

  function openCreate() { setEditing(null); reset({ name: "", building: "", capacity: "" }); setOpen(true); }
  function openEdit(r: Room) { setEditing(r); reset({ name: r.name, building: r.building ?? "", capacity: r.capacity ? String(r.capacity) : "" }); setOpen(true); }

  async function onSubmit(data: FormData) {
    setBusy(true);
    try {
      const capacity = data.capacity ? parseInt(data.capacity) : null;
      const body = JSON.stringify({ name: data.name, building: data.building || null, capacity });
      const res = await fetch(
        editing ? `/api/classrooms/${editing.id}` : "/api/classrooms",
        { method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body }
      );
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success(editing ? "Classroom updated" : "Classroom created");
      setOpen(false); router.refresh();
    } catch (error: unknown) {
      toast.error("Error: " + getErrorMessage(error));
    } finally { setBusy(false); }
  }

  async function onDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/classrooms/${deleting.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Classroom deleted");
      setDeleting(null); router.refresh();
    } catch (error: unknown) {
      toast.error("Error: " + getErrorMessage(error));
    } finally { setBusy(false); }
  }

  const columns = [
    { key: "name",     label: "Name" },
    { key: "building", label: "Building", render: (r: Room) => r.building ?? "-" },
    { key: "capacity", label: "Capacity",  render: (r: Room) => r.capacity ?? "-" },
    { key: "actions",  label: "",
      render: (r: Room) => (
        <div className="flex gap-2 justify-end">
          <Button size="icon" variant="ghost" onClick={() => openEdit(r)}><Pencil className="h-4 w-4" /></Button>
          <Button size="icon" variant="ghost"
            className="text-destructive hover:text-destructive"
            onClick={() => setDeleting(r)}><Trash2 className="h-4 w-4" /></Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Classrooms" description="Manage teaching spaces"
        action={<Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" />Add classroom</Button>} />
      <DataTable columns={columns} data={initial} keyField="id" />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit classroom" : "New classroom"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Update the classroom name, building, or seating capacity."
                : "Create a classroom record for timetable and space management."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
            <div><Label>Name</Label><Input {...register("name")} placeholder="Block A - 101" className="mt-1" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Building</Label><Input {...register("building")} placeholder="Block A" className="mt-1" /></div>
              <div><Label>Capacity</Label><Input type="number" {...register("capacity")} className="mt-1" /></div>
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
