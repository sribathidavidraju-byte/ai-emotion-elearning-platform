from textblob import TextBlob
from typing import Dict, List
import logging

logger = logging.getLogger(__name__)

class SentimentAnalyzer:
    """
    NLP-based sentiment analysis for student text input
    Optional feature to complement facial emotion detection
    """
    
    def __init__(self):
        self.sentiment_history = {}
        logger.info("Sentiment Analyzer initialized")
    
    def analyze_text(self, text: str, student_id: str = None) -> Dict:
        """
        Analyze sentiment of text input
        Returns sentiment polarity and subjectivity
        """
        try:
            blob = TextBlob(text)
            polarity = blob.sentiment.polarity  # -1 to 1
            subjectivity = blob.sentiment.subjectivity  # 0 to 1
            
            # Classify sentiment
            if polarity > 0.1:
                sentiment = 'positive'
            elif polarity < -0.1:
                sentiment = 'negative'
            else:
                sentiment = 'neutral'
            
            # Detect confusion/frustration in text
            confusion_keywords = ['confused', 'don\'t understand', 'difficult', 
                                 'hard', 'struggling', 'lost', 'help']
            frustration_keywords = ['frustrated', 'annoying', 'stupid', 'hate',
                                   'worst', 'terrible', 'giving up']
            
            text_lower = text.lower()
            has_confusion = any(kw in text_lower for kw in confusion_keywords)
            has_frustration = any(kw in text_lower for kw in frustration_keywords)
            
            result = {
                'text': text,
                'sentiment': sentiment,
                'polarity': polarity,
                'subjectivity': subjectivity,
                'indicators': {
                    'confusion': has_confusion,
                    'frustration': has_frustration
                },
                'confidence': abs(polarity)
            }
            
            # Store history
            if student_id:
                if student_id not in self.sentiment_history:
                    self.sentiment_history[student_id] = []
                self.sentiment_history[student_id].append(result)
            
            return result
            
        except Exception as e:
            logger.error(f"Sentiment analysis error: {e}")
            return {
                'text': text,
                'sentiment': 'neutral',
                'polarity': 0,
                'subjectivity': 0,
                'error': str(e)
            }
    
    def analyze_chat_history(self, messages: List[Dict]) -> Dict:
        """
        Analyze entire chat history for patterns
        """
        if not messages:
            return {'overall_sentiment': 'neutral', 'trend': 'stable'}
        
        sentiments = []
        for msg in messages:
            result = self.analyze_text(msg.get('text', ''), msg.get('student_id'))
            sentiments.append(result['polarity'])
        
        avg_sentiment = sum(sentiments) / len(sentiments)
        
        # Determine trend
        if len(sentiments) >= 3:
            first_half = sum(sentiments[:len(sentiments)//2]) / (len(sentiments)//2)
            second_half = sum(sentiments[len(sentiments)//2:]) / (len(sentiments) - len(sentiments)//2)
            
            if second_half < first_half - 0.2:
                trend = 'declining'
            elif second_half > first_half + 0.2:
                trend = 'improving'
            else:
                trend = 'stable'
        else:
            trend = 'insufficient_data'
        
        return {
            'overall_sentiment': 'positive' if avg_sentiment > 0.1 else 
                                'negative' if avg_sentiment < -0.1 else 'neutral',
            'average_polarity': avg_sentiment,
            'trend': trend,
            'message_count': len(messages)
        }
    
    def combine_with_facial_emotion(self, text_sentiment: Dict, 
                                    facial_emotion: str) -> Dict:
        """
        Combine text sentiment with facial emotion for better accuracy
        """
        # Weight facial emotion higher (0.7) than text (0.3)
        facial_confidence = 0.7
        text_confidence = 0.3
        
        # Map facial emotions to sentiment scores
        facial_scores = {
            'happy': 1.0,
            'neutral': 0.0,
            'surprised': 0.2,
            'confused': -0.3,
            'frustrated': -0.8,
            'angry': -1.0,
            'sad': -0.7,
            'fear': -0.6
        }
        
        facial_score = facial_scores.get(facial_emotion, 0)
        text_score = text_sentiment.get('polarity', 0)
        
        combined_score = (facial_score * facial_confidence + 
                         text_score * text_confidence)
        
        # Determine combined sentiment
        if combined_score > 0.2:
            combined_sentiment = 'positive'
        elif combined_score < -0.2:
            combined_sentiment = 'negative'
        else:
            combined_sentiment = 'neutral'
        
        # Detect mismatch (e.g., smiling but saying negative things)
        mismatch = (facial_score > 0.3 and text_score < -0.3) or \
                   (facial_score < -0.3 and text_score > 0.3)
        
        return {
            'combined_score': combined_score,
            'combined_sentiment': combined_sentiment,
            'facial_emotion': facial_emotion,
            'text_sentiment': text_sentiment.get('sentiment'),
            'mismatch_detected': mismatch,
            'confidence': min(text_sentiment.get('confidence', 0) + 0.3, 1.0)
        }