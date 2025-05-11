import os
import django
from django.core.asgi import get_asgi_application
from channels.routing import ProtocolTypeRouter, URLRouter
from backend.chat.routing import websocket_urlpatterns
from backend.chat.middleware import JWTAuthMiddleware

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "backend.settings")
django.setup()  # Ensure apps are loaded before accessing models

import backend.chat.routing

application = ProtocolTypeRouter(
    {
        "http": get_asgi_application(),
        "websocket": JWTAuthMiddleware(
            URLRouter(backend.chat.routing.websocket_urlpatterns)
        ),
    }
)
