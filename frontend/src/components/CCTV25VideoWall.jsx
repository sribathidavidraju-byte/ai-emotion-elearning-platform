import React, { useEffect, useRef } from "react";

function StudentTile({ student, index }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!student?.stream || !videoRef.current) return;

    const video = videoRef.current;
    video.srcObject = student.stream;

    const timer = setTimeout(() => {
      drawOverlay();
    }, 80);

    return () => clearTimeout(timer);
  }, [student]);

  const drawOverlay = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !student?.faces) return;
    if (!video.videoWidth || !video.videoHeight) return;

    const width = video.clientWidth;
    const height = video.clientHeight;

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, width, height);

    const scaleX = width / video.videoWidth;
    const scaleY = height / video.videoHeight;

    student.faces.forEach((face) => {
      const x = face.x * scaleX;
      const y = face.y * scaleY;
      const w = face.w * scaleX;
      const h = face.h * scaleY;

      ctx.lineWidth = 2;
      ctx.strokeStyle = "#00ff88";
      ctx.strokeRect(x, y, w, h);

      ctx.font = "12px Arial";
      ctx.fillStyle = "#00ff88";
      ctx.fillText(face.emotion, x, y > 12 ? y - 4 : y + 14);
    });
  };

  return (
    <div className="relative bg-black rounded-xl overflow-hidden h-40 border">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full h-full object-cover"
      />

      <canvas
        ref={canvasRef}
        className="absolute top-0 left-0 w-full h-full pointer-events-none"
      />

      <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-white text-xs p-2">
        {student.name} • {student.emotion}
      </div>
    </div>
  );
}

export default function CCTV25VideoWall({ students = [] }) {
  const slots = Array.from({ length: 25 }, (_, i) => students[i] || null);

  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-4">
        🎥 CCTV 25 Student Emotion Wall
      </h2>

      <div className="grid grid-cols-5 gap-3">
        {slots.map((student, index) =>
          student ? (
            <StudentTile
              key={index}
              student={student}
              index={index}
            />
          ) : (
            <div
              key={index}
              className="flex items-center justify-center bg-black rounded-xl h-40 text-white text-sm border"
            >
              Empty Slot {index + 1}
            </div>
          )
        )}
      </div>
    </div>
  );
}