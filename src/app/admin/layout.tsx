
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ClipboardList } from "lucide-react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full flex-col">
      <header className="sticky top-0 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6">
        <nav className="flex w-full items-center gap-6 text-lg font-medium md:text-sm">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-semibold md:text-base"
          >
            <ClipboardList className="h-6 w-6 text-primary" />
            <span className="sr-only">TaskBadger</span>
          </Link>
          <Button asChild variant="outline" size="sm" className="ml-auto gap-1">
             <Link href="/convert">
                <ChevronLeft className="h-4 w-4" />
                Back to App
             </Link>
          </Button>
        </nav>
      </header>
      <main className="flex min-h-[calc(100vh_-_theme(spacing.16))] flex-1 flex-col gap-4 bg-muted/40 p-4 md:gap-8 md:p-10">
        {children}
      </main>
    </div>
  );
}
