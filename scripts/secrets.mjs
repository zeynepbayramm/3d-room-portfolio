/**
 * Asks for the secret settings of the online site and hands them straight to Cloudflare.
 * Nothing is shown, written to a file or kept. Run it in a window of its own: node scripts/secrets.mjs
 */
import { spawnSync } from "node:child_process";

const PROJECT = "portfolio-zey";
const QUESTIONS = [
  { name: "RESEND_KEY", ask: "1/3  Resend API key (starts with re_)", hidden: true, wrong: (v) => !/^re_\S+$/.test(v) && "The key must start with re_. Try again." },
  { name: "MAIL_TO", ask: "2/3  Email address of the Resend account", wrong: (v) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && "This does not look like an email address. Try again." },
  { name: "ADMIN_PASSWORD", ask: "3/3  New password for the review page (at least 12 characters)", hidden: true, twice: true, wrong: (v) => v.length < 12 && "The password needs at least 12 characters. Try again." },
];

function read(prompt, hidden) {
  return new Promise((resolve) => {
    const { stdin, stdout } = process;
    stdout.write(`${prompt}: `);
    stdin.setRawMode(true);
    stdin.setEncoding("utf8");
    stdin.resume();
    let value = "";
    const onData = (chunk) => {
      // pasted text may come wrapped in marks from the terminal
      for (const c of chunk.replace(/\x1b\[20[01]~/g, "")) {
        if (c === "\x03") process.exit(1);
        if (c === "\r" || c === "\n") {
          stdin.off("data", onData);
          stdin.setRawMode(false);
          stdin.pause();
          stdout.write("\n");
          return resolve(value.trim());
        }
        if (c === "\x7f" || c === "\b") {
          if (value) stdout.write("\b \b");
          value = value.slice(0, -1);
        } else if (c >= " ") {
          value += c;
          stdout.write(hidden ? "*" : c);
        }
      }
    };
    stdin.on("data", onData);
  });
}

console.log("\nYour answers go straight to Cloudflare and are kept nowhere else.\nRight click or Ctrl+V to paste.\n");
for (const q of QUESTIONS) {
  let value;
  for (;;) {
    value = await read(q.ask, q.hidden);
    const problem = q.wrong(value) || (q.twice && (await read("     Type the same password again", true)) !== value && "The two passwords differ. Try again.");
    if (!problem) break;
    console.log(`     ${problem}`);
  }
  // one fixed command line; the value itself goes in through the pipe, never as an argument
  const r = spawnSync(`npx --yes wrangler@4.177.0 pages secret put ${q.name} --project-name ${PROJECT}`, { shell: true, input: value, stdio: ["pipe", "pipe", "pipe"], encoding: "utf8" });
  if (r.status !== 0) {
    console.log(`     Not saved: ${q.name}\n${r.stderr || r.stdout}`);
    process.exit(1);
  }
  console.log("     Saved.\n");
}
console.log("Done. The values count from the next deploy on.");
