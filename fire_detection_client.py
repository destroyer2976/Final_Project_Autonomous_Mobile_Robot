import cv2
import asyncio
import websockets
import time
import json
import numpy as np
from relay_ctrl import RelayController

class FireDetectionClient:
    def __init__(self, ws_url="ws://192.168.0.210:8000/ws/detect/coordinates", 
                 fire_duration=0.5, fire_cooldown=2.0):
        self.ws_url = ws_url
        self.fire_duration = fire_duration
        self.fire_cooldown = fire_cooldown
        self.ws = None
        self.running = False
        self.connected = False
        self.last_fire_time = 0
        self.current_fire_coordinates = None

        try:
            self.relay_controller = RelayController()
            print("Relay controller initialized")
        except Exception as e:
            print(f"Failed to initialize relay controller: {e}")
            self.relay_controller = None

    async def connect(self):
        try:
            self.ws = await websockets.connect(self.ws_url, max_size=2**25)
            print(f"Connected to {self.ws_url}")
            self.connected = True
            return True
        except Exception as e:
            print(f"Connection error: {e}")
            self.connected = False
            return False

    def is_connected(self):
        return self.connected

    def get_fire_coordinates(self):
        return self.current_fire_coordinates

    def draw_fire_rectangle(self, frame, coordinates):
        if coordinates:
            try:
                x1, y1, x2, y2 = map(int, coordinates)
                cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 0, 255), 2)
                cv2.putText(frame, "FIRE DETECTED", (x1, y1-10),
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 255), 2)
            except Exception as e:
                print(f"Error drawing rectangle: {e}")

    def handle_fire_detection(self, coordinates):
        if self.relay_controller is None:
            return

        current_time = time.time()
        if current_time - self.last_fire_time > self.fire_cooldown:
            print(f"Firing at coordinates: {coordinates}")
            self.relay_controller.fire(self.fire_duration)
            self.last_fire_time = current_time

    async def process_frame(self, frame):
        try:
            # Encode frame to JPEG and convert to bytes
            _, buffer = cv2.imencode('.jpg', frame)
            jpg_bytes = buffer.tobytes()

            # Send frame to WebSocket server
            await self.ws.send(jpg_bytes)

            # Get response
            response = await self.ws.recv()

            if "Fire coordinates:" in response:
                coords_str = response.split("(")[1].split(")")[0]
                coordinates = [float(x.strip()) for x in coords_str.split(",")]
                self.current_fire_coordinates = coordinates
                self.draw_fire_rectangle(frame, coordinates)
                print(f"Fire detected at: {coordinates}")
                self.handle_fire_detection(coordinates)
            else:
                self.current_fire_coordinates = None

            return frame
        except Exception as e:
            print(f"Frame processing error: {e}")
            return frame

    async def stop(self):
        self.running = False
        await self.cleanup()
        return True

    async def cleanup(self):
        try:
            if self.ws is not None:
                await self.ws.close()
                self.ws = None
                self.connected = False
            if self.relay_controller is not None:
                self.relay_controller.cleanup()
            print("Fire detection resources cleaned up")
        except Exception as e:
            print(f"Error during cleanup: {e}")
