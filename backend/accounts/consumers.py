import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth.models import AnonymousUser
from accounts.models import CustomUser, MessageRequest  # Adjust import if needed
from django.db.models import Q
import logging

logger = logging.getLogger(__name__)


class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        try:
            self.user = self.scope["user"]
            other_username = self.scope["url_route"]["kwargs"]["other_username"]
            self.other_user = await self.get_user(other_username)

            if not self.user.is_authenticated:
                logger.warning(
                    f"Anonymous user tried to connect to chat with {other_username}"
                )
                await self.close()
                return

            if not self.other_user:
                logger.warning(f"User {other_username} not found.")
                await self.close()
                return

            # Only allow if users have accepted request
            allowed = await self.chat_allowed(self.user, self.other_user)
            if not allowed:
                logger.warning(
                    f"Chat not allowed between {self.user.username} and {other_username}"
                )
                await self.close()
                return

            sorted_users = sorted([self.user.username, other_username])
            self.room_name = f"chat_{sorted_users[0]}_{sorted_users[1]}"
            await self.channel_layer.group_add(self.room_name, self.channel_name)
            await self.accept()
            logger.info(
                f"WebSocket connected for user {self.user.username} with {other_username} in room {self.room_name}"
            )
        except Exception as e:
            logger.error(f"Error during WebSocket connection: {e}")
            await self.close()

    async def disconnect(self, close_code):
        try:
            await self.channel_layer.group_discard(self.room_name, self.channel_name)
            logger.info(
                f"WebSocket disconnected for user {self.user.username} from room {self.room_name}, code: {close_code}"
            )
        except AttributeError:
            # Handle cases where connect might have failed and room_group_name is not set
            logger.warning("WebSocket disconnected before full connection.")
        except Exception as e:
            logger.error(f"Error during WebSocket disconnection: {e}")

    async def receive(self, text_data):
        try:
            data = json.loads(text_data)
            message = data["message"]
            sender = self.user.username

            await self.channel_layer.group_send(
                self.room_name,
                {"type": "chat_message", "message": message, "sender": sender},
            )
            logger.info(
                f"Received message from {sender} to {self.room_name}: {message}"
            )
        except json.JSONDecodeError:
            logger.error(f"Invalid JSON received: {text_data}")
        except KeyError:
            logger.error("Missing 'message' key in received JSON.")
        except AttributeError:
            logger.error(
                "WebSocket received data before connection was fully established."
            )
        except Exception as e:
            logger.error(f"Error during WebSocket receive: {e}")

    async def chat_message(self, event):
        try:
            message = event["message"]
            sender = event["sender"]
            await self.send(
                text_data=json.dumps({"message": message, "sender": sender})
            )
            logger.info(
                f"Sent message from {sender} to WebSocket for {self.user.username}"
            )
        except Exception as e:
            logger.error(f"Error during chat_message event handling: {e}")

    @database_sync_to_async
    def get_user(self, username):
        try:
            return CustomUser.objects.get(username=username)
        except CustomUser.DoesNotExist:
            return None

    @database_sync_to_async
    def chat_allowed(self, user1, user2):
        return MessageRequest.objects.filter(
            (Q(sender=user1) & Q(receiver=user2))
            | (Q(sender=user2) & Q(receiver=user1)),
            status="accepted",
        ).exists()
