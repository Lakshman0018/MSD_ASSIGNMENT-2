document.addEventListener("DOMContentLoaded", () => {
    const cameraBtn = document.getElementById("camera-btn");
    const uploadBtn = document.getElementById("upload-btn");
    const uploadSection = document.getElementById("upload-section");
    const cameraSection = document.getElementById("camera-section");
    const fileInput = document.getElementById("file-input");
    const imagePreview = document.getElementById("image-preview");
    const uploadedImage = document.getElementById("uploaded-image");
    const cameraVideo = document.getElementById("camera-video");
    const captureBtn = document.getElementById("capture-btn");
    const canvas = document.getElementById("canvas");

    // Switch to upload section
    uploadBtn.addEventListener("click", () => {
        uploadSection.classList.remove("hidden");
        cameraSection.classList.add("hidden");
    });

    // Handle file input
    fileInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = () => {
                uploadedImage.src = reader.result;
                imagePreview.classList.remove("hidden");
            };
            reader.readAsDataURL(file);
        }
    });

    // Switch to camera section
    cameraBtn.addEventListener("click", () => {
        cameraSection.classList.remove("hidden");
        uploadSection.classList.add("hidden");
        startCamera();
    });

    // Start the camera
    function startCamera() {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
            navigator.mediaDevices.getUserMedia({ video: true })
                .then((stream) => {
                    cameraVideo.srcObject = stream;
                })
                .catch((err) => {
                    console.error("Error accessing the camera: ", err);
                });
        }
    }

    // Capture the image from the camera
    captureBtn.addEventListener("click", () => {
        const ctx = canvas.getContext("2d");
        canvas.width = cameraVideo.videoWidth;
        canvas.height = cameraVideo.videoHeight;
        ctx.drawImage(cameraVideo, 0, 0, canvas.width, canvas.height);
        const imageDataUrl = canvas.toDataURL("image/png");
        uploadedImage.src = imageDataUrl;
        imagePreview.classList.remove("hidden");
        stopCamera();
    });

    // Stop the camera stream
    function stopCamera() {
        const stream = cameraVideo.srcObject;
        const tracks = stream.getTracks();
        tracks.forEach(track => track.stop());
        cameraVideo.srcObject = null;
    }
});
