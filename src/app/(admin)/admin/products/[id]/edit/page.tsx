import { Suspense } from "react";
import EditProductClient from "./EditProductClient";

export function generateStaticParams() {
  return [{ id: "LI-AF-001" }];
}

export default function EditProductPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-zinc-400">
          Loading supplement editor...
        </div>
      }
    >
      <EditProductClient />
    </Suspense>
  );
}
