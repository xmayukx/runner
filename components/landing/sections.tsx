import { UserButton } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";
import { pricing } from "@/lib/constants";
import { MediaSlot } from "./media-slot";
import ConnectionsScene from "./scenes/connections-scene";
import EditorScene from "./scenes/editor-scene";
import RunsScene from "./scenes/runs-scene";
import WorkflowsScene from "./scenes/workflows-scene";
import { demoVideo } from "./media";

export function Nav({ cta, signedIn }: { cta: string; signedIn: boolean }) {
  return (
    <header className="fixed inset-x-0 top-4 z-50 flex justify-center px-3">
      <nav className="flex items-center gap-1 rounded-full bg-[#0B0F3B] p-1.5 pl-4 text-sm text-[#F3F4FF] shadow-xl">
        <Link href="/" aria-label="Runner home" className="mr-1">
          <Image src="/runner-logo.svg" alt="" width={22} height={24} className="brightness-0 invert" />
        </Link>
        {[["Try it", "#try"], ["Demo", "#demo"], ["Pricing", "#pricing"]].map(([label, href]) => (
          <a key={href} href={href} className="rounded-full px-3 py-2 hover:bg-[#F3F4FF]/10">
            {label}
          </a>
        ))}
        <Link href="/workflows" className="rounded-full bg-[#FFD43B] px-4 py-2 text-[#0B0F3B]">
          {cta}
        </Link>
        {signedIn && (
          <span className="flex px-1">
            <UserButton />
          </span>
        )}
      </nav>
    </header>
  );
}

export function Showcase({ display }: { display: string }) {
  return (
    <section id="demo" className="bg-[#F3F4FF] px-5 pb-28 pt-24 text-[#0B0F3B] md:px-[6vw]">
      <h2 className={`${display} text-5xl font-semibold leading-[0.95] md:text-7xl`}>See it run</h2>
      <MediaSlot media={demoVideo} className="mt-10" />
      {/* side by side only when there is room; a third of a tablet is too narrow */}
      <div className="mt-16 grid gap-6 lg:grid-cols-6">
        <EditorScene className="h-[39rem] md:h-[30rem] lg:col-span-4" />
        <ConnectionsScene className="h-[32rem] md:h-[30rem] lg:col-span-2" />
        <WorkflowsScene className="h-[30rem] lg:col-span-2" />
        <RunsScene className="h-[40rem] md:h-[30rem] lg:col-span-4" />
      </div>
    </section>
  );
}

export function Pricing({ display }: { display: string }) {
  return (
    <section id="pricing" className="bg-[#0B0F3B] px-5 py-24 text-[#F3F4FF] md:px-[6vw] md:py-36">
      <h2 className={`${display} text-5xl font-semibold leading-[0.95] md:text-7xl`}>Start free</h2>
      <p className="mt-5 max-w-xl text-lg text-[#F3F4FF]/75">
        New accounts get 10 free credits to try it out.
      </p>
      <div className="mt-12 grid max-w-4xl gap-6 md:grid-cols-2">
        {pricing.map((plan, i) => (
          <div key={plan.title} className={`rounded-3xl p-8 ${i ? "bg-[#FFD43B] text-[#0B0F3B]" : "bg-[#2432D9]"}`}>
            <h3 className="text-xl">{plan.title}</h3>
            <p className={`${display} mt-2 text-6xl font-semibold`}>{plan.price}</p>
            <ul className="mt-8 space-y-3">
              {plan.features.map((f) => (
                <li key={f.name} className={f.disabled ? "line-through opacity-50" : ""}>
                  {f.name}
                  {f.disabled && <span className="sr-only"> (not included)</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Finish({ cta, display }: { cta: string; display: string }) {
  return (
    <footer className="overflow-hidden bg-[#2432D9] px-5 pt-24 text-center text-[#F3F4FF]">
      <h2 className={`${display} text-4xl font-semibold md:text-7xl`}>Hand off the busywork</h2>
      <Link
        href="/workflows"
        className="mt-8 inline-block rounded-full bg-[#FFD43B] px-9 py-4 text-lg text-[#0B0F3B] transition-transform hover:scale-105"
      >
        {cta}
      </Link>
      <p className="mt-16 text-sm text-[#F3F4FF]/75">
        Runner is in beta. Designed and developed by{" "}
        <a href="https://www.mhazari.in/" target="_blank" rel="noreferrer" className="underline">
          Mayukh Hazari
        </a>
      </p>
      <p className="mt-3 flex justify-center gap-5 text-sm text-[#F3F4FF]/75">
        <Link href="/privacy" className="underline">Privacy</Link>
        <Link href="/terms" className="underline">Terms</Link>
      </p>
      <p aria-hidden className={`${display} mt-6 translate-y-[18%] text-[26vw] font-semibold leading-none tracking-[-0.03em]`}>
        Runner
      </p>
    </footer>
  );
}
