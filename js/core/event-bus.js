
/* =========================================================
   CIPHER OS — EVENT BUS
   File: js/core/event-bus.js

   Purpose:
   Provides a lightweight publish/subscribe mechanism
   for communication between desktop modules.
========================================================= */

(function (global) {
    "use strict";

    global.CipherOS = global.CipherOS || {};

    const listeners = new Map();

    const EventBus = {

        /**
         * Subscribe to an event.
         * Returns an unsubscribe function.
         */
        on(eventName, callback) {

            if (typeof callback !== "function") {
                throw new TypeError("Event callback must be a function.");
            }

            if (!listeners.has(eventName)) {
                listeners.set(eventName, new Set());
            }

            listeners.get(eventName).add(callback);

            return () => this.off(eventName, callback);
        },

        /**
         * Subscribe to an event only once.
         */
        once(eventName, callback) {

            const unsubscribe = this.on(eventName, (...args) => {
                unsubscribe();
                callback(...args);
            });

            return unsubscribe;
        },

        /**
         * Remove a listener.
         */
        off(eventName, callback) {

            const eventListeners = listeners.get(eventName);

            if (!eventListeners) return;

            eventListeners.delete(callback);

            if (eventListeners.size === 0) {
                listeners.delete(eventName);
            }
        },

        /**
         * Publish an event.
         */
        emit(eventName, detail = {}) {

            const eventListeners = listeners.get(eventName);

            if (!eventListeners) return;

            [...eventListeners].forEach(callback => {

                try {
                    callback(detail);
                } catch (error) {
                    console.error(
                        `[CIPHER OS] Event error: ${eventName}`,
                        error
                    );
                }

            });
        },

        /**
         * Remove all listeners.
         */
        clear(eventName) {

            if (eventName) {
                listeners.delete(eventName);
            } else {
                listeners.clear();
            }
        }

    };

    global.CipherOS.EventBus = EventBus;

})(window);
