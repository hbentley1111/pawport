"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NotificationBell } from "./notifications/bell";
import { Brand } from "./brand";
import { AppNavigationLinks } from "./app-navigation-links";
export function AppNavigation() {
  const pathname = usePathname();
  return (
    <>
      <header className="app-global-header">
        <Brand />
        <AppNavigationLinks pathname={pathname} />
        <Link href="/provider" className="ep-workspace-link">Provider</Link>
        <NotificationBell />
      </header>
      <AppNavigationLinks pathname={pathname} mobile />
    </>
  );
}
