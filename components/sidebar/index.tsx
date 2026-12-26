"use client";
import { onPaymentDetails } from "@/app/(main)/(pages)/billing/_actions/payment-connections";
import { onEnsureListening } from "@/app/(main)/(pages)/workflows/editor/[id]/_actions/workflow-connections";
import { cn } from "@/lib/utils";
import { useBilling } from "@/providers/billing-provider";
import { UserButton } from "@clerk/nextjs";
import {
  Activity,
  CreditCard,
  LayoutGrid,
  LayoutTemplate,
  PanelLeft,
  Plug,
  Settings,
  Workflow,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect, useState } from "react";

const groups = [
  {
    title: "Automation",
    items: [
      { name: "Dashboard", href: "/dashboard", icon: LayoutGrid },
      { name: "Workflows", href: "/workflows", icon: Workflow },
      { name: "Templates", href: "/templates", icon: LayoutTemplate },
      { name: "Runs", href: "/logs", icon: Activity },
    ],
  },
  {
    title: "Setup",
    items: [
      { name: "Connections", href: "/connections", icon: Plug },
      { name: "Billing", href: "/billing", icon: CreditCard },
      { name: "Settings", href: "/account", icon: Settings },
    ],
  },
];

const KEY = "runner:sidebar-collapsed";

export default function Sidebar() {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { credits, tier, setCredits, setTier } = useBilling();

  const toggle = () =>
    setCollapsed((value) => {
      localStorage.setItem(KEY, value ? "" : "1");
      return !value;
    });

  useEffect(() => {
    setCollapsed(localStorage.getItem(KEY) === "1" || window.innerWidth < 900);
    void onPaymentDetails().then((user) => {
      if (!user) return;
      setCredits(user.credits!);
      setTier(user.tier!);
    });
    // restarts a listener that lapsed while the app was closed
    void onEnsureListening();

    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest("input, textarea, [contenteditable]");
      if (e.key === "[" && !typing && !e.metaKey && !e.ctrlKey) toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const limit = tier === "Free" ? 10 : tier === "Pro" ? 100 : null;
  const left = Number(credits);

  return (
    <nav
      aria-label="Main"
      className={cn(
        "flex h-full shrink-0 flex-col border-r bg-side transition-[width] duration-200",
        collapsed ? "w-[68px]" : "w-60",
      )}
    >
      <div className={cn("flex h-16 items-center gap-2.5 border-b px-3", collapsed && "justify-center")}>
        {!collapsed && (
          <Link href="/" className="flex flex-1 items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-primary">
              <Image src="/runner-logo.svg" alt="" width={18} height={18} className="invert" />
            </span>
            <span className="text-base font-semibold">Runner</span>
          </Link>
        )}
        <button
          onClick={toggle}
          title="Collapse sidebar  ["
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="grid size-9 place-items-center rounded-lg border text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <PanelLeft className="size-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5">
        {groups.map((group) => (
          <div key={group.title} className={cn("pt-2", collapsed && "border-b pb-2 last:border-0")}>
            {!collapsed && <p className="px-2.5 pb-1 text-xs text-muted-foreground">{group.title}</p>}
            <ul className="flex flex-col gap-0.5">
              {group.items.map(({ name, href, icon: Icon }) => {
                const active = path === href || path.startsWith(`${href}/`);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      title={collapsed ? name : undefined}
                      aria-label={name}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-lg border border-transparent px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground",
                        collapsed && "justify-center px-0",
                        active && "border-input bg-accent text-foreground",
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      {!collapsed && name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 p-2.5">
        {!collapsed && credits && (
          <div className="rounded-xl border bg-card p-3">
            <p className="flex justify-between text-sm">
              Credits
              <span className="text-xs text-muted-foreground">
                {limit ? `${credits} of ${limit}` : credits}
              </span>
            </p>
            {limit && Number.isFinite(left) && (
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
                <div className="h-full bg-primary" style={{ width: `${Math.min(100, (left / limit) * 100)}%` }} />
              </div>
            )}
          </div>
        )}
        <div className={cn("flex px-1", collapsed && "justify-center")}>
          <UserButton showName={!collapsed} />
        </div>
      </div>
    </nav>
  );
}
