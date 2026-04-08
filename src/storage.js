const fs = require('fs');
const path = require('path');

const UPLOADS_DIR = path.resolve(__dirname, '..', 'uploads');

function ensureUploadsDir() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

// Resolve the absolute on-disk path for a stored filename and verify it
// stays inside UPLOADS_DIR. Returns null if the path escapes the directory.
function resolveStoredPath(storedName) {
  const resolved = path.resolve(UPLOADS_DIR, storedName);
  const root = UPLOADS_DIR + path.sep;
  if (resolved !== UPLOADS_DIR && !resolved.startsWith(root)) {
    return null;
  }
  return resolved;
}

ensureUploadsDir();

module.exports = {
  UPLOADS_DIR,
  ensureUploadsDir,
  resolveStoredPath,
};
