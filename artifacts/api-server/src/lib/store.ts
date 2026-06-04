import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../../data");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function filePath(name: string) {
  return path.join(DATA_DIR, `${name}.json`);
}

export function readStore<T>(name: string): T[] {
  const fp = filePath(name);
  if (!fs.existsSync(fp)) return [];
  try {
    return JSON.parse(fs.readFileSync(fp, "utf-8")) as T[];
  } catch {
    return [];
  }
}

export function writeStore<T>(name: string, data: T[]): void {
  fs.writeFileSync(filePath(name), JSON.stringify(data, null, 2), "utf-8");
}

export function findOne<T>(name: string, predicate: (item: T) => boolean): T | undefined {
  return readStore<T>(name).find(predicate);
}

export function findAll<T>(name: string, predicate: (item: T) => boolean): T[] {
  return readStore<T>(name).filter(predicate);
}

export function insert<T>(name: string, item: T): T {
  const data = readStore<T>(name);
  data.push(item);
  writeStore(name, data);
  return item;
}

export function update<T>(name: string, predicate: (item: T) => boolean, updater: (item: T) => T): T | undefined {
  const data = readStore<T>(name);
  let updated: T | undefined;
  const newData = data.map((item) => {
    if (predicate(item)) {
      updated = updater(item);
      return updated;
    }
    return item;
  });
  writeStore(name, newData);
  return updated;
}

export function remove<T>(name: string, predicate: (item: T) => boolean): void {
  const data = readStore<T>(name).filter((item) => !predicate(item));
  writeStore(name, data);
}
