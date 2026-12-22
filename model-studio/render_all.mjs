import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const petsOutDir = path.join(projectRoot, "public", "assets", "pets");
const sheetsOutDir = path.join(projectRoot, "docs", "model-sheets");
const modelsOutDir = path.join(projectRoot, "docs", "models");

fs.mkdirSync(petsOutDir, { recursive: true });
fs.mkdirSync(sheetsOutDir, { recursive: true });
fs.mkdirSync(modelsOutDir, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || "/").split("?")[0];
      const filePath = path.join(__dirname, urlPath === "/" ? "render.html" : urlPath);
      if (!filePath.startsWith(__dirname) || !fs.existsSync(filePath)) {
        res.statusCode = 404;
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath);
      res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}/render.html` });
    });
  });
}

function findBrowser() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("No Chrome or Edge executable found.");
}

function saveDataUrl(dataUrl, outPath) {
  const base64 = dataUrl.replace(/^data:image\/png;base64,/, "");
  fs.writeFileSync(outPath, Buffer.from(base64, "base64"));
}

const { server, url } = await startServer();
const browser = await puppeteer.launch({
  executablePath: findBrowser(),
  headless: "new",
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader-webgl",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
    "--no-sandbox",
  ],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 512, height: 512, deviceScaleFactor: 2 });
  page.on("pageerror", (err) => console.error("PAGEERROR:", err));
  page.on("console", (msg) => {
    if (msg.type() === "error") console.error("CONSOLE:", msg.text());
  });

  await page.goto(url, { waitUntil: "networkidle0" });
  await page.waitForFunction(() => window.__STUDIO_READY__ === true, { timeout: 20000 });

  const jobs = [
    // Thanos facing slightly right toward Rocket (+yaw)
    { char: "thanos", pose: "idle", yaw: 0.34, file: "thanos-idle.png" },
    { char: "thanos", pose: "drag", yaw: 0.24, file: "thanos-drag.png" },
    { char: "thanos", pose: "snap", yaw: 0.42, file: "thanos-snap.png" },
    { char: "thanos", pose: "glare", yaw: 0.22, file: "thanos-glare.png" },
    { char: "thanos", pose: "flex", yaw: 0.42, file: "thanos-flex.png" },
    { char: "thanos", pose: "slash", yaw: 0.32, file: "thanos-slash.png" },
    // Rocket facing slightly left toward Thanos (-yaw)
    { char: "rocket", pose: "idle", yaw: -0.36, file: "rocket-idle.png" },
    { char: "rocket", pose: "drag", yaw: -0.18, file: "rocket-drag.png" },
    { char: "rocket", pose: "steal", yaw: -0.58, file: "rocket-steal.png" },
    { char: "rocket", pose: "dust", yaw: -0.28, file: "rocket-dust.png" },
    { char: "rocket", pose: "laugh", yaw: -0.3, file: "rocket-laugh.png" },
    { char: "rocket", pose: "salute", yaw: -0.22, file: "rocket-salute.png" },
    { char: "rocket", pose: "shoot", yaw: -0.32, file: "rocket-shoot.png" },
  ];

  for (const job of jobs) {
    const dataUrl = await page.evaluate(
      ({ char, pose, yaw }) => window.__STUDIO__.renderSprite(char, pose, yaw, null),
      job,
    );
    const outPath = path.join(petsOutDir, job.file);
    saveDataUrl(dataUrl, outPath);
    console.log(`Rendered ${job.file} (${fs.statSync(outPath).size} bytes)`);
  }

  // Render turnaround model sheets
  const thanosSheet = await page.evaluate(() =>
    window.__STUDIO__.renderTurnaroundSheet(
      "thanos",
      "灭霸 (Thanos) — 3D 建模四视图设定 (MCU 终局之战金灰战甲 + 无限手套)",
    ),
  );
  saveDataUrl(thanosSheet, path.join(sheetsOutDir, "thanos-turnaround.png"));
  console.log("Rendered thanos-turnaround.png");

  const rocketSheet = await page.evaluate(() =>
    window.__STUDIO__.renderTurnaroundSheet(
      "rocket",
      "小浣熊 (Rocket Raccoon) — 3D 建模四视图设定 (银河护卫队战术背心 + 等离子枪)",
    ),
  );
  saveDataUrl(rocketSheet, path.join(sheetsOutDir, "rocket-turnaround.png"));
  console.log("Rendered rocket-turnaround.png");

  // Render a composite action showcase strip for easy inspection!
  const exportOne = async (char, outName) => {
    const b64 = await page.evaluate((c) => window.__STUDIO__.exportGLB(c), char);
    const outPath = path.join(modelsOutDir, outName);
    fs.writeFileSync(outPath, Buffer.from(b64, "base64"));
    console.log(`Exported ${outName} (${fs.statSync(outPath).size} bytes)`);
  };
  await exportOne("thanos", "thanos.glb");
  await exportOne("rocket", "rocket.glb");
} finally {
  await browser.close();
  server.close();
}
