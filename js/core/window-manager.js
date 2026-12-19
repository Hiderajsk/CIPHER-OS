
/* =========================================================
   CIPHER OS — WINDOW MANAGER
   File: js/core/window-manager.js

   Purpose:
   Provides a shared desktop window-management system.

   Features:
   - Draggable windows
   - Minimize / maximize / restore / close
   - Z-index management
   - Centered initial placement
   - Multiple overlapping windows
   - Pointer Events support
========================================================= */

(function (global) {
    "use strict";

    global.CipherOS = global.CipherOS || {};

    const windows = new Map();

    let nextWindowId = 1;
    let highestZIndex = 100;

    const workspace = () =>
        document.getElementById("desktop-workspace");

    const windowLayer = () =>
        document.getElementById("window-layer");


    /* =====================================================
       WINDOW MANAGER
    ====================================================== */

    const WindowManager = {

        windows,

        /**
         * Create a new desktop window.
         */
        open(options = {}) {

            const {
                id = `window-${nextWindowId++}`,
                title = "SYSTEM WINDOW",
                icon = "◈",
                width = 520,
                height = 360,
                content = "",
                className = "",
                onClose = null
            } = options;

            const existing = windows.get(id);

            // Restore an existing window instead of duplicating it.
            if (existing) {

                if (existing.state === "minimized") {
                    this.restore(id);
                }

                this.focus(id);
                return existing.element;
            }

            const parent = workspace();
            const layer = windowLayer();

            if (!parent || !layer) {
                console.error("Desktop workspace is unavailable.");
                return null;
            }

            const rect = parent.getBoundingClientRect();

            // Responsive window dimensions.
            const isMobile = window.innerWidth <= 600;

            const actualWidth = Math.min(
                width,
                Math.max(260, rect.width - 24)
            );

            const actualHeight = Math.min(
                height,
                Math.max(200, rect.height - 24)
            );

            // Center the first window, offset subsequent windows.
            const openedCount = windows.size;

            let left = (rect.width - actualWidth) / 2;
            let top = (rect.height - actualHeight) / 2;

            if (!isMobile && openedCount > 0) {

                const offset = (openedCount % 6) * 24;

                left = Math.min(
                    left + offset,
                    rect.width - actualWidth - 8
                );

                top = Math.min(
                    top + offset,
                    rect.height - actualHeight - 8
                );

            }

            const element = document.createElement("section");

            element.className = `os-window ${className}`.trim();
            element.dataset.windowId = id;

            element.style.width = `${actualWidth}px`;
            element.style.height = `${actualHeight}px`;
            element.style.left = `${Math.max(0, left)}px`;
            element.style.top = `${Math.max(0, top)}px`;

            element.innerHTML = `

                <header class="window-titlebar">

                    <div class="window-title">
                        <span class="window-title-icon">
                            ${this.escapeHTML(icon)}
                        </span>

                        <span class="window-title-text">
                            ${this.escapeHTML(title)}
                        </span>
                    </div>

                    <div class="window-controls">

                        <button class="window-control minimize"
                                data-action="minimize"
                                aria-label="Minimize window">
                        </button>

                        <button class="window-control maximize"
                                data-action="maximize"
                                aria-label="Maximize or restore window">
                        </button>

                        <button class="window-control close"
                                data-action="close"
                                aria-label="Close window">
                        </button>

                    </div>

                </header>

                <div class="window-body">
                    ${content}
                </div>
            `;

            layer.appendChild(element);

            const record = {

                id,
                title,
                element,
                state: "normal",
                previousGeometry: null,
                onClose,
                zIndex: 0

            };

            windows.set(id, record);

            this.attachControls(record);
            this.attachDragging(record);
            this.focus(id);

            global.CipherOS.EventBus?.emit("window:opened", {
                id,
                title
            });

            return element;
        },


        /* =================================================
           WINDOW CONTROLS
        ================================================== */

        attachControls(record) {

            const { element, id } = record;

            element.querySelectorAll("[data-action]")
                .forEach(button => {

                    button.addEventListener("click", event => {

                        event.stopPropagation();

                        const action = button.dataset.action;

                        if (action === "close") {
                            this.close(id);
                        }

                        if (action === "minimize") {
                            this.minimize(id);
                        }

                        if (action === "maximize") {
                            this.toggleMaximize(id);
                        }

                    });

                });

            element.addEventListener("pointerdown", () => {
                this.focus(id);
            });

        },


        /* =================================================
           DRAGGING
        ================================================== */

        attachDragging(record) {

            const { element } = record;

            const titlebar = element.querySelector(
                ".window-titlebar"
            );

            let activePointer = null;
            let startX = 0;
            let startY = 0;
            let initialLeft = 0;
            let initialTop = 0;

            titlebar.addEventListener("pointerdown", event => {

                // Only the primary pointer/button can start dragging.
                if (event.button !== 0) return;

                // Do not drag when clicking window controls.
                if (event.target.closest(".window-controls")) return;

                if (record.state === "maximized") return;

                activePointer = event.pointerId;

                const windowRect = element.getBoundingClientRect();
                const parentRect = workspace().getBoundingClientRect();

                startX = event.clientX;
                startY = event.clientY;

                initialLeft = windowRect.left - parentRect.left;
                initialTop = windowRect.top - parentRect.top;

                titlebar.setPointerCapture(event.pointerId);

                element.classList.add("dragging");

                event.preventDefault();

            });

            titlebar.addEventListener("pointermove", event => {

                if (activePointer !== event.pointerId) return;

                const parentRect = workspace().getBoundingClientRect();

                const deltaX = event.clientX - startX;
                const deltaY = event.clientY - startY;

                const maxLeft = Math.max(
                    0,
                    parentRect.width - element.offsetWidth
                );

                const maxTop = Math.max(
                    0,
                    parentRect.height - element.offsetHeight
                );

                const nextLeft = Math.min(
                    maxLeft,
                    Math.max(0, initialLeft + deltaX)
                );

                const nextTop = Math.min(
                    maxTop,
                    Math.max(0, initialTop + deltaY)
                );

                element.style.left = `${nextLeft}px`;
                element.style.top = `${nextTop}px`;

            });

            const stopDragging = event => {

                if (activePointer !== event.pointerId) return;

                activePointer = null;

                element.classList.remove("dragging");

            };

            titlebar.addEventListener("pointerup", stopDragging);
            titlebar.addEventListener("pointercancel", stopDragging);

        },


        /* =================================================
           FOCUS AND Z-INDEX
        ================================================== */

        focus(id) {

            const record = windows.get(id);

            if (!record) return;

            if (record.state === "minimized") return;

            windows.forEach(item => {
                item.element.classList.remove("focused");
            });

            record.zIndex = ++highestZIndex;

            record.element.style.zIndex = record.zIndex;
            record.element.classList.add("focused");

            global.CipherOS.EventBus?.emit("window:focused", {
                id,
                title: record.title
            });

        },


        /* =================================================
           MINIMIZE
        ================================================== */

        minimize(id) {

            const record = windows.get(id);

            if (!record || record.state === "minimized") return;

            record.state = "minimized";

            record.element.classList.remove("focused");
            record.element.classList.add("minimized");

            global.CipherOS.EventBus?.emit("window:minimized", {
                id,
                title: record.title
            });

        },


        /* =================================================
           RESTORE
        ================================================== */

        restore(id) {

            const record = windows.get(id);

            if (!record) return;

            record.element.classList.remove("minimized");

            if (record.state === "minimized") {
                record.state = "normal";
            }

            if (record.state !== "maximized") {
                record.state = "normal";
            }

            this.focus(id);

            global.CipherOS.EventBus?.emit("window:restored", {
                id,
                title: record.title
            });

        },


        /* =================================================
           MAXIMIZE / RESTORE
        ================================================== */

        toggleMaximize(id) {

            const record = windows.get(id);

            if (!record) return;

            const element = record.element;
            const parent = workspace();

            if (record.state !== "maximized") {

                record.previousGeometry = {

                    left: element.style.left,
                    top: element.style.top,
                    width: element.style.width,
                    height: element.style.height

                };

                element.style.left = "0";
                element.style.top = "0";
                element.style.width = "100%";
                element.style.height = "100%";

                element.classList.add("maximized");

                record.state = "maximized";

            } else {

                const previous = record.previousGeometry;

                if (previous) {

                    element.style.left = previous.left;
                    element.style.top = previous.top;
                    element.style.width = previous.width;
                    element.style.height = previous.height;

                }

                element.classList.remove("maximized");

                record.state = "normal";

            }

            this.focus(id);

            global.CipherOS.EventBus?.emit("window:statechange", {
                id,
                state: record.state
            });

        },


        /* =================================================
           CLOSE
        ================================================== */

        close(id) {

            const record = windows.get(id);

            if (!record) return;

            if (typeof record.onClose === "function") {
                record.onClose();
            }

            record.element.remove();

            windows.delete(id);

            global.CipherOS.EventBus?.emit("window:closed", {
                id,
                title: record.title
            });

        },


        /* =================================================
           WINDOW LOOKUP
        ================================================== */

        get(id) {
            return windows.get(id) || null;
        },


        getAll() {
            return [...windows.values()];
        },


        closeAll() {

            [...windows.keys()].forEach(id => {
                this.close(id);
            });

        },


        /* =================================================
           HTML ESCAPING
        ================================================== */

        escapeHTML(value) {

            return String(value).replace(/[&<>"']/g, character => {

                const entities = {

                    "&": "&amp;",
                    "<": "&lt;",
                    ">": "&gt;",
                    '"': "&quot;",
                    "'": "&#039;"

                };

                return entities[character];

            });

        }

    };


    /* =====================================================
       RESPONSIVE WINDOW ADJUSTMENT
    ====================================================== */

    window.addEventListener("resize", () => {

        const parent = workspace();

        if (!parent) return;

        const rect = parent.getBoundingClientRect();

        windows.forEach(record => {

            if (
                record.state === "maximized" ||
                record.state === "minimized"
            ) {
                return;
            }

            const element = record.element;

            const maxLeft = Math.max(
                0,
                rect.width - element.offsetWidth
            );

            const maxTop = Math.max(
                0,
                rect.height - element.offsetHeight
            );

            const left = Math.max(
                0,
                Math.min(parseFloat(element.style.left) || 0, maxLeft)
            );

            const top = Math.max(
                0,
                Math.min(parseFloat(element.style.top) || 0, maxTop)
            );

            element.style.left = `${left}px`;
            element.style.top = `${top}px`;

        });

    });


    global.CipherOS.WindowManager = WindowManager;

})(window);
