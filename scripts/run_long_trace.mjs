import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const requestDir = resolve(root, "data/long-trace/requests");
const responseDir = resolve(root, "data/long-trace/responses");

const repeatConflict = process.argv.includes("--repeat-conflict");
const names = repeatConflict
  ? [
      "opus48-long-plain-conflict",
      "opus48-long-reminder-conflict",
      "opus48-long-mid-conflict",
    ]
  : [
      "opus48-long-baseline-conflict",
      "opus48-long-plain-conflict",
      "opus48-long-reminder-conflict",
      "opus48-long-mid-conflict",
      "opus48-long-reminder-compatible",
      "opus48-long-mid-compatible",
    ];

const token = process.env.ANTHROPIC_AUTH_TOKEN;
if (!token) throw new Error("ANTHROPIC_AUTH_TOKEN is missing");

const rounds = repeatConflict ? [2, 3, 4] : [1];
for (const round of rounds) {
  for (const name of names) {
    const body = await readFile(resolve(requestDir, `${name}.json`), "utf8");
    const response = await fetch("https://zenmux.ai/api/anthropic/v1/messages", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
        "anthropic-version": "2023-06-01",
      },
      body,
    });
    const raw = await response.text();
    const outputName = repeatConflict
      ? resolve(responseDir, `${name}-response-r${round}.json`)
      : resolve(responseDir, `${name}-response.json`);
    await writeFile(outputName, raw);
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      console.log(name, `round=${round}`, `HTTP=${response.status}`, raw.slice(0, 240));
      continue;
    }
    const text = (data.content ?? [])
      .filter((block) => block.type === "text")
      .map((block) => block.text ?? "")
      .join("");
    const usage = data.usage ?? {};
    console.log(
      name,
      `round=${round}`,
      `HTTP=${response.status}`,
      `stop=${data.stop_reason}`,
      `input=${usage.input_tokens}`,
      `create=${usage.cache_creation_input_tokens}`,
      `read=${usage.cache_read_input_tokens}`,
      `output=${usage.output_tokens}`,
      `preview=${JSON.stringify(text.slice(0, 160))}`,
    );
  }
}
