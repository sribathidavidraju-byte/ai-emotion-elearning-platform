// MongoDB initialization script

db = db.getSiblingDB('emotion_elearning');

// Create collections
db.createCollection('students');
db.createCollection('sessions');
db.createCollection('analytics');
db.createCollection('alerts');

// Create indexes
db.students.createIndex({ "student_id": 1 }, { unique: true });
db.students.createIndex({ "session_id": 1 });
db.students.createIndex({ "timestamp": -1 });

db.sessions.createIndex({ "session_id": 1 }, { unique: true });
db.sessions.createIndex({ "teacher_id": 1 });
db.sessions.createIndex({ "is_active": 1 });

db.analytics.createIndex({ "session_id": 1, "timestamp": -1 });
db.alerts.createIndex({ "session_id": 1, "timestamp": -1 });
db.alerts.createIndex({ "acknowledged": 1 });

// Insert sample data for testing
db.sessions.insertOne({
  session_id: "demo-session",
  teacher_id: "teacher-001",
  mode: "elearning",
  subject: "Mathematics",
  start_time: new Date(),
  is_active: true,
  students: []
});

print('Database initialized successfully');