// Reverse the lines of a file (Node 22, main.ts).
// Input path is the first command-line argument; result goes to stdout.
// Lines are separated by "\n" only: a carriage return is line content
// and is preserved byte-for-byte, as is every other character. Output
// is the lines in reverse order, each terminated by a single "\n"
// (including a final newline after the last line). Empty input
// produces empty output; a single line stays a single line.
//
// Line convention (asserted in tests): a trailing "\n" terminates the last line rather
// than adding an empty one, so "a\n" is one line and "a\n\n" is the
// two lines "a" and "". "\n" alone is one empty line -> "\n".
//
// Implementation works on the raw Buffer (no decoding, so UTF-8 and
// any other bytes round-trip exactly): native indexOf finds the line
// starts, then each line segment is copied into one preallocated
// output buffer in reverse order. Handles the stated maximum of
// 1,000,000 lines / 64 MiB in well under a second.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { join, basename } from "node:path";

function solve(buf: Buffer): Buffer {
  const len = buf.length;
  if (len === 0) return Buffer.alloc(0);
  const trailingNewline = buf[len - 1] === 10;
  const end = trailingNewline ? len - 1 : len; // content region [0, end)
  const starts: number[] = [0];
  for (let pos = buf.indexOf(10, 0); pos !== -1 && pos < end; pos = buf.indexOf(10, pos + 1)) {
    starts.push(pos + 1);
  }
  // Output = line contents + one "\n" per line.
  const out = Buffer.alloc(len + (trailingNewline ? 0 : 1));
  let o = 0;
  for (let k = starts.length - 1; k >= 0; k--) {
    const s = starts[k];
    const e = k + 1 < starts.length ? starts[k + 1] - 1 : end;
    buf.copy(out, o, s, e);
    o += e - s;
    out[o++] = 10;
  }
  if (o !== out.length) throw new Error("internal length mismatch");
  return out;
}

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const arg = process.argv[2];

if (arg) {
  const out = solve(readFileSync(arg));
  process.stdout.write(out);
  // Also drop <id>.out in the output dir when one is mounted, so the
  // entry satisfies the /input -> /output convention either way.
  try {
    mkdirSync(outputDir, { recursive: true });
    writeFileSync(join(outputDir, basename(arg).replace(/\.in$/, "") + ".out"), out);
  } catch {}
} else {
  const names = readdirSync(inputDir).sort();
  const inputs = names.filter((n) => n.endsWith(".in"));
  const files = inputs.length > 0 ? inputs : names;
  mkdirSync(outputDir, { recursive: true });
  for (const name of files) {
    const out = solve(readFileSync(join(inputDir, name)));
    writeFileSync(join(outputDir, name.replace(/\.in$/, "") + ".out"), out);
    if (files.length === 1) process.stdout.write(out);
  }
}
