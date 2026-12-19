
/* =========================================================
   CIPHER OS — VISUAL EFFECTS
   File: js/core/visual-effects.js

   Purpose:
   Provides desktop visual effects.

   Features:
   - Digital rain animation
   - Cursor-responsive background glow
   - Developer panel 3D tilt
   - Reduced-motion support

   Performance:
   Canvas animation is paused when the page is hidden.
========================================================= */

(function (global) {
    "use strict";

    global.CipherOS = global.CipherOS || {};

    const VisualEffects = {

        canvas: null,
        context: null,

        animationFrame: null,

        columns: [],
        fontSize: 15,

        width: 0,
        height: 0,

        mouseX: 0,
        mouseY: 0,

        running: false,

        reducedMotion: window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches,


        /**
         * Initialize visual effects.
         */
        init() {

            this.canvas = document.getElementById("digital-rain");

            if (!this.canvas) return;

            this.context = this.canvas.getContext("2d");

            if (!this.context) return;

            this.resize();

            if (!this.reducedMotion) {
                this.startRain();
            } else {
                this.drawStaticBackground();
            }

            this.attachMouseEffects();
            this.attachDeveloperTilt();

            window.addEventListener("resize", () => {
                this.resize();
            });

            document.addEventListener("visibilitychange", () => {

                if (document.hidden) {
                    this.stopRain();
                } else if (!this.reducedMotion) {
                    this.startRain();
                }

            });

        },


        /**
         * Set canvas dimensions.
         */
        resize() {

            if (!this.canvas || !this.context) return;

            const rect = this.canvas.getBoundingClientRect();

            const dpr = Math.min(window.devicePixelRatio || 1, 2);

            this.width = rect.width;
            this.height = rect.height;

            this.canvas.width = Math.floor(this.width * dpr);
            this.canvas.height = Math.floor(this.height * dpr);

            this.context.setTransform(dpr, 0, 0, dpr, 0, 0);

            const columnCount = Math.ceil(
                this.width / this.fontSize
            );

            this.columns = Array.from(
                { length: columnCount },
                () => Math.random() * (this.height / this.fontSize)
            );

            if (this.reducedMotion) {
                this.drawStaticBackground();
            }

        },


        /**
         * Start digital rain.
         */
        startRain() {

            if (this.running || !this.context) return;

            this.running = true;

            const draw = () => {

                if (!this.running) return;

                this.drawRainFrame();

                this.animationFrame = requestAnimationFrame(draw);

            };

            draw();

        },


        /**
         * Stop digital rain.
         */
        stopRain() {

            this.running = false;

            if (this.animationFrame !== null) {

                cancelAnimationFrame(this.animationFrame);

                this.animationFrame = null;

            }

        },


        /**
         * Render a rain frame.
         */
        drawRainFrame() {

            const ctx = this.context;

            if (!ctx) return;

            ctx.fillStyle = "rgba(3, 8, 15, 0.12)";

            ctx.fillRect(0, 0, this.width, this.height);

            const characters = "01π9エॐ<>[]#{}$";

            ctx.font = `${this.fontSize}px monospace`;

            this.columns.forEach((position, index) => {

                const character = characters[
                    Math.floor(Math.random() * characters.length)
                ];

                const x = index * this.fontSize;
                const y = position * this.fontSize;

                ctx.fillStyle = Math.random() > 0.96
                    ? "rgba(237, 75, 186, 0.8)"
                    : "rgba(0, 217, 255, 0.55)";

                ctx.fillText(character, x, y);

                if (
                    y > this.height &&
                    Math.random() > 0.975
                ) {

                    this.columns[index] = 0;

                } else {

                    this.columns[index] += 0.35;

                }

            });

        },


        /**
         * Draw a static background when motion is disabled.
         */
        drawStaticBackground() {

            const ctx = this.context;

            if (!ctx) return;

            ctx.clearRect(0, 0, this.width, this.height);

            ctx.fillStyle = "rgba(0, 217, 255, 0.08)";

            this.columns.forEach((position, index) => {

                const x = index * this.fontSize;
                const y = (position % 30) * this.fontSize;

                ctx.fillText("0", x, y);

            });

        },


        /**
         * Add subtle cursor-responsive glow.
         */
        attachMouseEffects() {

            const desktop = document.getElementById("cipher-desktop");

            if (!desktop || this.reducedMotion) return;

            desktop.addEventListener("pointermove", event => {

                if (event.pointerType !== "mouse") return;

                const rect = desktop.getBoundingClientRect();

                this.mouseX = event.clientX - rect.left;
                this.mouseY = event.clientY - rect.top;

                desktop.style.setProperty(
                    "--cursor-x",
                    `${this.mouseX}px`
                );

                desktop.style.setProperty(
                    "--cursor-y",
                    `${this.mouseY}px`
                );

            });

        },


        /**
         * Add 3D tilt to developer panels.
         */
        attachDeveloperTilt() {

            if (this.reducedMotion) return;

            const panels = document.querySelectorAll("[data-tilt]");

            panels.forEach(panel => {

                panel.addEventListener("pointermove", event => {

                    if (event.pointerType !== "mouse") return;

                    const rect = panel.getBoundingClientRect();

                    const x = event.clientX - rect.left;
                    const y = event.clientY - rect.top;

                    const centerX = rect.width / 2;
                    const centerY = rect.height / 2;

                    const rotateY = ((x - centerX) / centerX) * 5;
                    const rotateX = ((centerY - y) / centerY) * 5;

                    panel.style.transform = `
                        perspective(900px)
                        rotateX(${rotateX}deg)
                        rotateY(${rotateY}deg)
                        translateZ(5px)
                    `;

                });

                panel.addEventListener("pointerleave", () => {

                    panel.style.transform = "";

                });

            });

        }

    };


    global.CipherOS.VisualEffects = VisualEffects;

})(window);
