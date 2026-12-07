
const video = document.getElementById("camera");
const startButton = document.getElementById("start-camera");
const stopButton = document.getElementById("stop-camera");
const statusText = document.getElementById("camera-status");

let cameraStream = null;

// Start Camera
startButton.addEventListener("click", async function () {

    try {
        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false
        });

        video.srcObject = cameraStream;

        statusText.textContent = "Camera Connected Successfully";

    } catch (error) {
        console.error("Camera Error:", error);
        statusText.textContent = "Camera connection failed";
    }

});

// Stop Camera
stopButton.addEventListener("click", function () {

    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());

        video.srcObject = null;
        cameraStream = null;

        statusText.textContent = "Camera Disconnected";
    }

});

const canvas = document.getElementById("captureCanvas");
const ctx = canvas.getContext("2d");

let detectionInterval = null;

async function detectDefects() {

    if (!cameraStream || !video.videoWidth) {
        return;
    }

    // Capture camera frame
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert frame into JPEG
    const blob = await new Promise(resolve => {
        canvas.toBlob(resolve, "image/jpeg", 0.8);
    });

    if (!blob) return;

    // Send image to Python backend
    const formData = new FormData();
    formData.append("file", blob, "camera.jpg");

    try {
        const response = await fetch("http://127.0.0.1:8000/detect", {
            method: "POST",
            body: formData
        });

        const result = await response.json();

        console.log("YOLO Detection Result:", result);

    } catch (error) {
        console.error("Detection Error:", error);
    }
}

// Start detection after camera connects
startButton.addEventListener("click", function () {

    if (detectionInterval) {
        clearInterval(detectionInterval);
    }

    detectionInterval = setInterval(detectDefects, 1000);

});

// Stop detection
stopButton.addEventListener("click", function () {

    if (detectionInterval) {
        clearInterval(detectionInterval);
        detectionInterval = null;
    }

});
