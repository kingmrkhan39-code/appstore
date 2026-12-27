const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'apps.json');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, '[]');

const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'change-this-password';
const SESSION_SECRET = process.env.SESSION_SECRET || 'change-this-session-secret';
const readApps = () => { try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { return []; } };
const writeApps = data => fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
const safeName = name => path.basename(name).replace(/[^a-zA-Z0-9._-]/g, '_');

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: SESSION_SECRET, resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 8 * 60 * 60 * 1000 }
}));
app.use('/uploads', express.static(UPLOAD_DIR));

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOAD_DIR),
  filename: (_, file, cb) => cb(null, Date.now() + '-' + crypto.randomBytes(5).toString('hex') + '-' + safeName(file.originalname))
});
const upload = multer({
  storage, limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (_, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== '.apk') return cb(new Error('Only .apk files are allowed.'));
    cb(null, true);
  }
});
const adminOnly = (req, res, next) => req.session.admin ? next() : res.status(401).json({ error: 'Admin login required.' });

app.get('/api/apps', (_, res) => res.json(readApps().map(({ file, ...a }) => a)));
app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  if (username === ADMIN_USER && password === ADMIN_PASSWORD) {
    req.session.admin = true; return res.json({ ok: true });
  }
  res.status(401).json({ error: 'Incorrect username or password.' });
});
app.post('/api/logout', adminOnly, (req, res) => req.session.destroy(() => res.json({ ok: true })));
app.get('/api/admin/session', (req, res) => res.json({ admin: !!req.session.admin }));

app.post('/api/apps', adminOnly, upload.single('apk'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Choose an APK file.' });
  const { name, version = '', category = 'Other', description = '', icon = '📦' } = req.body;
  if (!name || !name.trim()) {
    fs.unlinkSync(req.file.path); return res.status(400).json({ error: 'App name is required.' });
  }
  const apps = readApps();
  const item = {
    id: crypto.randomUUID(), name: name.trim().slice(0, 80), version: version.trim().slice(0, 30),
    category: category.trim().slice(0, 40), description: description.trim().slice(0, 500),
    icon: icon.trim().slice(0, 12) || '📦', file: req.file.filename,
    fileName: req.file.originalname, size: req.file.size, createdAt: new Date().toISOString(), downloads: 0
  };
  apps.unshift(item); writeApps(apps);
  const { file, ...publicItem } = item;
  res.status(201).json(publicItem);
});
app.delete('/api/apps/:id', adminOnly, (req, res) => {
  const apps = readApps(), item = apps.find(a => a.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'App not found.' });
  const target = path.join(UPLOAD_DIR, path.basename(item.file));
  if (fs.existsSync(target)) fs.unlinkSync(target);
  writeApps(apps.filter(a => a.id !== item.id)); res.json({ ok: true });
});
app.get('/download/:id', (req, res) => {
  const apps = readApps(), item = apps.find(a => a.id === req.params.id);
  if (!item) return res.status(404).send('App not found.');
  const target = path.join(UPLOAD_DIR, path.basename(item.file));
  if (!fs.existsSync(target)) return res.status(404).send('APK file is missing.');
  item.downloads = (item.downloads || 0) + 1; writeApps(apps);
  res.download(target, safeName(item.fileName || 'app.apk'));
});
app.use(express.static(path.join(__dirname, 'public')));
app.get('*', (_, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(400).json({ error: err.message || 'Request failed.' });
});
app.listen(PORT, () => console.log(`MK KING APP STORE running on ${PORT}`));
