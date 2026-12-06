import { readFile } from "node:fs/promises";
export async function readFixture<T>(url: URL): Promise<T> {
  return JSON.parse(await readFile(url, "utf8")) as T;
}
