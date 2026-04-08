# kyle

Minimal private file upload/download service. Authenticated users can upload
files and only the uploader can list or download them.

## Stack

- Node.js + Express
- `express-session` (in-memory) + `bcrypt` for auth
- `multer` for multipart uploads
- Local filesystem storage under `./uploads`
- JSON file persistence at `./data.json`

## Run

```bash
npm install
node server.js   # listens on http://localhost:3000
```

Optional environment variables:

- `PORT` (default `3000`)
- `SESSION_SECRET` (default `dev-secret-change-me` — set in production)

## API

| Method | Path              | Auth | Description                              |
| ------ | ----------------- | ---- | ---------------------------------------- |
| POST   | `/api/register`   | no   | Create user `{username, password}`       |
| POST   | `/api/login`      | no   | Log in `{username, password}`            |
| POST   | `/api/logout`     | yes  | End session                              |
| POST   | `/api/files`      | yes  | Upload (multipart, field name `file`)    |
| GET    | `/api/files`      | yes  | List your own files                      |
| GET    | `/api/files/:id`  | yes  | Download your own file                   |

A request for another user's file ID returns `404` (not `403`) so existence
isn't disclosed.

## Quick test

```bash
# register two users
curl -X POST localhost:3000/api/register -H 'content-type: application/json' \
  -d '{"username":"alice","password":"pw1pw1"}'
curl -X POST localhost:3000/api/register -H 'content-type: application/json' \
  -d '{"username":"bob","password":"pw2pw2"}'

# login as alice
curl -c alice.txt -X POST localhost:3000/api/login \
  -H 'content-type: application/json' -d '{"username":"alice","password":"pw1pw1"}'

# upload a file
echo "secret data" > /tmp/secret.txt
curl -b alice.txt -X POST localhost:3000/api/files -F "file=@/tmp/secret.txt"
# response: {"id":"f_...","originalName":"secret.txt",...}

# download as alice (success)
curl -b alice.txt localhost:3000/api/files/<id> -o out.txt

# login as bob, try to download alice's file (404)
curl -c bob.txt -X POST localhost:3000/api/login \
  -H 'content-type: application/json' -d '{"username":"bob","password":"pw2pw2"}'
curl -b bob.txt -i localhost:3000/api/files/<id>

# unauthenticated (401)
curl -i localhost:3000/api/files/<id>
```

## Limits & out-of-scope

- Max upload size: 25 MB
- Sessions live in memory and reset on restart
- No HTTPS, CSRF token, rate limit, or virus scanning — add these before
  exposing this service publicly
- Single-process only (no shared session/file store)
