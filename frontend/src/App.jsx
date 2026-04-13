import React, { useEffect, useRef, useState } from "react";
import StudentView from "./components/StudentView";
import CCTV25VideoWall from "./components/CCTV25VideoWall";
import Dashboard from "./components/Dashboard";

export default function App() {
  const [students, setStudents] = useState([]);
  const teacherPeerRef = useRef(null);
  const teacherSocketRef = useRef(null);

  const isStudentJoinRoute = window.location.pathname.startsWith("/join/");

  useEffect(() => {
    if (isStudentJoinRoute) return;

    const classId =
      localStorage.getItem("teacherActiveClassId") || "default-class";

    const socket = new WebSocket(
      `ws://localhost:8000/ws/class/${classId}`
    );

    const peer = new RTCPeerConnection();

    peer.ontrack = (event) => {
      const remoteStream = event.streams[0];

      setStudents((prev) => {
        const updated = [...prev];

        const existingIndex = updated.findIndex(
          (student) => student.name === "Student 1"
        );

        const studentData = {
          name: "Student 1",
          stream: remoteStream,
          faces: [],
          emotion: "live",
        };

        if (existingIndex >= 0) {
          updated[existingIndex] = {
            ...updated[existingIndex],
            ...studentData,
          };
        } else {
          updated.push(studentData);
        }

        return updated;
      });
    };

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

    socket.onmessage = async (event) => {
      const data = JSON.parse(event.data);

      if (data.type === "offer") {
        await peer.setRemoteDescription(
          new RTCSessionDescription(data.offer)
        );

        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);

        socket.send(
          JSON.stringify({
            type: "answer",
            answer,
          })
        );
      }

      if (data.type === "ice-candidate") {
        await peer.addIceCandidate(
          new RTCIceCandidate(data.candidate)
        );
      }

      // metadata sync still works
      if (data.emotion) {
        setStudents((prev) => {
          const updated = [...prev];
          const idx = updated.findIndex(
            (student) => student.name === "Student 1"
          );

          if (idx >= 0) {
            updated[idx] = {
              ...updated[idx],
              emotion: data.emotion,
              faces: data.faces || [],
            };
          }

          return updated;
        });
      }
    };

    teacherPeerRef.current = peer;
    teacherSocketRef.current = socket;

    return () => {
      socket.close();
      peer.close();
    };
  }, [isStudentJoinRoute]);

  if (isStudentJoinRoute) {
    return <StudentView />;
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <h1 className="text-3xl font-bold mb-6 text-center">
        🤖 AI Emotion E-Learning Platform
      </h1>

      <div className="xl:col-span-3">
        <Dashboard students={students} />
      </div>

      <div className="mt-6 bg-white p-4 rounded-xl shadow">
        <CCTV25VideoWall students={students} />
      </div>
    </div>
  );
}