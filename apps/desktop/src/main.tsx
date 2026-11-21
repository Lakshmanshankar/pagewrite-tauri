import * as React from "react";
import * as ReactDOM from "react-dom/client";
import { App } from "./app/App.js";
import "./styles/globals.css";

const rootEl = document.getElementById("root");

if (rootEl) {
  ReactDOM.createRoot(rootEl).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}
