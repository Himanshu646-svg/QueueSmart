# QueueSmart frontend

React + Vite customer frontend for barcode lookup, account access, and cart management.

## Run locally

1. Start the Express backend on port `3000`.
2. From this directory, run `npm install` once and then `npm run dev`.
3. Open the Vite URL shown in the terminal.

The Vite development server proxies `/api`, `/login`, and `/register` to `http://localhost:3000`. Set `BACKEND_URL` in the frontend environment if the backend uses another local URL. For a separately hosted frontend, set `VITE_API_BASE_URL` to the backend origin and configure the backend to allow credentialed CORS requests from the frontend origin.

## Connected backend endpoints

- `POST /login` and `POST /register` (the backend stores login in an HttpOnly cookie)
- `GET /api/findproduct/:barcode`
- `GET /api/cart/items`, `POST /api/cart/items`
- `PATCH /api/cart/items/:productId`, `DELETE /api/cart/items/:productId`
- `DELETE /api/cart/clear`, `POST /api/cart/validate`

The current backend does not expose a product catalogue listing, checkout order, payment, or QR endpoint. Home therefore supports barcode lookup rather than showing invented inventory, and the cart's review button calls the existing validation endpoint without claiming to complete payment.

Displayed prices assume the backend stores integer paise, as specified in the QueueSmart build guide.
