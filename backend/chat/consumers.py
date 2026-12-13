from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from django.db.models import Q

from accounts.models import ChatMessage, Friendship

MAX_MESSAGE_LENGTH = 2000

# Custom close codes the frontend can use to decide whether to reconnect
CLOSE_UNAUTHENTICATED = 4401
CLOSE_FORBIDDEN = 4403


class ChatConsumer(AsyncJsonWebsocketConsumer):
    """
    One-to-one chat. The room is derived on the server from the
    authenticated user's id and the other user's id, so a client can
    never join a conversation it is not part of.

    Client -> server:
        {"type": "message", "message": "hello"}
        {"type": "typing"}

    Server -> client:
        {"type": "message", "id": 1, "message": "...", "sender": "alice",
         "sender_id": 3, "timestamp": "2025-01-01T10:00:00+00:00"}
        {"type": "typing", "sender": "alice", "sender_id": 3}
    """

    async def connect(self):
        self.user = self.scope.get("user")
        self.group_name = None

        if not self.user or not self.user.is_authenticated:
            await self.close(code=CLOSE_UNAUTHENTICATED)
            return

        self.other_id = int(self.scope["url_route"]["kwargs"]["other_id"])

        if self.other_id == self.user.id or not await self.are_friends(
            self.user.id, self.other_id
        ):
            await self.close(code=CLOSE_FORBIDDEN)
            return

        low, high = sorted([self.user.id, self.other_id])
        self.group_name = f"chat_{low}_{high}"

        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        if self.group_name:
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive_json(self, content, **kwargs):
        event_type = content.get("type", "message")

        if event_type == "typing":
            await self.channel_layer.group_send(
                self.group_name,
                {
                    "type": "chat.typing",
                    "sender": self.user.username,
                    "sender_id": self.user.id,
                },
            )
            return

        if event_type != "message":
            return

        text = (content.get("message") or "").strip()
        if not text or len(text) > MAX_MESSAGE_LENGTH:
            return

        saved = await self.save_message(self.user.id, self.other_id, text)

        await self.channel_layer.group_send(
            self.group_name,
            {
                "type": "chat.message",
                "id": saved["id"],
                "message": text,
                "sender": self.user.username,
                "sender_id": self.user.id,
                "timestamp": saved["timestamp"],
            },
        )

    # ---- group event handlers ------------------------------------------

    async def chat_message(self, event):
        await self.send_json(
            {
                "type": "message",
                "id": event["id"],
                "message": event["message"],
                "sender": event["sender"],
                "sender_id": event["sender_id"],
                "timestamp": event["timestamp"],
            }
        )

    async def chat_typing(self, event):
        # Don't echo my own typing back to me
        if event["sender_id"] == self.user.id:
            return
        await self.send_json(
            {
                "type": "typing",
                "sender": event["sender"],
                "sender_id": event["sender_id"],
            }
        )

    # ---- database helpers ----------------------------------------------

    @database_sync_to_async
    def are_friends(self, a, b):
        return Friendship.objects.filter(
            Q(user1_id=a, user2_id=b) | Q(user1_id=b, user2_id=a)
        ).exists()

    @database_sync_to_async
    def save_message(self, sender_id, receiver_id, text):
        msg = ChatMessage.objects.create(
            sender_id=sender_id, receiver_id=receiver_id, message=text
        )
        return {"id": msg.id, "timestamp": msg.timestamp.isoformat()}
