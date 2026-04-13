import cv2
import numpy as np
import base64
from datetime import datetime
from typing import Optional, Dict, Any

def decode_base64_image(base64_string: str) -> Optional[np.ndarray]:
    """Decode base64 image string to OpenCV frame"""
    try:
        if ',' in base64_string:
            base64_string = base64_string.split(',')[1]
        
        image_data = base64.b64decode(base64_string)
        nparr = np.frombuffer(image_data, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        return frame
    except Exception as e:
        print(f"Error decoding image: {e}")
        return None

def encode_frame_to_base64(frame: np.ndarray, quality: int = 85) -> str:
    """Encode OpenCV frame to base64 JPEG"""
    try:
        encode_param = [int(cv2.IMWRITE_JPEG_QUALITY), quality]
        _, buffer = cv2.imencode('.jpg', frame, encode_param)
        base64_string = base64.b64encode(buffer).decode('utf-8')
        return f"data:image/jpeg;base64,{base64_string}"
    except Exception as e:
        print(f"Error encoding frame: {e}")
        return ""

def get_emotion_emoji(emotion: str) -> str:
    """Get emoji for emotion"""
    emoji_map = {
        'happy': '😊',
        'neutral': '😐',
        'sad': '😢',
        'angry': '😠',
        'confused': '😕',
        'frustrated': '😤',
        'fear': '😨',
        'surprised': '😲',
        'unknown': '❓'
    }
    return emoji_map.get(emotion, '❓')

def get_behavior_icon(behavior: str) -> str:
    """Get icon for behavior state"""
    icon_map = {
        'attentive': '✅',
        'distracted': '⚠️',
        'sleepy': '💤',
        'confused': '❓',
        'unknown': '❔'
    }
    return icon_map.get(behavior, '❔')

def format_duration(seconds: float) -> str:
    """Format duration in seconds to readable string"""
    if seconds < 60:
        return f"{int(seconds)}s"
    elif seconds < 3600:
        minutes = int(seconds / 60)
        secs = int(seconds % 60)
        return f"{minutes}m {secs}s"
    else:
        hours = int(seconds / 3600)
        minutes = int((seconds % 3600) / 60)
        return f"{hours}h {minutes}m"

def calculate_trend(values: list) -> str:
    """Calculate trend from list of values"""
    if len(values) < 3:
        return "stable"
    
    # Simple linear regression
    n = len(values)
    x = list(range(n))
    x_mean = sum(x) / n
    y_mean = sum(values) / n
    
    numerator = sum((x[i] - x_mean) * (values[i] - y_mean) for i in range(n))
    denominator = sum((x[i] - x_mean) ** 2 for i in range(n))
    
    if denominator == 0:
        return "stable"
    
    slope = numerator / denominator
    
    if slope > 0.05:
        return "increasing"
    elif slope < -0.05:
        return "decreasing"
    return "stable"

def clamp(value: float, min_val: float, max_val: float) -> float:
    """Clamp value between min and max"""
    return max(min_val, min(min(value, max_val), max_val))

def sanitize_student_id(student_id: str) -> str:
    """Sanitize student ID for safe usage"""
    # Remove potentially dangerous characters
    allowed_chars = set("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-")
    return ''.join(c for c in student_id if c in allowed_chars)[:50]