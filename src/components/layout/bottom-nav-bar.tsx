"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navItems } from "@/config/site";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "../theme-toggle";

export function BottomNavBar() {
  const pathname = usePathname();
  // Filter out admin for the bottom nav bar
  const filteredNavItems = navItems.filter(item => !item.subItems && item.href !== '/admin');

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 h-16 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 md:hidden">
      <nav className="grid h-full grid-cols-5 items-center">
        {filteredNavItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-col items-center justify-center gap-1 text-xs font-medium",
              pathname === item.href
                ? "text-primary"
                : "text-muted-foreground hover:text-primary"
            )}
          >
            <item.icon
              className="h-6 w-6"
              strokeWidth={pathname === item.href ? 2.5 : 2}
            />
            <span className="truncate">{item.label}</span>
          </Link>
        ))}
        <div className="flex flex-col items-center justify-center">
            <ThemeToggle className="h-9 w-9" />
            <span className="text-xs text-muted-foreground">Theme</span>
        </div>
      </nav>
    </div>
  );
}
