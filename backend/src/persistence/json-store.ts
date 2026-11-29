import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

/** Durable snapshot store for the zero-budget MVP; replaceable by PostgreSQL/Drizzle. */
export class JsonStateStore<T> {
  constructor(
    private readonly filePath: string,
    private readonly initialState: () => T,
  ) {}

  load(): T {
    try {
      return JSON.parse(readFileSync(this.filePath, "utf8")) as T;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return this.initialState();
      throw error;
    }
  }

  save(value: T): void {
    mkdirSync(dirname(this.filePath), { recursive: true });
    const temporaryPath = `${this.filePath}.tmp`;
    writeFileSync(temporaryPath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
    renameSync(temporaryPath, this.filePath);
  }

  get path(): string {
    return this.filePath;
  }
}
