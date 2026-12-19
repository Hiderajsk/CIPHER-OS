
/* =========================================================
   CIPHER OS — NOTIFICATION MANAGER
   File: js/core/notifications.js

   Purpose:
   Manages desktop notifications, notification history,
   notification panel and temporary toast messages.
========================================================= */

(function (global) {
    "use strict";

    global.CipherOS = global.CipherOS || {};

    const history = [];
    const MAX_HISTORY = 30;

    const elements = {

        panel: () => document.getElementById("notification-panel"),

        list: () => document.getElementById("notification-list"),

        count: () => document.getElementById("notification-count"),

        toastContainer: () => document.getElementById("toast-container")

    };


    const Notifications = {

        history,

        /**
         * Create a notification and save it to history.
         */
        notify(title, message, type = "info") {

            const notification = {

                id: Date.now() + Math.random(),
                title: String(title),
                message: String(message),
                type,
                timestamp: new Date()

            };

            history.unshift(notification);

            if (history.length > MAX_HISTORY) {
                history.pop();
            }

            this.updatePanel();
            this.updateCount();

            global.CipherOS.EventBus?.emit("notification:new", {
                notification
            });

            this.toast(title, message, type);

            return notification;

        },


        /**
         * Display a temporary toast.
         */
        toast(title, message, type = "info") {

            const container = elements.toastContainer();

            if (!container) return;

            const toast = document.createElement("div");

            toast.className = `toast ${type}`;

            const heading = document.createElement("strong");
            heading.textContent = title;

            const description = document.createElement("p");
            description.textContent = message;

            toast.append(heading, description);

            container.appendChild(toast);

            window.setTimeout(() => {

                toast.style.opacity = "0";
                toast.style.transform = "translateX(15px)";

                window.setTimeout(() => toast.remove(), 250);

            }, 4000);

        },


        /**
         * Rebuild the notification panel safely.
         */
        updatePanel() {

            const list = elements.list();

            if (!list) return;

            list.replaceChildren();

            if (history.length === 0) {

                const empty = document.createElement("div");
                empty.className = "notification-entry";

                const text = document.createElement("p");
                text.textContent = "No notifications available.";

                empty.appendChild(text);
                list.appendChild(empty);

                return;

            }

            history.forEach(notification => {

                const entry = document.createElement("article");
                entry.className = "notification-entry";

                const heading = document.createElement("strong");
                heading.textContent = notification.title;

                const message = document.createElement("p");
                message.textContent = notification.message;

                const time = document.createElement("small");
                time.textContent = notification.timestamp.toLocaleTimeString();

                entry.append(heading, message, time);

                list.appendChild(entry);

            });

        },


        /**
         * Update taskbar notification count.
         */
        updateCount() {

            const count = elements.count();

            if (!count) return;

            count.textContent = String(history.length);

        },


        /**
         * Toggle the notification panel.
         */
        togglePanel() {

            const panel = elements.panel();

            if (!panel) return;

            panel.hidden = !panel.hidden;

            if (!panel.hidden) {
                this.updatePanel();
            }

        },


        /**
         * Remove all notifications.
         */
        clear() {

            history.length = 0;

            this.updatePanel();
            this.updateCount();

        },


        /**
         * Initialize notification controls.
         */
        init() {

            const clearButton = document.getElementById(
                "clear-notifications"
            );

            clearButton?.addEventListener("click", () => {
                this.clear();
            });

            this.updatePanel();
            this.updateCount();

        }

    };


    global.CipherOS.Notifications = Notifications;

})(window);
