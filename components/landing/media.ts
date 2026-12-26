// Drop a file into /public/media and set `src` to replace its placeholder.
export type Media = {
  id: string;
  kind: "video" | "image";
  title: string;
  capture: string;
  size: string;
  src?: string; // e.g. "/media/demo.mp4"
  poster?: string; // still shown before a video plays
};

export const demoVideo: Media = {
  id: "V1",
  kind: "video",
  title: "A workflow, start to finish",
  capture:
    "48 seconds, silent: build a Drive to Slack workflow, a file arrives, the run is checked, a failure raises an alert.",
  size: "1920×1080 MP4",
  src: "/media/runner-demo.mp4",
  poster: "/media/runner-demo-poster.jpg",
};
