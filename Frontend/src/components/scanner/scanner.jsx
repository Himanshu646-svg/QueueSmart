
import { useEffect, useRef, useState } from "react";
import {
    Html5Qrcode,
    Html5QrcodeSupportedFormats
} from "html5-qrcode";

const cameraConfig = {
    fps: 10,
    qrbox: { width: 250, height: 150 },
    formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.UPC_A,
        Html5QrcodeSupportedFormats.UPC_E,
        Html5QrcodeSupportedFormats.CODE_128,
        Html5QrcodeSupportedFormats.CODE_39
    ]
};

function getErrorMessage(error) {
    return error instanceof Error ? error.message : String(error);
}

function releaseAttachedCameraTracks() {
    const reader = document.getElementById("reader");
    const videoElements = reader?.querySelectorAll("video") ?? [];

    videoElements.forEach((video) => {
        const stream = video.srcObject;

        if (stream && typeof stream.getTracks === "function") {
            stream.getTracks().forEach((track) => track.stop());
        }

        video.pause();
        video.srcObject = null;
    });
}

function Scanner({ onScanSuccess }) {
    const scannerRef = useRef(null);
    const mountedRef = useRef(false);
    const startPromiseRef = useRef(null);
    const stopPromiseRef = useRef(null);
    const scanHandledRef = useRef(false);
    const stopRequestedRef = useRef(false);

    const [isStarting, setIsStarting] = useState(false);
    const [isScanning, setIsScanning] = useState(false);
    const [isStopping, setIsStopping] = useState(false);
    const [isReadingFile, setIsReadingFile] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        mountedRef.current = true;

        const scanner = new Html5Qrcode("reader", {
            verbose: false
        });

        scannerRef.current = scanner;

        return () => {
            mountedRef.current = false;
            scannerRef.current = null;

            const releaseCamera = async () => {
                try {
                    if (startPromiseRef.current) {
                        try {
                            await startPromiseRef.current;
                        } catch {
                            // Start failure is handled by the start handler.
                        }
                    }

                    if (stopPromiseRef.current) {
                        await stopPromiseRef.current;
                    } else {
                        releaseAttachedCameraTracks();

                        if (scanner.isScanning) {
                            await scanner.stop();
                        } else {
                            scanner.clear();
                        }
                    }

                    scanner.clear();
                } catch (cleanupError) {
                    console.error(
                        "Unable to release the scanner camera.",
                        cleanupError
                    );
                }
            };

            void releaseCamera();
        };
    }, []);

    const stopScanning = async () => {
        const scanner = scannerRef.current;

        if (!scanner) return;

        if (startPromiseRef.current) {
            if (stopRequestedRef.current) return;

            stopRequestedRef.current = true;
            setIsStopping(true);
            setError("");

            try {
                await startPromiseRef.current;

                releaseAttachedCameraTracks();

                if (scanner.isScanning) {
                    await scanner.stop();
                } else {
                    scanner.clear();
                }

                if (mountedRef.current) {
                    setIsScanning(false);
                }
            } catch (stopError) {
                if (mountedRef.current) {
                    setError(getErrorMessage(stopError));
                }
            } finally {
                stopRequestedRef.current = false;

                if (mountedRef.current) {
                    setIsStopping(false);
                }
            }

            return;
        }

        if (!scanner.isScanning) {
            releaseAttachedCameraTracks();
            scanner.clear();

            if (mountedRef.current) {
                setIsScanning(false);
            }

            return;
        }

        if (stopPromiseRef.current) {
            await stopPromiseRef.current;
            return;
        }

        setIsStopping(true);
        setError("");

        const stopPromise = Promise.resolve().then(async () => {
            releaseAttachedCameraTracks();

            if (scanner.isScanning) {
                await scanner.stop();
            } else {
                scanner.clear();
            }
        });

        stopPromiseRef.current = stopPromise;

        try {
            await stopPromise;

            if (mountedRef.current) {
                setIsScanning(false);
            }
        } catch (stopError) {
            if (mountedRef.current) {
                setError(getErrorMessage(stopError));
            }
        } finally {
            stopPromiseRef.current = null;

            if (mountedRef.current) {
                setIsStopping(false);
            }
        }
    };

    const startScanning = async () => {
        const scanner = scannerRef.current;

        if (!scanner || isStarting || isScanning || isStopping) {
            return;
        }

        scanHandledRef.current = false;
        stopRequestedRef.current = false;

        setError("");
        setIsStarting(true);

        const startPromise = Promise.resolve().then(() => {
            if (!mountedRef.current) return null;

            return scanner.start(
                { facingMode: "environment" },
                cameraConfig,
                (decodedText) => {
                    if (scanHandledRef.current) return;

                    scanHandledRef.current = true;

                    onScanSuccess(decodedText);

                    void stopScanning();
                },
                () => {}
            );
        });

        startPromiseRef.current = startPromise;

        try {
            await startPromise;

            if (mountedRef.current && !stopRequestedRef.current) {
                setIsScanning(scanner.isScanning);
            }
        } catch (startError) {
            if (mountedRef.current) {
                setError(getErrorMessage(startError));
            }
        } finally {
            startPromiseRef.current = null;

            if (mountedRef.current) {
                setIsStarting(false);
            }
        }
    };

    const handleImageScan = async (event) => {
        const file = event.target.files?.[0];

        event.target.value = "";

        const scanner = scannerRef.current;

        if (
            !file ||
            !scanner ||
            isScanning ||
            isStarting ||
            isStopping
        ) {
            return;
        }

        setError("");
        setIsReadingFile(true);

        try {
            const decodedText = await scanner.scanFile(file, false);

            onScanSuccess(decodedText);
        } catch (scanError) {
            setError(getErrorMessage(scanError));
        } finally {
            scanner.clear();

            if (mountedRef.current) {
                setIsReadingFile(false);
            }
        }
    };

    return (
        <div className="scanner-session">
            <div className="scanner-controls">
                <button
                    className="scanner-toggle scanner-start"
                    type="button"
                    onClick={startScanning}
                    disabled={
                        isStarting ||
                        isScanning ||
                        isStopping ||
                        isReadingFile
                    }
                >
                    {isStarting ? "Starting camera…" : "Start camera"}
                </button>

                <button
                    className="scanner-toggle scanner-stop"
                    type="button"
                    onClick={stopScanning}
                    disabled={isStopping || isReadingFile}
                >
                    {isStopping ? "Stopping camera…" : "Stop camera"}
                </button>

                <label
                    className={`scanner-image-button${
                        isScanning ||
                        isStarting ||
                        isStopping ||
                        isReadingFile
                            ? " is-disabled"
                            : ""
                    }`}
                >
                    {isReadingFile ? "Reading image…" : "Scan an image"}

                    <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageScan}
                        disabled={
                            isScanning ||
                            isStarting ||
                            isStopping ||
                            isReadingFile
                        }
                    />
                </label>
            </div>

            {!isScanning && (
                <div className="scanner-idle">
                    {isStarting
                        ? "Starting camera…"
                        : "Camera stays off until you start scanning."}
                </div>
            )}

            {error && (
                <p className="scan-error" role="alert">
                    {error}
                </p>
            )}

            <div id="reader" className="scanner-viewfinder" />
        </div>
    );
}

export default Scanner;
