// Umami'nin herkese açık paylaşım panosu (Faz 13 Share URL) için içi/belgesiz
// paylaşım-API'si. Umami değiştirirse kırılabilir — "Umami'de aç" yeni-sekme
// linki yedek kalır. EU hesabı; farklı bölgede import.meta.env.VITE_UMAMI_GATEWAY
// ile geçersiz kılınabilir.
const GATEWAY = (import.meta.env.VITE_UMAMI_GATEWAY ?? "https://gateway-eu.umami.is").trim();

export type Range = "7d" | "14d" | "30d" | "90d" | "180d" | "365d";

export const RANGE_DAYS: Record<Range, number> = {
  "7d": 7,
  "14d": 14,
  "30d": 30,
  "90d": 90,
  "180d": 180,
  "365d": 365,
};

interface MetricPoint {
  x: string;
  y: number;
}

interface ShareExchange {
  token: string;
  websiteId: string;
  shareType?: number;
}

interface ShareContext {
  websiteId: string;
  headers: Record<string, string>;
}

export interface ProductInterest {
  urls: MetricPoint[];
  events: MetricPoint[];
}

export interface StatsSummary {
  pageviews: number;
  visitors: number;
  visits: number;
  bounces: number;
  totaltime: number;
}

export interface Overview {
  stats: StatsSummary | null;
  daily: MetricPoint[];
  pages: MetricPoint[];
  referrers: MetricPoint[];
  browsers: MetricPoint[];
  os: MetricPoint[];
  devices: MetricPoint[];
  countries: MetricPoint[];
  cities: MetricPoint[];
  events: MetricPoint[];
}

export function parseShareId(shareUrl: string): string {
  return shareUrl.split("/share/")[1]?.split(/[/?#]/)[0] ?? "";
}

function rangeWindow(range: Range): { startAt: number; endAt: number } {
  const days = RANGE_DAYS[range] ?? RANGE_DAYS["30d"];
  const endAt = Date.now();
  return { startAt: endAt - days * 86400000, endAt };
}

async function shareContext(shareUrl: string): Promise<ShareContext> {
  const shareId = parseShareId(shareUrl);
  if (!shareId) throw new Error("share-url-missing");

  const resp = await fetch(`${GATEWAY}/api/share/${shareId}`);
  if (!resp.ok) throw new Error("share-exchange-failed");
  const { token, websiteId, shareType }: ShareExchange = await resp.json();

  return {
    websiteId,
    headers: {
      "x-umami-share-token": token,
      "x-umami-share-context": String(shareType ?? 1),
      Accept: "application/json",
    },
  };
}

export async function fetchProductInterest(
  shareUrl: string,
  range: Range,
): Promise<ProductInterest> {
  const { websiteId, headers } = await shareContext(shareUrl);
  const { startAt, endAt } = rangeWindow(range);

  function metric(type: "path" | "event"): Promise<MetricPoint[]> {
    return fetch(
      `${GATEWAY}/api/websites/${websiteId}/metrics?type=${type}&startAt=${startAt}&endAt=${endAt}&limit=200`,
      { headers },
    ).then((r) => (r.ok ? r.json() : []));
  }

  const [urls, events] = await Promise.all([metric("path"), metric("event")]);
  return { urls, events };
}

type BreakdownType =
  | "path"
  | "referrer"
  | "browser"
  | "os"
  | "device"
  | "country"
  | "city"
  | "event";

export async function fetchOverview(shareUrl: string, range: Range): Promise<Overview> {
  const { websiteId, headers } = await shareContext(shareUrl);
  const { startAt, endAt } = rangeWindow(range);
  const qs = `startAt=${startAt}&endAt=${endAt}`;

  function breakdown(type: BreakdownType): Promise<MetricPoint[]> {
    return fetch(`${GATEWAY}/api/websites/${websiteId}/metrics?type=${type}&${qs}&limit=10`, {
      headers,
    }).then((r) => (r.ok ? r.json() : []));
  }

  const [stats, pageviews, pages, referrers, browsers, os, devices, countries, cities, events] =
    await Promise.all([
      fetch(`${GATEWAY}/api/websites/${websiteId}/stats?${qs}`, { headers }).then((r) =>
        r.ok ? r.json() : null,
      ) as Promise<StatsSummary | null>,
      fetch(
        `${GATEWAY}/api/websites/${websiteId}/pageviews?${qs}&unit=day&timezone=Europe/Istanbul`,
        { headers },
      ).then((r) => (r.ok ? r.json() : null)) as Promise<{ pageviews: MetricPoint[] } | null>,
      breakdown("path"),
      breakdown("referrer"),
      breakdown("browser"),
      breakdown("os"),
      breakdown("device"),
      breakdown("country"),
      breakdown("city"),
      breakdown("event"),
    ]);

  return {
    stats,
    daily: pageviews?.pageviews ?? [],
    pages,
    referrers,
    browsers,
    os,
    devices,
    countries,
    cities,
    events,
  };
}
