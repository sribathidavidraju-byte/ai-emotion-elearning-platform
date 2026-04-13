import cv2
import mediapipe as mp
import numpy as np


class VisionAnalyzer:
    def __init__(self):
        self.face_mesh = mp.solutions.face_mesh.FaceMesh(
            max_num_faces=1,
            refine_landmarks=True
        )

    def analyze_attention(self, frame):
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = self.face_mesh.process(rgb)

        if not results.multi_face_landmarks:
            return {
                "attention_score": 0,
                "status": "no-face"
            }

        face_landmarks = results.multi_face_landmarks[0]

        left_eye = face_landmarks.landmark[33]
        right_eye = face_landmarks.landmark[263]
        nose = face_landmarks.landmark[1]

        # simple head direction logic
        horizontal_center = (left_eye.x + right_eye.x) / 2
        eye_distance = abs(right_eye.x - left_eye.x)

        if abs(nose.x - horizontal_center) > eye_distance * 0.35:
            return {
                "attention_score": 40,
                "status": "looking-away"
            }

        # simple sleepy logic
        eye_vertical = abs(
            face_landmarks.landmark[159].y -
            face_landmarks.landmark[145].y
        )

        if eye_vertical < 0.01:
            return {
                "attention_score": 20,
                "status": "sleepy"
            }

        return {
            "attention_score": 95,
            "status": "focused"
        }