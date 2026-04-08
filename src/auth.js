const express = require('express');
const bcrypt = require('bcrypt');
const { nanoid } = require('nanoid');

const db = require('./db');

const router = express.Router();

const USERNAME_RE = /^[a-zA-Z0-9_.-]{3,32}$/;

function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: 'authentication required' });
  }
  req.userId = req.session.userId;
  next();
}

router.post('/register', async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'username and password required' });
  }
  if (!USERNAME_RE.test(username)) {
    return res
      .status(400)
      .json({ error: 'username must be 3-32 chars [a-zA-Z0-9_.-]' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'password must be >= 6 chars' });
  }
  if (db.findUserByUsername(username)) {
    return res.status(409).json({ error: 'username already taken' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = { id: `u_${nanoid(12)}`, username, passwordHash };
  db.addUser(user);

  res.status(201).json({ id: user.id, username: user.username });
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'username and password required' });
  }
  const user = db.findUserByUsername(username);
  if (!user) {
    return res.status(401).json({ error: 'invalid credentials' });
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: 'invalid credentials' });
  }

  req.session.userId = user.id;
  res.json({ id: user.id, username: user.username });
});

router.post('/logout', requireAuth, (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.status(204).end();
  });
});

module.exports = { router, requireAuth };
