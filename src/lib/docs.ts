import { readFile } from "fs/promises";
import path from "path";
import { cache } from "react";

export type DocFile = {
  title: string;
  description: string;
  filePath: string;
};

export type LoadedDocFile = DocFile & {
  content: string;
};

export const DOC_FILES: DocFile[] = [
  {
    title: "README",
    description: "Overview, setup, scripts, and the main API summary.",
    filePath: "README.md",
  },
  {
    title: "Architecture",
    description: "Design decisions and trade-offs behind the app.",
    filePath: "ARCHITECTURE.md",
  },
  {
    title: "Testing",
    description: "How the test suite is split and what it covers.",
    filePath: "TESTING.md",
  },
  {
    title: "README.de",
    description: "German quick-start and architecture summary.",
    filePath: "README.de.md",
  },
];

export const loadDocs = cache(async (): Promise<LoadedDocFile[]> => {
  return Promise.all(
    DOC_FILES.map(async (doc) => ({
      ...doc,
      content: await readFile(path.join(process.cwd(), doc.filePath), "utf8"),
    })),
  );
});
