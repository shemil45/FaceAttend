from fastapi import FastAPI

app = FastAPI(title="FaceAttend Face Service", version="0.1.0")

@app.get("/health")
def health():
    return {"status": "ok", "model": "not_loaded", "phase": 0}

@app.post("/enroll")
def enroll_stub():
    return {"enrolled": False, "message": "Stub — Phase 2 will implement this"}

@app.post("/recognize")
def recognize_stub():
    return {"match": None, "message": "Stub — Phase 3 will implement this"}
