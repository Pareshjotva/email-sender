import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

if (!existsSync(".next/BUILD_ID") || !existsSync("dist/worker/index.js")) {
  throw new Error("Run npm run build and npm run worker:build first");
}
const children = [
  spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3000"], { stdio: "inherit" }),
  spawn(process.execPath, ["dist/worker/index.js"], { stdio: "inherit" }),
];
function stop() {
  for (const child of children) if (child.exitCode === null && !child.killed) child.kill();
}
for (const child of children) child.once("exit", code => {
  if (code) process.exitCode = code;
  stop();
});
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
