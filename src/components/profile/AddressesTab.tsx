"use client";

import React, { useState, useEffect } from "react";
import { Plus, Check, Trash2, Home, Building } from "lucide-react";
import { SRI_LANKAN_DISTRICTS } from "@/components/checkout/CheckoutForm";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";

const ADDRESSES_STORAGE_KEY = "aurafit_addresses";

interface Address {
  id: string;
  label: string;
  name: string;
  address: string;
  city: string;
  district: string;
  postalCode: string;
  phone: string;
  isDefault: boolean;
}

const INITIAL_ADDRESSES: Address[] = [
  {
    id: "addr_1",
    label: "Home / Primary Residence",
    name: "Kasun Perera",
    address: "No. 45/2, Galle Road, Apartment 4B",
    city: "Kollupitiya",
    district: "Colombo",
    postalCode: "00300",
    phone: "77 123 4567",
    isDefault: true,
  },
];

export default function AddressesTab() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [addresses, setAddresses] = useState<Address[]>(INITIAL_ADDRESSES);
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const res = await fetch("/api/profile/addresses");
        if (res.ok && alive) {
          const rows = await res.json();
          if (Array.isArray(rows) && rows.length > 0) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setAddresses(rows.map((a: any) => ({
              id: a.id,
              label: a.label,
              name: a.recipientName || user?.name || "Kasun Perera",
              address: a.street,
              city: a.city,
              district: a.district,
              postalCode: a.postalCode || "",
              phone: a.phone,
              isDefault: Boolean(a.isDefault),
            })));
            return;
          }
        }
      } catch {
        // fallback to localStorage
      }
      if (alive) {
        try {
          const saved = window.localStorage.getItem(ADDRESSES_STORAGE_KEY);
          if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed) && parsed.length > 0) setAddresses(parsed);
          }
        } catch {
          // ignore
        }
      }
    }
    load();
    return () => { alive = false; };
  }, [user?.name]);

  const [newAddr, setNewAddr] = useState({
    label: "Gym / Work",
    name: user?.name || "Kasun Perera",
    address: "",
    city: "",
    district: "Colombo",
    postalCode: "",
    phone: user?.phone || "77 123 4567",
  });

  const handleSetDefault = async (id: string) => {
    setAddresses((prev) => prev.map((a) => ({ ...a, isDefault: a.id === id })));
    fetch("/api/profile/addresses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => {});
  };

  const handleDelete = async (id: string) => {
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    fetch(`/api/profile/addresses?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch(() => {});
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddr.address.trim() || !newAddr.city.trim()) return;

    let createdId = `addr_${Date.now()}`;
    try {
      const res = await fetch("/api/profile/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id,
          label: newAddr.label,
          recipientName: newAddr.name,
          street: newAddr.address,
          city: newAddr.city,
          district: newAddr.district,
          postalCode: newAddr.postalCode,
          phone: newAddr.phone,
          isDefault: addresses.length === 0,
        }),
      });
      if (res.ok) {
        const created = await res.json();
        createdId = created.id;
      }
    } catch {
      // fallback id
    }

    const added: Address = {
      id: createdId,
      ...newAddr,
      isDefault: addresses.length === 0,
    };

    const next = [...addresses, added];
    setAddresses(next);
    try {
      localStorage.setItem(ADDRESSES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }

    setIsAdding(false);
    showToast({
      type: "gold",
      title: "Delivery Address Saved",
      subtitle: `${added.city}, ${added.district} added to your vault addresses.`,
    });
    setNewAddr({
      label: "Office / Gym",
      name: user?.name || "Kasun Perera",
      address: "",
      city: "",
      district: "Colombo",
      postalCode: "",
      phone: user?.phone || "77 123 4567",
    });
  };

  return (
    <div className="bg-[#141418] rounded-2xl border border-white/8 p-6 sm:p-8 shadow-xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/8">
        <div>
          <h2 className="text-xl font-bold uppercase tracking-wider text-white font-heading">
            Saved Delivery Addresses
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Manage your Sri Lankan doorstep delivery destinations for express courier dispatch
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAdding(!isAdding)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-[#09090B] bg-gradient-to-r from-[#E5C76B] via-[#C9A227] to-[#B08922] shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] hover:brightness-105 transition-all self-start sm:self-auto cursor-pointer font-heading"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Add New Address</span>
        </button>
      </div>

      {isAdding && (
        <form
          onSubmit={handleAddSubmit}
          className="p-5 rounded-2xl bg-[#0E0E12] border border-[#E2C275]/30 space-y-4 shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-white/8 pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white font-heading">
              New Delivery Address
            </h3>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="text-xs text-zinc-400 hover:text-white"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-zinc-300">Address Label</label>
              <input
                type="text"
                value={newAddr.label}
                onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                placeholder="e.g. Home, Office, Gym"
                className="w-full bg-[#141418] border border-white/12 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-[#E2C275]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-zinc-300">Recipient Name</label>
              <input
                type="text"
                value={newAddr.name}
                onChange={(e) => setNewAddr({ ...newAddr, name: e.target.value })}
                className="w-full bg-[#141418] border border-white/12 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-[#E2C275]"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="font-semibold text-zinc-300">Street Address</label>
              <input
                type="text"
                value={newAddr.address}
                onChange={(e) => setNewAddr({ ...newAddr, address: e.target.value })}
                placeholder="e.g. No. 12, Kandy Road"
                className="w-full bg-[#141418] border border-white/12 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-[#E2C275]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-zinc-300">City / Town</label>
              <input
                type="text"
                value={newAddr.city}
                onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                placeholder="e.g. Peradeniya"
                className="w-full bg-[#141418] border border-white/12 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-[#E2C275]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-zinc-300">District</label>
              <select
                value={newAddr.district}
                onChange={(e) => setNewAddr({ ...newAddr, district: e.target.value })}
                className="w-full bg-[#141418] border border-white/12 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-[#E2C275] cursor-pointer"
              >
                {SRI_LANKAN_DISTRICTS.map((d) => (
                  <option key={d} value={d} className="bg-[#141418] text-white">
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-[#09090B] bg-[#E2C275] hover:brightness-105 font-heading cursor-pointer"
            >
              Save Address
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {addresses.map((addr) => (
          <div
            key={addr.id}
            className={`p-5 rounded-2xl border transition-all space-y-3 relative ${
              addr.isDefault
                ? "bg-[#1A1710] border-[#E2C275] ring-1 ring-[#E2C275]/30 shadow-lg"
                : "bg-[#0E0E12] border-white/8 hover:border-white/15"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white font-heading">
                {addr.label.toLowerCase().includes("home") ? (
                  <Home className="w-3.5 h-3.5 text-[#E2C275]" />
                ) : (
                  <Building className="w-3.5 h-3.5 text-[#E2C275]" />
                )}
                <span>{addr.label}</span>
              </span>

              {addr.isDefault && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider text-[#09090B] bg-[#E2C275]">
                  Default
                </span>
              )}
            </div>

            <div className="text-xs text-zinc-300 space-y-1">
              <p className="font-semibold text-white">{addr.name}</p>
              <p className="text-zinc-400">{addr.address}</p>
              <p className="text-zinc-400">
                {addr.city}, {addr.district} {addr.postalCode}
              </p>
              <p className="text-zinc-500 font-mono text-[11px] pt-1">+94 {addr.phone}</p>
            </div>

            <div className="pt-3 border-t border-white/6 flex items-center justify-between text-xs">
              {!addr.isDefault ? (
                <button
                  type="button"
                  onClick={() => handleSetDefault(addr.id)}
                  className="text-zinc-400 hover:text-[#E2C275] flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
                >
                  <Check className="w-3 h-3" />
                  <span>Set as Default</span>
                </button>
              ) : (
                <span className="text-[11px] text-[#E2C275] font-semibold">
                  Primary Delivery
                </span>
              )}

              {addresses.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDelete(addr.id)}
                  aria-label="Delete address"
                  className="text-zinc-500 hover:text-red-400 p-1 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
