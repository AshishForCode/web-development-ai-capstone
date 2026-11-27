const crypto = require("node:crypto");
const path = require("node:path");
const { spawn } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const node = process.execPath;
const children = [];
let stopping = false;
let mongoServer;

const staticDemos = [
  { name: "Exp 01 Portfolio", folder: "Exp01-Portfolio", port: 4101 },
  { name: "Exp 02 Landing Page", folder: "Exp02-Landing-Page", port: 4102 },
  { name: "Exp 03 DOM Lab", folder: "Exp03-DOM-Lab", port: 4103 },
  { name: "Exp 04 Multi-page Website", folder: "Exp04-Multi-Page-Website", port: 4104 }
];

const aiDemos = [
  { name: "Exp 09 Text Generation", folder: "Exp09-AI-Text-Generation", port: 4109, env: { AI_PROVIDER: "demo" } },
  { name: "Exp 10 Campus Chatbot", folder: "Exp10-AI-Chatbot", port: 4110, env: { AI_PROVIDER: "demo" } },
  { name: "Exp 11 Content Generator", folder: "Exp11-Content-Generator", port: 4111 },
  { name: "Exp 12 Image Studio", folder: "Exp12-AI-Image-Studio", port: 4112 }
];

const databaseDemos = [
  { name: "Exp 05 Task Manager", folder: "Exp05-CRUD-App", port: 4105, database: "exp05" },
  { name: "Exp 06 Authentication", folder: "Exp06-Authentication", port: 4106, database: "exp06", env: { JWT_SECRET: randomSecret() } },
  { name: "Exp 07 Product API", folder: "Exp07-REST-API", port: 4107, database: "exp07" },
  { name: "Exp 08 Student Management", folder: "Exp08-Student-Management", port: 4108, database: "exp08" },
  {
    name: "Exp 15 Aster API",
    folder: "Exp15-Full-Stack-App",
    port: 4000,
    database: "exp15",
    env: { JWT_SECRET: randomSecret(), SEED_DEMO_USERS: "true", AI_PROVIDER: "demo" }
  }
];

function randomSecret() {
  return crypto.randomBytes(48).toString("base64url");
}

function startProcess(name, args, cwd, env) {
  const child = spawn(node, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: ["ignore", "pipe", "pipe"]
  });
  children.push(child);
  for (const stream of [child.stdout, child.stderr]) {
    stream.setEncoding("utf8");
    let pending = "";
    stream.on("data", (chunk) => {
      pending += chunk;
      const lines = pending.split(/\r?\n/);
      pending = lines.pop() || "";
      for (const line of lines) if (line) console.log(`[${name}] ${line}`);
    });
    stream.on("end", () => {
      if (pending) console.log(`[${name}] ${pending}`);
    });
  }
  child.on("error", (error) => console.error(`[${name}] Could not start: ${error.message}`));
  child.on("exit", (code, signal) => {
    if (!stopping) {
      console.error(`[${name}] stopped${signal ? ` (${signal})` : ` with exit code ${code}`}`);
    }
  });
  return child;
}

function startStaticDemo(demo) {
  const folder = path.join(root, demo.folder);
  startProcess(demo.name, [path.join(root, "scripts", "static-demo-server.js")], root, {
    DEMO_ROOT: folder,
    PORT: String(demo.port)
  });
}

function startAppDemo(demo, extraEnv = {}) {
  const folder = path.join(root, demo.folder);
  startProcess(demo.name, ["server.js"], folder, {
    PORT: String(demo.port),
    ...demo.env,
    ...extraEnv
  });
}

async function startDatabaseDemos() {
  try {
    const memoryServerPackage = path.join(
      root,
      "Exp05-CRUD-App",
      "node_modules",
      "mongodb-memory-server"
    );
    const { MongoMemoryServer } = require(memoryServerPackage);
    mongoServer = await MongoMemoryServer.create();
    console.log("[MongoDB] Shared temporary database is ready.");

    for (const demo of databaseDemos) {
      if (demo.port === 4000 && await isAsterApiRunning()) {
        console.log("[Exp 15 Aster API] Reusing the API already running on port 4000.");
        continue;
      }
      const uri = mongoServer.getUri(demo.database);
      startAppDemo(demo, { MONGODB_URI: uri });
    }
  } catch (error) {
    console.error(`[MongoDB] Database-backed demos could not start: ${error.message}`);
    console.error("[MongoDB] Install Exp05 dependencies with `npm install --prefix Exp05-CRUD-App` and retry.");
  }
}

async function isAsterApiRunning() {
  try {
    const response = await fetch("http://localhost:4000/api/health", {
      signal: AbortSignal.timeout(1500)
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function stop() {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  if (mongoServer) await mongoServer.stop();
  process.exit(0);
}

process.on("SIGINT", stop);
process.on("SIGTERM", stop);

for (const demo of staticDemos) startStaticDemo(demo);
for (const demo of aiDemos) startAppDemo(demo);
startDatabaseDemos();

console.log("Project demos are starting. Open the Projects page in the Aster Studio frontend.");
console.log("Experiments 01–12 use ports 4101–4112; the Exp 15 API uses port 4000.");
