import { getDestinations } from "@/modules/destinations/actions/get-destinations";
import { TimedCards } from "@/modules/destinations/components/timed-cards";

export const dynamic = "force-dynamic";

export default async function HomePage() {
    const items = await getDestinations();
    return (
        <>
            {/* Preload hints — React 19 hoists these into <head> */}
            <link
                rel="preload"
                as="image"
                href={items[0].imageUrl}
                // @ts-expect-error fetchPriority is valid HTML, not yet in React types
                fetchpriority="high"
            />
            {items.slice(1).map((d) => (
                <link
                    key={`pl-${d.id}`}
                    rel="preload"
                    as="image"
                    href={d.imageUrl}
                />
            ))}
            <TimedCards items={items} />
        </>
    );
}
