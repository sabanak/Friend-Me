import os
import django
from django.core.asgi import get_asgi_application
from channels.routing import ProtocolTypeRouter, URLRouter
from chat.middleware import JWTAuthMiddleware

# Setup environment before importing anything Django-dependent
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "backend.settings")
django.setup()  # Ensure apps are loaded before accessing models

# Import after Django is initialized
from chat import routing  # or from backend.chat import routing, if needed

application = ProtocolTypeRouter(
    {
        "http": get_asgi_application(),
        "websocket": JWTAuthMiddleware(URLRouter(routing.websocket_urlpatterns)),
    }
)
