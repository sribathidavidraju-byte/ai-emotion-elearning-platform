from typing import Dict, List, Optional
from dataclasses import dataclass
import logging

logger = logging.getLogger(__name__)

@dataclass
class AdaptiveAction:
    action_type: str
    message: str
    content_adjustment: Optional[str] = None
    resources: Optional[List[str]] = None
    urgency: str = "normal"  # low, normal, high, critical

class AdaptiveLearningEngine:
    """
    Adaptive learning engine that adjusts content based on student state
    """
    
    def __init__(self):
        self.action_history = {}
        self.last_action_time = {}
        self.cooldown_periods = {
            'show_hint': 60,      # seconds
            'simplify': 120,
            'interactive': 90,
            'alert': 30,
            'break': 300
        }
        
        # Content difficulty levels
        self.difficulty_levels = ['beginner', 'intermediate', 'advanced']
        
        # Learning resources database
        self.resources_db = {
            'confused': [
                {'type': 'hint', 'content': 'Try breaking this problem into smaller steps'},
                {'type': 'video', 'content': 'Watch this explanation video'},
                {'type': 'example', 'content': 'Review this similar example'}
            ],
            'frustrated': [
                {'type': 'simplify', 'content': 'Let\'s try an easier version first'},
                {'type': 'break', 'content': 'Take a 2-minute breather'},
                {'type': 'hint', 'content': 'Here\'s a helpful tip'}
            ],
            'sleepy': [
                {'type': 'interactive', 'content': 'Quick interactive quiz to wake up!'},
                {'type': 'break', 'content': 'Time for a short break'},
                {'type': 'alert', 'content': 'Please focus on the screen'}
            ],
            'distracted': [
                {'type': 'alert', 'content': 'Please return your attention to the lesson'},
                {'type': 'interactive', 'content': 'Participate in this quick activity'},
                {'type': 'question', 'content': 'What did I just say?'}
            ]
        }
    
    def determine_action(self, student_id: str, emotion: str, 
                        behavior: str, engagement: float) -> AdaptiveAction:
        """
        Determine adaptive action based on student state
        """
        # Check cooldown
        if self._is_in_cooldown(student_id, emotion, behavior):
            return AdaptiveAction(
                action_type='continue',
                message='Continuing with current content...',
                urgency='low'
            )
        
        # Priority-based action selection
        if behavior == 'sleepy' or engagement < 20:
            return self._handle_sleepy_state(student_id)
        
        if behavior == 'distracted' or engagement < 40:
            return self._handle_distracted_state(student_id)
        
        if emotion == 'confused' or behavior == 'confused':
            return self._handle_confused_state(student_id)
        
        if emotion == 'frustrated':
            return self._handle_frustrated_state(student_id)
        
        if emotion == 'sad' or emotion == 'fear':
            return self._handle_negative_emotion(student_id)
        
        # Normal state
        if engagement > 80:
            return AdaptiveAction(
                action_type='continue',
                message='Great engagement! Keep it up!',
                urgency='low'
            )
        
        return AdaptiveAction(
            action_type='continue',
            message='Continuing with lesson...',
            urgency='low'
        )
    
    def _handle_sleepy_state(self, student_id: str) -> AdaptiveAction:
        """Handle sleepy student"""
        self._record_action(student_id, 'alert')
        
        return AdaptiveAction(
            action_type='alert',
            message='⚠️ You seem sleepy! Time to wake up!',
            content_adjustment='interactive_activity',
            resources=['quick_quiz', 'stretch_reminder'],
            urgency='critical'
        )
    
    def _handle_distracted_state(self, student_id: str) -> AdaptiveAction:
        """Handle distracted student"""
        self._record_action(student_id, 'alert')
        
        return AdaptiveAction(
            action_type='alert',
            message='📢 Please focus on the lesson',
            content_adjustment='engagement_prompt',
            resources=['attention_check'],
            urgency='high'
        )
    
    def _handle_confused_state(self, student_id: str) -> AdaptiveAction:
        """Handle confused student"""
        self._record_action(student_id, 'show_hint')
        
        return AdaptiveAction(
            action_type='show_hint',
            message='💡 Having trouble? Here\'s a hint...',
            content_adjustment='show_hint',
            resources=self.resources_db['confused'],
            urgency='high'
        )
    
    def _handle_frustrated_state(self, student_id: str) -> AdaptiveAction:
        """Handle frustrated student"""
        self._record_action(student_id, 'simplify')
        
        return AdaptiveAction(
            action_type='simplify',
            message='😌 Let\'s take it step by step. Here\'s a simpler version...',
            content_adjustment='simplify',
            resources=self.resources_db['frustrated'],
            urgency='high'
        )
    
    def _handle_negative_emotion(self, student_id: str) -> AdaptiveAction:
        """Handle sad/fear emotions"""
        return AdaptiveAction(
            action_type='support',
            message='I notice you might be struggling. Remember, it\'s okay to take your time.',
            content_adjustment='encouragement',
            urgency='medium'
        )
    
    def _is_in_cooldown(self, student_id: str, emotion: str, behavior: str) -> bool:
        """Check if action is in cooldown period"""
        import time
        current_time = time.time()
        
        key = f"{student_id}_{emotion}_{behavior}"
        if key in self.last_action_time:
            elapsed = current_time - self.last_action_time[key]
            cooldown = self.cooldown_periods.get(emotion, 60)
            return elapsed < cooldown
        
        return False
    
    def _record_action(self, student_id: str, action_type: str):
        """Record action timestamp"""
        import time
        self.last_action_time[f"{student_id}_{action_type}"] = time.time()
        
        if student_id not in self.action_history:
            self.action_history[student_id] = []
        
        self.action_history[student_id].append({
            'action': action_type,
            'timestamp': time.time()
        })
    
    def adjust_content_difficulty(self, student_id: str, 
                                  performance_history: List[float]) -> str:
        """
        Adjust content difficulty based on performance
        """
        if len(performance_history) < 5:
            return 'intermediate'
        
        avg_performance = sum(performance_history) / len(performance_history)
        
        if avg_performance > 0.8:
            return 'advanced'
        elif avg_performance > 0.5:
            return 'intermediate'
        return 'beginner'
    
    def generate_learning_path(self, student_id: str, 
                               current_topic: str,
                               weak_areas: List[str]) -> List[Dict]:
        """
        Generate personalized learning path
        """
        path = []
        
        # Review weak areas first
        for area in weak_areas[:2]:
            path.append({
                'type': 'review',
                'topic': area,
                'difficulty': 'beginner',
                'estimated_time': 15
            })
        
        # Continue with current topic
        path.append({
            'type': 'main',
            'topic': current_topic,
            'difficulty': 'intermediate',
            'estimated_time': 30
        })
        
        # Advanced practice
        path.append({
            'type': 'practice',
            'topic': f"{current_topic} - Advanced",
            'difficulty': 'advanced',
            'estimated_time': 20
        })
        
        return path
    
    def get_intervention_suggestions(self, class_analytics: Dict) -> List[Dict]:
        """
        Get suggestions for teacher intervention based on class analytics
        """
        suggestions = []
        
        avg_engagement = class_analytics.get('avg_engagement', 0)
        emotion_dist = class_analytics.get('emotion_distribution', {})
        behavior_dist = class_analytics.get('behavior_distribution', {})
        
        # Low engagement intervention
        if avg_engagement < 50:
            suggestions.append({
                'type': 'class_intervention',
                'priority': 'high',
                'message': 'Class engagement is low. Consider an interactive activity.',
                'action': 'group_activity'
            })
        
        # High confusion rate
        confused_count = emotion_dist.get('confused', 0) + behavior_dist.get('confused', 0)
        if confused_count > len(class_analytics.get('students', [])) * 0.3:
            suggestions.append({
                'type': 'content_adjustment',
                'priority': 'high',
                'message': 'Many students are confused. Consider reviewing the material.',
                'action': 'review_topic'
            })
        
        # High sleepiness
        sleepy_count = behavior_dist.get('sleepy', 0)
        if sleepy_count > 2:
            suggestions.append({
                'type': 'break_suggestion',
                'priority': 'medium',
                'message': 'Several students are sleepy. A short break might help.',
                'action': 'take_break'
            })
        
        return suggestions