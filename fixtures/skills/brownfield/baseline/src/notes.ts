import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function saveNote(directory: string, id: string, body: string): string {
  const path = join(directory, id + ".txt");
  writeFileSync(path, body, { encoding: "utf8", flag: "wx" });
  return path;
}

export function noteNames(directory: string): string[] {
  return readdirSync(directory).filter(name => name.endsWith(".txt"));
}
