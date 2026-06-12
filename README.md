# Xtreme Hardware

A full-stack PC-hardware e-commerce site. Customers browse GPUs, CPUs, cases,
RAM, power supplies, coolers and pre-built PCs; an admin manages the catalog
(add / edit / delete products with image uploads) through a JWT-protected panel.

- **Frontend:** React (Vite) · React Router · Axios · Tailwind CSS
- **Backend:** Node.js · Express · MySQL (`mysql2` pool) · Multer · JWT · bcrypt
- **Theme:** dark/light toggle with a red brand accent, fully responsive.

```
hardware websites/
├── client/   # React + Vite front-end
├── server/   # Express API + MySQL
└── README.md
```

---

## 1. Prerequisites

- **Node.js 18+** and npm
- **MySQL 8+** running locally (or reachable remotely)

---

## 2. Database setup

Create the database and tables from the provided schema. From the `server/`
folder (or anywhere — adjust the path):

```bash
# You'll be prompted for your MySQL password
mysql -u root -p < server/schema.sql
```

This creates the `xtreme_hardware` database with the `products` and `admins`
tables.

---

## 3. Backend (`/server`)

```bash
cd server
npm install

# Create your env file from the template and edit the values
cp .env.example .env        # Windows PowerShell: copy .env.example .env
```

Edit `server/.env`:

| Variable | Description |
|---|---|
| `PORT` | API port (default `5000`) |
| `CLIENT_ORIGIN` | Allowed CORS origin — your Vite URL (`http://localhost:5173`) |
| `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | MySQL connection |
| `JWT_SECRET` | Long random string (e.g. `openssl rand -hex 32`) |
| `JWT_EXPIRES_IN` | Token lifetime (default `7d`) |
| `SEED_ADMIN_USERNAME` / `SEED_ADMIN_PASSWORD` | Credentials used by the seed script |

Seed the default admin account (hashes the password with bcrypt):

```bash
npm run seed
```

Optional — add sample products and generate a category-matched placeholder
image for each (saved to `/uploads`, easily replaced from the admin panel):

```bash
npm run seed:products   # 9 sample products
npm run images          # generate an illustration for any product missing one
```

**Default admin credentials** (from `.env`):

```
username: admin
password: admin123
```

> ⚠️ **Change these immediately** — set different values in `.env` before
> seeding, or re-run `npm run seed` after editing them. Never ship the defaults.

Start the API:

```bash
npm run dev     # auto-restarts on changes (Node --watch)
# or
npm start
```

The API runs at **http://localhost:5000**. Uploaded images are served from
`http://localhost:5000/uploads/...` and stored in `server/uploads/`.

---

## 4. Frontend (`/client`)

In a second terminal:

```bash
cd client
npm install

cp .env.example .env        # Windows PowerShell: copy .env.example .env
```

Edit `client/.env`:

| Variable | Description |
|---|---|
| `VITE_API_URL` | Base URL of the backend (default `http://localhost:5000`) |

Start the dev server:

```bash
npm run dev
```

The site runs at **http://localhost:5173**.

- Public store: `http://localhost:5173/`
- Admin panel: `http://localhost:5173/admin` (redirects to login)

---

## 5. Using the app

1. Open the store — the home page shows featured products and category links.
2. Go to **`/admin`**, sign in with the seeded credentials.
3. **Add a product:** name, description, price, category, and an image from
   your device (with live preview). Submit — it appears instantly in the store.
4. **Edit / delete** products from the table (delete asks for confirmation).
5. Toggle **dark/light** from the navbar; the choice persists per session
   (and across reloads when storage is available, falling back to in-memory
   React state otherwise — defaults to dark).

---

## 6. API reference

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/login` | – | Login (admins **or** users) → `{ token, account }` where `account.role` is `admin` or `user` |
| `POST` | `/auth/register` | – | Register a new shopper → `{ token, account }` |
| `GET` | `/products` | – | List products (`?category=gpus` to filter) |
| `GET` | `/products/:id` | – | Single product |
| `POST` | `/products` | 🔒 Admin | Create (multipart, field `image`, or `image_url`) |
| `PUT` | `/products/:id` | 🔒 Admin | Update (multipart, optional new `image`/`image_url`) |
| `DELETE` | `/products/:id` | 🔒 Admin | Delete |
| `GET` | `/build` | 👤 User | The signed-in shopper's build (cart) |
| `POST` | `/build` | 👤 User | Add a product to the build `{ productId }` |
| `DELETE` | `/build/:productId` | 👤 User | Remove a product from the build |
| `DELETE` | `/build` | 👤 User | Empty the build |
| `POST` | `/orders` | 👤 User | Place an order from the build (clears it) |
| `GET` | `/orders` | 👤 User | The shopper's own order history |
| `GET` | `/orders/all` | 🔒 Admin | Every order (with buyer username) |
| `PUT` | `/orders/:id/status` | 🔒 Admin | Update an order's status |
| `GET` | `/health` | – | Health check |

Protected routes expect an `Authorization: Bearer <token>` header. 🔒 Admin =
admin role required; 👤 User = a registered shopper.

### Accounts & the build (cart)

- **Admins** live in the `admins` table (seeded via `npm run seed`) and manage
  the product catalog. They cannot use the build.
- **Users** register themselves through the login popup ("Create account") and
  are stored in the `users` table. Their build (cart) persists in the
  `build_items` table, so it survives logouts and reloads.
- Logging in with **unregistered** credentials now returns `401` — a real
  account is required (register first). Admin credentials open the admin panel;
  user credentials sign in as a shopper.

### Orders / checkout

- A shopper opens their **build** (cart) from the navbar and clicks **Checkout**,
  fills in shipping details, and places an order. The order and its line items
  (name/price snapshotted) are saved to the `orders` / `order_items` tables and
  the build is emptied.
- Shoppers see their history at **`/orders`**; admins manage all orders at
  **`/admin/orders`**, where they can advance each order's status
  (pending → processing → shipped → delivered, or cancelled).

Valid categories: `gpus`, `cpus`, `cases`, `ram`, `power supplies`,
`coolers`, `prebuilt`.

---

## 7. Production build

```bash
cd client
npm run build      # outputs static assets to client/dist
npm run preview    # preview the production build locally
```

Serve `client/dist` from any static host and point `VITE_API_URL` at your
deployed API. Ensure the API's `CLIENT_ORIGIN` includes your front-end's
public URL.

---

## 8. Deployment (Vercel + Render)

This project deploys as **two services**: the React frontend on **Vercel**
(static) and the Express API on **Render** (a Node host with a **persistent
disk** for the SQLite file + uploaded images). Config files are included:
`render.yaml` (repo root) and `client/vercel.json`.

> The API needs a persistent filesystem (SQLite + `/uploads`), so it can't run
> on a static/serverless host — that's why the backend goes on Render.

### Step 1 — Push to GitHub

```bash
git init
git add .
git commit -m "Xtreme Hardware"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

(The `.gitignore` files already exclude `node_modules`, `.env`, the local
`data/` DB, and uploaded files.)

### Step 2 — Deploy the backend on Render

1. Go to [dashboard.render.com](https://dashboard.render.com) → **New +** →
   **Blueprint** → connect your repo. Render reads `render.yaml` and creates a
   web service **+ a 1 GB persistent disk** mounted at `/var/data`.
2. When prompted (these are marked `sync: false`), set:
   - **`CLIENT_ORIGIN`** — leave blank for now (you'll set it after Vercel),
     or come back to it. No trailing slash.
   - **`SEED_ADMIN_PASSWORD`** — a strong admin password.
   - `JWT_SECRET` is **auto-generated** by Render. `PORT`, `DATA_DIR`,
     `UPLOAD_DIR`, and Node 24 are preset.
3. After the first deploy, open a Render **Shell** for the service and seed the
   admin account:
   ```bash
   npm run seed
   ```
   Your API is now at `https://<your-service>.onrender.com`.

### Step 3 — Deploy the frontend on Vercel

1. Go to [vercel.com/new](https://vercel.com/new) → import the same repo.
2. Set **Root Directory** to **`client`** (Vercel auto-detects Vite via
   `vercel.json`).
3. Add an Environment Variable:
   - **`VITE_API_URL`** = `https://<your-service>.onrender.com` (your Render URL)
4. Deploy. Your site is now at `https://<your-app>.vercel.app`.

### Step 4 — Connect them

1. In **Render** → your service → **Environment**, set
   **`CLIENT_ORIGIN`** = `https://<your-app>.vercel.app` and save (it redeploys).
2. Done. Visit your Vercel URL, log in at `/admin` with `admin` + the password
   you set, and add products.

### Notes & caveats

- **Render free tier sleeps** after inactivity — the first request after idle
  takes ~30–60s to wake. Paid tier removes this.
- **Persistent disk**: your SQLite DB and uploads live on the mounted disk and
  survive restarts/redeploys. Keep the disk attached — deleting it wipes data.
- **Database**: this runs on SQLite (Node's built-in, marked *experimental*).
  For a higher-traffic production store, migrate to **MySQL/Postgres** (the data
  layer in `server/src/db.js` is the only file to swap).
- **HTTPS** is provided automatically by both Vercel and Render.
- Re-point everything by changing `VITE_API_URL` (Vercel) and `CLIENT_ORIGIN`
  (Render) — no code changes needed.

---

## 9. Project notes

- **Image uploads** are handled by Multer, capped at 5 MB, limited to
  JPEG/PNG/WEBP/GIF, and stored on disk under `server/uploads/`. Only the
  relative path (`/uploads/<file>`) is saved in the database. Replacing or
  deleting a product cleans up its old file.
- **Auth** uses bcrypt-hashed passwords and stateless JWTs.
- **Validation & errors** are handled centrally; the API always responds with
  `{ error: "..." }` on failure.
- **Theme & accent** are driven by CSS variables + Tailwind tokens, so the red
  brand colour adapts cleanly across dark and light modes.
```
