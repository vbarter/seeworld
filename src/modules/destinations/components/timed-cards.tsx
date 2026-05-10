"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Destination } from "../models/destination.model";

type Props = {
    items: Destination[];
};

type LayoutConfig = {
    cardWidth: number;
    cardHeight: number;
    gap: number;
    numberSize: number;
    visibleCount: number;
    offsetLeft: number;
    offsetTop: number;
    paginationLeft: number;
    paginationTop: number;
    progressBarWidth: number;
    isMobile: boolean;
};

function getLayoutConfig(w: number, h: number): LayoutConfig {
    let cardWidth: number;
    let cardHeight: number;
    let gap: number;
    let visibleCount: number;
    let bottomPadding: number;
    let rightPadding: number;
    let paginationGap: number;

    if (w >= 1280) {
        cardWidth = 200;
        cardHeight = 300;
        gap = 40;
        visibleCount = 5;
        bottomPadding = 130;
        rightPadding = 30;
        paginationGap = 30;
    } else if (w >= 1024) {
        cardWidth = 170;
        cardHeight = 250;
        gap = 32;
        visibleCount = 5;
        bottomPadding = 120;
        rightPadding = 24;
        paginationGap = 28;
    } else if (w >= 768) {
        cardWidth = 140;
        cardHeight = 210;
        gap = 24;
        visibleCount = 4;
        bottomPadding = 110;
        rightPadding = 24;
        paginationGap = 24;
    } else if (w >= 640) {
        cardWidth = 120;
        cardHeight = 180;
        gap = 20;
        visibleCount = 3;
        bottomPadding = 100;
        rightPadding = 20;
        paginationGap = 20;
    } else if (w >= 480) {
        cardWidth = 100;
        cardHeight = 150;
        gap = 16;
        visibleCount = 3;
        bottomPadding = 90;
        rightPadding = 16;
        paginationGap = 18;
    } else {
        cardWidth = 90;
        cardHeight = 135;
        gap = 14;
        visibleCount = 2;
        bottomPadding = 80;
        rightPadding = 12;
        paginationGap = 16;
    }

    const numberSize = 50;
    const isMobile = w < 768;

    const rowWidth = visibleCount * cardWidth + (visibleCount - 1) * gap;
    let offsetLeft = w - rightPadding - rowWidth;
    if (offsetLeft < 12) offsetLeft = 12;

    // On mobile, force cards into the bottom ~38% of viewport so the
    // text block above stays unobscured even on short screens.
    const idealTop = isMobile
        ? Math.max(h * 0.62, h - cardHeight - bottomPadding)
        : h - cardHeight - bottomPadding;
    const offsetTop = Math.min(idealTop, h - cardHeight - 60);

    const paginationLeft = offsetLeft;
    const paginationTop = offsetTop + cardHeight + paginationGap;

    const arrowsBlock = numberSize + 20 + numberSize + 24; // arrow + gap + arrow + gap-to-progress
    const tail = numberSize + rightPadding;
    const available = w - paginationLeft - tail - arrowsBlock;
    const progressBarWidth = Math.min(500, Math.max(60, available));

    return {
        cardWidth,
        cardHeight,
        gap,
        numberSize,
        visibleCount,
        offsetLeft,
        offsetTop,
        paginationLeft,
        paginationTop,
        progressBarWidth,
        isMobile,
    };
}

export function TimedCards({ items }: Props) {
    const rootRef = useRef<HTMLDivElement>(null);
    const [coverHidden, setCoverHidden] = useState(false);

    // Per-parity slot content + expand state
    const [contentEven, setContentEven] = useState<Destination>(items[0]);
    const [contentOdd, setContentOdd] = useState<Destination>(items[0]);
    const [expandedEven, setExpandedEven] = useState(false);
    const [expandedOdd, setExpandedOdd] = useState(false);
    const [overflowEven, setOverflowEven] = useState(false);
    const [overflowOdd, setOverflowOdd] = useState(false);

    const evenDescRef = useRef<HTMLDivElement>(null);
    const oddDescRef = useRef<HTMLDivElement>(null);

    // Detect whether desc text overflows the collapsed line-clamp height,
    // so the toggle button only appears when actually needed.
    // biome-ignore lint/correctness/useExhaustiveDependencies: contentEven/Odd are intentional re-measure triggers; the measure fn reads them via the DOM.
    useLayoutEffect(() => {
        const measure = () => {
            const evenEl = evenDescRef.current;
            if (evenEl && !expandedEven) {
                setOverflowEven(evenEl.scrollHeight > evenEl.clientHeight + 1);
            }
            const oddEl = oddDescRef.current;
            if (oddEl && !expandedOdd) {
                setOverflowOdd(oddEl.scrollHeight > oddEl.clientHeight + 1);
            }
        };
        measure();
        window.addEventListener("resize", measure);
        return () => window.removeEventListener("resize", measure);
    }, [contentEven, contentOdd, expandedEven, expandedOdd]);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        const SPEED = 4; // 1 = original speed; 4 = 4x slower (~20s/card)

        (async () => {
            const { gsap } = await import("gsap");
            if (cancelled || !rootRef.current) return;

            gsap.globalTimeline.timeScale(1 / SPEED);

            const root = rootRef.current;
            const $$ = <T extends Element>(s: string) =>
                root.querySelectorAll<T>(s);

            const data = items;
            const set = gsap.set;
            const order = [0, 1, 2, 3, 4, 5];
            let detailsEven = true;
            let cfg = getLayoutConfig(window.innerWidth, window.innerHeight);
            const ease = "sine.inOut";
            let clicks = 0;
            let stopped = false;
            let loopTimeoutId: ReturnType<typeof setTimeout> | undefined;
            let resizeTimer: ReturnType<typeof setTimeout> | undefined;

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

                set(sel("#pagination"), {
                    top: cfg.paginationTop,
                    left: cfg.paginationLeft,
                    y: 200,
                    opacity: 0,
                    zIndex: 60,
                });
                set(sel(".progress-sub-background"), {
                    width: cfg.progressBarWidth,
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
                set(sel(`${detailsInactive} .desc-wrapper`), { y: 50 });

                set(sel(".progress-sub-foreground"), {
                    width:
                        cfg.progressBarWidth *
                        (1 / order.length) *
                        (active + 1),
                });

                rest.forEach((i, index) => {
                    set(sel(getCard(i)), {
                        x:
                            cfg.offsetLeft +
                            400 +
                            index * (cfg.cardWidth + cfg.gap),
                        y: cfg.offsetTop,
                        width: cfg.cardWidth,
                        height: cfg.cardHeight,
                        zIndex: 30,
                        borderRadius: 10,
                    });
                    set(sel(getCardContent(i)), {
                        x:
                            cfg.offsetLeft +
                            400 +
                            index * (cfg.cardWidth + cfg.gap),
                        zIndex: 40,
                        y: cfg.offsetTop + cfg.cardHeight - 100,
                    });
                    set(sel(getSliderItem(i)), {
                        x: (index + 1) * cfg.numberSize,
                    });
                });

                set(sel(".indicator"), { x: -window.innerWidth });

                const startDelay = 0.6;

                loopTimeoutId = setTimeout(() => {
                    if (!stopped) loop();
                }, 1000);
                rest.forEach((i, index) => {
                    gsap.to(sel(getCard(i)), {
                        x: cfg.offsetLeft + index * (cfg.cardWidth + cfg.gap),
                        zIndex: 30,
                        delay: startDelay,
                        ease,
                    });
                    gsap.to(sel(getCardContent(i)), {
                        x: cfg.offsetLeft + index * (cfg.cardWidth + cfg.gap),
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

                    // Push new content into the parity slot becoming active
                    // and reset its expanded state so each rotation starts collapsed.
                    if (detailsEven) {
                        setContentEven(data[head]);
                        setExpandedEven(false);
                    } else {
                        setContentOdd(data[head]);
                        setExpandedOdd(false);
                    }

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
                    gsap.to(sel(`${detailsActive} .desc-wrapper`), {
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
                        y: cfg.offsetTop + cfg.cardHeight - 10,
                        opacity: 0,
                        duration: 0.3,
                        ease,
                    });
                    gsap.to(sel(getSliderItem(active)), { x: 0, ease });
                    gsap.to(sel(getSliderItem(prv)), {
                        x: -cfg.numberSize,
                        ease,
                    });
                    gsap.to(sel(".progress-sub-foreground"), {
                        width:
                            cfg.progressBarWidth *
                            (1 / order.length) *
                            (active + 1),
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
                                cfg.offsetLeft +
                                (rest.length - 1) * (cfg.cardWidth + cfg.gap);
                            set(sel(getCard(prv)), {
                                x: xNew,
                                y: cfg.offsetTop,
                                width: cfg.cardWidth,
                                height: cfg.cardHeight,
                                zIndex: 30,
                                borderRadius: 10,
                                scale: 1,
                            });

                            set(sel(getCardContent(prv)), {
                                x: xNew,
                                y: cfg.offsetTop + cfg.cardHeight - 100,
                                opacity: 1,
                                zIndex: 40,
                            });
                            set(sel(getSliderItem(prv)), {
                                x: rest.length * cfg.numberSize,
                            });

                            set(sel(detailsInactive), { opacity: 0 });
                            set(sel(`${detailsInactive} .text`), { y: 100 });
                            set(sel(`${detailsInactive} .title-1`), { y: 100 });
                            set(sel(`${detailsInactive} .title-2`), { y: 100 });
                            set(sel(`${detailsInactive} .desc-wrapper`), {
                                y: 50,
                            });
                            clicks -= 1;
                            if (clicks > 0) {
                                step();
                            }
                        },
                    });

                    rest.forEach((i, index) => {
                        if (i !== prv) {
                            const xNew =
                                cfg.offsetLeft +
                                index * (cfg.cardWidth + cfg.gap);
                            set(sel(getCard(i)), { zIndex: 30 });
                            gsap.to(sel(getCard(i)), {
                                x: xNew,
                                y: cfg.offsetTop,
                                width: cfg.cardWidth,
                                height: cfg.cardHeight,
                                ease,
                                delay: 0.1 * (index + 1),
                            });

                            gsap.to(sel(getCardContent(i)), {
                                x: xNew,
                                y: cfg.offsetTop + cfg.cardHeight - 100,
                                opacity: 1,
                                zIndex: 40,
                                ease,
                                delay: 0.1 * (index + 1),
                            });
                            gsap.to(sel(getSliderItem(i)), {
                                x: (index + 1) * cfg.numberSize,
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

            // Re-snap static layout to new viewport. We don't kill in-flight
            // tweens; we just re-set the resting positions so future steps
            // (and the active card's full-screen size) match the new viewport.
            const handleResize = () => {
                if (resizeTimer) clearTimeout(resizeTimer);
                resizeTimer = setTimeout(() => {
                    if (stopped) return;
                    cfg = getLayoutConfig(
                        window.innerWidth,
                        window.innerHeight,
                    );
                    const [active, ...rest] = order;
                    set(sel(getCard(active)), {
                        width: window.innerWidth,
                        height: window.innerHeight,
                    });
                    rest.forEach((i, index) => {
                        const xNew =
                            cfg.offsetLeft + index * (cfg.cardWidth + cfg.gap);
                        set(sel(getCard(i)), {
                            x: xNew,
                            y: cfg.offsetTop,
                            width: cfg.cardWidth,
                            height: cfg.cardHeight,
                        });
                        set(sel(getCardContent(i)), {
                            x: xNew,
                            y: cfg.offsetTop + cfg.cardHeight - 100,
                        });
                        set(sel(getSliderItem(i)), {
                            x: (index + 1) * cfg.numberSize,
                        });
                    });
                    set(sel("#pagination"), {
                        top: cfg.paginationTop,
                        left: cfg.paginationLeft,
                    });
                    set(sel(".progress-sub-background"), {
                        width: cfg.progressBarWidth,
                    });
                    set(sel(".progress-sub-foreground"), {
                        width:
                            cfg.progressBarWidth *
                            (1 / order.length) *
                            (active + 1),
                    });
                }, 200);
            };

            function loadImage(src: string) {
                return new Promise<HTMLImageElement>((resolve, reject) => {
                    const img = new Image();
                    img.onload = () => resolve(img);
                    img.onerror = reject;
                    img.src = src;
                });
            }

            try {
                await loadImage(data[0].imageUrl);
                if (cancelled) return;
                setCoverHidden(true);
                init();
                window.addEventListener("resize", handleResize);
                for (let i = 1; i < data.length; i++) {
                    loadImage(data[i].imageUrl).catch(() => {});
                }
            } catch (err) {
                console.error("Hero image failed to load", err);
                if (!cancelled) {
                    setCoverHidden(true);
                    init();
                    window.addEventListener("resize", handleResize);
                }
            }

            cleanup = () => {
                stopped = true;
                if (loopTimeoutId) clearTimeout(loopTimeoutId);
                if (resizeTimer) clearTimeout(resizeTimer);
                window.removeEventListener("resize", handleResize);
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

            <div className="details" id="details-even">
                <div className="place-box">
                    <div className="text">{contentEven.place}</div>
                </div>
                <div className="title-box-1">
                    <div className="title-1">{contentEven.title}</div>
                </div>
                <div className="title-box-2">
                    <div className="title-2">{contentEven.title2}</div>
                </div>
                <div className="desc-wrapper">
                    <div
                        ref={evenDescRef}
                        className={`desc ${expandedEven ? "is-expanded" : "is-collapsed"}`}
                    >
                        {contentEven.description}
                    </div>
                    {overflowEven && (
                        <button
                            type="button"
                            className="desc-toggle"
                            onClick={() => setExpandedEven((v) => !v)}
                        >
                            {expandedEven ? "收起 ▴" : "展开 ▾"}
                        </button>
                    )}
                </div>
            </div>

            <div className="details" id="details-odd">
                <div className="place-box">
                    <div className="text">{contentOdd.place}</div>
                </div>
                <div className="title-box-1">
                    <div className="title-1">{contentOdd.title}</div>
                </div>
                <div className="title-box-2">
                    <div className="title-2">{contentOdd.title2}</div>
                </div>
                <div className="desc-wrapper">
                    <div
                        ref={oddDescRef}
                        className={`desc ${expandedOdd ? "is-expanded" : "is-collapsed"}`}
                    >
                        {contentOdd.description}
                    </div>
                    {overflowOdd && (
                        <button
                            type="button"
                            className="desc-toggle"
                            onClick={() => setExpandedOdd((v) => !v)}
                        >
                            {expandedOdd ? "收起 ▴" : "展开 ▾"}
                        </button>
                    )}
                </div>
            </div>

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
