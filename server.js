const express = require('express');
const session = require('express-session');

const auth = require('./src/auth');
const filesRouter = require('./src/files');

const app = express();

app.use(express.json({ limit: '1mb' }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: false, // set true behind HTTPS
      maxAge: 1000 * 60 * 60 * 24, // 24h
    },
  })
);

app.get('/health', (req, res) => res.json({ ok: true }));

app.use('/api', auth.router);
app.use('/api/files', filesRouter);

// JSON 404 for unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'not found' });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'internal server error' });
});

const PORT = Number(process.env.PORT) || 3000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`kyle listening on http://localhost:${PORT}`);
  });
}

module.exports = app;
