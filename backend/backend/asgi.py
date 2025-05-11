import os
from django.core.asgi import get_asgi_application
from channels.routing import ProtocolTypeRouter, URLRouter
from backend.chat.routing import websocket_urlpatterns
from backend.chat.middleware import JWTAuthMiddleware
import backend.chat.routing

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "backend.settings")

application = ProtocolTypeRouter(
    {
        "http": get_asgi_application(),
        "websocket": JWTAuthMiddleware(
            URLRouter(backend.chat.routing.websocket_urlpatterns)
        ),
    }
)
