// Umami'nin herkese açık paylaşım panosu (Faz 13 Share URL) için içi/belgesiz
// paylaşım-API'si. Umami değiştirirse kırılabilir — Faz 13 iframe yedek kalır.
// EU hesabı; farklı bölgede import.meta.env.VITE_UMAMI_GATEWAY ile geçersiz kılınabilir.
const GATEWAY = (import.meta.env.VITE_UMAMI_GATEWAY ?? "https://gateway-eu.umami.is").trim();

export type Range = "7d" | "30d" | "365d";

interface MetricPoint {
  x: string;
  y: number;
}

interface ShareExchange {
  token: string;
  websiteId: string;
  shareType?: number;
}

export interface ProductInterest {
  urls: MetricPoint[];
  events: MetricPoint[];
}

export function parseShareId(shareUrl: string): string {
  return shareUrl.split("/share/")[1]?.split(/[/?#]/)[0] ?? "";
}

const RANGE_DAYS: Record<Range, number> = {
  "7d": 7,
  "30d": 30,
  "365d": 365,
};

export async function fetchProductInterest(
  shareUrl: string,
  range: Range,
): Promise<ProductInterest> {
  const shareId = parseShareId(shareUrl);
  if (!shareId) throw new Error("share-url-missing");

  const ex: ShareExchange = await fetch(`${GATEWAY}/api/share/${shareId}`).then((r) =>
    r.ok ? r.json() : Promise.reject(new Error("share-exchange-failed")),
  );
  const { token, websiteId, shareType } = ex;

  const H = {
    "x-umami-share-token": token,
    "x-umami-share-context": String(shareType ?? 1),
    Accept: "application/json",
  };

  const days = RANGE_DAYS[range] ?? RANGE_DAYS["30d"];
  const endAt = Date.now();
  const startAt = endAt - days * 86400000;

  function metric(type: "path" | "event"): Promise<MetricPoint[]> {
    return fetch(
      `${GATEWAY}/api/websites/${websiteId}/metrics?type=${type}&startAt=${startAt}&endAt=${endAt}&limit=200`,
      { headers: H },
    ).then((r) => (r.ok ? r.json() : []));
  }

  const [urls, events] = await Promise.all([metric("path"), metric("event")]);
  return { urls, events };
}
