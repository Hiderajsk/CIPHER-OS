
/* =========================================================
   CIPHER OS — NAVIGATION
   File: js/core/navigation.js

   Purpose:
   Controls launcher, start menu, desktop shortcuts,
   taskbar and application launching.
========================================================= */

(function (global) {
    "use strict";

    global.CipherOS = global.CipherOS || {};

    const Navigation = {

        initialized: false,

        applicationNames: {

            readme: "CIPHER OS README",
            steganography: "IMAGE STEGANOGRAPHY",
            enigma: "ENIGMA MACHINE",
            signature: "DIGITAL SIGNATURE",
            aes: "AES ENCRYPTION",
            qr: "QR CODE INSPECTOR",
            terminal: "TERMINAL",
            system: "SYSTEM INFORMATION",
            about: "ABOUT CIPHER OS",
            home: "CIPHER OS"

        },


        /**
         * Initialize all navigation controls.
         */
        init() {

            if (this.initialized) return;

            this.initialized = true;

            // Application launcher.
            document.querySelectorAll("[data-app]")
                .forEach(button => {

                    button.addEventListener("click", () => {

                        this.launch(button.dataset.app);

                    });

                });


            // Start menu.
            const startButton = document.getElementById("start-button");

            startButton?.addEventListener("click", () => {

                this.toggleStartMenu();

            });


            // Notification panel.
            document.getElementById("notification-button")
                ?.addEventListener("click", () => {

                    global.CipherOS.Notifications.togglePanel();

                });


            // Close menus when clicking outside.
            document.addEventListener("pointerdown", event => {

                const menu = document.getElementById("start-menu");

                if (
                    menu &&
                    !menu.hidden &&
                    !event.target.closest("#start-menu") &&
                    !event.target.closest("#start-button")
                ) {

                    menu.hidden = true;

                }

                const notificationPanel =
                    document.getElementById("notification-panel");

                if (
                    notificationPanel &&
                    !notificationPanel.hidden &&
                    !event.target.closest("#notification-panel") &&
                    !event.target.closest("#notification-button")
                ) {

                    notificationPanel.hidden = true;

                }

            });


            // Update taskbar whenever window state changes.
            const bus = global.CipherOS.EventBus;

            bus?.on("window:opened", () => this.updateTaskbar());
            bus?.on("window:closed", () => this.updateTaskbar());
            bus?.on("window:minimized", () => this.updateTaskbar());
            bus?.on("window:restored", () => this.updateTaskbar());
            bus?.on("window:focused", () => this.updateTaskbar());

            this.updateTaskbar();

        },


        /**
         * Launch an application.
         */
        launch(appId) {

            const knownApps = Object.prototype.hasOwnProperty.call(
                this.applicationNames,
                appId
            );

            if (!knownApps) {

                console.warn("Unknown application:", appId);
                return;

            }

            const startMenu = document.getElementById("start-menu");

            if (startMenu) {
                startMenu.hidden = true;
            }

            const notificationPanel =
                document.getElementById("notification-panel");

            if (notificationPanel) {
                notificationPanel.hidden = true;
            }

            // Navigate to the five major applications.
            if (
                ["steganography", "enigma", "signature", "aes", "qr", "home"]
                    .includes(appId)
            ) {

                global.CipherOS.Router.openApplication(appId);
                return;

            }

            // Open desktop tools.
            switch (appId) {

                case "terminal":
                    global.CipherOS.Terminal.open();
                    break;

                case "system":
                    this.openSystemInfo();
                    break;

                case "about":
                    this.openAbout();
                    break;

                case "readme":
                    this.openReadme();
                    break;

            }

        },


        /**
         * Toggle start menu.
         */
        toggleStartMenu() {

            const menu = document.getElementById("start-menu");

            if (!menu) return;

            menu.hidden = !menu.hidden;

        },


        /**
         * Create the README window.
         */
        openReadme() {

            const content = `

                <h2>CIPHER OS — README</h2>

                <p>
                    Interactive Cryptography and Cybersecurity
                    Simulation Environment.
                </p>

                <div class="window-section">

                    <h3>PROJECT OVERVIEW</h3>

                    <p>
                        CIPHER OS is a browser-based virtual cybersecurity
                        workstation for learning and experimenting with
                        cryptographic algorithms and security techniques.
                    </p>

                </div>

                <div class="window-section">

                    <h3>CORE APPLICATIONS</h3>

                    <p>01. Image Steganography</p>
                    <p>02. Enigma Machine</p>
                    <p>03. Digital Signature</p>
                    <p>04. AES Encryption</p>
                    <p>05. QR Code Inspector</p>

                </div>

                <div class="window-section">

                    <h3>TECHNOLOGY</h3>

                    <p>HTML5 / CSS3 / Vanilla JavaScript</p>
                    <p>C++ / WebAssembly</p>
                    <p>Web Crypto API / Canvas API</p>

                </div>
            `;

            return global.CipherOS.WindowManager.open({

                id: "readme-window",
                title: "CIPHER OS README",
                icon: "DOC",
                width: 570,
                height: 460,
                content

            });

        },


        /**
         * Create System Information window.
         *
         * Values here describe the browser environment,
         * not actual operating-system security telemetry.
         */
        openSystemInfo() {

            const content = `

                <h2>SYSTEM INFORMATION</h2>

                <div class="window-section">

                    <h3>VIRTUAL ENVIRONMENT</h3>

                    <p>System: CIPHER OS</p>
                    <p>Version: 1.0.0</p>
                    <p>Environment: Browser Simulation</p>
                    <p>Status: Operational</p>

                </div>

                <div class="window-section">

                    <h3>BROWSER INFORMATION</h3>

                    <p>Platform: ${this.escapeHTML(navigator.platform || "Unknown")}</p>

                    <p>
                        Browser:
                        ${this.escapeHTML(navigator.userAgent)}
                    </p>

                    <p>
                        Screen:
                        ${window.screen.width} × ${window.screen.height}
                    </p>

                    <p>
                        Language:
                        ${this.escapeHTML(navigator.language)}
                    </p>

                    <p>
                        Online:
                        ${navigator.onLine ? "YES" : "NO"}
                    </p>

                </div>

                <div class="window-section">

                    <h3>APPLICATION MODULES</h3>

                    <p>Desktop: ACTIVE</p>
                    <p>Window Manager: ACTIVE</p>
                    <p>Terminal: ACTIVE</p>
                    <p>Navigation: ACTIVE</p>

                </div>
            `;

            return global.CipherOS.WindowManager.open({

                id: "system-info-window",
                title: "SYSTEM INFORMATION",
                icon: "SYS",
                width: 560,
                height: 460,
                content

            });

        },


        /**
         * Create About window.
         */
        openAbout() {

            const content = `

                <h2>ABOUT CIPHER OS</h2>

                <p>
                    Interactive Cryptography and Cybersecurity
                    Simulation Environment.
                </p>

                <div class="window-section">

                    <h3>DEVELOPMENT TEAM</h3>

                    <p>
                        <strong>Saksham Kumar</strong><br>
                        Project Leader — Architecture, desktop environment,
                        AES, integration and deployment.
                    </p>

                    <br>

                    <p>
                        <strong>Vishnu Priya</strong><br>
                        Image Steganography, Digital Signature and
                        algorithm implementation.
                    </p>

                    <br>

                    <p>
                        <strong>Raj Verma</strong><br>
                        Enigma Machine, QR Inspector and
                        algorithm implementation.
                    </p>

                </div>

                <div class="window-section">

                    <h3>PROJECT DOMAIN</h3>

                    <p>Cybersecurity and Ethical Hacking</p>
                    <p>Academic Major Project</p>

                </div>

            `;

            return global.CipherOS.WindowManager.open({

                id: "about-window",
                title: "ABOUT CIPHER OS",
                icon: "INFO",
                width: 550,
                height: 440,
                content

            });

        },


        /**
         * Rebuild the taskbar using active windows.
         */
        updateTaskbar() {

            const container = document.getElementById("taskbar-apps");

            if (!container) return;

            container.replaceChildren();

            const manager = global.CipherOS.WindowManager;

            if (!manager) return;

            const records = manager.getAll();

            records.forEach(record => {

                const button = document.createElement("button");

                button.className = "taskbar-app";

                if (
                    record.state !== "minimized" &&
                    record.element.classList.contains("focused")
                ) {
                    button.classList.add("active");
                }

                button.textContent = record.title;
                button.title = record.title;

                button.addEventListener("click", () => {

                    if (record.state === "minimized") {

                        manager.restore(record.id);

                    } else if (
                        record.element.classList.contains("focused")
                    ) {

                        manager.minimize(record.id);

                    } else {

                        manager.focus(record.id);

                    }

                });

                container.appendChild(button);

            });

        },


        /**
         * Escape text before placing it in HTML templates.
         */
        escapeHTML(value) {

            return String(value).replace(/[&<>"']/g, character => {

                return {
                    "&": "&amp;",
                    "<": "&lt;",
                    ">": "&gt;",
                    '"': "&quot;",
                    "'": "&#039;"
                }[character];

            });

        }

    };


    global.CipherOS.Navigation = Navigation;

})(window);
