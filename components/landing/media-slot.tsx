import Image from "next/image";
import { cn } from "@/lib/utils";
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
      <div className="relative w-full flex-1 overflow-hidden rounded-2xl bg-[#0B0F3B]">
        {media.src ? (
          media.kind === "video" ? (
            <video
              src={media.src}
              controls
              playsInline
              preload="metadata"
              className="absolute inset-0 h-full w-full object-cover"
            />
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
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 border-2 border-dashed border-[#F3F4FF]/30 rounded-2xl p-5 text-center text-[#F3F4FF]">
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
