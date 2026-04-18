import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { ArrowRight, Camera, ShieldCheck, Users } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default async function Home() {
  const session = await getServerSession(authOptions);

  if ((session?.user as { role?: string } | undefined)?.role === "admin") {
    redirect("/admin");
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(17,24,39,0.08),_transparent_28%),linear-gradient(135deg,_#f8fafc,_#eef2ff_48%,_#f8fafc)] text-slate-950">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-10">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-lg shadow-slate-400/30">
              <Camera className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-semibold tracking-tight">FaceAttend</p>
              <p className="text-sm text-slate-600">
                Smart attendance management for campus operations
              </p>
            </div>
          </div>

          <Button asChild size="lg" className="px-5">
            <Link href="/login">
              Admin sign in
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </header>

        <section className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-8">
            <div className="space-y-5">
              <span className="inline-flex rounded-full border border-slate-300/80 bg-white/80 px-4 py-1 text-sm text-slate-700 shadow-sm backdrop-blur">
                Admin portal ready
              </span>
              <div className="space-y-4">
                <h1 className="max-w-3xl text-5xl font-semibold tracking-tight text-slate-950 sm:text-6xl">
                  Run faculty, student, and face-enrollment workflows from one place.
                </h1>
                <p className="max-w-2xl text-lg leading-8 text-slate-600">
                  Your admin dashboard is protected with credentials-based login.
                  Use the sign-in page to enter the portal and manage departments,
                  classrooms, subjects, timetables, and enrollment.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="px-6">
                <Link href="/login">
                  Open login
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="px-6">
                <Link href="/admin">Go to admin route</Link>
              </Button>
            </div>
          </div>

          <Card className="border border-slate-200/80 bg-white/85 py-0 shadow-2xl shadow-slate-300/30 backdrop-blur">
            <CardContent className="space-y-6 p-7">
              <div className="space-y-2">
                <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500">
                  Portal access
                </p>
                <h2 className="text-2xl font-semibold tracking-tight text-slate-950">
                  Ready for administrator sign-in
                </h2>
                <p className="text-sm leading-6 text-slate-600">
                  Use your seeded admin account to get into the dashboard and start
                  managing attendance data.
                </p>
              </div>

              <div className="grid gap-4">
                {[
                  {
                    icon: ShieldCheck,
                    title: "Protected routes",
                    description: "Only authenticated admins can open the admin workspace.",
                  },
                  {
                    icon: Users,
                    title: "Operations hub",
                    description: "Manage faculty, students, departments, and enrollment from one portal.",
                  },
                ].map(({ icon: Icon, title, description }) => (
                  <div
                    key={title}
                    className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4"
                  >
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
