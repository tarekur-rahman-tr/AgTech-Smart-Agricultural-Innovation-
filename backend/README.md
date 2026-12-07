# AgTech backend — MongoDB edition

This Express API replaces the MySQL layer with MongoDB Atlas and Mongoose. The React frontend was kept unchanged.

## 1. Requirements

- Node.js 18 or newer (Node 20 LTS recommended)
- A MongoDB Atlas cluster
- Optional: Cloudinary account for profile/product images
- Optional: OpenWeather API key for live weather
- Python environment for the existing FastAPI AI service

## 2. Configure MongoDB Atlas

1. Create a MongoDB Atlas cluster.
2. In **Database Access**, create a database user and password.
3. In **Network Access**, add your current IP address for development.
4. Select **Connect → Drivers → Node.js** and copy the connection string.
5. Replace `<username>`, `<password>` and `<cluster-host>` in `MONGODB_URI`.
6. Use the database name `agtech` in the URI.

Never commit your real `.env` file.

## 3. Install and configure the backend

```bash
cd backend
npm install
copy .env.example .env
```

On Windows PowerShell, `copy` works. Open `backend/.env` and set:

```env
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb+srv://...
JWT_SECRET=use-a-long-random-secret
```

Optional services:

- Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` to enable profile and marketplace image uploads.
- Set `OPENWEATHER_API_KEY` to enable live weather.
- `AI_SERVICE_URL` should point to your running FastAPI service (default `http://127.0.0.1:8000`).

## 4. Create the initial disease library

```bash
npm run seed
```

This inserts or updates the six disease records already present in the frontend sample data.

## 5. Start the API

```bash
npm run dev
```

Check `http://localhost:5000/api/health`. It should return `{ "status": "ok", "service": "AgTech API" }`.

## 6. Connect the existing React frontend

In `agtech-frontend/.env` set:

```env
VITE_USE_MOCK=false
VITE_API_URL=http://localhost:5000/api
```

Restart Vite after changing `.env`:

```bash
cd ../agtech-frontend
npm install
npm run dev
```

The frontend's existing design and page components are not changed by this migration.

## 7. API endpoints

| Feature | Method | Endpoint |
|---|---|---|
| Register | POST | `/api/auth/register` |
| Login | POST | `/api/auth/login` |
| Current user | GET | `/api/auth/me` |
| Disease library | GET | `/api/diseases` |
| Community posts | GET / POST | `/api/posts` |
| Add a comment | POST | `/api/posts/:id/comments` |
| Questions | GET / POST | `/api/questions` |
| Answer a question (agronomist/admin) | PATCH | `/api/questions/:id/answer` |
| Marketplace products | GET / POST | `/api/products` |
| Profile | GET / PUT | `/api/users/profile` |
| Upload profile photo | PUT | `/api/users/profile/photo` |
| Change password | PUT | `/api/users/password` |
| Delete account | DELETE | `/api/users/account` |
| Weather | GET | `/api/weather?district=Dhaka` |
| AI detection | POST | `/api/detect` |

All protected endpoints require `Authorization: Bearer <JWT>`.

## 8. MongoDB collections

- `users` — accounts, roles, home address and farm profile
- `diseases` — disease library
- `posts` — community posts with embedded comments
- `questions` — farmer questions and agronomist answers
- `products` — marketplace listings and Cloudinary image metadata

MongoDB creates collections and indexes automatically when the first documents are written.

## Notes about live integrations

- Weather returns a clear configuration error until `OPENWEATHER_API_KEY` is set.
- Profile and product image uploads require Cloudinary credentials.
- AI detection proxies the existing FastAPI `/predict` endpoint. The AI model must be installed and loaded by that service.
- The current frontend's "Contact seller" button is visual only; the supplied frontend has no contact action or route to connect. The API includes seller name and phone in product responses so a contact workflow can be added without changing the data model.
