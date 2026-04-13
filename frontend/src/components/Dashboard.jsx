import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";

export default function Dashboard({ students = [] }) {
  const [inviteLink, setInviteLink] = useState("");
  const [loading, setLoading] = useState(false);
  const [trendData, setTrendData] = useState([]);
  const [downloading, setDownloading] = useState(false);

  const activeStudents = students.filter(Boolean);

  const total = activeStudents.length;
  const happy = activeStudents.filter((s) => s.emotion === "happy").length;
  const neutral = activeStudents.filter((s) => s.emotion === "neutral").length;
  const sad = activeStudents.filter((s) => s.emotion === "sad").length;
  const angry = activeStudents.filter((s) => s.emotion === "angry").length;

  const distractedStudents = activeStudents.filter(
    (s) =>
      s.attentionStatus === "looking-away" ||
      s.attentionStatus === "sleepy"
  );

  const distracted = distractedStudents.length;

  const avgAttention = useMemo(() => {
    if (total === 0) return 0;
    return Math.round(
      activeStudents.reduce(
        (sum, s) => sum + (s.attentionScore || 0),
        0
      ) / total
    );
  }, [students]);

  const attentivePercent =
    total > 0 ? Math.round(((happy + neutral) / total) * 100) : 0;

  useEffect(() => {
    const now = new Date().toLocaleTimeString();

    setTrendData((prev) => {
      const updated = [
        ...prev,
        {
          time: now,
          value: avgAttention,
        },
      ];

      return updated.slice(-15);
    });
  }, [avgAttention]);

  const generateInviteLink = async () => {
    try {
      setLoading(true);
      const res = await axios.get("http://localhost:8000/create-class");
      setInviteLink(res.data.invite_link);
      localStorage.setItem(
        "teacherActiveClassId",
        res.data.class_id
      );
    } catch (error) {
      console.error("Invite link generation failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const copyInviteLink = async () => {
    if (!inviteLink) return;
    await navigator.clipboard.writeText(inviteLink);
    alert("Invite link copied!");
  };

  const downloadPDFReport = async () => {
    try {
      setDownloading(true);

      const res = await axios.post(
        "http://localhost:8000/download-report",
        activeStudents,
        { responseType: "blob" }
      );

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.download = "classroom_report.pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("PDF download failed:", error);
    } finally {
      setDownloading(false);
    }
  };

  const aiSuggestions = useMemo(() => {
    const suggestions = [];

    if (avgAttention < 60) {
      suggestions.push(
        "⚠️ Overall attention is low. Try asking an interactive question."
      );
    }

    if (distracted > 0) {
      suggestions.push(
        `👀 ${distracted} student(s) look distracted. Consider calling their names or using polls.`
      );
    }

    if (sad + angry > 0) {
      suggestions.push(
        "😟 Some students show negative emotions. Slow down and re-explain the concept."
      );
    }

    if (avgAttention >= 80 && happy > 0) {
      suggestions.push(
        "✅ Great engagement! This is a good time to introduce a harder problem."
      );
    }

    if (suggestions.length === 0) {
      suggestions.push(
        "🧠 Class is stable. Continue current teaching pace."
      );
    }

    return suggestions;
  }, [avgAttention, distracted, sad, angry, happy]);

  const graphHeight = 180;
  const graphWidth = 100;

  const points = trendData.map((point, index) => ({
    x:
      trendData.length <= 1
        ? 0
        : (index / (trendData.length - 1)) * graphWidth,
    y: graphHeight - (point.value / 100) * graphHeight,
  }));

  const pathD = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ");

  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-4">
        📊 Teacher AI Analytics + Copilot
      </h2>

      {/* Invite */}
      <div className="bg-white rounded-xl shadow p-4 border mb-6">
        <h3 className="text-lg font-bold mb-3">
          🔗 Classroom Invite Link
        </h3>

        <button
          onClick={generateInviteLink}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg"
        >
          {loading ? "Generating..." : "Generate Invite Link"}
        </button>

        {inviteLink && (
          <div className="mt-4">
            <input
              value={inviteLink}
              readOnly
              className="w-full border rounded-lg p-2"
            />
            <button
              onClick={copyInviteLink}
              className="mt-2 px-4 py-2 bg-green-600 text-white rounded-lg"
            >
              Copy Link
            </button>
          </div>
        )}
      </div>

      {/* PDF */}
      <div className="mb-6">
        <button
          onClick={downloadPDFReport}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg"
        >
          {downloading
            ? "Generating PDF..."
            : "📄 Download Session Report"}
        </button>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card title="Students" value={total} />
        <Card title="Emotion Focus" value={`${attentivePercent}%`} />
        <Card title="Avg Attention" value={`${avgAttention}%`} />
        <Card title="Distracted" value={distracted} />
        <Card title="Sad/Angry" value={sad + angry} />
      </div>

      {/* Trend */}
      <div className="mt-6 bg-white rounded-xl shadow p-4 border">
        <h3 className="text-lg font-bold mb-4">
          📈 Live Attention Trend
        </h3>

        <div className="w-full h-56">
          <svg
            viewBox={`0 0 ${graphWidth} ${graphHeight}`}
            className="w-full h-full"
            preserveAspectRatio="none"
          >
            <path
              d={pathD}
              fill="none"
              stroke="#2563eb"
              strokeWidth="2"
            />
          </svg>
        </div>
      </div>

      {/* 🤖 Copilot */}
      <div className="mt-6 bg-white rounded-xl shadow p-4 border">
        <h3 className="text-lg font-bold mb-3">
          🤖 AI Teacher Copilot
        </h3>

        <ul className="space-y-2">
          {aiSuggestions.map((tip, index) => (
            <li key={index} className="text-gray-700">
              {tip}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Card({ title, value }) {
  return (
    <div className="bg-white rounded-xl shadow p-4 border">
      <div className="text-sm text-gray-500">{title}</div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  );
}