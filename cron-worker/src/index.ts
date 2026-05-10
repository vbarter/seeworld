import { fetchAndStoreAll } from "@/services/unsplash.service";

type Env = {
    DB: D1Database;
    IMAGES: R2Bucket;
    UNSPLASH_ACCESS_KEY: string;
};

export default {
    async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
        ctx.waitUntil(
            (async () => {
                const results = await fetchAndStoreAll(env);
                console.log(`[seeworld-cron] ${JSON.stringify(results)}`);
            })(),
        );
    },

    // Manual trigger endpoint — protected by ?key=<UNSPLASH_ACCESS_KEY>.
    // Useful for cold-start and on-demand refresh.
    async fetch(request: Request, env: Env, _ctx: ExecutionContext) {
        const url = new URL(request.url);
        if (url.searchParams.get("key") !== env.UNSPLASH_ACCESS_KEY) {
            return new Response("Unauthorized", { status: 401 });
        }
        const results = await fetchAndStoreAll(env);
        return Response.json(results);
    },
};
