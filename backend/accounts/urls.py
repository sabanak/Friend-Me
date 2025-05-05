from django.urls import path
from .views import (
    UserRegistrationAPIView,
    UserLoginAPIView,
    UserLogoutAPIView,
    UserInfoAPIView,
    UserListView,
    MessageRequestView,
    IncomingMessageRequestsView,
    RespondToMessageRequestView,
    FriendListView,
    SendFriendRequestView,
    RemoveFriendView,
    SendMessageView,
    GetMessagesView,
)
from rest_framework_simplejwt.views import TokenRefreshView

urlpatterns = [
    path("register/", UserRegistrationAPIView.as_view(), name="register-user"),
    path("login/", UserLoginAPIView.as_view(), name="login-user"),
    path("logout/", UserLogoutAPIView.as_view(), name="logout-user"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("user/", UserInfoAPIView.as_view(), name="user-info"),
    path("users/", UserListView.as_view(), name="user-list"),
    path("message-request/", MessageRequestView.as_view(), name="message-request"),
    path(
        "message-requests/received/",
        IncomingMessageRequestsView.as_view(),
        name="incoming-requests",
    ),
    path(
        "message-requests/<int:pk>/respond/",
        RespondToMessageRequestView.as_view(),
        name="respond-request",
    ),
    path("friends/", FriendListView.as_view(), name="friend-list"),
    path(
        "friends/send-request/",
        SendFriendRequestView.as_view(),
        name="send-friend-request",
    ),
    path("friends/remove/", RemoveFriendView.as_view(), name="remove-friend"),
    path("send-message/", SendMessageView.as_view(), name="send-chat-message"),
    path(
        "messages/<str:other_username>/",
        GetMessagesView.as_view(),
        name="get-chat-messages",
    ),
]
