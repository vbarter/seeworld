import { and, asc, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { photos } from "@/db/schema";

// Per-destination Unsplash query
export const DESTINATION_QUERIES: Record<string, string> = {
    "saint-antonien": "Matterhorn Switzerland",
    "nagano-prefecture": "Mount Fuji",
    "marrakech-merzouga": "Erg Chebbi sunrise",
    "yosemite": "Yosemite National Park",
    "los-lances-tarifa": "Tarifa kitesurfing",
    "goreme-cappadocia": "Cappadocia hot air balloons",
};

const PER_DESTINATION_KEEP = 3; // R2 / D1 池每地点最多保留 3 张
const SEARCH_PER_PAGE = 20;
const LOOKUP_TOP_LIKES = 5;
const DOWNLOAD_THRESHOLD = 500;
const RECENT_YEARS = 3;

type UnsplashSearchResult = { results: UnsplashPhoto[] };

type UnsplashPhoto = {
    id: string;
    description: string | null;
    alt_description: string | null;
    width: number;
    height: number;
    color: string;
    blur_hash: string | null;
    likes: number;
    created_at: string;
    urls: { full: string; raw: string };
    links: { html: string };
    location?: { name?: string | null; country?: string | null } | null;
    user: { name: string; links: { html: string } };
};

type UnsplashPhotoDetail = UnsplashPhoto & { downloads: number };

type Bindings = {
    DB: D1Database;
    IMAGES: R2Bucket;
    UNSPLASH_ACCESS_KEY: string;
};

export type DestinationFetchResult = {
    slug: string;
    query: string;
    candidates: number;
    added: 0 | 1;
    skipped: number;
    pruned: number;
    chosenId?: string;
    chosenDownloads?: number;
    fallback?: boolean;
    error?: string;
};

async function unsplashFetch<T>(
    url: string,
    accessKey: string,
): Promise<{ status: number; body: T | null }> {
    const res = await fetch(url, {
        headers: {
            Authorization: `Client-ID ${accessKey}`,
            "Accept-Version": "v1",
        },
    });
    if (!res.ok) return { status: res.status, body: null };
    const body = (await res.json()) as T;
    return { status: res.status, body };
}

async function processDestination(
    env: Bindings,
    slug: string,
    query: string,
): Promise<DestinationFetchResult> {
    const result: DestinationFetchResult = {
        slug,
        query,
        candidates: 0,
        added: 0,
        skipped: 0,
        pruned: 0,
    };

    const db = drizzle(env.DB);

    // 1. search
    const searchUrl =
        `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}` +
        `&per_page=${SEARCH_PER_PAGE}&orientation=landscape&order_by=relevant`;
    const search = await unsplashFetch<UnsplashSearchResult>(
        searchUrl,
        env.UNSPLASH_ACCESS_KEY,
    );
    if (search.status !== 200 || !search.body) {
        result.error = `search HTTP ${search.status}`;
        return result;
    }

    // 2. filter by date + dedupe vs DB
    const cutoff = new Date(
        Date.now() - RECENT_YEARS * 365 * 24 * 60 * 60 * 1000,
    );
    const recent = search.body.results.filter((p) => {
        const ts = new Date(p.created_at);
        return ts >= cutoff;
    });

    const existingIds = new Set(
        (
            await db
                .select({ id: photos.id })
                .from(photos)
                .where(eq(photos.destinationSlug, slug))
        ).map((r) => r.id),
    );
    const fresh = recent.filter((p) => !existingIds.has(p.id));
    result.candidates = fresh.length;
    result.skipped = recent.length - fresh.length;

    if (fresh.length === 0) return result;

    // 3. top by likes lookup downloads
    const topByLikes = [...fresh]
        .sort((a, b) => b.likes - a.likes)
        .slice(0, LOOKUP_TOP_LIKES);

    const detailed: UnsplashPhotoDetail[] = [];
    for (const candidate of topByLikes) {
        const det = await unsplashFetch<UnsplashPhotoDetail>(
            `https://api.unsplash.com/photos/${candidate.id}`,
            env.UNSPLASH_ACCESS_KEY,
        );
        if (det.status === 200 && det.body) {
            detailed.push(det.body);
        }
    }

    if (detailed.length === 0) {
        result.error = "all detail lookups failed";
        return result;
    }

    // 4. pick: random from qualified (downloads > threshold), else fallback to top likes
    const qualified = detailed.filter((d) => d.downloads > DOWNLOAD_THRESHOLD);
    let chosen: UnsplashPhotoDetail;
    if (qualified.length > 0) {
        chosen = qualified[Math.floor(Math.random() * qualified.length)];
    } else {
        chosen = detailed.sort((a, b) => b.likes - a.likes)[0];
        result.fallback = true;
    }
    result.chosenId = chosen.id;
    result.chosenDownloads = chosen.downloads;

    // 5. download to R2 + insert D1
    const imgRes = await fetch(chosen.urls.full);
    if (!imgRes.ok) {
        result.error = `image download HTTP ${imgRes.status}`;
        return result;
    }
    const buf = await imgRes.arrayBuffer();
    const r2Key = `photos/${slug}/${chosen.id}.jpg`;
    await env.IMAGES.put(r2Key, buf, {
        httpMetadata: {
            contentType: "image/jpeg",
            cacheControl: "public, max-age=31536000, immutable",
        },
        customMetadata: {
            photoId: chosen.id,
            destinationSlug: slug,
            photographer: chosen.user.name,
        },
    });

    await db.insert(photos).values({
        id: chosen.id,
        destinationSlug: slug,
        description: chosen.description,
        altDescription: chosen.alt_description,
        photographerName: chosen.user.name,
        photographerUrl: chosen.user.links.html,
        unsplashUrl: chosen.links.html,
        locationName: chosen.location?.name ?? null,
        locationCountry: chosen.location?.country ?? null,
        width: chosen.width,
        height: chosen.height,
        color: chosen.color,
        blurHash: chosen.blur_hash,
        likes: chosen.likes,
        downloads: chosen.downloads,
        r2Key,
        query,
        fetchedAt: new Date(),
    });
    result.added = 1;

    // 6. pool prune: keep latest PER_DESTINATION_KEEP per slug
    const allForSlug = await db
        .select({ id: photos.id, r2Key: photos.r2Key })
        .from(photos)
        .where(eq(photos.destinationSlug, slug))
        .orderBy(asc(photos.fetchedAt));
    if (allForSlug.length > PER_DESTINATION_KEEP) {
        const removeCount = allForSlug.length - PER_DESTINATION_KEEP;
        for (const old of allForSlug.slice(0, removeCount)) {
            try {
                await env.IMAGES.delete(old.r2Key);
                await db.delete(photos).where(
                    and(eq(photos.id, old.id), eq(photos.destinationSlug, slug)),
                );
                result.pruned += 1;
            } catch (err) {
                console.error(`prune fail ${old.id}:`, err);
            }
        }
    }

    return result;
}

export async function fetchAndStoreAll(
    env: Bindings,
): Promise<DestinationFetchResult[]> {
    const results: DestinationFetchResult[] = [];
    for (const [slug, query] of Object.entries(DESTINATION_QUERIES)) {
        try {
            results.push(await processDestination(env, slug, query));
        } catch (err) {
            results.push({
                slug,
                query,
                candidates: 0,
                added: 0,
                skipped: 0,
                pruned: 0,
                error: err instanceof Error ? err.message : String(err),
            });
        }
    }
    return results;
}
