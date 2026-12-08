import React, { Suspense } from "react";
import AdminSettingsClient from "@/components/admin/AdminSettingsClient";

export const instant = false;

export default function AdminSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] bg-[#09090B] flex items-center justify-center">
          <div className="w-7 h-7 border-2 border-[#E2C275] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <AdminSettingsClient />
    </Suspense>
  );
}
