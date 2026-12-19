
// =========================================================
// CIPHER OS — QR DECODER
// Uses jsQR for cross-browser image decoding.
// =========================================================

(function (global) {
    "use strict";

    global.CipherOS = global.CipherOS || {};
    global.CipherOS.QRInspector =
        global.CipherOS.QRInspector || {};

    const QRDecoder = {

        isSupported() {
            return typeof global.jsQR === "function";
        },

        async decodeImage(file) {

            if (!file || !file.type.startsWith("image/")) {
                throw new Error("Please select a valid image file.");
            }

            if (!this.isSupported()) {
                throw new Error(
                    "QR decoder library is not loaded. Check your jsQR script import."
                );
            }

            let imageURL = null;

            try {
                imageURL = URL.createObjectURL(file);

                const image = new Image();

                image.src = imageURL;

                await new Promise((resolve, reject) => {
                    image.onload = resolve;
                    image.onerror = () =>
                        reject(new Error("Unable to load the selected image."));
                });

                const canvas = document.createElement("canvas");
                const context = canvas.getContext("2d", {
                    willReadFrequently: true
                });

                canvas.width = image.naturalWidth;
                canvas.height = image.naturalHeight;

                context.drawImage(image, 0, 0);

                const imageData = context.getImageData(
                    0,
                    0,
                    canvas.width,
                    canvas.height
                );

                const result = global.jsQR(
                    imageData.data,
                    imageData.width,
                    imageData.height,
                    {
                        inversionAttempts: "attemptBoth"
                    }
                );

                if (!result || !result.data) {
                    throw new Error(
                        "No QR code detected. Try a clearer image with the complete QR code visible."
                    );
                }

                return {
                    success: true,
                    payload: result.data,
                    format: "qr_code",
                    source: "image",
                    bounds: result.location || null
                };

            } finally {

                if (imageURL) {
                    URL.revokeObjectURL(imageURL);
                }

            }
        },

        // Used only for built-in educational scenarios.
        decodeDemo(payload) {

            if (typeof payload !== "string" || !payload.trim()) {
                throw new Error("The demonstration payload is empty.");
            }

            return {
                success: true,
                payload: payload.trim(),
                format: "qr_code",
                source: "simulation"
            };
        }

    };

    global.CipherOS.QRInspector.QRDecoder = QRDecoder;

})(window);
