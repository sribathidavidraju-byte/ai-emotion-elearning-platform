from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime
from enum import Enum

class Emotion(str, Enum):
    HAPPY = "happy"
    NEUTRAL = "neutral"
    SAD = "sad"
    ANGRY = "angry"
    CONFUSED = "confused"
    FRUSTRATED = "frustrated"
    FEAR = "fear"
    SURPRISED = "surprised"

class BehaviorState(str, Enum):
    ATTENTIVE = "attentive"
    DISTRACTED = "distracted"
    SLEEPY = "sleepy"
    CONFUSED = "confused"

class SystemMode(str, Enum):
    ELEARNING = "elearning"
    CLASSROOM = "classroom"

class UserRole(str, Enum):
    TEACHER = "teacher"
    STUDENT = "student"
    ADMIN = "admin"

# ============== REQUEST/RESPONSE MODELS ==============

class StudentRegistration(BaseModel):
    student_id: str
    name: str
    email: Optional[str] = None
    session_id: str = "default"

class FrameData(BaseModel):
    frame: str  # Base64 encoded image
    student_id: str
    session_id: str
    timestamp: Optional[int] = None

class EmotionResult(BaseModel):
    emotion: Emotion
    confidence: float
    probabilities: Dict[str, float]

class BehaviorResult(BaseModel):
    state: BehaviorState
    ear: float
    head_pose: Dict[str, float]
    is_sleepy: bool
    looking_away: bool
    engagement_score: float

class AnalysisResult(BaseModel):
    student_id: str
    session_id: str
    timestamp: datetime
    emotion: Emotion
    emotion_confidence: float
    behavior: BehaviorState
    engagement_score: float
    ear: float
    head_pose: Dict[str, float]
    is_sleepy: bool
    looking_away: bool
    bbox: Optional[List[int]] = None
    adaptive_action: Optional[Dict[str, Any]] = None

class Alert(BaseModel):
    alert_id: str
    student_id: str
    session_id: str
    alert_type: str  # sleep, distraction, confusion, frustration, low_engagement
    message: str
    severity: str  # low, medium, high
    timestamp: datetime = Field(default_factory=datetime.now)
    acknowledged: bool = False

class SessionConfig(BaseModel):
    session_id: str
    teacher_id: str
    mode: SystemMode = SystemMode.ELEARNING
    subject: Optional[str] = None
    start_time: datetime = Field(default_factory=datetime.now)
    end_time: Optional[datetime] = None
    is_active: bool = True

class AdaptiveContent(BaseModel):
    action: str  # show_hint, simplify, interactive, alert, continue
    message: str
    content_adjustment: Optional[str] = None
    resources: Optional[List[str]] = None

class AnalyticsSummary(BaseModel):
    session_id: str
    total_students: int
    active_students: int
    avg_engagement: float
    emotion_distribution: Dict[str, int]
    behavior_distribution: Dict[str, int]
    alert_count: int
    timestamp: datetime

class StudentHistory(BaseModel):
    student_id: str
    session_id: str
    emotion_timeline: List[Dict[str, Any]]
    engagement_timeline: List[Dict[str, Any]]
    behavior_changes: List[Dict[str, Any]]
    total_time: float  # minutes

class AdaptiveAction(BaseModel):
    action: str
    message: str