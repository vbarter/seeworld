"use client";

import { useEffect, useRef, useState } from "react";
import type { Destination } from "../models/destination.model";

type Props = {
    items: Destination[];
};

export function TimedCards({ items }: Props) {
    const rootRef = useRef<HTMLDivElement>(null);
    const [coverHidden, setCoverHidden] = useState(false);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        const SPEED = 4; // 1 = original speed; 4 = 4x slower (~20s/card)

        (async () => {
            const { gsap } = await import("gsap");
            if (cancelled || !rootRef.current) return;

            // Slow every GSAP animation globally, including default-duration tweens
            gsap.globalTimeline.timeScale(1 / SPEED);

            const root = rootRef.current;
            const $ = <T extends Element>(sel: string) =>
                root.querySelector<T>(sel);
            const $$ = <T extends Element>(sel: string) =>
                root.querySelectorAll<T>(sel);

            const data = items;
            const set = gsap.set;
            let order = [0, 1, 2, 3, 4, 5];
            let detailsEven = true;
            let offsetTop = 200;
            let offsetLeft = 700;
            const cardWidth = 200;
            const cardHeight = 300;
            const gap = 40;
            const numberSize = 50;
            const ease = "sine.inOut";
            let clicks = 0;
            let stopped = false;
            let loopTimeoutId: ReturnType<typeof setTimeout> | undefined;

            const getCard = (i: number) => `#card${i}`;
            const getCardContent = (i: number) => `#card-content-${i}`;
            const getSliderItem = (i: number) => `#slide-item-${i}`;
            const sel = (s: string) => `[data-tcs-root] ${s}`;

            function animate(
                target: string,
                duration: number,
                properties: Record<string, unknown>,
            ) {
                return new Promise<void>((resolve) => {
                    gsap.to(sel(target), {
                        ...properties,
                        duration,
                        onComplete: resolve,
                    });
                });
            }

            function init() {
                const [active, ...rest] = order;
                const detailsActive = detailsEven
                    ? "#details-even"
                    : "#details-odd";
                const detailsInactive = detailsEven
                    ? "#details-odd"
                    : "#details-even";
                const { innerHeight: height, innerWidth: width } = window;
                offsetTop = height - 430;
                offsetLeft = width - 830;

                set(sel("#pagination"), {
                    top: offsetTop + 330,
                    left: offsetLeft,
                    y: 200,
                    opacity: 0,
                    zIndex: 60,
                });

                set(sel(getCard(active)), {
                    x: 0,
                    y: 0,
                    width: window.innerWidth,
                    height: window.innerHeight,
                });
                set(sel(getCardContent(active)), { x: 0, y: 0, opacity: 0 });
                set(sel(detailsActive), { opacity: 0, zIndex: 22, x: -200 });
                set(sel(detailsInactive), { opacity: 0, zIndex: 12 });
                set(sel(`${detailsInactive} .text`), { y: 100 });
                set(sel(`${detailsInactive} .title-1`), { y: 100 });
                set(sel(`${detailsInactive} .title-2`), { y: 100 });
                set(sel(`${detailsInactive} .desc`), { y: 50 });

                set(sel(".progress-sub-foreground"), {
                    width: 500 * (1 / order.length) * (active + 1),
                });

                rest.forEach((i, index) => {
                    set(sel(getCard(i)), {
                        x: offsetLeft + 400 + index * (cardWidth + gap),
                        y: offsetTop,
                        width: cardWidth,
                        height: cardHeight,
                        zIndex: 30,
                        borderRadius: 10,
                    });
                    set(sel(getCardContent(i)), {
                        x: offsetLeft + 400 + index * (cardWidth + gap),
                        zIndex: 40,
                        y: offsetTop + cardHeight - 100,
                    });
                    set(sel(getSliderItem(i)), { x: (index + 1) * numberSize });
                });

                set(sel(".indicator"), { x: -window.innerWidth });

                const startDelay = 0.6;

                // Cover is now hidden via CSS transition (React state),
                // so we just kick off the loop after the same total delay
                // as before (~1s). This decouples first-paint from GSAP's
                // own animation timing.
                loopTimeoutId = setTimeout(() => {
                    if (!stopped) loop();
                }, 1000);
                rest.forEach((i, index) => {
                    gsap.to(sel(getCard(i)), {
                        x: offsetLeft + index * (cardWidth + gap),
                        zIndex: 30,
                        delay: startDelay,
                        ease,
                    });
                    gsap.to(sel(getCardContent(i)), {
                        x: offsetLeft + index * (cardWidth + gap),
                        zIndex: 40,
                        delay: startDelay,
                        ease,
                    });
                });
                gsap.to(sel("#pagination"), {
                    y: 0,
                    opacity: 1,
                    ease,
                    delay: startDelay,
                });
                gsap.to(sel(detailsActive), {
                    opacity: 1,
                    x: 0,
                    ease,
                    delay: startDelay,
                });
            }

            function step() {
                return new Promise<void>((resolve) => {
                    order.push(order.shift() as number);
                    detailsEven = !detailsEven;

                    const detailsActive = detailsEven
                        ? "#details-even"
                        : "#details-odd";
                    const detailsInactive = detailsEven
                        ? "#details-odd"
                        : "#details-even";

                    const head = order[0];
                    const placeEl = $(`${detailsActive} .place-box .text`);
                    const t1El = $(`${detailsActive} .title-1`);
                    const t2El = $(`${detailsActive} .title-2`);
                    const descEl = $(`${detailsActive} .desc`);
                    if (placeEl) placeEl.textContent = data[head].place;
                    if (t1El) t1El.textContent = data[head].title;
                    if (t2El) t2El.textContent = data[head].title2;
                    if (descEl) descEl.textContent = data[head].description;

                    set(sel(detailsActive), { zIndex: 22 });
                    gsap.to(sel(detailsActive), {
                        opacity: 1,
                        delay: 0.4,
                        ease,
                    });
                    gsap.to(sel(`${detailsActive} .text`), {
                        y: 0,
                        delay: 0.1,
                        duration: 0.7,
                        ease,
                    });
                    gsap.to(sel(`${detailsActive} .title-1`), {
                        y: 0,
                        delay: 0.15,
                        duration: 0.7,
                        ease,
                    });
                    gsap.to(sel(`${detailsActive} .title-2`), {
                        y: 0,
                        delay: 0.15,
                        duration: 0.7,
                        ease,
                    });
                    gsap.to(sel(`${detailsActive} .desc`), {
                        y: 0,
                        delay: 0.3,
                        duration: 0.4,
                        ease,
                        onComplete: () => resolve(),
                    });
                    set(sel(detailsInactive), { zIndex: 12 });

                    const [active, ...rest] = order;
                    const prv = rest[rest.length - 1];

                    set(sel(getCard(prv)), { zIndex: 10 });
                    set(sel(getCard(active)), { zIndex: 20 });
                    gsap.to(sel(getCard(prv)), { scale: 1.5, ease });

                    gsap.to(sel(getCardContent(active)), {
                        y: offsetTop + cardHeight - 10,
                        opacity: 0,
                        duration: 0.3,
                        ease,
                    });
                    gsap.to(sel(getSliderItem(active)), { x: 0, ease });
                    gsap.to(sel(getSliderItem(prv)), { x: -numberSize, ease });
                    gsap.to(sel(".progress-sub-foreground"), {
                        width: 500 * (1 / order.length) * (active + 1),
                        ease,
                    });

                    gsap.to(sel(getCard(active)), {
                        x: 0,
                        y: 0,
                        ease,
                        width: window.innerWidth,
                        height: window.innerHeight,
                        borderRadius: 0,
                        onComplete: () => {
                            const xNew =
                                offsetLeft + (rest.length - 1) * (cardWidth + gap);
                            set(sel(getCard(prv)), {
                                x: xNew,
                                y: offsetTop,
                                width: cardWidth,
                                height: cardHeight,
                                zIndex: 30,
                                borderRadius: 10,
                                scale: 1,
                            });

                            set(sel(getCardContent(prv)), {
                                x: xNew,
                                y: offsetTop + cardHeight - 100,
                                opacity: 1,
                                zIndex: 40,
                            });
                            set(sel(getSliderItem(prv)), {
                                x: rest.length * numberSize,
                            });

                            set(sel(detailsInactive), { opacity: 0 });
                            set(sel(`${detailsInactive} .text`), { y: 100 });
                            set(sel(`${detailsInactive} .title-1`), { y: 100 });
                            set(sel(`${detailsInactive} .title-2`), { y: 100 });
                            set(sel(`${detailsInactive} .desc`), { y: 50 });
                            clicks -= 1;
                            if (clicks > 0) {
                                step();
                            }
                        },
                    });

                    rest.forEach((i, index) => {
                        if (i !== prv) {
                            const xNew = offsetLeft + index * (cardWidth + gap);
                            set(sel(getCard(i)), { zIndex: 30 });
                            gsap.to(sel(getCard(i)), {
                                x: xNew,
                                y: offsetTop,
                                width: cardWidth,
                                height: cardHeight,
                                ease,
                                delay: 0.1 * (index + 1),
                            });

                            gsap.to(sel(getCardContent(i)), {
                                x: xNew,
                                y: offsetTop + cardHeight - 100,
                                opacity: 1,
                                zIndex: 40,
                                ease,
                                delay: 0.1 * (index + 1),
                            });
                            gsap.to(sel(getSliderItem(i)), {
                                x: (index + 1) * numberSize,
                                ease,
                            });
                        }
                    });
                });
            }

            async function loop() {
                if (stopped) return;
                await animate(".indicator", 2, { x: 0 });
                if (stopped) return;
                await animate(".indicator", 0.8, {
                    x: window.innerWidth,
                    delay: 0.3,
                });
                if (stopped) return;
                set(sel(".indicator"), { x: -window.innerWidth });
                await step();
                if (stopped) return;
                loop();
            }

            function loadImage(src: string) {
                return new Promise<HTMLImageElement>((resolve, reject) => {
                    const img = new Image();
                    img.onload = () => resolve(img);
                    img.onerror = reject;
                    img.src = src;
                });
            }

            // Only block on the first (active) image — the others are already
            // requested via <link rel="preload"> and will arrive in the
            // background. This makes init() fire as soon as the hero is paintable.
            try {
                await loadImage(data[0].imageUrl);
                if (cancelled) return;
                setCoverHidden(true); // start CSS fade immediately
                init();
                for (let i = 1; i < data.length; i++) {
                    loadImage(data[i].imageUrl).catch(() => {});
                }
            } catch (err) {
                console.error("Hero image failed to load", err);
                if (!cancelled) {
                    setCoverHidden(true);
                    init();
                }
            }

            cleanup = () => {
                stopped = true;
                if (loopTimeoutId) clearTimeout(loopTimeoutId);
                gsap.killTweensOf($$("*"));
                gsap.globalTimeline.timeScale(1);
            };
        })();

        return () => {
            cancelled = true;
            cleanup?.();
        };
    }, [items]);

    return (
        <div ref={rootRef} data-tcs-root className="tcs-root">
            <div className="indicator" />

            <div id="demo">
                {items.map((item, index) => (
                    <div
                        key={`card-${item.id}`}
                        className="card"
                        id={`card${index}`}
                        style={{ backgroundImage: `url(${item.imageUrl})` }}
                    />
                ))}
                {items.map((item, index) => (
                    <div
                        key={`card-content-${item.id}`}
                        className="card-content"
                        id={`card-content-${index}`}
                    >
                        <div className="content-start" />
                        <div className="content-place">{item.place}</div>
                        <div className="content-title-1">{item.title}</div>
                        <div className="content-title-2">{item.title2}</div>
                    </div>
                ))}
            </div>

            {(["even", "odd"] as const).map((parity) => (
                <div
                    key={parity}
                    className="details"
                    id={`details-${parity}`}
                >
                    <div className="place-box">
                        <div className="text">{items[0].place}</div>
                    </div>
                    <div className="title-box-1">
                        <div className="title-1">{items[0].title}</div>
                    </div>
                    <div className="title-box-2">
                        <div className="title-2">{items[0].title2}</div>
                    </div>
                    <div className="desc">{items[0].description}</div>
                </div>
            ))}

            <div className="pagination" id="pagination">
                <div className="arrow arrow-left">
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <title>Previous</title>
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M15.75 19.5L8.25 12l7.5-7.5"
                        />
                    </svg>
                </div>
                <div className="arrow arrow-right">
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <title>Next</title>
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M8.25 4.5l7.5 7.5-7.5 7.5"
                        />
                    </svg>
                </div>
                <div className="progress-sub-container">
                    <div className="progress-sub-background">
                        <div className="progress-sub-foreground" />
                    </div>
                </div>
                <div className="slide-numbers" id="slide-numbers">
                    {items.map((item, index) => (
                        <div
                            key={`slide-${item.id}`}
                            className="item"
                            id={`slide-item-${index}`}
                        >
                            {index + 1}
                        </div>
                    ))}
                </div>
            </div>

            <div className={`cover${coverHidden ? " is-hidden" : ""}`} />
        </div>
    );
}
