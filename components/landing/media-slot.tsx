import Image from "next/image";
import { cn } from "@/lib/utils";
import DemoVideo from "./demo-video";
import type { Media } from "./media";

export function MediaSlot({
  media,
  className,
}: {
  media: Media;
  className?: string;
}) {
  return (
    <figure className={cn("flex flex-col gap-3", className)}>
      <div className="dark relative aspect-video w-full overflow-hidden rounded-2xl border bg-background text-foreground">
        {media.src ? (
          media.kind === "video" ? (
            <DemoVideo media={media} />
          ) : (
            <Image
              src={media.src}
              alt={media.title}
              fill
              sizes="(min-width: 768px) 60vw, 100vw"
              className="object-cover object-top"
            />
          )
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0B0F3B] border-2 border-dashed border-[#F3F4FF]/30 rounded-2xl p-5 text-center text-[#F3F4FF]">
            <span className="text-lg">
              {media.kind === "video" ? "Demo video" : "Screenshot"} {media.id}
            </span>
            <span className="max-w-sm text-sm text-[#F3F4FF]/65">
              Coming soon
            </span>
          </div>
        )}
      </div>
      <figcaption className="text-base text-[#0B0F3B]">
        {media.title}
      </figcaption>
    </figure>
  );
}
