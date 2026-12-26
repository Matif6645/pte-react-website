import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import IconProvider from "./components/icons/IconProvider.jsx";

import "./index.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <IconProvider>
      <App />
    </IconProvider>
  </BrowserRouter>,
);
