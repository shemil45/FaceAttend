"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert } from "@/components/ui/alert";
import { Plus, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];

const schema = z.object({
  subjectId:    z.string().uuid("Select subject"),
  facultyId:    z.string().uuid("Select faculty"),
  classroomId:  z.string().uuid("Select classroom"),
  dayOfWeek:    z.coerce.number().int().min(0).max(6),
  startTime:    z.string().regex(/^\d{2}:\d{2}$/, "HH:MM format"),
  endTime:      z.string().regex(/^\d{2}:\d{2}$/, "HH:MM format"),
  section:      z.string().min(1, "Section required"),
  academicYear: z.string().default("2024-2025"),
});
type FormData = z.infer<typeof schema>;

type Slot = {
  id: string; dayOfWeek: number; startTime: string; endTime: string;
  section: string; academicYear: string;
  subject: { name: string; code: string };
  faculty: { name: string };
  classroom: { name: string };
};
type SubjectOption = { id: string; code: string; name: string };
type FacultyOption = { id: string; name: string };
type ClassroomOption = { id: string; name: string };
type TimetableFormInput = z.input<typeof schema>;
type TimetableFormData = z.output<typeof schema>;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown error";
}

// Color pool for subject cards in the grid
const SLOT_COLORS = [
  "bg-blue-50 border-blue-200 text-blue-800",
  "bg-purple-50 border-purple-200 text-purple-800",
  "bg-green-50 border-green-200 text-green-800",
  "bg-amber-50 border-amber-200 text-amber-800",
  "bg-pink-50 border-pink-200 text-pink-800",
  "bg-teal-50 border-teal-200 text-teal-800",
];

export function TimetableClient({
  slots: initial, subjects, faculty, classrooms,
}: {
  slots: Slot[]; subjects: SubjectOption[]; faculty: FacultyOption[]; classrooms: ClassroomOption[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [conflictMsg, setConflictMsg] = useState("");

  const { register, handleSubmit, reset, setValue, formState: { errors } } =
    useForm<TimetableFormInput, undefined, TimetableFormData>({ resolver: zodResolver(schema),
      defaultValues: { academicYear: "2024-2025", dayOfWeek: 0 } });

  // Map subject id → color index for consistent coloring
  const subjectColors: Record<string, number> = {};
  subjects.forEach((s, i) => { subjectColors[s.id] = i % SLOT_COLORS.length; });
  const colorForSlot = (slot: Slot) => {
    const idx = subjects.findIndex(s => s.code === slot.subject.code);
    return SLOT_COLORS[(idx >= 0 ? idx : 0) % SLOT_COLORS.length];
  };

  function fmtTime(raw: string) {
    try { return format(new Date(raw), "HH:mm"); } catch { return raw; }
  }

  async function onSubmit(data: FormData) {
    setBusy(true); setConflictMsg("");
    try {
      const res = await fetch("/api/timetable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        if (res.status === 409) { setConflictMsg(json.error); return; }
        throw new Error(json.error);
      }
      toast.success("Slot created");
      setOpen(false); reset(); router.refresh();
    } catch (error: unknown) {
      toast.error("Error: " + getErrorMessage(error));
    } finally { setBusy(false); }
  }

  // Build a lookup: day -> slots sorted by time
  const byDay: Record<number, Slot[]> = {};
  for (let d = 0; d < 6; d++) byDay[d] = [];
  initial.forEach(s => byDay[s.dayOfWeek]?.push(s));

  return (
    <>
      <PageHeader title="Timetable" description="2024-2025 academic year"
        action={<Button onClick={() => { reset(); setConflictMsg(""); setOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />Add slot
        </Button>} />

      {/* Weekly grid — Mon–Sat */}
      <div className="grid grid-cols-6 gap-3">
        {[0,1,2,3,4,5].map(day => (
          <div key={day}>
            <div className="text-xs font-medium text-muted-foreground mb-2 text-center">
              {DAYS[day]}
            </div>
            <div className="space-y-2 min-h-[120px]">
              {byDay[day].length === 0 ? (
                <div className="text-xs text-muted-foreground text-center pt-4">—</div>
              ) : (
                byDay[day].map(slot => (
                  <div key={slot.id}
                    className={`border rounded-md p-2 text-xs ${colorForSlot(slot)}`}>
                    <div className="font-medium truncate">{slot.subject.code}</div>
                    <div className="opacity-75 truncate">{slot.faculty.name.split(" ").pop()}</div>
                    <div className="opacity-75">{fmtTime(slot.startTime)}–{fmtTime(slot.endTime)}</div>
                    <Badge variant="outline" className="mt-1 text-xs px-1 h-4">{slot.section}</Badge>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setConflictMsg(""); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>New timetable slot</DialogTitle>
            <DialogDescription>
              Create a weekly slot by selecting the subject, faculty member, classroom, day, and time range.
            </DialogDescription>
          </DialogHeader>
          {conflictMsg && (
            <Alert variant="destructive" className="flex gap-2 items-start">
              <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <span className="text-sm">{conflictMsg}</span>
            </Alert>
          )}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-1">
            <div>
              <Label>Subject</Label>
              <Select onValueChange={v => setValue("subjectId", v)}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Select subject..." /></SelectTrigger>
                <SelectContent>
                  {subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.code} — {s.name}</SelectItem>)}
                </SelectContent>
              </Select>
              {errors.subjectId && <p className="text-xs text-destructive mt-1">{errors.subjectId.message}</p>}
            </div>
            <div>
              <Label>Faculty</Label>
              <Select onValueChange={v => setValue("facultyId", v)}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Select faculty..." /></SelectTrigger>
                <SelectContent>
                  {faculty.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
                </SelectContent>
              </Select>
              {errors.facultyId && <p className="text-xs text-destructive mt-1">{errors.facultyId.message}</p>}
            </div>
            <div>
              <Label>Classroom</Label>
              <Select onValueChange={v => setValue("classroomId", v)}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Select classroom..." /></SelectTrigger>
                <SelectContent>
                  {classrooms.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              {errors.classroomId && <p className="text-xs text-destructive mt-1">{errors.classroomId.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Day</Label>
                <Select defaultValue="0" onValueChange={v => setValue("dayOfWeek", Number(v))}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {DAYS.slice(0,6).map((d,i) => <SelectItem key={i} value={String(i)}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Section</Label>
                <Input {...register("section")} placeholder="A" className="mt-1" />
                {errors.section && <p className="text-xs text-destructive mt-1">{errors.section.message}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Start time</Label>
                <Input type="time" {...register("startTime")} className="mt-1" />
                {errors.startTime && <p className="text-xs text-destructive mt-1">{errors.startTime.message}</p>}
              </div>
              <div>
                <Label>End time</Label>
                <Input type="time" {...register("endTime")} className="mt-1" />
                {errors.endTime && <p className="text-xs text-destructive mt-1">{errors.endTime.message}</p>}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={busy}>{busy ? "Checking conflicts..." : "Create slot"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
