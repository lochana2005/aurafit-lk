# AuraFit.lk - Project Context & Rules

## Overview & Stack
- **Project:** E-commerce fitness supplement platform & Cloud POS for Sri Lanka (`aurafit.lk`).
- **Framework:** Next.js (App Router) + TypeScript (Strict mode).
- **Styling & UI:** Tailwind CSS, Framer Motion, React Three Fiber (3D & floating animations).
- **Database/Backend:** Prisma ORM + MySQL (change if using Firebase/MongoDB).

## Design System (Strict)
- **Theme:** Dark mode default with Light Purple (`#8C52FF`) primary accents and clean glassmorphism.
- **Localization:** Format all prices, POS invoices, and discounts in Sri Lankan Rupees (`LKR` / `Rs.`).
- **Responsiveness:** Mobile-first UI; optimize 3D elements so mobile browsers don't lag.

## Core Modules
- Storefront & E-commerce (Supplement catalog, filtering, cart, checkout).
- Dynamic Supplement Stack Builder & AI Workout/Supplement Coach.
- Product Authenticity QR / Batch Code Verification system.
- Cloud POS & real-time stock/inventory tracking.

## Coding Guidelines
- Default to Next.js Server Components; use `"use client"` only when hooks, POS interactivity, or 3D/Motion animations are required.
- Strict TypeScript: never use `any`; define clear interfaces for Products, Batch Codes, Orders, and POS receipts.
- Keep reusable UI in `src/components/`, core logic in `src/lib/`, and validate all API/POS inputs properly.