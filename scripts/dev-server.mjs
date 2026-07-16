import { spawn } from "node:child_process";
import net from "node:net";

const preferredPort = Number(process.env.PORT ?? 3001);
const maxAttempts = 20;

function isPortOpen(port) {
  return new Promise((resolve) => {
    const server = net.createServer();

    server.once("error", () => resolve(false));
    server.once("listening", () => {
      server.close(() => resolve(true));
    });
    server.listen(port, "127.0.0.1");
  });
}

async function findOpenPort(startPort) {
  for (let offset = 0; offset < maxAttempts; offset += 1) {
    const port = startPort + offset;
    if (await isPortOpen(port)) return port;
  }

  throw new Error(`No open port found from ${startPort} to ${startPort + maxAttempts - 1}.`);
}

const port = await findOpenPort(preferredPort);

if (port !== preferredPort) {
  console.log(`Port ${preferredPort} is in use, starting frontend on ${port} instead.`);
}

const nextBin = process.platform === "win32" ? "node_modules/.bin/next.cmd" : "node_modules/.bin/next";

const child = spawn(nextBin, ["dev", "-p", String(port)], {
  stdio: "inherit",
  shell: false,
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    child.kill(signal);
  });
}

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }

  process.exit(code ?? 0);
});
