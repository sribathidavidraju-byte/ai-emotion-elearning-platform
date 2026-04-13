import React, { useEffect, useRef } from "react";
import StudentCamera from "./StudentCamera";

export default function StudentView() {
  const socketRef = useRef(null);
  const peerRef = useRef(null);

  useEffect(() => {
    const classId = window.location.pathname.split("/join/")[1];
    if (!classId) return;

    localStorage.setItem("activeClassId", classId);

    const socket = new WebSocket(
      `ws://localhost:8000/ws/class/${classId}`
    );

    socket.onopen = async () => {
      console.log("🌐 Connected to classroom:", classId);

      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });

      const peer = new RTCPeerConnection();

      stream.getTracks().forEach((track) => {
        peer.addTrack(track, stream);
      });

      peer.onicecandidate = (event) => {
        if (event.candidate) {
          socket.send(
            JSON.stringify({
              type: "ice-candidate",
              candidate: event.candidate,
            })
          );
        }
      };

      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);

      socket.send(
        JSON.stringify({
          type: "offer",
          offer,
        })
      );

      peerRef.current = peer;
    };

    socket.onmessage = async (event) => {
      const data = JSON.parse(event.data);

      if (data.type === "answer" && peerRef.current) {
        await peerRef.current.setRemoteDescription(
          new RTCSessionDescription(data.answer)
        );
      }

      if (data.type === "ice-candidate" && peerRef.current) {
        await peerRef.current.addIceCandidate(
          new RTCIceCandidate(data.candidate)
        );
      }
    };

    socketRef.current = socket;

    return () => {
      socket.close();
      peerRef.current?.close();
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <h1 className="text-3xl font-bold mb-6 text-center">
        🎓 Student Joined Classroom
      </h1>

      <div className="bg-white p-4 rounded-xl shadow max-w-4xl mx-auto">
        <StudentCamera socketRef={socketRef} />
      </div>
    </div>
  );
}