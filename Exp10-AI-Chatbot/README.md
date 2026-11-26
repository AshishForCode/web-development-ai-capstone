# Medha AI Campus Helpdesk

A responsive college helpdesk chatbot with an Express API, conversational session history, an optional OpenAI provider, and a keyword-driven FAQ mode that works without an API key. The interface follows the provided Medha AI / RGUKT RK Valley reference.

## Run locally

1. Install Node.js 18.17 or newer.
2. From this folder, install dependencies:

   ```sh
   npm install
   ```

3. Copy `.env.example` to `.env`. Update `COLLEGE_NAME`, `ASSISTANT_NAME`, and `CONTACT_EMAIL` with your organization’s real details. `admissions@example.com` is only a placeholder and must be replaced before publishing.
4. To use live AI answers, add an OpenAI API key to `OPENAI_API_KEY`. Without a key, the app automatically uses the FAQ demo mode. Set `AI_PROVIDER=demo` to keep using demo mode even when a key is configured.
5. Start the server:

   ```sh
   npm run dev
   ```

6. Open `http://localhost:3000`.

The API key is only read by the server and is never sent to the browser. The browser sends the session ID returned by the API to keep follow-up questions in context. The server retains only the latest 12 chat messages per session in memory; restarting the server clears session history.

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/chat/config` | Active provider, demo flag, and assistant branding |
| `POST` | `/api/chat` | Send a message and get a reply |
| `DELETE` | `/api/chat/:sessionId` | Clear the session and return `204 No Content` |

Example request:

```json
{
  "message": "How do I apply for admission?",
  "sessionId": "optional-existing-session-id"
}
```

Messages are required, non-blank strings up to 2000 characters. If no session ID is supplied, the API generates one. Pass `provider: "demo"` or `provider: "openai"` to select a provider for one request; OpenAI selection requires a configured key. Invalid input returns `400`. AI provider errors are reported explicitly and do not silently fall back.

## Demo FAQ behavior

Demo answers cover admissions, courses, fees and scholarships, hostels, facilities, placements, exams, and contact information. They point visitors to official sources for current details rather than inventing exact dates, fees, phone numbers, or placement outcomes. Simple follow-ups use the preceding user message to retain the FAQ topic.

## Tests and Postman

Run the FAQ tests with `npm test`. Import `postman/College-Helpdesk.postman_collection.json` into Postman and run its requests in order to check health, config, demo chat, follow-up sessions, validation, and clearing history.
