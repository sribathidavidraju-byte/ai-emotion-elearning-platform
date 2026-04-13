from fastapi import (
    APIRouter,
    UploadFile,
    File,
    WebSocket,
    WebSocketDisconnect,
    Body
)
from fastapi.responses import StreamingResponse
import numpy as np
import cv2
import uuid

from .emotion_engine import EmotionEngine
from .vision_analyzer import VisionAnalyzer
from .websocket_manager import manager
from .report_generator import ReportGenerator

router = APIRouter()
emotion_engine = EmotionEngine()
vision_analyzer = VisionAnalyzer()
report_generator = ReportGenerator()

active_classes = {}


@router.post("/detect-emotion")
async def detect_emotion(file: UploadFile = File(...)):
    image_bytes = await file.read()

    np_arr = np.frombuffer(image_bytes, np.uint8)
    frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

    if frame is None:
        return {
            "emotion": "neutral",
            "confidence": 0.0,
            "faces": [],
            "attention_score": 0,
            "attention_status": "no-frame"
        }

    emotion_result = emotion_engine.detect_emotion(frame)
    attention_result = vision_analyzer.analyze_attention(frame)

    return {
        **emotion_result,
        **attention_result
    }


@router.post("/download-report")
async def download_report(students: list = Body(...)):
    pdf_buffer = report_generator.generate_class_report(students)

    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={
            "Content-Disposition":
            "attachment; filename=classroom_report.pdf"
        }
    )


@router.get("/create-class")
async def create_class():
    class_id = str(uuid.uuid4())[:8]
    active_classes[class_id] = {
        "students": []
    }

    return {
        "class_id": class_id,
        "invite_link": f"http://localhost:3000/join/{class_id}"
    }


@router.websocket("/ws/class/{class_id}")
async def classroom_socket(websocket: WebSocket, class_id: str):
    await manager.connect(class_id, websocket)

    try:
        while True:
            data = await websocket.receive_json()

            if data.get("type") in [
                "offer",
                "answer",
                "ice-candidate",
            ]:
                await manager.send_to_others(class_id, websocket, data)
            else:
                await manager.broadcast(class_id, data)

    except WebSocketDisconnect:
        manager.disconnect(class_id, websocket)