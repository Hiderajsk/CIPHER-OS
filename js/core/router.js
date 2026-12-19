
/* =========================================================
   CIPHER OS — ROUTER
   GitHub Pages + Local Development Compatible
========================================================= */

(function (global) {
    "use strict";

    global.CipherOS = global.CipherOS || {};

    const pathname = window.location.pathname;

    // Detect the project root automatically.
    const pagesIndex = pathname.indexOf("/pages/");

    let basePath;

    if (pagesIndex !== -1) {

        // Currently inside a module page.
        basePath = pathname.slice(0, pagesIndex + 1);

    } else {

        // Homepage or root-level file.
        basePath = pathname.endsWith("/")
            ? pathname
            : pathname.slice(0, pathname.lastIndexOf("/") + 1);

    }

    // Application routes.
    const applicationRoutes = {

        readme: null,

        steganography:
            basePath + "pages/steganography/index.html",

        enigma:
            basePath + "pages/enigma/index.html",

        signature:
            basePath + "pages/digital-signature/index.html",

        aes:
            basePath + "pages/aes/index.html",

        qr:
            basePath + "pages/qr-inspector/index.html",

        home: basePath

    };

    const Router = {

        routes: applicationRoutes,

        navigate(destination) {

            const path = this.routes[destination] || destination;

            if (!path) {
                console.warn(
                    "[CIPHER OS] Invalid destination:",
                    destination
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

        openApplication(appId) {

            if (!Object.prototype.hasOwnProperty.call(
                this.routes,
                appId
            )) {
                console.warn(
                    "[CIPHER OS] Unknown application:",
                    appId
                );
                return false;
            }

            if (appId === "readme") {
                return false;
            }

            return this.navigate(appId);
        },

        openDocumentation(file = "README.md") {

            window.location.assign(basePath + file);

        },

        currentPage() {

            return window.location.pathname;

        }

    };

    global.CipherOS.Router = Router;

})(window);
