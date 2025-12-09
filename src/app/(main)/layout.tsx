
"use client";

import * as React from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Header } from "@/components/layout/header";
import { BottomNavBar } from "@/components/layout/bottom-nav-bar";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { useUser } from "@/firebase";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const isMobile = useIsMobile();
  const { user, isUserLoading } = useUser();

  if (isUserLoading) {
    return (
        <div className="flex min-h-screen w-full flex-col items-center justify-center">
            <ClipboardList className="h-12 w-12 animate-pulse text-primary" />
            <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
    );
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col">
      {isMobile ? (
         <>
         <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <ClipboardList className="h-6 w-6 text-primary" />
              <span className="font-headline text-lg">TaskBadger</span>
            </Link>
        </header>
         <BottomNavBar />
         </>
      ) : (
        <Header />
      )}
      <main className="flex-1 pb-16 md:pb-0">{children}</main>
    </div>
  );
}
