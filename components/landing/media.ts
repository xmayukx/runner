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
