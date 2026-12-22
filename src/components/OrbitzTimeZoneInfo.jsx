import React from "react";

function getUtcOffset(timeZone) {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "shortOffset",
      hour: "2-digit"
    }).formatToParts(new Date());
    const value = parts.find(part => part.type === "timeZoneName")?.value || "";
    if (value === "GMT" || value === "UTC") return "UTC+00:00";
    return value.replace(/^GMT/, "UTC");
  } catch {
    return "";
  }
}

export default function OrbitzTimeZoneInfo({ latitude, longitude, compact = false }) {
  const [result, setResult] = React.useState({ status: "loading", timeZone: "", offset: "" });

  React.useEffect(() => {
    const lat = Number(latitude);
    const lon = Number(longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      setResult({ status: "unavailable", timeZone: "", offset: "" });
      return undefined;
    }

    const controller = new AbortController();
    let active = true;
    setResult({ status: "loading", timeZone: "", offset: "" });
    const params = new URLSearchParams({ latitude: String(lat), longitude: String(lon) });

    fetch(`https://timeapi.io/api/Time/current/coordinate?${params.toString()}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal
    })
      .then(response => {
        if (!response.ok) throw new Error(`Timezone lookup returned ${response.status}`);
        return response.json();
      })
      .then(data => {
        const timeZone = data?.timeZone || data?.timezone || data?.timeZoneId || data?.iana || "";
        if (!timeZone) throw new Error("Timezone not present in response");
        const offset = getUtcOffset(timeZone);
        if (active) setResult({ status: "ready", timeZone, offset });
      })
      .catch(error => {
        if (active && error.name !== "AbortError") setResult({ status: "unavailable", timeZone: "", offset: "" });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [latitude, longitude]);

  if (result.status === "loading") return <span>Looking up time zone…</span>;
  if (result.status !== "ready") return <span>Unavailable</span>;
  return <span>{result.timeZone}{result.offset ? ` · ${result.offset}` : ""}</span>;
}
