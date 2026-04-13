# Build and start all services
docker-compose up --build

# Or run backend only
cd backend
pip install -r requirements.txt
uvicorn app.main:socket_app --reload

# Run frontend only
cd frontend
npm install
npm start

# Load Chrome Extension
# 1. Open chrome://extensions/
# 2. Enable Developer mode
# 3. Load unpacked -> select chrome-extension folder