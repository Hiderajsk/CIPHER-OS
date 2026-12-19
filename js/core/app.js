
/* =========================================================
   CIPHER OS — APPLICATION ENTRY POINT
   File: js/core/app.js

   Purpose:
   Initializes the complete Page 1 desktop environment.

   Responsibilities:
   - Boot loader
   - Desktop initialization
   - Clock and date
   - Module initialization
   - Global event handling
   - Initial system notification
========================================================= */

(function (global) {
    "use strict";

    global.CipherOS = global.CipherOS || {};

    const App = {

        initialized: false,

        bootMessages: [

            "[000ms] loading cipher environment ........ OK",

            "[120ms] initializing interface ............ OK",

            "[240ms] mounting virtual workspace ........ OK",

            "[360ms] loading security modules .......... OK",

            "[480ms] initializing window manager ...... OK",

            "[600ms] establishing desktop session ...... OK",

            "[720ms] launching cipher desktop .......... OK"

        ],


        /**
         * Start the application.
         */
        async init() {

            if (this.initialized) return;

            this.initialized = true;

            console.log(
                "%c CIPHER OS ",
                "background:#05080e;color:#00d9ff;font-weight:bold;padding:8px;"
            );

            console.log(
                "Interactive Cryptography and Cybersecurity Simulation Environment"
            );

            this.updateClock();

            // Start clock.
            this.clockInterval = window.setInterval(() => {
                this.updateClock();
            }, 1000);

            // Initialize notifications.
            global.CipherOS.Notifications.init();

            // Initialize desktop navigation.
            global.CipherOS.Navigation.init();

            // Initialize visual effects.
            global.CipherOS.VisualEffects.init();

            // Listen for browser online/offline events.
            this.attachSystemEvents();

            // Display boot sequence.
            await this.runBootSequence();

            global.CipherOS.EventBus.emit("app:ready", {
                version: "1.0.0"
            });

            // Welcome notification.
            global.CipherOS.Notifications.notify(
                "SYSTEM INITIALIZED",
                "CIPHER OS desktop is ready.",
                "success"
            );

        },


        /**
         * Execute the decorative boot sequence.
         */
        async runBootSequence() {

            const bootScreen = document.getElementById("boot-screen");

            const desktop = document.getElementById("cipher-desktop");

            const log = document.getElementById("boot-log");

            const progress = document.getElementById(
                "boot-progress-fill"
            );

            const percentage = document.getElementById(
                "boot-percentage"
            );

            if (!bootScreen || !desktop) return;

            const reducedMotion = window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches;

            desktop.classList.add("desktop-initializing");

            const delay = milliseconds => new Promise(resolve => {
                window.setTimeout(resolve, milliseconds);
            });

            const totalSteps = this.bootMessages.length;

            if (log) {
                log.replaceChildren();
            }

            for (let index = 0; index < totalSteps; index++) {

                const message = this.bootMessages[index];

                if (log) {

                    const line = document.createElement("p");

                    line.textContent = message;

                    log.appendChild(line);

                }

                const progressValue = Math.round(
                    ((index + 1) / totalSteps) * 100
                );

                if (progress) {
                    progress.style.width = `${progressValue}%`;
                }

                if (percentage) {
                    percentage.textContent = `${String(
                        progressValue
                    ).padStart(2, "0")}%`;
                }

                await delay(reducedMotion ? 20 : 220);

            }

            await delay(reducedMotion ? 20 : 450);

            bootScreen.classList.add("boot-complete");

            desktop.classList.remove("desktop-initializing");

            await delay(reducedMotion ? 20 : 750);

            bootScreen.remove();

        },


        /**
         * Update header and taskbar clocks.
         */
        updateClock() {

            const now = new Date();

            const time = now.toLocaleTimeString(
                undefined,
                {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: false
                }
            );

            const shortTime = now.toLocaleTimeString(
                undefined,
                {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false
                }
            );

            const date = now.toLocaleDateString(
                undefined,
                {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric"
                }
            );

            const headerClock = document.getElementById("header-clock");

            const taskbarTime = document.getElementById("taskbar-time");

            const taskbarDate = document.getElementById("taskbar-date");

            if (headerClock) {
                headerClock.textContent = time;
            }

            if (taskbarTime) {
                taskbarTime.textContent = shortTime;
            }

            if (taskbarDate) {
                taskbarDate.textContent = date;
            }

        },


        /**
         * Listen to browser-level system events.
         */
        attachSystemEvents() {

            window.addEventListener("online", () => {

                global.CipherOS.Notifications.notify(
                    "NETWORK STATUS",
                    "Browser network connection restored.",
                    "success"
                );

            });


            window.addEventListener("offline", () => {

                global.CipherOS.Notifications.notify(
                    "NETWORK STATUS",
                    "Browser is currently offline.",
                    "warning"
                );

            });


            window.addEventListener("error", event => {

                console.error(
                    "[CIPHER OS] Application error:",
                    event.error || event.message
                );

                global.CipherOS.EventBus.emit("app:error", {
                    message: event.message
                });

            });


            window.addEventListener("unhandledrejection", event => {

                console.error(
                    "[CIPHER OS] Unhandled promise rejection:",
                    event.reason
                );

            });

        },


        /**
         * Application version.
         */
        getVersion() {
            return "1.0.0";
        }

    };


    global.CipherOS.App = App;


    /* =====================================================
       START APPLICATION AFTER DOM CONTENT IS AVAILABLE
    ====================================================== */

    if (document.readyState === "loading") {

        document.addEventListener("DOMContentLoaded", () => {
            App.init();
        }, { once: true });

    } else {

        App.init();

    }

})(window);
