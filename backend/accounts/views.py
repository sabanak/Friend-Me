from rest_framework.generics import GenericAPIView, RetrieveAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from .serializers import (
    UserRegistrationSerializer,
    UserLoginSerializer,
    CustomUserSerializer,
    MessageRequestSerializer,
    FriendRequestSerializer,
    ChatMessageSerializer,
    SimpleChatMessageSerializer,
)
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.response import Response
from rest_framework import status
from .models import CustomUser, MessageRequest, Friendship, ChatMessage
from rest_framework.views import APIView
from django.db.models import Q
from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404


class UserRegistrationAPIView(GenericAPIView):
    permission_classes = (AllowAny,)
    serializer_class = UserRegistrationSerializer

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        token = RefreshToken.for_user(user)
        data = serializer.data
        data["tokens"] = {"refresh": str(token), "access": str(token.access_token)}
        return Response(data, status=status.HTTP_201_CREATED)


class UserLoginAPIView(GenericAPIView):
    permission_classes = (AllowAny,)
    serializer_class = UserLoginSerializer

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data
        serializer = CustomUserSerializer(user)
        token = RefreshToken.for_user(user)
        data = serializer.data
        data["tokens"] = {"refresh": str(token), "access": str(token.access_token)}
        return Response(data, status=status.HTTP_200_OK)


class UserLogoutAPIView(GenericAPIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, *args, **kwargs):
        try:
            refresh_token = request.data["refresh"]
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response(status=status.HTTP_205_RESET_CONTENT)
        except Exception as e:
            return Response(status=status.HTTP_400_BAD_REQUEST)


class UserInfoAPIView(RetrieveAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = CustomUserSerializer

    def get_object(self):
        return self.request.user


class UserListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        # Find all users who are involved in a PENDING or ACCEPTED request
        involved_user_ids = MessageRequest.objects.filter(
            Q(sender=user) | Q(receiver=user), status__in=["pending", "accepted"]
        ).values_list("sender", "receiver")

        # Flatten the pairs into a unique set of user IDs to block
        blocked_ids = set()
        for sender_id, receiver_id in involved_user_ids:
            if sender_id != user.id:
                blocked_ids.add(sender_id)
            if receiver_id != user.id:
                blocked_ids.add(receiver_id)

        # Exclude current user and blocked users
        users = CustomUser.objects.exclude(id=user.id).exclude(id__in=blocked_ids)

        serializer = CustomUserSerializer(users, many=True)
        return Response(serializer.data)


# class MessageRequestView(APIView):
#     permission_classes = [IsAuthenticated]

#     def post(self, request):
#         receiver_id = request.data.get("receiver_id")
#         try:
#             receiver = CustomUser.objects.get(id=receiver_id)
#             sender = request.user
#             # Save this message request to a model, or just simulate for now
#             # e.g., MessageRequest.objects.create(sender=sender, receiver=receiver)

#             return Response({"message": f"Message request sent to {receiver.username}"})
#         except CustomUser.DoesNotExist:
#             return Response({"error": "User not found"}, status=404)


class MessageRequestView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        receiver_id = request.data.get("receiver_id")
        try:
            receiver = CustomUser.objects.get(id=receiver_id)
            sender = request.user

            if sender == receiver:
                return Response({"error": "You cannot message yourself."}, status=400)

            # Check if a pending request already exists
            if MessageRequest.objects.filter(
                sender=sender, receiver=receiver, status="pending"
            ).exists():
                return Response(
                    {"error": "You have already sent a request to this user."},
                    status=400,
                )

            request_obj = MessageRequest.objects.create(
                sender=sender, receiver=receiver
            )
            serializer = MessageRequestSerializer(request_obj)
            return Response(serializer.data, status=201)
        except CustomUser.DoesNotExist:
            return Response({"error": "User not found"}, status=404)


class IncomingMessageRequestsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        requests = MessageRequest.objects.filter(
            receiver=request.user, status="pending"
        )
        serializer = MessageRequestSerializer(requests, many=True)
        return Response(serializer.data)


# class RespondToMessageRequestView(APIView):
#     permission_classes = [IsAuthenticated]

#     def patch(self, request, pk):
#         status_choice = request.data.get("status")
#         if status_choice not in ["accepted", "rejected"]:
#             return Response({"error": "Invalid status"}, status=400)


#         try:
#             msg_request = MessageRequest.objects.get(id=pk, receiver=request.user)
#             msg_request.status = status_choice
#             msg_request.save()
#             return Response({"message": f"Request {status_choice}."})
#         except MessageRequest.DoesNotExist:
#             return Response({"error": "Request not found"}, status=404)
class RespondToMessageRequestView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic  # Ensure both operations succeed or fail together
    def patch(self, request, pk):
        status_choice = request.data.get("status")
        if status_choice not in ["accepted", "rejected"]:
            return Response(
                {"error": "Invalid status"}, status=status.HTTP_400_BAD_REQUEST
            )

        try:
            msg_request = get_object_or_404(
                MessageRequest, id=pk, receiver=request.user
            )

            if msg_request.status != "pending":
                return Response(
                    {"error": "This request is no longer pending."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            msg_request.status = status_choice
            msg_request.save()

            if status_choice == "accepted":
                sender = msg_request.sender
                receiver = msg_request.receiver
                try:
                    # Create friendship where the sender is user1 and receiver is user2
                    Friendship.objects.create(user1=sender, user2=receiver)
                    # Create friendship where the receiver is user1 and sender is user2
                    Friendship.objects.create(user1=receiver, user2=sender)
                    return Response(
                        {
                            "message": f"Request accepted. You are now friends with {sender.username}."
                        }
                    )
                except IntegrityError:
                    return Response(
                        {
                            "error": "Could not establish friendship (potential duplicate)."
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )
            else:
                return Response({"message": "Request rejected."})

        except MessageRequest.DoesNotExist:
            return Response(
                {"error": "Request not found"}, status=status.HTTP_404_NOT_FOUND
            )


class FriendListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        friendships = Friendship.objects.filter(Q(user1=user) | Q(user2=user))
        friends = set()
        for friendship in friendships:
            if friendship.user1 == user:
                friends.add(friendship.user2)
            else:
                friends.add(friendship.user1)

        serializer = CustomUserSerializer(friends, many=True)
        return Response(serializer.data)


class SendFriendRequestView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = FriendRequestSerializer

    def post(self, request):
        serializer = self.serializer_class(data=request.data)
        if serializer.is_valid():
            try:
                friend_to_add = CustomUser.objects.get(
                    id=serializer.validated_data["user_id"]
                )
            except CustomUser.DoesNotExist:
                return Response(
                    {"error": "User not found."}, status=status.HTTP_404_NOT_FOUND
                )

            if request.user == friend_to_add:
                return Response(
                    {"error": "You cannot add yourself as a friend."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Check if a friendship already exists (order doesn't matter)
            if (
                Friendship.objects.filter(
                    user1=request.user, user2=friend_to_add
                ).exists()
                or Friendship.objects.filter(
                    user1=friend_to_add, user2=request.user
                ).exists()
            ):
                return Response(
                    {"error": "Friendship already exists."},
                    status=status.HTTP_409_CONFLICT,
                )

            try:
                Friendship.objects.create(user1=request.user, user2=friend_to_add)
                return Response(
                    {"message": f"Friend request sent to {friend_to_add.email}."},
                    status=status.HTTP_201_CREATED,
                )
            except IntegrityError:
                return Response(
                    {"error": "Could not create friendship."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class RemoveFriendView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = FriendRequestSerializer

    def post(self, request):
        serializer = self.serializer_class(data=request.data)
        if serializer.is_valid():
            friend_to_remove_id = serializer.validated_data["user_id"]
            try:
                friend_to_remove = CustomUser.objects.get(id=friend_to_remove_id)
            except CustomUser.DoesNotExist:
                return Response(
                    {"error": "User not found."}, status=status.HTTP_404_NOT_FOUND
                )

            deleted_count = Friendship.objects.filter(
                (
                    Q(user1=request.user, user2=friend_to_remove)
                    | Q(user1=friend_to_remove, user2=request.user)
                )
            ).delete()[0]

            if deleted_count > 0:
                return Response(
                    {"message": f"Removed {friend_to_remove.email} from friends."},
                    status=status.HTTP_200_OK,
                )
            else:
                return Response(
                    {"error": "Friendship not found."}, status=status.HTTP_404_NOT_FOUND
                )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class SendMessageView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = ChatMessageSerializer

    def post(self, request, format=None):
        serializer = self.serializer_class(data=request.data)
        if serializer.is_valid():
            serializer.save(sender=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class GetMessagesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, other_username, format=None):
        current_user = request.user
        try:
            other_user = CustomUser.objects.get(username=other_username)
            messages = ChatMessage.objects.filter(
                Q(sender=current_user, receiver=other_user)
                | Q(sender=other_user, receiver=current_user)
            ).order_by("timestamp")
            serializer = SimpleChatMessageSerializer(messages, many=True)
            return Response(serializer.data)
        except CustomUser.DoesNotExist:
            return Response(
                {"error": "User not found."}, status=status.HTTP_404_NOT_FOUND
            )
