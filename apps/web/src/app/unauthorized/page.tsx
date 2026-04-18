import Link from "next/link";
import { Ban, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 py-10 text-white">
      <Card className="w-full max-w-lg border border-white/10 bg-white/5 py-0 text-white ring-1 ring-white/10">
        <CardHeader className="space-y-3 border-b border-white/10 px-8 py-7">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/15 text-red-300">
            <Ban className="h-7 w-7" />
          </div>
          <CardTitle className="text-3xl font-semibold tracking-tight text-white">
            Access denied
          </CardTitle>
          <CardDescription className="text-sm leading-6 text-slate-300">
            Your account is authenticated, but it does not have permission to open
            this area of the portal.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 px-8 py-7 sm:flex-row">
          <Button asChild variant="secondary" size="lg" className="flex-1">
            <Link href="/login">Go to login</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="flex-1 border-white/15 bg-transparent text-white hover:bg-white/10 hover:text-white">
            <Link href="/">
              <ChevronLeft className="h-4 w-4" />
              Back home
            </Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
