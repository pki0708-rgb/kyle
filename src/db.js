const fs = require('fs');
const path = require('path');

const DB_PATH = path.resolve(__dirname, '..', 'data.json');

const empty = () => ({ users: [], files: [] });

let state = empty();
let writeTimer = null;

function load() {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    state = {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      files: Array.isArray(parsed.files) ? parsed.files : [],
    };
  } catch (err) {
    if (err.code !== 'ENOENT') {
      throw err;
    }
    state = empty();
  }
}

function persist() {
  if (writeTimer) return;
  writeTimer = setTimeout(() => {
    writeTimer = null;
    const tmp = `${DB_PATH}.tmp`;
    fs.writeFile(tmp, JSON.stringify(state, null, 2), (err) => {
      if (err) {
        console.error('db write failed:', err);
        return;
      }
      fs.rename(tmp, DB_PATH, (renameErr) => {
        if (renameErr) console.error('db rename failed:', renameErr);
      });
    });
  }, 50);
}

function findUserByUsername(username) {
  return state.users.find((u) => u.username === username);
}

function findUserById(id) {
  return state.users.find((u) => u.id === id);
}

function addUser(user) {
  state.users.push(user);
  persist();
}

function addFile(file) {
  state.files.push(file);
  persist();
}

function findFileById(id) {
  return state.files.find((f) => f.id === id);
}

function listFilesByOwner(ownerId) {
  return state.files.filter((f) => f.ownerId === ownerId);
}

load();

module.exports = {
  addUser,
  findUserByUsername,
  findUserById,
  addFile,
  findFileById,
  listFilesByOwner,
};
