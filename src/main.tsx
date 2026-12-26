import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import "./arkham-theme.css";
import "./tabletop.css";
import "./refinements.css";
import "./motion.css";
import "./identity.css";
import "./story.css";
import "./chaos-bag.css";
import "./premium-table.css";
import "./chaos-draw.css";
import "./additions.css";
import "./catalog.css";
import "./collection.css";
import "./expanded-play.css";
import "@fontsource-variable/cinzel";
import "./chronicle.css";
import "./field-guide.css";
import "./case-setup.css";
import "./case-table.css";
import { registerOfflineShell } from "./pwa";
// Installable shell; an available update waits for the player to save/refresh.
registerOfflineShell();
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
