import { createRoot } from "react-dom/client";
import searchIndex from "../public/data/search-index.json";
import { GauntletApp } from "../components/arcade/GauntletApp";
import banner from "../public/images/proximo-banner-2.webp";
import "./fonts.css";
import "../app/globals.css";
import "../app/arcade.css";

(window as { __PROXIMO_PREVIEW__?: boolean }).__PROXIMO_PREVIEW__ = true;
(globalThis as { __PROXIMO_BANNER__?: string }).__PROXIMO_BANNER__ = banner as unknown as string;
const realFetch = window.fetch.bind(window);
window.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> =>
  String(input).includes("/data/search-index.json")
    ? Promise.resolve(new Response(JSON.stringify(searchIndex), { headers: { "Content-Type": "application/json" } }))
    : realFetch(input, init);

const mount = document.getElementById("root");
if (mount) createRoot(mount).render(<GauntletApp />);
