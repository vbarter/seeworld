"use client";

import { useEffect } from "react";

const AUDIO_SRC = "/workspace-noise.mp3";

export function BackgroundMusic() {
    useEffect(() => {
        const audio = new Audio(AUDIO_SRC);
        audio.loop = true;
        audio.volume = 0.4;
        audio.preload = "auto";

        const events: (keyof DocumentEventMap)[] = [
            "pointerdown",
            "keydown",
            "touchstart",
            "scroll",
        ];

        const cleanup = () => {
            for (const ev of events) {
                document.removeEventListener(ev, startOnInteraction);
            }
        };

        const startOnInteraction = () => {
            audio.play().then(cleanup).catch(() => {
                // still blocked, keep listeners for next try
            });
        };

        audio.play().then(cleanup).catch(() => {
            for (const ev of events) {
                document.addEventListener(ev, startOnInteraction, {
                    once: false,
                    passive: true,
                });
            }
        });

        return () => {
            cleanup();
            audio.pause();
        };
    }, []);

    return null;
}
