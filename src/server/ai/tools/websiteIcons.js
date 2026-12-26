import { createClient } from "@supabase/supabase-js";
import { verifyIcon } from "./iconify.js";

/* =========================================
   APPROVED WEBSITE ICON LOCATIONS
========================================= */

export const WEBSITE_ICON_LOCATIONS = [
  {
    key: "practice.reading",
    label: "Reading",
    section: "Practice Centre",
  },
  {
    key: "practice.writing",
    label: "Writing",
    section: "Practice Centre",
  },
  {
    key: "practice.speaking",
    label: "Speaking",
    section: "Practice Centre",
  },
  {
    key: "practice.listening",
    label: "Listening",
    section: "Practice Centre",
  },
];

/* =========================================
   SERVER-SIDE DATABASE CONNECTION
========================================= */

function getDatabase() {
  const url =
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL;

  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase publishing service is not configured."
    );
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

const PUBLIC_FIELDS =
  "icon_key,icon_name,color,size,collection,license,attribution,updated_at";

/* =========================================
   GET AVAILABLE WEBSITE LOCATIONS
========================================= */

export function getWebsiteIconLocations() {
  return WEBSITE_ICON_LOCATIONS.map(
    (item) => ({ ...item })
  );
}

/* =========================================
   GET PUBLISHED WEBSITE ICONS
========================================= */

export async function getWebsiteIcons() {
  const supabase = getDatabase();

  const { data, error } = await supabase
    .from("website_icons")
    .select(PUBLIC_FIELDS)
    .order("icon_key");

  if (error) {
    throw new Error(error.message);
  }

  return {
    success: true,
    icons: data || [],
  };
}

/* =========================================
   PUBLISH VERIFIED WEBSITE ICON
========================================= */

export async function publishWebsiteIcon({
  iconKey,
  iconName,
  color = "#7653e3",
  size = 48,
  attribution = "",
  adminId,
} = {}) {

  if (!adminId) {
    throw new Error(
      "Verified administrator is required."
    );
  }

  const location = WEBSITE_ICON_LOCATIONS.find(
    (item) => item.key === iconKey
  );

  if (!location) {
    throw new Error(
      "Invalid website icon location."
    );
  }

  if (
    typeof iconName !== "string" ||
    iconName.length > 150
  ) {
    throw new Error("Invalid icon identifier.");
  }

  if (
    typeof color !== "string" ||
    !/^#[0-9a-fA-F]{6}$/.test(color)
  ) {
    throw new Error("Invalid icon colour.");
  }

  if (
    !Number.isInteger(size) ||
    size < 16 ||
    size > 160
  ) {
    throw new Error(
      "Icon size must be between 16 and 160."
    );
  }

  if (
    typeof attribution !== "string" ||
    attribution.length > 2000
  ) {
    throw new Error("Invalid attribution.");
  }

  /* Verify the real icon before saving */

  const verified = await verifyIcon(iconName);

  if (!verified.valid) {
    throw new Error(
      "Icon verification failed."
    );
  }

  if (
    verified.license === "CC-BY-4.0" &&
    !attribution.trim()
  ) {
    throw new Error(
      "Attribution is required for this icon."
    );
  }

  const supabase = getDatabase();

  const record = {
    icon_key: iconKey,
    icon_name: verified.icon,
    color,
    size,
    collection: verified.collection,
    license: verified.license,
    attribution: attribution.trim() || null,
    updated_by: adminId,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("website_icons")
    .upsert(record, {
      onConflict: "icon_key",
    })
    .select(PUBLIC_FIELDS)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return {
    success: true,
    message: "Website icon published successfully.",
    location,
    icon: data,
  };
}
