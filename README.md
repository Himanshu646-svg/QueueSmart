# QueueSmart

QueueSmart is a self-checkout shopping app with a React/Vite frontend and an Express/Mongoose API.

## Requirements

- Node.js 20.19+ or 22.12+
- MongoDB
- Razorpay API credentials for payment checkout

## Local setup

1. Install backend dependencies with `npm install --prefix backend`.
2. Copy `backend/.env.example` to `backend/.env` and set your MongoDB URI, a random JWT secret, and Razorpay credentials.
3. Install frontend dependencies with `npm install --prefix Frontend`.
4. Copy `Frontend/.env.example` to `Frontend/.env` if the API is not at `http://localhost:3000`; set `VITE_API_URL` to the API base URL.
5. Run the API with `npm run dev --prefix backend`.
6. In another terminal, run the frontend with `npm run dev --prefix Frontend`.

Never commit `.env` files or put server-side secrets in `VITE_*` variables. The frontend build can be checked with `npm run lint --prefix Frontend` and `npm run build --prefix Frontend`.

For production deployments where the frontend and API are cross-site, set `COOKIE_SAME_SITE=none` and serve the API over HTTPS; production mode enables secure cookies.
