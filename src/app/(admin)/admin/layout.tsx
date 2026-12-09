import { Suspense } from "react";
import AdminGuard from "@/components/admin/AdminGuard";
import AdminShell from "@/components/admin/AdminShell";
import { AdminCacheProvider } from "@/context/AdminCacheContext";

export const instant = false;

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminCacheProvider>
      <AdminGuard>
        <Suspense fallback={<div className="p-8 text-sm text-zinc-400">Loading...</div>}>
          <AdminShell>{children}</AdminShell>
        </Suspense>
      </AdminGuard>
    </AdminCacheProvider>
  );
}
