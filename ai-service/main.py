
import json
from contextlib import asynccontextmanager
from io import BytesIO
from pathlib import Path

import torch
import torch.nn as nn
from torchvision import models, transforms

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from PIL import Image, UnidentifiedImageError


# -----------------------------
# Configuration
# -----------------------------

BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "agtech_rice_model"

MODEL_PATH = MODEL_DIR / "best_model.pth"
CONFIG_PATH = MODEL_DIR / "model_config.json"
CLASSES_PATH = MODEL_DIR / "class_names.json"

CONFIDENCE_THRESHOLD = 0.60

model = None
class_names = []


# -----------------------------
# Image preprocessing
# -----------------------------

preprocess = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])


# -----------------------------
# Load trained model
# -----------------------------

def load_model():

    global model, class_names

    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Model not found: {MODEL_PATH}")

    with open(CONFIG_PATH, "r", encoding="utf-8") as f:
        config = json.load(f)

    with open(CLASSES_PATH, "r", encoding="utf-8") as f:
        class_names = json.load(f)

    if config["architecture"] != "efficientnet_b0":
        raise ValueError("Unsupported model architecture")

    if config["num_classes"] != len(class_names):
        raise ValueError("Model class count does not match class_names.json")

    if config["image_size"] != 224:
        raise ValueError("Unexpected image size")

    torch.set_num_threads(1)

    model = models.efficientnet_b0(weights=None)

    model.classifier[1] = nn.Linear(
        model.classifier[1].in_features,
        len(class_names)
    )

    state_dict = torch.load(
        MODEL_PATH,
        map_location="cpu",
        weights_only=True
    )

    model.load_state_dict(state_dict)
    model.eval()

    print("AgTech Rice Disease Model loaded successfully!")
    print("Classes:", class_names)


# -----------------------------
# FastAPI lifecycle
# -----------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):

    load_model()

    yield


app = FastAPI(
    title="AgTech Rice Disease Detection API",
    version="2.0.0",
    lifespan=lifespan
)


# -----------------------------
# Home
# -----------------------------

@app.get("/")
def home():

    return {
        "message": "AgTech Rice Disease AI is running",
        "model": "EfficientNet-B0",
        "classes": class_names
    }


# -----------------------------
# Health check
# -----------------------------

@app.get("/health")
def health():

    return {
        "status": "healthy",
        "model_loaded": model is not None,
        "classes": class_names
    }


# -----------------------------
# Supported crops
# -----------------------------

@app.get("/crops")
def crops():

    return {
        "crops": ["Rice"]
    }


# -----------------------------
# Rice disease prediction
# -----------------------------

@app.post("/predict")
async def predict(
    image: UploadFile = File(...),
    crop: str = Form(default="Rice")
):

    if model is None:
        raise HTTPException(
            status_code=503,
            detail="AI model is not ready"
        )

    if crop.strip().lower() != "rice":
        raise HTTPException(
            status_code=400,
            detail="Currently only rice disease detection is supported."
        )

    if image.content_type not in [
        "image/jpeg",
        "image/png",
        "image/webp"
    ]:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG or WebP images are allowed."
        )

    image_bytes = await image.read()

    if len(image_bytes) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="Image must be smaller than 5 MB."
        )

    try:
        leaf_image = Image.open(
            BytesIO(image_bytes)
        ).convert("RGB")

    except (UnidentifiedImageError, OSError):
        raise HTTPException(
            status_code=400,
            detail="Invalid image file."
        )

    input_tensor = preprocess(leaf_image).unsqueeze(0)

    with torch.inference_mode():
        outputs = model(input_tensor)
        probabilities = torch.softmax(outputs, dim=1)[0]

    top_indices = torch.argsort(
        probabilities,
        descending=True
    )[:3].tolist()

    top_predictions = [
        {
            "label": class_names[index],
            "confidence": round(
                float(probabilities[index]) * 100, 2
            )
        }
        for index in top_indices
    ]

    top_prediction = top_predictions[0]
    confidence = top_prediction["confidence"]

    is_confident = confidence >= CONFIDENCE_THRESHOLD

    return {
        "success": True,
        "crop": "Rice",
        "status": "detected" if is_confident else "not_sure",
        "disease": top_prediction["label"] if is_confident else None,
        "confidence": confidence,
        "message": (
            "Prediction generated. Please confirm with an agricultural expert."
            if is_confident
            else "The prediction is uncertain. Please upload a clearer rice leaf image or consult an agricultural expert."
        ),
        "predictions": top_predictions
    }
