import React, { useEffect, useRef, useState } from "react";
import { Map, Marker, NavigationControl, LngLatBounds } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

const OPENFREEMAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const OSRM_ROUTE_URL = "https://router.project-osrm.org/route/v1/driving";

export default function OrbitzRoadRouteMap({ origin, destination, height = 300 }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const [routeStatus, setRouteStatus] = useState("loading");
  const [routeMessage, setRouteMessage] = useState("");

  const fromLat = Number(origin?.lat);
  const fromLon = Number(origin?.lon ?? origin?.lng);
  const toLat = Number(destination?.lat);
  const toLon = Number(destination?.lon ?? destination?.lng);
  const valid = [fromLat, fromLon, toLat, toLon].every(Number.isFinite);

  useEffect(() => {
    if (!valid || !containerRef.current) return undefined;
    let cancelled = false;
    let map;
    let originMarker;
    let destinationMarker;

    setRouteStatus("loading");
    setRouteMessage("");
    map = new Map({
      container: containerRef.current,
      style: OPENFREEMAP_STYLE,
      center: [(fromLon + toLon) / 2, (fromLat + toLat) / 2],
      zoom: 5,
      minZoom: 2,
      maxZoom: 18,
      attributionControl: true,
      cooperativeGestures: false,
      dragPan: true,
      scrollZoom: true
    });
    mapRef.current = map;
    map.addControl(new NavigationControl({ showCompass: true }), "top-right");

    // Temporary production diagnostics. All messages use one searchable prefix.
    const diagnostic = (...args) => console.info("[OrbitzRoadRouteDiag]", ...args);
    const handleMapError = event => {
      const message = event?.error?.message || event?.error || event;
      console.error("[OrbitzRoadRouteDiag] MapLibre error:", message, event?.error?.stack || "");
    };
    map.on("error", handleMapError);
    diagnostic("map created", {
      origin: [fromLon, fromLat], destination: [toLon, toLat],
      styleUrl: OPENFREEMAP_STYLE
    });

    map.once("load", async () => {
      if (cancelled) return;
      diagnostic("map load event", {
        styleLoaded: map.isStyleLoaded(),
        styleLayerCount: map.getStyle()?.layers?.length || 0
      });
      for (const layer of map.getStyle().layers || []) {
        if (layer.type !== "symbol" || !layer.layout?.["text-field"]) continue;
        const existingText = layer.layout["text-field"];
        try {
          map.setLayoutProperty(layer.id, "text-field", [
            "coalesce", ["get", "name_en"], ["get", "name:en"], existingText
          ]);
        } catch (_) {
          // Retain provider expression for incompatible layers.
        }
      }

      // Always show both endpoints, even if road routing is unavailable.
      originMarker = new Marker({ color: "#1769aa" })
        .setLngLat([fromLon, fromLat]).addTo(map);
      destinationMarker = new Marker({ color: "#078b83" })
        .setLngLat([toLon, toLat]).addTo(map);
      originMarker.getElement().setAttribute("title", origin?.name || "Starting location");
      originMarker.getElement().setAttribute("aria-label", origin?.name || "Starting location");
      destinationMarker.getElement().setAttribute("title", destination?.name || "Destination");
      destinationMarker.getElement().setAttribute("aria-label", destination?.name || "Destination");

      const endpointBounds = new LngLatBounds([fromLon, fromLat], [toLon, toLat]);
      map.fitBounds(endpointBounds, { padding: 48, maxZoom: 10, duration: 350 });

      try {
        const coords = `${fromLon},${fromLat};${toLon},${toLat}`;
        const requestUrl = `${OSRM_ROUTE_URL}/${coords}?overview=full&geometries=geojson&steps=false`;
        diagnostic("requesting OSRM route", requestUrl);
        const response = await fetch(requestUrl, { headers: { Accept: "application/json" } });
        diagnostic("OSRM response", { status: response.status, ok: response.ok });
        if (!response.ok) throw new Error("The public road-routing service is temporarily unavailable.");
        const data = await response.json();
        const geometry = data.routes?.[0]?.geometry;
        diagnostic("OSRM payload", {
          code: data.code,
          routeCount: data.routes?.length || 0,
          geometryType: geometry?.type,
          coordinateCount: geometry?.coordinates?.length || 0,
          firstCoordinate: geometry?.coordinates?.[0],
          lastCoordinate: geometry?.coordinates?.[geometry.coordinates.length - 1]
        });
        if (cancelled) return;
        if (data.code !== "Ok" || !geometry?.coordinates?.length) {
          throw new Error("No road route is available between these locations.");
        }

        // Add the returned OSRM road geometry as a GeoJSON line. Keep this
        // operation guarded so a style/source error is surfaced instead of
        // silently leaving the map with markers only.
        if (!Array.isArray(geometry.coordinates) || geometry.coordinates.length < 2) {
          throw new Error("The routing service returned incomplete road geometry.");
        }
        if (!map.isStyleLoaded()) {
          await new Promise((resolve, reject) => {
            const onStyleLoad = () => { cleanup(); resolve(); };
            const onMapError = event => {
              if (event?.error) { cleanup(); reject(event.error); }
            };
            const cleanup = () => {
              map.off("style.load", onStyleLoad);
              map.off("error", onMapError);
            };
            map.once("style.load", onStyleLoad);
            map.on("error", onMapError);
          });
        }
        if (cancelled) return;

        const routeFeature = {
          type: "Feature",
          properties: { source: "OSRM" },
          geometry
        };
        const existingSource = map.getSource("orbitz-road-route");
        if (existingSource) {
          existingSource.setData(routeFeature);
        } else {
          map.addSource("orbitz-road-route", { type: "geojson", data: routeFeature });
        }
        if (!map.getLayer("orbitz-road-route-casing")) {
          map.addLayer({
            id: "orbitz-road-route-casing",
            type: "line",
            source: "orbitz-road-route",
            layout: { "line-join": "round", "line-cap": "round", visibility: "visible" },
            paint: { "line-color": "#ffffff", "line-width": 10, "line-opacity": 1 }
          });
        }
        if (!map.getLayer("orbitz-road-route-line")) {
          map.addLayer({
            id: "orbitz-road-route-line",
            type: "line",
            source: "orbitz-road-route",
            layout: { "line-join": "round", "line-cap": "round", visibility: "visible" },
            paint: { "line-color": "#078b83", "line-width": 6, "line-opacity": 1 }
          });
        }
        map.setLayoutProperty("orbitz-road-route-casing", "visibility", "visible");
        map.setLayoutProperty("orbitz-road-route-line", "visibility", "visible");
        diagnostic("route source/layers added", {
          sourceExists: !!map.getSource("orbitz-road-route"),
          casingLayer: map.getLayer("orbitz-road-route-casing") || null,
          routeLayer: map.getLayer("orbitz-road-route-line") || null,
          styleLoaded: map.isStyleLoaded()
        });

        const roadBounds = geometry.coordinates.reduce(
          (bounds, coordinate) => bounds.extend(coordinate),
          new LngLatBounds(geometry.coordinates[0], geometry.coordinates[0])
        );
        roadBounds.extend([fromLon, fromLat]);
        roadBounds.extend([toLon, toLat]);
        map.fitBounds(roadBounds, { padding: 48, maxZoom: 11, duration: 450 });
        map.triggerRepaint();
        setRouteStatus("ready");
        diagnostic("route marked ready", {
          sourceExists: !!map.getSource("orbitz-road-route"),
          casingLayerExists: !!map.getLayer("orbitz-road-route-casing"),
          routeLayerExists: !!map.getLayer("orbitz-road-route-line"),
          bounds: roadBounds.toArray()
        });
        map.once("idle", () => diagnostic("map idle after route", {
          sourceExists: !!map.getSource("orbitz-road-route"),
          routeLayerExists: !!map.getLayer("orbitz-road-route-line"),
          renderedRouteFeatures: map.queryRenderedFeatures({ layers: ["orbitz-road-route-line"] }).length
        }));
      } catch (error) {
        if (!cancelled) {
          setRouteStatus("unavailable");
          setRouteMessage(error?.message || "Road route could not be calculated.");
          console.error("[OrbitzRoadRouteDiag] Route setup failed:", error?.message, error?.stack || error, {
            styleLoaded: map?.isStyleLoaded?.(),
            sourceExists: !!map?.getSource?.("orbitz-road-route"),
            casingLayerExists: !!map?.getLayer?.("orbitz-road-route-casing"),
            routeLayerExists: !!map?.getLayer?.("orbitz-road-route-line")
          });
        }
      }
      window.setTimeout(() => map?.resize(), 120);
    });

    const handleFullscreenChange = () => window.requestAnimationFrame(() => map?.resize());
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    const observer = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => map?.resize())
      : null;
    if (observer && containerRef.current) observer.observe(containerRef.current);

    return () => {
      cancelled = true;
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      observer?.disconnect();
      originMarker?.remove();
      destinationMarker?.remove();
      map?.off("error", handleMapError);
      map?.remove();
      mapRef.current = null;
    };
  }, [fromLat, fromLon, toLat, toLon, valid, origin?.name, destination?.name]);

  if (!valid) {
    return <div style={{ padding: 12, color: "#9b2c2c" }}>Route coordinates are unavailable.</div>;
  }

  return (
    <div style={{
      position: "relative", width: "100%", height, minHeight: 220,
      borderRadius: 10, overflow: "hidden", border: "1px solid #cbdedb",
      background: "#eef5f4"
    }}>
      <div ref={containerRef} lang="en" aria-label="English road route map"
        style={{ width: "100%", height: "100%" }} />
      <button
        type="button"
        onClick={event => {
          const shell = event.currentTarget.parentElement;
          if (document.fullscreenElement === shell) document.exitFullscreen?.();
          else shell.requestFullscreen?.();
        }}
        style={{
          position: "absolute", zIndex: 5, top: 9, left: 9,
          border: "1px solid #b8d2ce", borderRadius: 7, padding: "7px 10px",
          background: "rgba(255,255,255,.96)", color: "#164d50",
          fontSize: 11, fontWeight: 800, cursor: "pointer"
        }}
      >⛶ Full screen</button>
      {routeStatus === "unavailable" && (
        <div role="status" style={{
          position: "absolute", zIndex: 4, left: 10, right: 10, bottom: 10,
          padding: "8px 10px", borderRadius: 7, background: "rgba(255,255,255,.96)",
          color: "#7a3c20", fontSize: 10, fontWeight: 700
        }}>
          Road route unavailable: {routeMessage} Both location markers are still shown.
        </div>
      )}
    </div>
  );
}
