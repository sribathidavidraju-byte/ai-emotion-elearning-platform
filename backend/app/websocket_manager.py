from collections import defaultdict
from fastapi import WebSocket


class WebSocketManager:
    def __init__(self):
        self.classrooms = defaultdict(list)

    async def connect(self, class_id: str, websocket: WebSocket):
        await websocket.accept()
        self.classrooms[class_id].append(websocket)

    def disconnect(self, class_id: str, websocket: WebSocket):
        if class_id in self.classrooms:
            if websocket in self.classrooms[class_id]:
                self.classrooms[class_id].remove(websocket)

    async def broadcast(self, class_id: str, message: dict):
        if class_id not in self.classrooms:
            return

        dead_connections = []

        for connection in self.classrooms[class_id]:
            try:
                await connection.send_json(message)
            except Exception:
                dead_connections.append(connection)

        for connection in dead_connections:
            self.disconnect(class_id, connection)

    async def send_to_others(
        self,
        class_id: str,
        sender: WebSocket,
        message: dict
    ):
        if class_id not in self.classrooms:
            return

        for connection in self.classrooms[class_id]:
            if connection != sender:
                try:
                    await connection.send_json(message)
                except Exception:
                    pass


manager = WebSocketManager()