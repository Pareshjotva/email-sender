import { spawn } from "node:child_process";
import { networkInterfaces } from "node:os";

const host = process.argv[2];
const addresses = Object.values(networkInterfaces()).flat();
if (!addresses.some(item => item?.family === "IPv4" && item.address === host)
    || !/^(192\.168|10\.\d+|172\.(1[6-9]|2\d|3[01]))\./.test(host)) {
  throw Error("Provide the private IPv4 address of this computer on trusted Wi-Fi.");
}
const origin = "http://" + host + ":3100";
console.log("Phone login on trusted Wi-Fi only", origin + "/login");
const web = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", host, "-p", "3100"], {
  stdio: "inherit", env: { ...process.env, AUTH_URL: origin, NEXTAUTH_URL: origin },
});
web.on("exit", code => { process.exitCode = code ?? 1; });
process.on("SIGINT", () => web.kill());
