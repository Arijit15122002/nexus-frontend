# ORKA frontend

ORKA is a React and Vite workspace for asking questions, reviewing code, and planning projects. The frontend uses the sibling Spring Boot backend for accounts, conversations, and streamed replies.

## Local development

Use Node.js 22.13 or newer. Start the ORKA backend, then create `.env.local` using the value in [.env.example](.env.example). Adjust the port if your backend listens elsewhere.

```sh
npm ci
npm run dev
npm run lint
npm run build
```

## Deployment

Set `VITE_API_BASE_URL` to the backend’s public HTTPS origin in the frontend hosting environment before building. The URL is embedded by Vite and is public. Redeploy after changing it. An empty value uses same-origin requests and requires a reverse proxy for `/auth`, `/user`, and `/api`.

Publish `dist` with an SPA fallback to `index.html`. Vercel uses the included rewrite. When the backend runs on a separate origin, allow the frontend origin and the `Authorization` and `Content-Type` headers through backend CORS. Keep buffering disabled on the chat route so `text/event-stream` reaches the browser as it arrives.

Confirm `GET /auth/health-check` returns `OK` from the backend. Then sign in on the deployed frontend, send a prompt and a follow-up, and reopen the conversation from history.

The frontend keeps the bearer session in browser storage to match the backend’s current authentication contract. Conversation history restores the text stored by the backend. Structured metadata sent only with a live response, such as a project tree, may be unavailable after reopening a conversation.
