import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";

import {
  getIconCollections,
  searchIcons,
  recommendIcons,
} from "./aiApi";

import "./AIIconStudio.css";
import IconPublishDialog from "./IconPublishDialog";

export default function AIIconStudio({ onBack }) {
  const [purpose, setPurpose] = useState("");
  const [collections, setCollections] = useState([]);
  const [collection, setCollection] = useState("");
  const [style, setStyle] = useState("professional duotone");
  const [count, setCount] = useState(4);
  const [color, setColor] = useState("#7653e3");
  const [size, setSize] = useState(64);

  const [icons, setIcons] = useState([]);
  const [keywords, setKeywords] = useState([]);
  const [usage, setUsage] = useState(null);
  const [duration, setDuration] = useState(null);

  const [loading, setLoading] = useState(false);
  const [loadingCollections, setLoadingCollections] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [selectedIcon, setSelectedIcon] = useState(null);

  useEffect(() => {
    async function loadCollections() {
      try {
        const response = await getIconCollections();

        setCollections(
          Array.isArray(response.result)
            ? response.result
            : []
        );
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingCollections(false);
      }
    }

    loadCollections();
  }, []);

  async function handleSearch(useAI) {
    if (!purpose.trim()) {
      setError("Please describe the icon you need.");
      return;
    }

    setLoading(true);
    setError("");
    setIcons([]);
    setKeywords([]);
    setUsage(null);
    setDuration(null);

    try {
      const selectedCollections = collection
        ? [collection]
        : undefined;

      const response = useAI
        ? await recommendIcons({
            purpose: purpose.trim(),
            style,
            count,
            collections: selectedCollections,
          })
        : await searchIcons({
            query: purpose.trim(),
            limit: 32,
            collections: selectedCollections,
          });

      const result = response.result || {};

      setIcons(
        useAI
          ? result.recommendations || []
          : result.icons || []
      );

      setKeywords(result.keywords || []);
      setUsage(result.usage || null);
      setDuration(
        result.durationMs ??
        response.executionTimeMs ??
        null
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function copyIcon(id) {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(id);
    } catch {
      setError("Unable to copy the icon identifier.");
    }
  }

  return (
    <div className="ai-icon-studio">
      {selectedIcon && (
        <IconPublishDialog
          icon={selectedIcon}
          color={color}
          size={size}
          onClose={() => setSelectedIcon(null)}
        />
      )}
      <header className="ais-header">
        <div>
          <button
            type="button"
            className="ais-back"
            onClick={onBack}
          >
            <Icon icon="lucide:arrow-left" />
            AI Management
          </button>

          <h1>
            <Icon icon="lucide:palette" />
            AI Icon Studio
          </h1>

          <p>
            Discover and customise icons for your website.
          </p>
        </div>
      </header>

      <section className="ais-controls">
        <label htmlFor="ais-purpose">
          Describe the icon you need
        </label>

        <textarea
          id="ais-purpose"
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          placeholder="Example: Professional book icon for PTE Reading"
          maxLength={500}
          rows={3}
        />

        <div className="ais-settings">
          <div>
            <label htmlFor="ais-collection">
              Icon collection
            </label>

            <select
              id="ais-collection"
              value={collection}
              disabled={loadingCollections || loading}
              onChange={(e) => setCollection(e.target.value)}
            >
              <option value="">
                All approved collections
              </option>

              {collections.map((item) => (
                <option
                  key={item.prefix}
                  value={item.prefix}
                >
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ais-style">
              Preferred style
            </label>

            <select
              id="ais-style"
              value={style}
              onChange={(e) => setStyle(e.target.value)}
            >
              <option value="professional duotone">
                Duotone
              </option>
              <option value="modern outline">
                Outline
              </option>
              <option value="bold solid">
                Bold
              </option>
              <option value="colourful 3D">
                Colourful 3D
              </option>
              <option value="colourful flat">
                Colourful Flat
              </option>
            </select>
          </div>

          <div>
            <label htmlFor="ais-count">
              AI recommendations
            </label>

            <select
              id="ais-count"
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            >
              {[2, 4, 6, 8, 10].map((number) => (
                <option key={number} value={number}>
                  {number} icons
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ais-color">
              Icon colour
            </label>

            <input
              id="ais-color"
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="ais-size">
              Preview size: {size}px
            </label>

            <input
              id="ais-size"
              type="range"
              min={24}
              max={120}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="ais-actions">
          <button
            type="button"
            className="ais-primary"
            disabled={loading || !purpose.trim()}
            onClick={() => handleSearch(true)}
          >
            <Icon icon="lucide:sparkles" />
            Generate AI Recommendations
          </button>

          <button
            type="button"
            className="ais-secondary"
            disabled={loading || !purpose.trim()}
            onClick={() => handleSearch(false)}
          >
            <Icon icon="lucide:search" />
            Search Icons
          </button>
        </div>
      </section>

      {loading && (
        <div className="ais-loading" role="status">
          <div className="ais-spinner" />
          Processing your icon request...
        </div>
      )}

      {error && (
        <div className="ais-error" role="alert">
          {error}
        </div>
      )}

      {keywords.length > 0 && (
        <div className="ais-keywords">
          <strong>AI search keywords:</strong>

          {keywords.map((word) => (
            <span key={word}>{word}</span>
          ))}
        </div>
      )}

      {icons.length > 0 && (
        <>
          <div className="ais-results-heading">
            <h2>{icons.length} matching icons</h2>

            {duration !== null && (
              <span>
                {(duration / 1000).toFixed(1)} seconds
              </span>
            )}
          </div>

          <div className="ais-results">
            {icons.map((item) => (
              <article
                className="ais-icon-card"
                key={item.id}
              >
                <div className="ais-preview">
                  <Icon
                    icon={item.id}
                    width={size}
                    height={size}
                    color={color}
                  />
                </div>

                <h3>{item.name}</h3>

                <p>{item.collection}</p>

                <code>{item.id}</code>

                <p className="ais-license">
                  License: {item.license}
                </p>

                {item.verified && (
                  <span className="ais-verified">
                    Verified icon
                  </span>
                )}

                {item.selectedBy && (
                  <p>
                    {item.selectedBy === "qwen"
                      ? "AI selected"
                      : "Search alternative"}
                  </p>
                )}

                {item.reason && (
                  <p className="ais-reason">
                    {item.reason}
                  </p>
                )}

                <button
                  type="button"
                  className="ais-assign"
                  onClick={() => setSelectedIcon(item)}
                >
                  <Icon icon="lucide:monitor" />
                  Assign to Website
                </button>

                <button
                  type="button"
                  className="ais-copy"
                  onClick={() => copyIcon(item.id)}
                >
                  <Icon
                    icon={
                      copied === item.id
                        ? "lucide:check"
                        : "lucide:copy"
                    }
                  />

                  {copied === item.id
                    ? "Copied"
                    : "Copy Icon ID"}
                </button>
              </article>
            ))}
          </div>
        </>
      )}

      {usage && (
        <section className="ais-usage">
          <h3>Local AI usage</h3>

          <div>
            <span>
              Input tokens: {usage.inputTokens}
            </span>

            <span>
              Output tokens: {usage.outputTokens}
            </span>

            <span>
              Total tokens: {usage.totalTokens}
            </span>

            <span>
              Local model API fee: $0
            </span>
          </div>
        </section>
      )}
    </div>
  );
}

