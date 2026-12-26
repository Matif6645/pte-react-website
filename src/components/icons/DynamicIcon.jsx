import { Icon } from "@iconify/react";
import { useWebsiteIcons } from "./IconProvider";

export default function DynamicIcon({
  iconKey,
  fallback = null,
  className = "",
}) {
  const { icons } = useWebsiteIcons();

  const config = icons[iconKey];

  if (!config?.icon_name) {
    return fallback;
  }

  return (
    <Icon
      icon={config.icon_name}
      width={config.size}
      height={config.size}
      color={config.color}
      className={className}
      aria-hidden="true"
    />
  );
}
