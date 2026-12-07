
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from ultralytics import YOLO
import cv2
import numpy as np
import base64
from pathlib import Path

app = FastAPI()

# Allow frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

# Load your trained YOLO model
MODEL_PATH = Path(__file__).parent / "my_model.pt"
model = YOLO(str(MODEL_PATH))

@app.get("/")
def home():
    return {"message": "Garment Defect Detection Backend is Running"}

@app.post("/detect")
async def detect(file: UploadFile = File(...)):

    image_bytes = await file.read()
    image_array = np.frombuffer(image_bytes, np.uint8)
    frame = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

    if frame is None:
        return {"error": "Invalid image"}

    results = model(frame, conf=0.5, verbose=False)
    result = results[0]

    detections = []

    for box in result.boxes:
        class_id = int(box.cls[0])
        confidence = float(box.conf[0])
        coordinates = box.xyxy[0].tolist()

        detections.append({
            "defect": model.names[class_id],
            "confidence": round(confidence, 3),
            "location": [round(x, 1) for x in coordinates]
        })

    # Draw detection boxes
    annotated_image = result.plot()

    # Convert image to Base64
    success, buffer = cv2.imencode(".jpg", annotated_image)

    if not success:
        return {"error": "Image encoding failed"}

    image_base64 = base64.b64encode(buffer).decode("utf-8")

    return {
        "detections": detections,
        "image": image_base64
    }
