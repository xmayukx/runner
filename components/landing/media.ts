// Drop a file into /public/media and set `src` to replace its placeholder.
export type Media = {
  id: string;
  kind: "video" | "image";
  title: string;
  capture: string;
  size: string;
  src?: string; // e.g. "/media/demo.mp4"
};

export const demoVideo: Media = {
  id: "V1",
  kind: "video",
  title: "A workflow, start to finish",
  capture:
    "60 to 90 seconds: build Drive to Discord, Slack and Notion, publish it, upload a file, show the messages arriving.",
  size: "1920×1080 MP4",
};

export const screenshots: Media[] = [
  {
    id: "S1",
    kind: "image",
    title: "The editor",
    capture: "A finished workflow on the canvas with the side panel open.",
    size: "2400×1500",
  },
  {
    id: "S2",
    kind: "image",
    title: "Connections",
    capture: "Drive, Discord, Slack and Notion all showing as connected.",
    size: "1600×1200",
  },
  {
    id: "S3",
    kind: "image",
    title: "Your workflows",
    capture: "Three or four named workflows, at least two published.",
    size: "1600×1200",
  },
  {
    id: "S4",
    kind: "image",
    title: "Credits and plan",
    capture: "The billing page with the credit meter partly used.",
    size: "2400×1000",
  },
];
