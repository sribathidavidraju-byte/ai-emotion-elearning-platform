from pydantic_settings import BaseSettings
from typing import List
import os

class Settings(BaseSettings):
    # App
    APP_NAME: str = "AI Emotion E-Learning Platform"
    DEBUG: bool = True
    
    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    
    # Database
    MONGODB_URL: str = "mongodb://localhost:27017"
    DATABASE_NAME: str = "emotion_elearning"
    REDIS_URL: str = "redis://localhost:6379"
    
    # AI Model Settings
    EMOTION_MODEL_PATH: str = "emotion_model/emotion_model.h5"
    FACE_DETECTION_CONFIDENCE: float = 0.7
    EAR_THRESHOLD: float = 0.25
    EAR_CONSEC_FRAMES: int = 20
    ENGAGEMENT_HISTORY_SIZE: int = 30
    
    # Emotions to detect
    EMOTIONS: List[str] = [
        "happy", "neutral", "sad", "angry", 
        "confused", "frustrated", "fear", "surprised"
    ]
    
    # Behavior states
    BEHAVIOR_STATES: List[str] = [
        "attentive", "distracted", "sleepy", "confused"
    ]
    
    # Security
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    
    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:8080",
        "chrome-extension://*"
    ]
    
    class Config:
        env_file = ".env"

settings = Settings()