# Maison Velours

Maison Velours is a React storefront with the original Three.js beauty scene
and an Express API for an eight-piece, image-led collection, shopping bags,
and demo orders. The storefront also includes About and footer sections.

## Run locally

Use Node.js 20.19 or newer.

Install the frontend and server dependencies:

```sh
npm install
npm --prefix client install
```

Start the Express API and Vite development server together:

```sh
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`).
Vite forwards `/api` requests to Express on port `3001`.

For a production build:

```sh
npm run build
npm start
```

Express serves the built frontend and API on `http://localhost:3001`.
Shopping bags and demo orders are held in server memory and are cleared when
the server restarts; this sample does not process payments.
