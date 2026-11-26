# Experiment 9: AI Text Generation

## 1. Aim

Integrate OpenAI and Gemini text generation into a web application with a secure Express.js API, multiple writing modes, input validation, and a deterministic demo that works without an API key.

## 2. Tools

| Tool | Purpose |
| --- | --- |
| Node.js 18+ and npm | JavaScript runtime and dependency management |
| Express.js | Serve the web interface and expose the generation API |
| Native `fetch` | Send server-to-server requests to OpenAI and Gemini without provider SDKs |
| OpenAI Chat Completions API | Generate text with a configured OpenAI model |
| Gemini `generateContent` API | Generate text with a configured Gemini model |
| HTML, CSS, and browser JavaScript | Responsive generation workspace, provider badge, and session history |
| Node.js test runner | Test validation, demo mode, provider routing, and provider errors |

## 3. Architecture / Workflow

The browser loads the static files from `public/` and calls `POST /api/generate`. The route validates the prompt (4–4000 characters), writing mode, provider, and bounded token count, then delegates to the shared provider module. Provider selection follows request override → `AI_PROVIDER` → configured API key → local demo. The provider module sends requests using Node's built-in `fetch`; API keys are only read by the server and are never included in the UI response. With no keys, deterministic mode-specific local output makes the application fully demonstrable.

The API responds with `{ text, provider, model, demo, mode }`. `GET /api/generate/config` supplies the active provider and demo flag. The page displays the result and provider, supports copy, and keeps up to six generated drafts in in-memory session history.

Available modes are freeform (concise friendly assistant), summarize (3–6 tight bullets preserving key facts), rewrite (clearer and polished at similar length), brainstorm (6–8 distinct ideas with one-line rationales), and explain (beginner-friendly, one analogy, under 150 words).

## 4. Procedure

| Step | Procedure | Result |
| --- | --- | --- |
| 1 | Copy `.env.example` to `.env` if you want to configure a provider. Set `OPENAI_API_KEY`, `GEMINI_API_KEY`, or `AI_PROVIDER=demo` as needed. | Credentials remain server-side; no key is required for demo mode. |
| 2 | Run `npm install` in this experiment folder. | Express and dotenv dependencies are installed. |
| 3 | Run `npm start`. | The Express server starts at `http://localhost:3000` (or `PORT`). |
| 4 | Open the local URL and choose a writing mode. Enter 4–4000 characters and set response length with the token slider. | The prompt is validated in the browser and again by the API. |
| 5 | Select Generate text. | OpenAI, Gemini, or deterministic local demo generates a result. |
| 6 | Copy the output or select a recent draft in the session history. | The output is copied or restored without persistent storage. |
| 7 | Run `npm test`. | API validation, demo generation, provider routing, and error messages are checked. |

## 5. AI prompt used

> Build an Express.js web application for AI text generation using only native fetch (no provider SDKs). Implement one shared provider module for OpenAI Chat Completions, Gemini generateContent, and deterministic demo output when no key is configured. Select providers in the order request override, AI_PROVIDER environment variable, configured API key, then demo. Add POST /api/generate with prompt, mode, provider, and bounded maxTokens validation; return { text, provider, model, demo, mode }. Add GET /api/generate/config. Keep keys on the server and show readable provider errors. Build a responsive UI with mode tabs, character counter, token slider, loading state, result/copy panel, provider badge, and in-session history. Support freeform, summarize, rewrite, brainstorm, and explain modes. Document the aim, tools, architecture/workflow, procedure table, prompt, screenshot, and conclusion in redeme.md.

## 6. Output screenshot of app

![AI Text Generation app in local demo mode](screenshots/ai-text-generation.png)

The screenshot shows the running application with a generated local demo response.

## 7. Conclusion

The experiment provides a complete text-generation workflow for OpenAI and Gemini while keeping credentials on the server. It validates requests, surfaces provider errors, and remains usable without credentials through deterministic demo mode. The responsive UI includes all five writing modes, adjustable response length, copy support, and session-only draft history.
