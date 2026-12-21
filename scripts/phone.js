/**
 * npm run phone
 *
 * Runs ARISE on a phone that cannot reach this computer directly, for example
 * when the Wi-Fi blocks devices from talking to each other (client isolation),
 * or when the phone is on mobile data.
 *
 * 1. Starts the backend on port 3000 (unless it is already running).
 * 2. Opens a Cloudflare quick tunnel to it and reads the https address.
 * 3. Starts Expo in tunnel mode with that address as EXPO_PUBLIC_ARISE_API_URL.
 * Scan the QR code Expo prints with Expo Go. Press Ctrl+C to stop everything.
 */
const { spawn, spawnSync } = require("child_process");
const fs = require("fs");
const http = require("http");
const path = require("path");

const root = path.join(__dirname, "..");
const children = [];

function findCloudflared() {
  const which = spawnSync(process.platform === "win32" ? "where" : "which", ["cloudflared"], { encoding: "utf8" });
  if (which.status === 0) return which.stdout.split(/\r?\n/)[0].trim();
  const candidates = ["C:\\Program Files (x86)\\cloudflared\\cloudflared.exe", "C:\\Program Files\\cloudflared\\cloudflared.exe"];
  return candidates.find((p) => fs.existsSync(p));
}

function backendUp() {
  return new Promise((resolve) => {
    const req = http.get("http://localhost:3000/health", (res) => { res.resume(); resolve(res.statusCode === 200); });
    req.on("error", () => resolve(false));
    req.setTimeout(1500, () => { req.destroy(); resolve(false); });
  });
}

async function waitFor(check, ms, label) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return;
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Timed out waiting for ${label}`);
}

// npm and npx are .cmd files on Windows, so they run through the shell as one command line.
function start(commandLine, opts = {}) {
  const child = spawn(commandLine, { cwd: root, shell: true, ...opts });
  children.push(child);
  return child;
}

function stopAll() {
  for (const c of children) {
    if (c.exitCode !== null) continue;
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(c.pid), "/T", "/F"], { stdio: "ignore" });
    else c.kill("SIGTERM");
  }
}
process.on("SIGINT", () => { stopAll(); process.exit(0); });
process.on("exit", stopAll);

(async () => {
  const cloudflared = findCloudflared();
  if (!cloudflared) {
    console.error("cloudflared is not installed. On Windows run: winget install Cloudflare.cloudflared");
    process.exit(1);
  }

  if (await backendUp()) {
    console.log("Backend already running on port 3000.");
  } else {
    console.log("Starting the backend...");
    const backend = start("npm run dev", { cwd: path.join(root, "backend"), stdio: ["ignore", "pipe", "pipe"] });
    backend.stdout.on("data", (d) => process.stdout.write(`[backend] ${d}`));
    backend.stderr.on("data", (d) => process.stderr.write(`[backend] ${d}`));
    await waitFor(backendUp, 60000, "the backend");
  }

  console.log("Opening a tunnel to the backend...");
  const tunnel = spawn(cloudflared, ["tunnel", "--no-autoupdate", "--url", "http://localhost:3000"], { cwd: root, stdio: ["ignore", "pipe", "pipe"] });
  children.push(tunnel);
  const apiUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("No tunnel address after 60 seconds")), 60000);
    const onData = (d) => {
      const m = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/.exec(String(d));
      if (m) { clearTimeout(timer); resolve(m[0]); }
    };
    tunnel.stdout.on("data", onData);
    tunnel.stderr.on("data", onData);
    tunnel.on("exit", (code) => reject(new Error(`cloudflared stopped (code ${code})`)));
  });

  // A new tunnel address needs a few seconds before it resolves. Asking too early
  // makes Windows remember "not found" for a while, so wait before the first check.
  console.log(`Tunnel address: ${apiUrl} (checking it in 15 seconds)`);
  await new Promise((r) => setTimeout(r, 15000));
  const reachable = () => new Promise((resolve) => {
    require("https").get(`${apiUrl}/health`, (res) => { res.resume(); resolve(res.statusCode === 200); })
      .on("error", () => resolve(false)).setTimeout(8000, function () { this.destroy(); resolve(false); });
  });
  try {
    await waitFor(reachable, 45000, "the backend tunnel");
    console.log("Backend reachable through the tunnel.");
  } catch {
    console.warn("Could not confirm the tunnel from this computer yet; the phone usually reaches it anyway.");
  }

  console.log("Starting Expo in tunnel mode (the first start can take a minute)...");
  const expo = start("npx expo start --tunnel --clear", {
    stdio: "inherit",
    env: { ...process.env, EXPO_PUBLIC_ARISE_API_URL: apiUrl },
  });
  expo.on("exit", (code) => { stopAll(); process.exit(code ?? 0); });
})().catch((err) => {
  console.error(err.message);
  stopAll();
  process.exit(1);
});
