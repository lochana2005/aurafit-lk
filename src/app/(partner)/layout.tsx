import React from "react";

export default function PartnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen w-full bg-[#09090B] text-white">
      {children}
    </div>
  );
}
