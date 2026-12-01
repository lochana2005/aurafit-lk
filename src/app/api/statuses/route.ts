import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/statuses — Returns all lookup tables for dynamic frontend dropdowns & badges
export async function GET() {
  try {
    const [
      roles,
      generalStatuses,
      orderStatuses,
      paymentStatuses,
      payoutStatuses,
      ticketStatuses,
    ] = await Promise.all([
      prisma.role.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.generalStatus.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.orderStatus.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.paymentStatus.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.payoutStatus.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.ticketStatus.findMany({ orderBy: { sortOrder: "asc" } }),
    ]);

    return NextResponse.json({
      roles,
      generalStatuses,
      orderStatuses,
      paymentStatuses,
      payoutStatuses,
      ticketStatuses,
    });
  } catch (err) {
    console.error("[GET /api/statuses]", err);
    return NextResponse.json(
      { error: "Failed to load statuses" },
      { status: 500 }
    );
  }
}
