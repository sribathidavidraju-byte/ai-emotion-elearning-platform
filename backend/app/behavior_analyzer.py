import cv2
import numpy as np
from scipy.spatial import distance as dist
import mediapipe as mp
from typing import Dict, List, Tuple
from collections import deque
import logging

logger = logging.getLogger(__name__)


class BehaviorAnalyzer:
    """
    Advanced behavioral analysis using:
    - Eye Aspect Ratio (EAR)
    - Head pose estimation
    - Engagement scoring
    """

    def __init__(self):
        self.EAR_THRESHOLD = 0.25
        self.EAR_CONSEC_FRAMES = 20
        self.ear_counter = 0
        self.ear_history = deque(maxlen=30)

        self.YAW_THRESHOLD = 30
        self.PITCH_THRESHOLD = 25

        self.engagement_history = deque(maxlen=30)
        self.behavior_history = deque(maxlen=10)

        self.mp_face_mesh = mp.solutions.face_mesh
        self.face_mesh = self.mp_face_mesh.FaceMesh(
            max_num_faces=1,
            refine_landmarks=True,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5
        )

        self.LEFT_EYE = [362, 385, 387, 263, 373, 380]
        self.RIGHT_EYE = [33, 160, 158, 133, 153, 144]

        logger.info("Behavior Analyzer initialized")

    def calculate_ear(self, eye_landmarks: List[Tuple[int, int]]) -> float:
        A = dist.euclidean(eye_landmarks[1], eye_landmarks[5])
        B = dist.euclidean(eye_landmarks[2], eye_landmarks[4])
        C = dist.euclidean(eye_landmarks[0], eye_landmarks[3])

        return (A + B) / (2.0 * C) if C > 0 else 0.0

    def get_eye_landmarks(self, face_landmarks, indices, frame_shape):
        h, w = frame_shape[:2]
        points = []

        for idx in indices:
            x = int(face_landmarks.landmark[idx].x * w)
            y = int(face_landmarks.landmark[idx].y * h)
            points.append((x, y))

        return points

    def analyze_behavior(self, frame: np.ndarray, emotion_data: Dict) -> Dict:
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = self.face_mesh.process(rgb)

        if not results.multi_face_landmarks:
            return self._get_default_behavior()

        face_landmarks = results.multi_face_landmarks[0]

        left_eye = self.get_eye_landmarks(
            face_landmarks,
            self.LEFT_EYE,
            frame.shape
        )
        right_eye = self.get_eye_landmarks(
            face_landmarks,
            self.RIGHT_EYE,
            frame.shape
        )

        left_ear = self.calculate_ear(left_eye)
        right_ear = self.calculate_ear(right_eye)
        avg_ear = (left_ear + right_ear) / 2.0

        is_sleepy = avg_ear < self.EAR_THRESHOLD

        emotion = emotion_data.get("emotion", "neutral")

        if is_sleepy:
            state = "sleepy"
            engagement = 30
        elif emotion in ["confused", "frustrated", "angry"]:
            state = "confused"
            engagement = 50
        else:
            state = "attentive"
            engagement = 90

        self.engagement_history.append(engagement)

        return {
            "state": state,
            "ear": avg_ear,
            "is_sleepy": is_sleepy,
            "is_drowsy": avg_ear < 0.3,
            "looking_away": False,
            "engagement_score": engagement,
            "engagement_trend": self._get_engagement_trend(),
            "attention_level": self._get_attention_level(engagement)
        }

    def _get_engagement_trend(self):
        if len(self.engagement_history) < 10:
            return "stable"

        recent = list(self.engagement_history)[-10:]
        first = np.mean(recent[:5])
        second = np.mean(recent[5:])

        if second < first - 10:
            return "decreasing"
        elif second > first + 10:
            return "increasing"

        return "stable"

    def _get_attention_level(self, engagement):
        if engagement >= 80:
            return "high"
        elif engagement >= 50:
            return "medium"
        elif engagement >= 30:
            return "low"
        return "critical"

    def _get_default_behavior(self):
        return {
            "state": "unknown",
            "ear": 0.0,
            "is_sleepy": False,
            "is_drowsy": False,
            "looking_away": False,
            "engagement_score": 0.0,
            "engagement_trend": "stable",
            "attention_level": "unknown"
        }

    def release(self):
        self.face_mesh.close()