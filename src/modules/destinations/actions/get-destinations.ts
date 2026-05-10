import { getCloudflareContext } from "@opennextjs/cloudflare";
import { desc } from "drizzle-orm";
import { getDb, photos } from "@/db";
import { destinations as seedDestinations } from "../data/destinations.seed";
import type { Destination } from "../models/destination.model";

export async function getDestinations(): Promise<Destination[]> {
    let latestBySlug = new Map<string, { r2Key: string }>();

    try {
        const db = await getDb();
        const allPhotos = await db
            .select({
                destinationSlug: photos.destinationSlug,
                r2Key: photos.r2Key,
                fetchedAt: photos.fetchedAt,
            })
            .from(photos)
            .orderBy(desc(photos.fetchedAt));

        for (const p of allPhotos) {
            if (!latestBySlug.has(p.destinationSlug)) {
                latestBySlug.set(p.destinationSlug, { r2Key: p.r2Key });
            }
        }
    } catch (err) {
        // D1 unavailable / table missing — fall back to seed images entirely.
        console.error("getDestinations: D1 read failed, using seed images:", err);
    }

    let r2Base = "";
    try {
        const { env } = await getCloudflareContext();
        r2Base = env.CLOUDFLARE_R2_URL ?? "";
    } catch {
        // outside CF runtime; r2Base stays empty
    }

    return seedDestinations.map((d) => {
        const latest = latestBySlug.get(d.slug);
        const imageUrl = latest && r2Base
            ? `${r2Base}/${latest.r2Key}`
            : d.imageUrl;
        return { ...d, imageUrl };
    });
}
