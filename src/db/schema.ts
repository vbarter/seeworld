import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const destinations = sqliteTable("destinations", {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    place: text("place").notNull(),
    title: text("title").notNull(),
    title2: text("title2").notNull(),
    description: text("description").notNull(),
    imageKey: text("image_key").notNull(),
    sortOrder: integer("sort_order").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const photos = sqliteTable(
    "photos",
    {
        id: text("id").primaryKey(), // unsplash photo id
        destinationSlug: text("destination_slug").notNull(),
        description: text("description"),
        altDescription: text("alt_description"),
        photographerName: text("photographer_name").notNull(),
        photographerUrl: text("photographer_url").notNull(),
        unsplashUrl: text("unsplash_url").notNull(),
        locationName: text("location_name"),
        locationCountry: text("location_country"),
        width: integer("width").notNull(),
        height: integer("height").notNull(),
        color: text("color").notNull(),
        blurHash: text("blur_hash"),
        likes: integer("likes").notNull(),
        downloads: integer("downloads").notNull(),
        r2Key: text("r2_key").notNull(),
        query: text("query").notNull(),
        fetchedAt: integer("fetched_at", { mode: "timestamp" }).notNull(),
    },
    (t) => [index("photos_slug_fetched_idx").on(t.destinationSlug, t.fetchedAt)],
);

export type DestinationRow = typeof destinations.$inferSelect;
export type NewDestinationRow = typeof destinations.$inferInsert;
export type PhotoRow = typeof photos.$inferSelect;
export type NewPhotoRow = typeof photos.$inferInsert;
