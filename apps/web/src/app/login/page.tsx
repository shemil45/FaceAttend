import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { Camera, ChevronLeft, ShieldCheck } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "./login-form";

type LoginPageProps = {
  searchParams?: Promise<{
    callbackUrl?: string;
    error?: string;
  }>;
};

function getErrorMessage(error?: string) {
  if (error === "CredentialsSignin") {
    return "Invalid email or password. Please try again.";
  }
  if (error) {
    return "Unable to sign you in right now. Please try again.";
  }
  return "";
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string } | undefined)?.role;

  if (role === "admin") {
    redirect("/admin");
  }

  if (role) {
    redirect("/unauthorized");
  }

  const resolvedSearchParams = await searchParams;
  const callbackUrl = resolvedSearchParams?.callbackUrl || "/admin";
  const initialError = getErrorMessage(resolvedSearchParams?.error);

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(15,23,42,0.10),_transparent_25%),linear-gradient(160deg,_#f8fafc_0%,_#e0f2fe_50%,_#f8fafc_100%)] px-6 py-10 text-slate-950">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-6xl items-center">
        <div className="grid w-full gap-10 lg:grid-cols-[1fr_440px]">
          <section className="flex flex-col justify-center space-y-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-slate-950"
            >
              <ChevronLeft className="h-4 w-4" />
              Back to home
            </Link>

            <div className="space-y-5">
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-900 text-white shadow-xl shadow-slate-400/30">
                <Camera className="h-8 w-8" />
              </div>
              <div className="space-y-4">
                <p className="text-sm font-medium uppercase tracking-[0.25em] text-slate-500">
                  FaceAttend admin access
                </p>
                <h1 className="max-w-2xl text-5xl font-semibold tracking-tight text-slate-950">
                  Sign in to manage the attendance platform.
                </h1>
                <p className="max-w-xl text-lg leading-8 text-slate-600">
                  This gateway protects your admin workspace and sends you straight
                  into the dashboard after successful authentication.
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-white/60 bg-white/70 p-5 shadow-lg shadow-slate-300/20 backdrop-blur">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-950">
                    Local seeded admin credentials
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    Email: <span className="font-medium text-slate-900">admin@faceattend.local</span>
                    <br />
                    Password: <span className="font-medium text-slate-900">Admin@1234</span>
                  </p>
                </div>
              </div>
            </div>
          </section>

          <Card className="border border-white/70 bg-white/90 py-0 shadow-2xl shadow-slate-300/30 backdrop-blur">
            <CardHeader className="space-y-2 border-b border-slate-200 px-8 py-7">
              <CardTitle className="text-2xl font-semibold tracking-tight text-slate-950">
                Welcome back
              </CardTitle>
              <CardDescription className="text-sm leading-6 text-slate-600">
                Enter your credentials to continue to the admin portal.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-8 py-7">
              <LoginForm callbackUrl={callbackUrl} initialError={initialError} />
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
