# Experiment 12: AI Image Generation and Captioning

## 1. Aim

To build a responsive web app that generates images from text prompts, enhances prompts, and creates image captions. The app offers Pollinations as its keyless default provider, optional OpenAI DALL·E 3 generation, a local SVG demo provider, and Gemini vision captioning when a Gemini API key is configured.

## 2. Tools

| Tool | Purpose |
| --- | --- |
| Node.js 18.17+ and npm | Run the application, manage dependencies, and execute tests |
| Express.js and dotenv | Serve the app, expose JSON endpoints, and load local environment settings |
| Pollinations image API | Generate images by URL without an API key |
| OpenAI Images API / DALL·E 3 (optional) | Generate images using a server-side `OPENAI_API_KEY` |
| Google Gemini vision API (optional) | Describe uploaded images using a server-side `GEMINI_API_KEY` |
| HTML, CSS, and browser JavaScript | Create the responsive two-tab image studio |
| Node.js built-in test runner | Verify request validation, provider URLs, demo output, prompt enhancement, and API responses |
| Microsoft Edge / browser | Run and capture the application |

## 3. Architecture / Workflow

The browser loads the static interface from `public/`. In the **Generate** tab, a user enters a prompt, selects one of six styles, an aspect ratio, a provider, and optionally a seed. `POST /api/image/generate` validates the request, adds the style suffix, and returns `{ url, seed, provider, demo }`. Pollinations returns a reproducible image URL; OpenAI returns image data using a server-only key; demo mode draws a local SVG and never calls an image provider.

Seeds make Pollinations and local demo results repeatable. DALL·E 3 does not accept a seed, so its seed control is disabled.

The prompt enhancement endpoint returns a richer paragraph covering the subject, setting, lighting, lens, and mood. In the **Caption** tab, the browser previews an uploaded image and sends its data URL and MIME type to `POST /api/image/caption`. The server validates the type and size, then passes the image to Gemini vision. The caption action and availability badge reflect whether `GEMINI_API_KEY` is configured.

```text
Generate tab → prompt + style + aspect + seed
             → POST /api/image/generate → validation
               ├─ Pollinations URL (default, no key)
               ├─ OpenAI DALL·E 3 (OPENAI_API_KEY)
               └─ Local SVG demo (no key)
             ← image URL + seed + provider + demo flag
             → preview + download + reuse prompt + recent gallery

Caption tab → upload + preview → POST /api/image/caption
                                → validate data URL and MIME type
                                → Gemini vision (GEMINI_API_KEY)
                              ← concise caption
```

The API endpoints are:

| Method and path | Purpose |
| --- | --- |
| `GET /api/image/config` | Report the default image provider and whether captioning is enabled |
| `POST /api/image/generate` | Generate an image with a style, aspect ratio, provider, and optional seed |
| `POST /api/image/enhance` | Return a more descriptive, one-paragraph image prompt |
| `POST /api/image/caption` | Caption an uploaded image with Gemini vision |

## 4. Procedure

| Step | Procedure | Result |
| --- | --- | --- |
| 1 | Install Node.js 18.17 or newer and run `npm install` in `Exp12-AI-Image-Studio`. | Express, dotenv, and the development runner are installed. |
| 2 | Optionally copy `.env.example` to `.env`; configure `OPENAI_API_KEY` for DALL·E or `GEMINI_API_KEY` for captioning. | Provider credentials remain server-side; Pollinations and demo mode need no key. |
| 3 | Run `npm start` and open `http://localhost:3012` (or the configured `PORT`). | The image studio and API become available. |
| 4 | In **Generate**, enter a prompt, choose a style and aspect ratio, optionally enter a seed, and select a provider. | The app prepares a validated image-generation request. |
| 5 | Select **Create image**; optionally use **Enhance prompt** first. | The image appears with its provider and seed, plus download and reuse actions. |
| 6 | Generate more images and select a thumbnail in **Image history** to revisit it. | Recent creations remain available for the current page session. |
| 7 | In **Caption**, drop or browse for an image and select **Generate caption** when Gemini is configured. | The uploaded preview and generated caption are shown; the UI explains when the Gemini key is missing. |
| 8 | Run `npm test`. | Provider URL construction, validation, demo SVG output, prompt enrichment, and API responses are checked. |

## 5. AI prompt used

> Build an AI image generation and captioning web app with a polished responsive interface and Express JSON APIs. Support Pollinations as the keyless default, OpenAI DALL·E 3 with a server-side API key, and a locally generated SVG demo provider. Add photoreal, 3D, watercolor, anime, neon, and pixel-art style suffixes; square 1024×1024, portrait 768×1152, and landscape 1152×768 aspects; and optional reproducible seeds. Implement `POST /api/image/generate` returning `{ url, seed, provider, demo }`, `POST /api/image/enhance` returning a one-paragraph prompt with subject, setting, lighting, lens, and mood, and `POST /api/image/caption` using Gemini vision on a validated image data URL and MIME type. Show Generate and Caption tabs, style/aspect controls, drag-and-drop upload and preview, visible disabled captioning when `GEMINI_API_KEY` is missing, loading skeletons, errors with retry, recent-image gallery, download/reuse actions, and provider badges. Add focused Node.js tests and document the experiment aim, tools, workflow, procedure table, prompt, screenshot, and conclusion in `redeme.md`.

## 6. Output screenshot of app

![AI Image Studio running in local demo mode](screenshots/ai-image-studio.png)

The screenshot shows the Generate tab, style and aspect controls, the provider selector, and the image preview area.

## 7. Conclusion

The experiment provides a complete text-to-image and image-captioning workflow with three generation options, six visual styles, three aspect ratios, and reproducible seeds. Prompt enhancement and the local SVG provider keep the app usable without credentials; Gemini captioning is clearly marked unavailable until its server-side key is present. The gallery, download, and prompt-reuse controls support an iterative image workflow.
