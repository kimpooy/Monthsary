import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { DEFAULT_KEEPSAKE } from './src/data/keepsake.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const STORE_DIR = path.join(__dirname, 'data');
const STORE_FILE = path.join(STORE_DIR, 'keepsake-store.json');

const DEFAULT_ACCOUNTS = {
  admin: {
    username: 'admin',
    password: process.env.ADMIN_PASSWORD || '010301',
    displayName: 'Khim'
  },
  viewer: {
    username: 'DhanisaBantang',
    password: process.env.VIEWER_PASSWORD || '060525',
    displayName: 'Dhanisa'
  }
};

// Lightweight in-memory session tokens mapped to roles
const activeSessions = new Map();

function ensureStore() {
  if (!fs.existsSync(STORE_DIR)) {
    fs.mkdirSync(STORE_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_FILE)) {
    const initialData = {
      keepsake: structuredClone(DEFAULT_KEEPSAKE),
      accounts: structuredClone(DEFAULT_ACCOUNTS)
    };
    fs.writeFileSync(STORE_FILE, JSON.stringify(initialData, null, 2), 'utf8');
  }
}

function readStore() {
  ensureStore();
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      keepsake: {
        ...structuredClone(DEFAULT_KEEPSAKE),
        ...(parsed.keepsake || {})
      },
      accounts: {
        admin: { ...DEFAULT_ACCOUNTS.admin, ...(parsed.accounts?.admin || {}) },
        viewer: { ...DEFAULT_ACCOUNTS.viewer, ...(parsed.accounts?.viewer || {}) }
      }
    };
  } catch {
    return {
      keepsake: structuredClone(DEFAULT_KEEPSAKE),
      accounts: structuredClone(DEFAULT_ACCOUNTS)
    };
  }
}

function writeStore(storeData) {
  ensureStore();
  fs.writeFileSync(STORE_FILE, JSON.stringify(storeData, null, 2), 'utf8');
}

function getSessionFromRequest(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;
  return activeSessions.get(token) || null;
}

async function startServer() {
  ensureStore();
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  // Sign in as Admin or Viewer
  app.post('/api/login', (req, res) => {
    const { username = '', password = '' } = req.body || {};
    const normalizedUser = String(username).trim().toLowerCase();
    const submittedPass = String(password);

    const store = readStore();
    const adminAcc = store.accounts.admin;
    const viewerAcc = store.accounts.viewer;

    let matchedRole = null;
    let displayName = '';

    if (normalizedUser === adminAcc.username.toLowerCase() && submittedPass === adminAcc.password) {
      matchedRole = 'admin';
      displayName = store.keepsake.partnerB || adminAcc.displayName;
    } else if (normalizedUser === viewerAcc.username.toLowerCase() && submittedPass === viewerAcc.password) {
      matchedRole = 'viewer';
      displayName = store.keepsake.partnerA || viewerAcc.displayName;
    }

    if (!matchedRole) {
      return res.status(401).json({ error: 'Incorrect username or passcode.' });
    }

    const token = crypto.randomBytes(24).toString('hex');
    activeSessions.set(token, { role: matchedRole, username: normalizedUser, createdAt: Date.now() });

    return res.json({
      token,
      role: matchedRole,
      displayName
    });
  });

  // Verify existing session token
  app.get('/api/session', (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session) {
      return res.status(401).json({ error: 'Not signed in' });
    }
    const store = readStore();
    const displayName =
      session.role === 'admin'
        ? store.keepsake.partnerB || 'Admin'
        : store.keepsake.partnerA || 'Viewer';
    return res.json({ role: session.role, displayName });
  });

  app.post('/api/logout', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) {
      activeSessions.delete(token);
    }
    res.json({ ok: true });
  });

  // Return shared keepsake content (both Admin & Viewer can read)
  app.get('/api/keepsake', (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session) {
      return res.status(401).json({ error: 'Please sign in first' });
    }
    const store = readStore();
    const payload = {
      keepsake: store.keepsake,
      role: session.role
    };
    if (session.role === 'admin') {
      payload.accountHints = {
        adminUsername: store.accounts.admin.username,
        viewerUsername: store.accounts.viewer.username
      };
    }
    return res.json(payload);
  });

  // Update full keepsake (Admin only)
  app.put('/api/keepsake', (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'admin') {
      return res.status(403).json({ error: 'Only the Admin account can edit or upload content.' });
    }
    const nextKeepsake = req.body?.keepsake;
    if (!nextKeepsake || typeof nextKeepsake !== 'object') {
      return res.status(400).json({ error: 'Invalid keepsake payload.' });
    }
    const store = readStore();
    store.keepsake = nextKeepsake;
    writeStore(store);
    return res.json({ ok: true, keepsake: store.keepsake });
  });

  // Allow Viewer (or Admin) to favorite/heart a memory photo
  app.patch('/api/keepsake/favorite', (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session) {
      return res.status(401).json({ error: 'Please sign in first' });
    }
    const { photoId } = req.body || {};
    if (!photoId) {
      return res.status(400).json({ error: 'Missing photoId' });
    }
    const store = readStore();
    store.keepsake.photos = (store.keepsake.photos || []).map((photo) =>
      photo.id === photoId ? { ...photo, favorite: !photo.favorite } : photo
    );
    writeStore(store);
    return res.json({ ok: true, photos: store.keepsake.photos });
  });

  // Update Admin/Viewer credentials (Admin only)
  app.put('/api/accounts', (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required.' });
    }
    const { adminUsername, adminPassword, viewerUsername, viewerPassword } = req.body || {};
    const store = readStore();
    if (adminUsername && String(adminUsername).trim()) {
      store.accounts.admin.username = String(adminUsername).trim();
    }
    if (adminPassword && String(adminPassword).trim()) {
      store.accounts.admin.password = String(adminPassword).trim();
    }
    if (viewerUsername && String(viewerUsername).trim()) {
      store.accounts.viewer.username = String(viewerUsername).trim();
    }
    if (viewerPassword && String(viewerPassword).trim()) {
      store.accounts.viewer.password = String(viewerPassword).trim();
    }
    writeStore(store);
    return res.json({
      ok: true,
      accountHints: {
        adminUsername: store.accounts.admin.username,
        viewerUsername: store.accounts.viewer.username
      }
    });
  });

  // Reset to default keepsake (Admin only)
  app.post('/api/keepsake/reset', (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required.' });
    }
    const store = readStore();
    store.keepsake = structuredClone(DEFAULT_KEEPSAKE);
    writeStore(store);
    return res.json({ ok: true, keepsake: store.keepsake });
  });

  // Mount Vite middleware in development or serve built dist in production
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Monthsary keepsake server running on http://localhost:${PORT}`);
  });
}

startServer();
