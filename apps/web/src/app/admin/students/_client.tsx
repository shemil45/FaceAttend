"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Papa from "papaparse";
import { PageHeader } from "@/components/admin/page-header";
import { DataTable } from "@/components/admin/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert } from "@/components/ui/alert";
import { Plus, Upload } from "lucide-react";
import { toast } from "sonner";

const schema = z.object({
  rollNumber: z.string().min(1),
  name: z.string().min(2),
  email: z.string().email().optional().or(z.literal("")),
  departmentId: z.string().uuid("Select department"),
  semester: z.coerce.number().int().min(1).max(8).optional(),
  section: z.string().max(5).optional(),
});
type FormData = z.infer<typeof schema>;

type Dept = { id: string; name: string; code: string };
type Student = {
  id: string; rollNumber: string; name: string; email: string | null;
  enrollmentStatus: string; semester: number | null; section: string | null;
  department: { name: string; code: string };
};
type StudentFormInput = z.input<typeof schema>;
type StudentFormData = z.output<typeof schema>;
type CsvRow = {
  roll_number?: string;
  name?: string;
  email?: string;
  department?: string;
  semester?: string | number;
  section?: string;
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown error";
}

const STATUS_COLORS: Record<string, "default"|"secondary"|"destructive"|"outline"> = {
  enrolled: "default", pending: "secondary", failed: "destructive",
};

export function StudentsClient({
  students: initial, departments,
}: { students: Student[]; departments: Dept[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [csvResult, setCsvResult] = useState<{created:number;skipped:number;errors:string[]}|null>(null);
  const [csvPreview, setCsvPreview] = useState<CsvRow[]>([]);
  const [csvUploading, setCsvUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, reset, setValue, formState: { errors } } =
    useForm<StudentFormInput, undefined, StudentFormData>({ resolver: zodResolver(schema) });

  async function onSubmit(data: FormData) {
    setBusy(true);
    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Student added");
      setOpen(false); reset(); router.refresh();
    } catch (error: unknown) {
      toast.error("Error: " + getErrorMessage(error));
    } finally { setBusy(false); }
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => setCsvPreview(result.data as CsvRow[]),
    });
  }

  async function uploadCsv() {
    if (!csvPreview.length) return;
    setCsvUploading(true);
    try {
      const res = await fetch("/api/students/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: csvPreview }),
      });
      const result = await res.json();
      setCsvResult(result);
      setCsvPreview([]);
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    } catch (error: unknown) {
      toast.error("Upload failed: " + getErrorMessage(error));
    } finally { setCsvUploading(false); }
  }

  const statusBadge = (s: Student) => (
    <Badge variant={STATUS_COLORS[s.enrollmentStatus] ?? "outline"}>
      {s.enrollmentStatus}
    </Badge>
  );

  const columns = [
    { key: "rollNumber", label: "Roll no." },
    { key: "name",       label: "Name" },
    { key: "dept",       label: "Dept", render: (s: Student) => s.department.code },
    { key: "semester",   label: "Sem",  render: (s: Student) => s.semester ?? "-" },
    { key: "section",    label: "Sec",  render: (s: Student) => s.section ?? "-" },
    { key: "status",     label: "Enrollment", render: statusBadge },
  ];

  return (
    <>
      <PageHeader title="Students" description={`${initial.length} students (showing first 100)`}
        action={
          <Button onClick={() => { reset(); setOpen(true); }}>
            <Plus className="h-4 w-4 mr-2" />Add / import
          </Button>
        } />
      <DataTable columns={columns} data={initial} keyField="id" />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add students</DialogTitle>
            <DialogDescription>
              Add a single student manually or import multiple students from a CSV file.
            </DialogDescription>
          </DialogHeader>
          <Tabs defaultValue="single">
            <TabsList className="mb-4 w-full">
              <TabsTrigger value="single" className="flex-1">Single student</TabsTrigger>
              <TabsTrigger value="csv" className="flex-1">CSV bulk import</TabsTrigger>
            </TabsList>

            <TabsContent value="single">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Roll number</Label><Input {...register("rollNumber")} className="mt-1" />
                    {errors.rollNumber && <p className="text-xs text-destructive mt-1">{errors.rollNumber.message}</p>}</div>
                  <div><Label>Section</Label><Input {...register("section")} placeholder="A" className="mt-1" /></div>
                </div>
                <div><Label>Full name</Label><Input {...register("name")} className="mt-1" />
                  {errors.name && <p className="text-xs text-destructive mt-1">{errors.name.message}</p>}</div>
                <div><Label>Email (optional)</Label><Input type="email" {...register("email")} className="mt-1" /></div>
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
                  <div><Label>Semester</Label><Input type="number" {...register("semester")} min={1} max={8} className="mt-1" /></div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={busy}>{busy ? "Saving..." : "Add student"}</Button>
                </DialogFooter>
              </form>
            </TabsContent>

            <TabsContent value="csv" className="space-y-4">
              <div className="text-xs text-muted-foreground bg-muted rounded p-3 font-mono">
                Required columns: roll_number, name, department (code), semester, section<br/>
                Optional: email
              </div>
              <div>
                <Label>Upload CSV file</Label>
                <Input ref={fileRef} type="file" accept=".csv" className="mt-1" onChange={onFileChange} />
              </div>
              {csvPreview.length > 0 && (
                <div className="text-sm text-muted-foreground">
                  {csvPreview.length} rows ready to import
                </div>
              )}
              {csvResult && (
                <Alert variant={csvResult.errors.length ? "destructive" : "default"}>
                  {csvResult.created} created, {csvResult.skipped} skipped.
                  {csvResult.errors.length > 0 && (
                    <ul className="mt-2 text-xs list-disc list-inside">
                      {csvResult.errors.slice(0, 5).map((e, i) => <li key={i}>{e}</li>)}
                      {csvResult.errors.length > 5 && <li>...and {csvResult.errors.length - 5} more</li>}
                    </ul>
                  )}
                </Alert>
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Close</Button>
                <Button onClick={uploadCsv} disabled={!csvPreview.length || csvUploading}>
                  <Upload className="h-4 w-4 mr-2" />
                  {csvUploading ? "Importing..." : `Import ${csvPreview.length} rows`}
                </Button>
              </DialogFooter>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </>
  );
}
