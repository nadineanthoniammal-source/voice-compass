import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import "./index.css";

try {
  if (localStorage.getItem("eduvoice:contrast") === "1") document.documentElement.classList.add("hc");
} catch {
  /* storage unavailable: default look */
}

createRoot(document.getElementById("root")!).render(<App />);
