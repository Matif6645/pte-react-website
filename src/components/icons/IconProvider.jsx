import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

import { supabase } from "../../admin/supabaseClient";

const IconContext = createContext(null);

export function IconProvider({ children }) {
  const [icons, setIcons] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refreshIcons = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("website_icons")
        .select(
          "icon_key,icon_name,color,size,collection,license,attribution,updated_at"
        );

      if (error) throw error;

      const iconMap = Object.fromEntries(
        (data || []).map((item) => [
          item.icon_key,
          item,
        ])
      );

      setIcons(iconMap);
      setError("");
    } catch (err) {
      console.error("Website icon loading failed:", err.message);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshIcons();

    const interval = setInterval(
      refreshIcons,
      30000
    );

    window.addEventListener(
      "website-icons-updated",
      refreshIcons
    );

    window.addEventListener(
      "focus",
      refreshIcons
    );

    return () => {
      clearInterval(interval);

      window.removeEventListener(
        "website-icons-updated",
        refreshIcons
      );

      window.removeEventListener(
        "focus",
        refreshIcons
      );
    };
  }, [refreshIcons]);

  return (
    <IconContext.Provider
      value={{
        icons,
        loading,
        error,
        refreshIcons,
      }}
    >
      {children}
    </IconContext.Provider>
  );
}

export function useWebsiteIcons() {
  const context = useContext(IconContext);

  if (!context) {
    throw new Error(
      "useWebsiteIcons must be used inside IconProvider."
    );
  }

  return context;
}

export default IconProvider;
