import cv2
from collections import deque, Counter
from fer import FER


class EmotionEngine:
    def __init__(self):
        self.detector = FER(mtcnn=True)

        # 🔥 smoothing memory
        self.emotion_history = deque(maxlen=8)
        self.last_face_box = None

    def detect_emotion(self, frame):
        try:
            results = self.detector.detect_emotions(frame)

            if not results:
                return {
                    "emotion": "neutral",
                    "confidence": 0.0,
                    "faces": []
                }

            faces = []
            dominant_emotions = []

            for result in results:
                x, y, w, h = result["box"]
                emotions = result["emotions"]

                dominant_emotion = max(
                    emotions,
                    key=emotions.get
                )
                confidence = round(emotions[dominant_emotion], 2)

                # ignore weak predictions
                if confidence < 0.35:
                    continue

                dominant_emotions.append(dominant_emotion)

                faces.append({
                    "x": x,
                    "y": y,
                    "w": w,
                    "h": h,
                    "emotion": dominant_emotion,
                    "confidence": confidence
                })

            if not faces:
                return {
                    "emotion": "neutral",
                    "confidence": 0.0,
                    "faces": []
                }

            # 🔥 smooth emotion using voting history
            current_emotion = dominant_emotions[0]
            self.emotion_history.append(current_emotion)

            stable_emotion = Counter(
                self.emotion_history
            ).most_common(1)[0][0]

            return {
                "emotion": stable_emotion,
                "confidence": faces[0]["confidence"],
                "faces": faces
            }

        except Exception as e:
            print("Emotion detection error:", e)
            return {
                "emotion": "neutral",
                "confidence": 0.0,
                "faces": []
            }