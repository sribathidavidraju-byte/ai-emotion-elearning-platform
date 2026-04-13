import React, { useEffect, useRef, useState } from "react";
import axios from "axios";

export default function StudentCamera({ socketRef = null }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const detectingRef = useRef(false);

  const [emotion, setEmotion] = useState("neutral");
  const [attention, setAttention] = useState({
    score: 0,
    status: "waiting",
  });
  const [stream, setStream] = useState(null);

  useEffect(() => {
    startCamera();
  }, []);

  useEffect(() => {
    if (!stream) return;

    const interval = setInterval(() => {
      if (!detectingRef.current) {
        captureAndDetect();
      }
    }, 220);

    return () => clearInterval(interval);
  }, [stream]);

  const startCamera = async () => {
    const mediaStream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30 },
      },
      audio: false,
    });

    setStream(mediaStream);

    if (videoRef.current) {
      videoRef.current.srcObject = mediaStream;
    }
  };

  const captureAndDetect = async () => {
    const video = videoRef.current;
    if (!video || video.readyState !== 4) return;

    detectingRef.current = true;

    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = video.videoWidth;
    tempCanvas.height = video.videoHeight;

    const ctx = tempCanvas.getContext("2d");
    ctx.drawImage(video, 0, 0);

    tempCanvas.toBlob(async (blob) => {
      if (!blob) {
        detectingRef.current = false;
        return;
      }

      const formData = new FormData();
      formData.append("file", blob, "frame.jpg");

      try {
        const res = await axios.post(
          "http://localhost:8000/detect-emotion",
          formData
        );

        const faces = res.data.faces || [];
        const liveEmotion = res.data.emotion || "neutral";
        const attentionScore = res.data.attention_score || 0;
        const attentionStatus =
          res.data.status || "unknown";

        setEmotion(liveEmotion);
        setAttention({
          score: attentionScore,
          status: attentionStatus,
        });

        drawOverlay(faces);

        const payload = {
          studentId:
            localStorage.getItem("activeClassId") ||
            "local-student",
          name: "Student",
          emotion: liveEmotion,
          faces,
          attentionScore,
          attentionStatus,
        };

        if (
          socketRef &&
          socketRef.current &&
          socketRef.current.readyState === WebSocket.OPEN
        ) {
          socketRef.current.send(JSON.stringify(payload));
        }

        window.dispatchEvent(
          new CustomEvent("student-emotion-sync", {
            detail: {
              ...payload,
              stream,
            },
          })
        );
      } catch (error) {
        console.error("Emotion detection failed:", error);
      } finally {
        detectingRef.current = false;
      }
    }, "image/jpeg", 0.85);
  };

  const drawOverlay = (faces) => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas) return;

    canvas.width = video.clientWidth;
    canvas.height = video.clientHeight;

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const scaleX = canvas.width / video.videoWidth;
    const scaleY = canvas.height / video.videoHeight;

    faces.forEach((face) => {
      const x = face.x * scaleX;
      const y = face.y * scaleY;
      const w = face.w * scaleX;
      const h = face.h * scaleY;

      ctx.lineWidth = 3;
      ctx.strokeStyle = "#00ff88";
      ctx.strokeRect(x, y, w, h);

      ctx.font = "18px Arial";
      ctx.fillStyle = "#00ff88";
      ctx.fillText(
        `${face.emotion} (${face.confidence})`,
        x,
        y > 20 ? y - 8 : y + 20
      );
    });
  };

  return (
    <div className="relative w-full max-w-4xl mx-auto">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="w-full rounded-xl"
      />

      <canvas
        ref={canvasRef}
        className="absolute top-0 left-0 w-full h-full pointer-events-none"
      />

      <div className="mt-4 text-xl font-bold">
        Live Emotion: {emotion}
      </div>

      <div className="mt-2 text-lg">
        👀 Attention: {attention.score}% • {attention.status}
      </div>
    </div>
  );
}