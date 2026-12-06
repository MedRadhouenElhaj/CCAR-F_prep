export const labNames = [
  "support",
  "configuration",
  "research",
  "mcp",
  "ci-review",
  "extraction",
] as const;
export type LabName = (typeof labNames)[number];
export function parseLab(name: string | undefined): LabName {
  if (!labNames.includes(name as LabName))
    throw Error(`Choose a lab: ${labNames.join(", ")}`);
  return name as LabName;
}
export async function loadLab(
  name: LabName,
  implementation: "starter" | "solution" = "solution",
): Promise<{ demonstrate: () => Promise<unknown> }> {
  return import(`../${name}/${implementation}/index.ts`);
}
