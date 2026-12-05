"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, X } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { ticketNeedsReply } from "@/lib/support/tickets";

export function useTicketsNeedingReply(enabled) {
  const [tickets, setTickets] = useState([]);
  useEffect(() => {
    if (!enabled || !supabase) return undefined;
    let active = true;
    async function load() {
      const { data, error } = await supabase.from("support_tickets")
        .select("id, subject, status, updated_at, messages:support_ticket_messages(sender_type, created_at)")
        .neq("status", "resolved")
        .order("updated_at", { ascending: false })
        .limit(200);
      if (!error && active) setTickets((data || []).filter(ticketNeedsReply));
    }
    load();
    const interval = window.setInterval(load, 60000);
    const channel = supabase.channel("admin-ticket-notifications")
      .on("postgres_changes", { event: "*", schema: "public", table: "support_tickets" }, load)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "support_ticket_messages" }, load)
      .subscribe();
    return () => {
      active = false;
      window.clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [enabled]);
  return tickets;
}

export default function AdminNotifications({ tickets }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const closeOnEscape = (event) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={`Notifications: ${tickets.length} ${tickets.length === 1 ? "ticket needs" : "tickets need"} a reply`}
        aria-expanded={open}
        aria-controls="admin-notifications"
        className="relative flex h-10 w-10 items-center justify-center rounded-lg text-fg-subtle hover:bg-fg/5 hover:text-fg"
      >
        <Bell size={19} aria-hidden="true" />
        {tickets.length > 0 && <span aria-hidden="true" className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[11px] font-bold text-white">{tickets.length}</span>}
      </button>
      {open && (
        <>
          <div aria-hidden="true" className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div id="admin-notifications" className="absolute right-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-fg/10 bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-fg/10 p-4">
              <h2 className="font-semibold text-fg">Needs a reply ({tickets.length})</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close notifications" className="flex h-9 w-9 items-center justify-center rounded-lg text-fg-subtle hover:bg-fg/10 hover:text-fg"><X size={18} aria-hidden="true" /></button>
            </div>
            {tickets.length ? tickets.slice(0, 8).map((ticket) => (
              <Link key={ticket.id} href={`/admin/support?ticket=${ticket.id}`} onClick={() => setOpen(false)} className="block border-b border-fg/5 p-4 hover:bg-fg/5">
                <p className="truncate text-sm text-fg">{ticket.subject}</p>
                <time className="mt-1 block text-xs text-fg-subtle">{new Date(ticket.updated_at).toLocaleString()}</time>
              </Link>
            )) : <p className="p-6 text-center text-sm text-fg-subtle">Nothing waiting for a reply.</p>}
            {tickets.length > 0 && <Link href="/admin/support" onClick={() => setOpen(false)} className="block p-3 text-center text-sm font-semibold text-ink-brand hover:bg-fg/5">Open support inbox</Link>}
          </div>
        </>
      )}
    </div>
  );
}
