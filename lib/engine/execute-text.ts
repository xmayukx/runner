// templates are stored either as plain text or as a JSON string
export function readTemplate(template: string): string {
  try {
    const value = JSON.parse(template);
    return typeof value === "string" ? value : JSON.stringify(value);
  } catch {
    return template;
  }
}
