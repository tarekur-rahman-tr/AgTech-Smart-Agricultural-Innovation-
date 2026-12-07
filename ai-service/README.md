# AgTech Plant Disease AI service

This is the FastAPI AI service retained from the supplied project. The Express backend forwards `POST /api/detect` requests to this service's `POST /predict` endpoint.

## Setup (Windows PowerShell)

```powershell
cd ai-service
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

First startup downloads and loads the configured Hugging Face model, which can take time and requires internet access. Check `http://127.0.0.1:8000/health`.

The AI model is separate from MongoDB; MongoDB stores application data, while the FastAPI service performs image inference.
