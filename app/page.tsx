import { HeroStory } from "@/components/landing/hero-story";
import { Playground } from "@/components/landing/playground";
import { Finish, Nav, Pricing, Showcase } from "@/components/landing/sections";
import { clashDisplay } from "@/lib/fonts";
import { auth } from "@clerk/nextjs/server";

export default async function Home() {
  const signedIn = !!(await auth()).userId;
  const cta = signedIn ? "Open Runner" : "Start free";
  const display = clashDisplay.className;

  return (
    <main>
      <Nav cta={cta} signedIn={signedIn} />
      <HeroStory cta={cta} display={display} />
      <Playground display={display} />
      <Showcase display={display} />
      <Pricing display={display} />
      <Finish cta={cta} display={display} />
    </main>
  );
}
