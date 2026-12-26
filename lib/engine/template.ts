export const VARIABLES = [
  { token: "{file_name}", label: "File name" },
  { token: "{file_link}", label: "File link" },
  { token: "{date}", label: "Date" },
] as const;

export type FileInfo = { fileName: string; fileUrl: string | null; createdAt: Date };

export const SAMPLE_FILE = { fileName: "Sample file.pdf", fileUrl: "https://drive.google.com/sample" };

// a file name is written by whoever made the file, so it must not be able to ping a channel
export function safe(value: string, app: string) {
  if (app === "Slack") return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  if (app === "Discord") return value.replace(/@/g, "@\u200b");
  return value;
}

export function fillTemplate(template: string, file: FileInfo, app: string) {
  const values: Record<string, string> = {
    "{file_name}": safe(file.fileName, app),
    "{file_link}": file.fileUrl ?? "",
    "{date}": file.createdAt.toISOString().slice(0, 10),
  };
  // one pass, so a file called "{file_link}" is not expanded again
  return template.replace(/\{(file_name|file_link|date)\}/g, (token) => values[token]);
}
