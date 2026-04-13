from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .api_routes import router

app = FastAPI(title="AI Emotion Learning Platform")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)


@app.get("/")
def root():
    return {
        "message": "AI Emotion Backend Running",
        "status": "success"
    }