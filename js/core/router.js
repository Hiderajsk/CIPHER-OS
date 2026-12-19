
/* =========================================================
   CIPHER OS — ROUTER
   File: js/core/router.js

   Purpose:
   Handles navigation between all project pages.

   Supports:
   - Local development
   - GitHub Pages project repositories
   - Nested HTML pages
========================================================= */

(function (global) {
    "use strict";

    global.CipherOS = global.CipherOS || {};

    // Detect the base directory of the project.
    const pathname = window.location.pathname;

    let basePath;

    // If currently inside a project module, find
    // the project root before /pages/.
    const pagesIndex = pathname.indexOf("/pages/");

    if (pagesIndex !== -1) {

        basePath = pathname.slice(0, pagesIndex + 1);

    } else {

        // Homepage or another root-level file.
        basePath = pathname.endsWith("/")
            ? pathname
            : pathname.slice(0, pathname.lastIndexOf("/") + 1);

    }

    // Register application routes relative to
    // the detected project root.
    const applicationRoutes = {

        readme: null,

        steganography:
            `${basePath}pages/steganography/index.html`,

        enigma:
            `${basePath}pages/enigma/index.html`,

        signature:
            `${basePath}pages/digital-signature/index.html`,

        aes:
            `${basePath}pages/aes/index.html`,

        qr:
            `${basePath}pages/qr-inspector/index.html`,

        home: basePath

    };

    const Router = {

        routes: applicationRoutes,

        /**
         * Navigate to a project page.
         */
        navigate(destination) {

            const path = this.routes[destination] || destination;

            if (!path) {

                console.warn(
                    `[CIPHER OS] No route registered for: ${destination}`
                );

                return false;

            }

            global.CipherOS.EventBus?.emit("router:navigate", {
                destination,
                path
            });

            window.location.assign(path);

            return true;

        },

        /**
         * Navigate to an application using its ID.
         */
        openApplication(appId) {

            if (!Object.prototype.hasOwnProperty.call(
                this.routes,
                appId
            )) {

                console.warn("Unknown application:", appId);

                return false;

            }

            if (appId === "readme") {
                return false;
            }

            return this.navigate(appId);

        },

        /**
         * Open project documentation.
         */
        openDocumentation(file = "README.md") {

            window.location.assign(`${basePath}${file}`);

        },

        /**
         * Return the current page URL.
         */
        currentPage() {

            return window.location.pathname;

        }

    };

    global.CipherOS.Router = Router;

})(window);
