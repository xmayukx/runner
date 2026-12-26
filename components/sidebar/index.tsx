"use client";
import { useNewWorkflow } from "@/app/(main)/(pages)/workflows/_components/use-new-workflow";
import { onEnsureListening } from "@/app/(main)/(pages)/workflows/editor/[id]/_actions/workflow-connections";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { clearActivityCache } from "@/components/activity/use-activity";
import { TEMPLATES } from "@/lib/templates";
import { cn } from "@/lib/utils";
import { useBilling } from "@/providers/billing-provider";
import { UserButton } from "@clerk/nextjs";
import {
  Activity,
  CreditCard,
  LayoutGrid,
  LayoutTemplate,
  Menu,
  PanelLeft,
  Plug,
  Plus,
  Search as SearchIcon,
  Settings,
  Workflow,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect, useState } from "react";
import Search from "./search";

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
type NavData = {
  tier: string | null;
  credits: string | null;
  workflows: { id: string; name: string }[];
  runs: number;
  connections: number;
};
const pages = groups.flatMap((g) => g.items);
const tabs = pages.filter((p) => ["/dashboard", "/workflows", "/logs"].includes(p.href));
const more = pages.filter((p) => !tabs.includes(p));
const userName = { elements: { userButtonOuterIdentifier: { color: "hsl(var(--foreground))" } } };

export default function Sidebar() {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { credits, tier, setCredits, setTier } = useBilling();

  const [nav, setNav] = useState<NavData | null>(null);
  const [searching, setSearching] = useState(false);
  const newWorkflow = useNewWorkflow();
  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  const counts: Record<string, number | undefined> = {
    "/workflows": nav?.workflows.length,
    "/templates": TEMPLATES.length,
    "/logs": nav?.runs,
    "/connections": nav?.connections,
  };

  useEffect(() => {
    void fetch("/api/nav", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data: NavData) => {
        setNav(data);
        if (data.credits !== null) setCredits(data.credits);
        if (data.tier !== null) setTier(data.tier);
      })
      .catch(() => {});
  }, [path]);

  useEffect(() => clearActivityCache, []);

  const toggle = () =>
    setCollapsed((value) => {
      localStorage.setItem(KEY, value ? "" : "1");
      return !value;
    });

  useEffect(() => {
    setCollapsed(localStorage.getItem(KEY) === "1" || window.innerWidth < 900);
    // restarts a listener that lapsed while the app was closed
    void onEnsureListening();

    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearching((open) => !open);
        return;
      }
      const typing = (e.target as HTMLElement).closest("input, textarea, [contenteditable]");
      if (e.key === "[" && !typing && !e.metaKey && !e.ctrlKey) toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const limit = tier === "Free" ? 10 : tier === "Pro" ? 100 : null;
  const left = Number(credits);

  return (
    <>
    <Search open={searching} onOpenChange={setSearching} pages={pages} workflows={nav?.workflows ?? []} />
    <nav
      aria-label="Main"
      className={cn(
        "hidden h-full shrink-0 flex-col border-r bg-side transition-[width] duration-200 md:flex",
        collapsed ? "w-[68px]" : "w-60",
      )}
    >
      <div className={cn("flex h-16 items-center gap-2.5 border-b px-3", collapsed && "justify-center")}>
        {!collapsed && (
          <Link href="/" className="flex flex-1 items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg border border-input bg-accent">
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
        <button
          onClick={() => setSearching(true)}
          aria-label="Search"
          title="Search  ⌘K"
          className={cn("flex h-9 w-full items-center gap-2 rounded-lg border bg-background px-3 text-sm text-muted-foreground hover:text-foreground", collapsed && "justify-center px-0")}
        >
          <SearchIcon className="size-4" />
          {!collapsed && <><span className="flex-1 text-left">Search</span><kbd className="font-sans text-xs">⌘K</kbd></>}
        </button>
        <button
          onClick={newWorkflow.open}
          disabled={newWorkflow.disabled}
          aria-label="New workflow"
          title="New workflow"
          className="mt-2 flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          <Plus className="size-4" />
          {!collapsed && "New workflow"}
        </button>
        {groups.map((group) => (
          <div key={group.title} className={cn("pt-2", collapsed && "border-b pb-2 last:border-0")}>
            {!collapsed && <p className="px-2.5 pb-1 text-xs text-muted-foreground">{group.title}</p>}
            <ul className="flex flex-col gap-0.5">
              {group.items.map(({ name, href, icon: Icon }) => {
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      title={collapsed ? name : undefined}
                      aria-label={name}
                      aria-current={active(href) ? "page" : undefined}
                      className={cn(
                        "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground",
                        collapsed && "justify-center px-0",
                        active(href) && "bg-accent font-medium text-foreground before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-full before:bg-primary",
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      {!collapsed && <span className="flex-1">{name}</span>}
                      {!collapsed && counts[href] !== undefined && <span className="text-xs tabular-nums text-muted-foreground">{counts[href]}</span>}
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
                <div className="h-full bg-muted-foreground" style={{ width: `${Math.min(100, (left / limit) * 100)}%` }} />
              </div>
            )}
          </div>
        )}
        <div className={cn("flex px-1", collapsed && "justify-center")}>
          <UserButton showName={!collapsed} appearance={userName} />
        </div>
      </div>
    </nav>

    <nav aria-label="Main" className="order-last flex shrink-0 border-t bg-side pb-[env(safe-area-inset-bottom)] md:hidden">
      {tabs.map(({ name, href, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={active(href) ? "page" : undefined}
          className={cn("flex h-14 flex-1 flex-col items-center justify-center gap-1 text-xs text-muted-foreground", active(href) && "font-medium text-foreground [&>svg]:text-primary")}
        >
          <Icon className="size-5" />
          {name}
        </Link>
      ))}
      <DropdownMenu>
        <DropdownMenuTrigger className={cn("flex h-14 flex-1 flex-col items-center justify-center gap-1 text-xs text-muted-foreground", more.some((m) => active(m.href)) && "font-medium text-foreground [&>svg]:text-primary")}>
          <Menu className="size-5" />
          More
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top" className="w-56">
          <DropdownMenuItem onSelect={() => setSearching(true)} className="gap-3 py-3">
            <SearchIcon className="size-4" />
            Search
          </DropdownMenuItem>
          {more.map(({ name, href, icon: Icon }) => (
            <DropdownMenuItem key={href} asChild className="gap-3 py-3">
              <Link href={href}>
                <Icon className="size-4" />
                {name}
              </Link>
            </DropdownMenuItem>
          ))}
          {credits && <p className="border-t px-2 py-2 text-xs text-muted-foreground">Credits: {limit ? `${credits} of ${limit}` : credits}</p>}
        </DropdownMenuContent>
      </DropdownMenu>
      <div className="grid w-14 place-items-center">
        <UserButton />
      </div>
    </nav>
    </>
  );
}
