from django.urls import re_path

from . import consumers

websocket_urlpatterns = [
    # The client only sends the OTHER user's id; the server builds the room.
    re_path(r"^ws/chat/(?P<other_id>\d+)/$", consumers.ChatConsumer.as_asgi()),
]
