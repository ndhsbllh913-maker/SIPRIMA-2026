import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "20mb" }));

// Persistent JSON storage directory for backend data
const DATA_DIR = path.join(process.cwd(), "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const getFilePath = (name: string) => path.join(DATA_DIR, `${name}.json`);

function readData<T>(name: string, fallback: T): T {
  try {
    const file = getFilePath(name);
    if (fs.existsSync(file)) {
      const content = fs.readFileSync(file, "utf-8");
      return JSON.parse(content);
    }
  } catch (err) {
    console.error(`Error reading ${name} data:`, err);
  }
  return fallback;
}

function writeData<T>(name: string, data: T): void {
  try {
    const file = getFilePath(name);
    fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error(`Error writing ${name} data:`, err);
  }
}

// REST API Endpoints

// Health
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", storage: "Backend Server Database Active" });
});

// Reports
app.get("/api/reports", (req, res) => {
  const reports = readData("reports", []);
  res.json(reports);
});

app.post("/api/reports", (req, res) => {
  const report = req.body;
  if (Array.isArray(report)) {
    // Batch upsert
    const current = readData<any[]>("reports", []);
    const map = new Map<string, any>();
    current.forEach(r => map.set(r.id, r));
    report.forEach(r => map.set(r.id, r));
    const updated = Array.from(map.values());
    writeData("reports", updated);
    return res.json({ success: true, count: updated.length });
  }

  if (!report || !report.id) {
    return res.status(400).json({ error: "Invalid report data" });
  }

  const current = readData<any[]>("reports", []);
  const index = current.findIndex(r => r.id === report.id);
  if (index >= 0) {
    current[index] = { ...current[index], ...report };
  } else {
    current.unshift(report);
  }
  writeData("reports", current);
  res.json({ success: true, report });
});

app.put("/api/reports/:id", (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  const current = readData<any[]>("reports", []);
  const index = current.findIndex(r => r.id === id);
  if (index >= 0) {
    current[index] = { ...current[index], ...updates };
    writeData("reports", current);
    return res.json({ success: true, report: current[index] });
  }
  res.status(404).json({ error: "Report not found" });
});

app.delete("/api/reports/:id", (req, res) => {
  const { id } = req.params;
  const current = readData<any[]>("reports", []);
  const filtered = current.filter(r => r.id !== id);
  writeData("reports", filtered);
  res.json({ success: true });
});

// Settings
app.get("/api/settings", (req, res) => {
  const settings = readData("settings", null);
  res.json(settings);
});

app.post("/api/settings", (req, res) => {
  const newSettings = req.body;
  writeData("settings", newSettings);
  res.json({ success: true, settings: newSettings });
});

// Assets
app.get("/api/asets", (req, res) => {
  const asets = readData("asets", []);
  res.json(asets);
});

app.post("/api/asets", (req, res) => {
  const item = req.body;
  const current = readData<any[]>("asets", []);
  const index = current.findIndex(a => a.id === item.id);
  if (index >= 0) {
    current[index] = { ...current[index], ...item };
  } else {
    current.unshift(item);
  }
  writeData("asets", current);
  res.json({ success: true, item });
});

app.delete("/api/asets/:id", (req, res) => {
  const { id } = req.params;
  const current = readData<any[]>("asets", []);
  const filtered = current.filter(a => a.id !== id);
  writeData("asets", filtered);
  res.json({ success: true });
});

// Spareparts
app.get("/api/spareparts", (req, res) => {
  const spareparts = readData("spareparts", []);
  res.json(spareparts);
});

app.post("/api/spareparts", (req, res) => {
  const item = req.body;
  const current = readData<any[]>("spareparts", []);
  const index = current.findIndex(s => s.id === item.id);
  if (index >= 0) {
    current[index] = { ...current[index], ...item };
  } else {
    current.unshift(item);
  }
  writeData("spareparts", current);
  res.json({ success: true, item });
});

app.delete("/api/spareparts/:id", (req, res) => {
  const { id } = req.params;
  const current = readData<any[]>("spareparts", []);
  const filtered = current.filter(s => s.id !== id);
  writeData("spareparts", filtered);
  res.json({ success: true });
});

// Loans
app.get("/api/loans", (req, res) => {
  const loans = readData("loans", []);
  res.json(loans);
});

app.post("/api/loans", (req, res) => {
  const item = req.body;
  const current = readData<any[]>("loans", []);
  const index = current.findIndex(l => l.id === item.id);
  if (index >= 0) {
    current[index] = { ...current[index], ...item };
  } else {
    current.unshift(item);
  }
  writeData("loans", current);
  res.json({ success: true, item });
});

app.delete("/api/loans/:id", (req, res) => {
  const { id } = req.params;
  const current = readData<any[]>("loans", []);
  const filtered = current.filter(l => l.id !== id);
  writeData("loans", filtered);
  res.json({ success: true });
});

async function startServer() {
  // Vite middleware in development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
