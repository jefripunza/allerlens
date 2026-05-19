# AllerLens AI - Tech Stack & Architecture

This document outlines the modern, high-performance technology stack and architectural flow powering the **AllerLens AI** application—an intelligent food guardian that scans menu items to detect potential allergens and recommend general anti-allergy medications.

---

## 🏗️ Architectural Overview

```mermaid
graph TD
    A[Client UI - React 19 / Next.js] -- Camera Capture / Image Upload --> B[Next.js API Route - /api/analyze]
    B -- Base64 Payload & Prompt --> C[llama.cpp Server]
    C -- Vision LLM Processing - LLaVA --> D[Structured JSON Output]
    D --> B
    B -- Risk Analysis & Medications --> A
```

---

## 🎨 Frontend Stack

### Core Framework & State Management
*   **Next.js 15 (App Router)**: Utilizing React 19, TypeScript, and modern Server-Side rendering & client component architectures.
*   **React 19**: Leverages advanced hooks (`useState`, `useRef`, `useEffect`, `useCallback`) and hydration techniques.
*   **@tanstack/react-query (v5)**: Used to manage server state and asynchronous API calls (via `useMutation`) for reliable menu analyses.

### Styling, Animations & UI System
*   **Tailwind CSS v4**: High-performance, modern utility-first CSS framework configured with native CSS variables and CSS nesting.
*   **Motion (Framer Motion)**: Powers fluid animations, floating splash background icons, layout transitions, and interactive visual feedback (`AnimatePresence`).
*   **Lucide React**: Premium, consistent, and beautiful icon vectors.
*   **Styling Utilities**: `clsx` and `tailwind-merge` for robust, dynamic, and conflict-free class name generation.

---

## 🧠 Backend & AI Stack

### Serverless Routing
*   **Next.js API Routes (Route Handlers)**: Lightweight Serverless API at `/api/analyze` processing image payloads and structuring prompts.
*   **Axios**: Server-side HTTP client used to interact with the high-performance local AI inference engine.

### Vision AI Engine
*   **llama.cpp (LLaVA Model)**:
    *   Utilizes a local or cloud-hosted **LLaVA (Language and Vision Assistant)** model at the custom `${LLAMA_CPP_HOSTNAME}` endpoint.
    *   Accepts Base64 JPEG data URIs to perform vision analysis on uploaded images/menus.
    *   Leverages **JSON Schema enforcement (`response_format: { type: "json_object" }`)** to ensure response validation matching specific keys:
        *   `result`: Array of parsed food items containing risk levels (`red`, `yellow`, `green`), clear reasoning in Indonesian, and lists of detected allergens.
        *   `medications`: Automated recommendations of general anti-allergy medications (e.g. CTM, Cetirizine) including search query generation targeting Google Shopping.

---

## 🐳 Infrastructure & DevOps

### Containerization & Deno Runtime
*   **Deno 2 Runtime**: The application's Docker runner uses **Deno (`denoland/deno:latest`)** instead of Node.js, providing improved execution speed, sandboxed security by default, and Node compatibility.
*   **Multi-Stage Dockerfile**:
    *   **Builder Stage**: Uses Deno to install NPM packages (`deno install`) and build Next.js (`deno task build`), generating a highly-optimized standalone server (`.next/standalone`).
    *   **Runner Stage**: Copies only essential assets (`.next/standalone`, `.next/static`, `public`, `.env`), achieving a tiny production image size.
    *   **CommonJS Native Support**: Leverages Deno 2's `--unstable-detect-cjs` flag to run Next.js's compiled standalone server files seamlessly.
    *   **Security Best Practice**: Runs under a non-root environment using Deno's native container user (`USER deno`).

### Deployment & Tooling
*   **Docker Automation Script (`docker.sh`)**: Automates lifecycle operations—cleaning up legacy containers, building fresh images using `--no-cache`, and launching new containers with custom port forwarding (`3005:3000`).
*   **Firebase Tools**: Set up for optional static file or hosting deployments.
