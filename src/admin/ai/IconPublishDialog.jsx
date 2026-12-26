import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";

import {
  getWebsiteIconLocations,
  getWebsiteIcons,
  publishWebsiteIcon,
} from "./aiApi";

import "./IconPublishDialog.css";

export default function IconPublishDialog({
  icon,
  color = "#7653e3",
  size = 48,
  onClose,
  onPublished,
}) {
  const [locations, setLocations] = useState([]);
  const [publishedIcons, setPublishedIcons] = useState([]);
  const [iconKey, setIconKey] = useState("");
  const [iconColor, setIconColor] = useState(color);
  const [iconSize, setIconSize] = useState(size);
  const [attribution, setAttribution] = useState("");
  const [approved, setApproved] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        const [locationResult, iconResult] =
          await Promise.all([
            getWebsiteIconLocations(),
            getWebsiteIcons(),
          ]);

        if (cancelled) return;

        setLocations(locationResult.locations || []);
        setPublishedIcons(iconResult.icons || []);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, []);

  const currentIcon = publishedIcons.find(
    (item) => item.icon_key === iconKey
  );

  const selectedLocation = locations.find(
    (item) => item.key === iconKey
  );

  const requiresAttribution =
    icon.license === "CC-BY-4.0";

  async function handlePublish() {
    if (!iconKey || !approved || saving) return;

    if (requiresAttribution && !attribution.trim()) {
      setError("Please provide the required attribution.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      console.log("Publishing icon configuration:", {
        iconKey,
        iconName: icon.id,
        color: iconColor,
        size: iconSize,
      });

      const result = await publishWebsiteIcon({
        iconKey,
        iconName: icon.id,
        color: iconColor,
        size: iconSize,
        attribution: attribution.trim(),
      });

      setPublishedIcons((previous) => [
        ...previous.filter(
          (item) => item.icon_key !== iconKey
        ),
        result.icon,
      ]);

      setSuccess("Icon saved successfully."); window.alert("Icon published successfully.");
      setApproved(false);

      window.dispatchEvent(
        new Event("website-icons-updated")
      );

      onPublished?.(result.icon);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="ipd-overlay">
      <section
        className="ipd-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ipd-title"
      >
        <header className="ipd-header">
          <div>
            <h2 id="ipd-title">Publish Website Icon</h2>
            <p>Preview and approve your new icon.</p>
          </div>

          <button
            type="button"
            className="ipd-close"
            onClick={onClose}
            disabled={saving}
            aria-label="Close publishing dialog"
          >
            <Icon icon="lucide:x" />
          </button>
        </header>

        <div className="ipd-body">
          {loading && <p>Loading website locations...</p>}

          {error && (
            <div className="ipd-error" role="alert">
              {error}
            </div>
          )}

          {success && (
            <div className="ipd-success" role="status">
              {success}
            </div>
          )}

          <div className="ipd-selected-icon">
            <Icon
              icon={icon.id}
              width={64}
              height={64}
              color={iconColor}
            />

            <div>
              <h3>{icon.name}</h3>
              <p>{icon.collection}</p>
              <code>{icon.id}</code>
              <p>License: {icon.license}</p>
            </div>
          </div>

          <label htmlFor="ipd-location">
            Website location
          </label>

          <select
            id="ipd-location"
            value={iconKey}
            disabled={loading || saving}
            onChange={(e) => {
              setIconKey(e.target.value);
              setApproved(false);
              setSuccess("");
            }}
          >
            <option value="">Select a location</option>

            {locations.map((location) => (
              <option
                key={location.key}
                value={location.key}
              >
                {location.section} - {location.label}
              </option>
            ))}
          </select>

          <div className="ipd-settings">
            <div>
              <label htmlFor="ipd-color">
                Icon colour
              </label>

              <input
                id="ipd-color"
                type="color"
                value={iconColor}
                disabled={saving}
                onChange={(e) => {
                  setIconColor(e.target.value);
                  setApproved(false);
                }}
              />
            </div>

            <div>
              <label htmlFor="ipd-size">
                Icon size: {iconSize}px
              </label>

              <input
                id="ipd-size"
                type="range"
                min={24}
                max={120}
                value={iconSize}
                disabled={saving}
                onChange={(e) => {
                  setIconSize(Number(e.target.value));
                  setApproved(false);
                }}
              />
            </div>
          </div>

          <h3>Before and after</h3>

          <div className="ipd-preview-grid">
            <div className="ipd-preview">
              <span>Current published icon</span>

              {currentIcon ? (
                <Icon
                  icon={currentIcon.icon_name}
                  color={currentIcon.color}
                  width={currentIcon.size}
                  height={currentIcon.size}
                />
              ) : (
                <p>No published override</p>
              )}

              <strong>
                {selectedLocation?.label || "Website icon"}
              </strong>
            </div>

            <div className="ipd-preview">
              <span>New icon</span>

              <Icon
                icon={icon.id}
                color={iconColor}
                width={iconSize}
                height={iconSize}
              />

              <strong>
                {selectedLocation?.label || "Website icon"}
              </strong>
            </div>
          </div>

          <label htmlFor="ipd-attribution">
            Attribution
            {requiresAttribution ? " (required)" : ""}
          </label>

          <textarea
            id="ipd-attribution"
            value={attribution}
            disabled={saving}
            maxLength={2000}
            rows={3}
            placeholder="Creator, source URL, license and modifications"
            onChange={(e) => {
              setAttribution(e.target.value);
              setApproved(false);
            }}
          />

          <label className="ipd-approval">
            <input
              type="checkbox"
              checked={approved}
              disabled={saving}
              onChange={(e) =>
                setApproved(e.target.checked)
              }
            />

            I approve this icon and have reviewed
            its license requirements.
          </label>

          <button
            type="button"
            className="ipd-publish"
            disabled={
              loading ||
              saving ||
              !iconKey ||
              !approved ||
              (requiresAttribution && !attribution.trim())
            }
            onClick={handlePublish}
          >
            <Icon icon="lucide:save" />

            {saving
              ? "Publishing..."
              : "Save and Publish Icon"}
          </button>
        </div>
      </section>
    </div>
  );
}


