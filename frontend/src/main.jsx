import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./styles/index.css"; // 🔥 THIS WAS MISSING
import AuthModalProvider from "./context/AuthModalContext";

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <React.StrictMode>
      <AuthModalProvider>
        <App />
      </AuthModalProvider>
    </React.StrictMode>
  </BrowserRouter>,
);
