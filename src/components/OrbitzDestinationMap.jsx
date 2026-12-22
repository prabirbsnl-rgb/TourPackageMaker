import React, { useEffect, useRef } from "react";
import { Map, Marker, NavigationControl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

const OPENFREEMAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

export default function OrbitzDestinationMap({
  latitude,
  longitude,
  label = "Selected destination",
  title = "Destination map",
  className = "",
  style = {}
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);

  const lat = Number(latitude);
  const lon = Number(longitude);

  useEffect(() => {
    if (!containerRef.current || !Number.isFinite(lat) || !Number.isFinite(lon)) return undefined;
    let destinationMarker = null;

    const map = new Map({
      container: containerRef.current,
      style: OPENFREEMAP_STYLE,
      center: [lon, lat],
      zoom: 8,
      minZoom: 2,
      maxZoom: 18,
      attributionControl: true,
      cooperativeGestures: false,
      dragPan: true,
      scrollZoom: true
    });
    mapRef.current = map;
    map.addControl(new NavigationControl({ showCompass: true }), "top-right");

    destinationMarker = new Marker({ color: "#078b83" })
      .setLngLat([lon, lat])
      .addTo(map);
    destinationMarker.getElement().setAttribute("aria-label", label);
    destinationMarker.getElement().setAttribute("title", label);

    map.once("load", () => {
      for (const layer of map.getStyle().layers || []) {
        if (layer.type !== "symbol" || !layer.layout?.["text-field"]) continue;
        const existingText = layer.layout["text-field"];
        try {
          map.setLayoutProperty(layer.id, "text-field", [
            "coalesce",
            ["get", "name_en"],
            ["get", "name:en"],
            existingText
          ]);
        } catch (_) {
          // Retain the provider's original label expression.
        }
      }
      map.easeTo({ center: [lon, lat], zoom: 8, duration: 350 });
    });

    const resizeObserver = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => map.resize())
      : null;
    if (resizeObserver && containerRef.current) resizeObserver.observe(containerRef.current);
    const handleFullscreenChange = () => requestAnimationFrame(() => map.resize());
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    const resizeTimer = window.setTimeout(() => map.resize(), 150);

    return () => {
      window.clearTimeout(resizeTimer);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      resizeObserver?.disconnect();
      destinationMarker?.remove();
      map.remove();
      mapRef.current = null;
    };
  }, [lat, lon, label]);

  return (
    <div
      ref={containerRef}
      className={`orbitz-maplibre-root ${className}`.trim()}
      role="img"
      aria-label={title}
      lang="en"
      style={{ width: "100%", height: "100%", minWidth: 0, minHeight: 160, overflow: "hidden", ...style }}
    />
  );
}
