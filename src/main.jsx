import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { StoreProvider } from "./model/store";
import { RuntimeProvider } from "./engine/runtime";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <StoreProvider>
      <RuntimeProvider>
        <App />
      </RuntimeProvider>
    </StoreProvider>
  </React.StrictMode>
);
