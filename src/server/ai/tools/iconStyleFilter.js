export function matchesIconStyle(icon, style = "") {
  const id = String(icon.id || "").toLowerCase();
  const prefix = String(icon.prefix || "").toLowerCase();
  const preferred = style.toLowerCase();

  if (preferred.includes("duotone")) {
    return id.includes("duotone");
  }

  if (preferred.includes("outline")) {
    return (
      id.includes("outline") ||
      id.includes("regular") ||
      prefix === "lucide" ||
      prefix === "tabler"
    );
  }

  if (preferred.includes("bold")) {
    return (
      !id.includes("duotone") &&
      (
        id.includes("-bold") ||
        id.includes("-fill") ||
        id.includes("-solid") ||
        id.includes("-filled")
      )
    );
  }

  if (preferred.includes("3d")) {
    return prefix === "fluent-emoji";
  }

  if (preferred.includes("flat")) {
    return prefix === "fluent-emoji-flat";
  }

  return true;
}

export function filterIconsByStyle(icons, style) {
  if (!Array.isArray(icons)) {
    return [];
  }

  return icons.filter(
    (icon) => matchesIconStyle(icon, style)
  );
}
