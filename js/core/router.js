
/* =========================================================
   CIPHER OS — ROUTER
   File: js/core/router.js

   Purpose:
   Handles navigation between the 16 project pages.

   The router uses regular HTML page navigation.
   It does not introduce a single-page application framework.
========================================================= */

(function (global) {
    "use strict";

    global.CipherOS = global.CipherOS || {};

    var applicationRoutes;
    const pathname = window.location.pathname;

    if(pathname == "/"){

        applicationRoutes= {
    
            readme: null,
    
            steganography: "CIPHER-OS/pages/steganography/index.html",
    
            enigma: "CIPHER-OS/pages/enigma/index.html",
    
            signature: "CIPHER-OS/pages/digital-signature/index.html",
    
            aes: "CIPHER-OS/pages/aes/index.html",
    
            qr: "CIPHER-OS/pages/qr-inspector/index.html",

            home: "CIPHER-OS/"
    
        };
    }
    else{
        applicationRoutes= {
    
            readme: null,
    
            steganography: "../../CIPHER-OS/pages/steganography/index.html",
    
            enigma: "../../CIPHER-OS/pages/enigma/index.html",
    
            signature: "../../CIPHER-OS/pages/digital-signature/index.html",
    
            aes: "../../CIPHER-OS/pages/aes/index.html",
    
            qr: "../../CIPHER-OS/pages/qr-inspector/index.html",

            home: "../../CIPHER-OS/"
    
        };
    }
    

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
         * Open a project documentation file.
         */
        openDocumentation(file = "README.md") {

            window.location.assign(file);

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
