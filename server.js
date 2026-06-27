const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_FILE = path.join(__dirname, "data.json");

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon"
};

function safePath(urlPath) {
  const decodedPath = decodeURIComponent(urlPath.split("?")[0]);
  const requestedPath = decodedPath === "/" ? "/index.html" : decodedPath;
  const filePath = path.normalize(path.join(PUBLIC_DIR, requestedPath));
  return filePath.startsWith(PUBLIC_DIR) ? filePath : null;
}

function loadState() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    }
  } catch (e) {
    console.error("Error reading data.json:", e);
  }
  return {
    profile: {
      name: "Naomi Carter",
      email: "naomi.carter@example.com",
      phone: "(555) 014-2414",
      emergency: "Maya Carter · (555) 014-7788",
      notificationsOn: false
    },
    payments: [],
    maintenance: [],
    notices: []
  };
}

function saveState(stateData) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(stateData, null, 2), "utf8");
  } catch (e) {
    console.error("Error writing data.json:", e);
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => { body += chunk; });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", err => reject(err));
  });
}

let state = loadState();

const server = http.createServer(async (req, res) => {
  const url = req.url || "/";

  // API Routes
  if (url.startsWith("/api/")) {
    res.setHeader("Content-Type", "application/json; charset=utf-8");

    try {
      if (url === "/api/state" && req.method === "GET") {
        res.writeHead(200);
        res.end(JSON.stringify(state));
        return;
      }

      if (url === "/api/payments" && req.method === "POST") {
        const { amount, method } = await readJsonBody(req);
        const amountNum = Number(amount);
        if (!amountNum || amountNum <= 0) {
          res.writeHead(400);
          res.end(JSON.stringify({ error: "Invalid payment amount." }));
          return;
        }

        const newPayment = {
          date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
          label: "Rent payment",
          amount: `$${amountNum.toLocaleString()}`,
          status: "Processing"
        };
        state.payments.unshift(newPayment);
        saveState(state);

        res.writeHead(200);
        res.end(JSON.stringify(state));
        return;
      }

      if (url === "/api/maintenance" && req.method === "POST") {
        const { title, priority, details } = await readJsonBody(req);
        if (!title || !title.trim()) {
          res.writeHead(400);
          res.end(JSON.stringify({ error: "Title is required." }));
          return;
        }

        const nextNumber = 20 + state.maintenance.length;
        const newRequest = {
          id: `WO-2026-${String(nextNumber).padStart(3, "0")}`,
          title: title.trim(),
          date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
          status: "Open",
          priority: priority || "Normal",
          details: details || ""
        };
        state.maintenance.unshift(newRequest);
        saveState(state);

        res.writeHead(200);
        res.end(JSON.stringify(state));
        return;
      }

      if (url.startsWith("/api/maintenance/") && req.method === "PUT") {
        const parts = url.split("/");
        const id = parts[parts.length - 1];
        const requestItem = state.maintenance.find(item => item.id === id);

        if (!requestItem) {
          res.writeHead(404);
          res.end(JSON.stringify({ error: "Maintenance request not found." }));
          return;
        }

        requestItem.status = requestItem.status === "Closed" ? "Open" : "Closed";
        saveState(state);

        res.writeHead(200);
        res.end(JSON.stringify(state));
        return;
      }

      if (url === "/api/profile" && req.method === "PUT") {
        const profileData = await readJsonBody(req);
        state.profile = {
          name: profileData.name !== undefined ? profileData.name : state.profile.name,
          email: profileData.email !== undefined ? profileData.email : state.profile.email,
          phone: profileData.phone !== undefined ? profileData.phone : state.profile.phone,
          emergency: profileData.emergency !== undefined ? profileData.emergency : state.profile.emergency,
          notificationsOn: typeof profileData.notificationsOn === "boolean" ? profileData.notificationsOn : state.profile.notificationsOn
        };
        saveState(state);

        res.writeHead(200);
        res.end(JSON.stringify(state));
        return;
      }

      if (url === "/api/notices/toggle-read" && req.method === "POST") {
        const { index } = await readJsonBody(req);
        if (typeof index !== "number" || index < 0 || index >= state.notices.length) {
          res.writeHead(400);
          res.end(JSON.stringify({ error: "Invalid notice index." }));
          return;
        }

        state.notices[index].unread = !state.notices[index].unread;
        saveState(state);

        res.writeHead(200);
        res.end(JSON.stringify(state));
        return;
      }

      if (url === "/api/notices/mark-all-read" && req.method === "POST") {
        state.notices.forEach(notice => {
          notice.unread = false;
        });
        saveState(state);

        res.writeHead(200);
        res.end(JSON.stringify(state));
        return;
      }

      res.writeHead(404);
      res.end(JSON.stringify({ error: "API route not found" }));
      return;
    } catch (e) {
      console.error("API error:", e);
      res.writeHead(500);
      res.end(JSON.stringify({ error: "Internal Server Error" }));
      return;
    }
  }

  // Static files handling
  if (req.method !== "GET") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Method Not Allowed");
    return;
  }

  const filePath = safePath(req.url || "/");
  if (!filePath) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      const fallbackPath = path.join(PUBLIC_DIR, "index.html");
      fs.readFile(fallbackPath, (fallbackError, fallbackContent) => {
        if (fallbackError) {
          res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
          res.end("Not Found");
          return;
        }
        res.writeHead(200, { "Content-Type": mimeTypes[".html"] });
        res.end(fallbackContent);
      });
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": mimeTypes[ext] || "application/octet-stream" });
    res.end(content);
  });
});

server.listen(PORT, () => {
  console.log(`Tenant portal running at http://127.0.0.1:${PORT}`);
});

