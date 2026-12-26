export const RULE_KINDS = [
  { value: "name_contains", label: "File name contains" },
  { value: "name_excludes", label: "File name does not contain" },
  { value: "type_is", label: "File type is" },
] as const;

const office = "application/vnd.openxmlformats-officedocument.";
const google = "application/vnd.google-apps.";

export const FILE_TYPES = [
  { value: "pdf", label: "PDF", mime: ["application/pdf"], ext: ["pdf"] },
  { value: "image", label: "Image", mime: ["image/"], ext: ["png", "jpg", "jpeg", "gif", "webp", "heic", "svg"] },
  { value: "video", label: "Video", mime: ["video/"], ext: ["mp4", "mov", "webm", "mkv", "avi"] },
  {
    value: "document",
    label: "Document",
    mime: [`${google}document`, "application/msword", `${office}wordprocessingml`],
    ext: ["doc", "docx", "odt"],
  },
  {
    value: "spreadsheet",
    label: "Spreadsheet",
    mime: [`${google}spreadsheet`, "application/vnd.ms-excel", `${office}spreadsheetml`, "text/csv"],
    ext: ["xls", "xlsx", "csv", "ods"],
  },
  {
    value: "presentation",
    label: "Presentation",
    mime: [`${google}presentation`, "application/vnd.ms-powerpoint", `${office}presentationml`],
    ext: ["ppt", "pptx", "odp"],
  },
] as const;

export type Rule = { kind: string; value: string };

/** "File type is PDF", or null while the rule is incomplete. */
export function describeRule(rule?: Rule) {
  const kind = RULE_KINDS.find((k) => k.value === rule?.kind);
  const value =
    rule?.kind === "type_is" ? FILE_TYPES.find((t) => t.value === rule.value)?.label : rule?.value?.trim();
  return kind && value ? `${kind.label} ${value}` : null;
}

/** An incomplete rule lets nothing through, so a half-set block never sends by surprise. */
export function checkRule(rule: Rule | undefined, file: { fileName: string; mimeType?: string | null }) {
  const text = describeRule(rule);
  if (!text) return { pass: false, detail: "No rule set" };

  let pass: boolean;
  if (rule!.kind === "type_is") {
    const type = FILE_TYPES.find((t) => t.value === rule!.value)!;
    // older runs have no type recorded, so fall back to the extension
    pass = file.mimeType
      ? type.mime.some((m) => file.mimeType!.startsWith(m))
      : type.ext.some((e) => file.fileName.toLowerCase().endsWith(`.${e}`));
  } else {
    const found = file.fileName.toLowerCase().includes(rule!.value.trim().toLowerCase());
    pass = rule!.kind === "name_contains" ? found : !found;
  }
  return { pass, detail: `${pass ? "Passed" : "Not met"}: ${text.charAt(0).toLowerCase()}${text.slice(1)}` };
}
