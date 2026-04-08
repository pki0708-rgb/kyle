const fs = require('fs');
const path = require('path');
const express = require('express');
const multer = require('multer');
const { nanoid } = require('nanoid');

const db = require('./db');
const { UPLOADS_DIR, resolveStoredPath } = require('./storage');
const { requireAuth } = require('./auth');

const router = express.Router();

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const id = `f_${nanoid(16)}`;
    // stash on req so the route handler can read it back
    file.generatedId = id;
    cb(null, `${id}.bin`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE },
});

function publicFile(file) {
  return {
    id: file.id,
    originalName: file.originalName,
    size: file.size,
    createdAt: file.createdAt,
  };
}

// Encode original filename for Content-Disposition (RFC 5987)
function encodeFilename(name) {
  // Strip control chars; keep ASCII fallback simple
  const ascii = name.replace(/[^\x20-\x7E]/g, '_').replace(/"/g, '');
  const utf8 = encodeURIComponent(name);
  return `attachment; filename="${ascii}"; filename*=UTF-8''${utf8}`;
}

router.post('/', requireAuth, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'file too large' });
      }
      return res.status(400).json({ error: err.message || 'upload failed' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'file field required' });
    }

    const record = {
      id: req.file.generatedId,
      ownerId: req.userId,
      originalName: req.file.originalname,
      storedName: req.file.filename,
      size: req.file.size,
      createdAt: Date.now(),
    };
    db.addFile(record);

    res.status(201).json(publicFile(record));
  });
});

router.get('/', requireAuth, (req, res) => {
  const files = db.listFilesByOwner(req.userId).map(publicFile);
  res.json(files);
});

router.get('/:id', requireAuth, (req, res) => {
  const file = db.findFileById(req.params.id);
  // Return 404 (not 403) for both missing and foreign files to avoid disclosure
  if (!file || file.ownerId !== req.userId) {
    return res.status(404).json({ error: 'file not found' });
  }

  const resolved = resolveStoredPath(file.storedName);
  if (!resolved || !fs.existsSync(resolved)) {
    return res.status(404).json({ error: 'file not found' });
  }

  res.setHeader('Content-Disposition', encodeFilename(file.originalName));
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Length', file.size);

  const stream = fs.createReadStream(resolved);
  stream.on('error', () => {
    if (!res.headersSent) {
      res.status(500).json({ error: 'stream error' });
    } else {
      res.destroy();
    }
  });
  stream.pipe(res);
});

module.exports = router;
