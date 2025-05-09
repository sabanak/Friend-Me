from rest_framework import serializers
from django.contrib.auth import authenticate
from .models import CustomUser, MessageRequest, Friendship, ChatMessage


class CustomUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = ("id", "username", "email")


class UserRegistrationSerializer(serializers.ModelSerializer):
    password1 = serializers.CharField(write_only=True)
    password2 = serializers.CharField(write_only=True)

    class Meta:
        model = CustomUser
        fields = ("id", "username", "email", "password1", "password2")
        extra_kwargs = {"password": {"write_only": True}}

    def validate(self, attrs):
        if attrs["password1"] != attrs["password2"]:
            raise serializers.ValidationError("Passwords do not match!")

        password = attrs.get("password1", "")
        if len(password) < 8:
            raise serializers.ValidationError(
                "Passwords must be at least 8 characters!"
            )

        return attrs

    def create(self, validated_data):
        password = validated_data.pop("password1")
        validated_data.pop("password2")

        return CustomUser.objects.create_user(password=password, **validated_data)


class UserLoginSerializer(serializers.Serializer):
    email = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, data):
        user = authenticate(**data)
        if user and user.is_active:
            return user
        raise serializers.ValidationError("Incorrect Credentials!")


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = ["id", "username", "email"]


# class MessageRequestSerializer(serializers.Serializer):
#     receiver_id = serializers.IntegerField()


class MessageRequestSerializer(serializers.ModelSerializer):
    sender = CustomUserSerializer(read_only=True)
    receiver = CustomUserSerializer(read_only=True)

    class Meta:
        model = MessageRequest
        fields = ["id", "sender", "receiver", "status", "timestamp"]


class FriendshipSerializer(serializers.ModelSerializer):
    user1_email = serializers.EmailField(source="user1.email", read_only=True)
    user2_email = serializers.EmailField(source="user2.email", read_only=True)

    class Meta:
        model = Friendship
        fields = ["id", "user1", "user2", "user1_email", "user2_email", "created_at"]
        read_only_fields = ["id", "created_at", "user1_email", "user2_email"]


class FriendRequestSerializer(serializers.Serializer):
    user_id = serializers.IntegerField()


class ChatMessageSerializer(serializers.ModelSerializer):
    sender_username = serializers.CharField(source="sender.username", read_only=True)
    receiver_username = serializers.CharField(
        source="receiver.username", write_only=True
    )  # We'll use this for sending
    timestamp = serializers.DateTimeField(format="%Y-%m-%d %H:%M:%S", read_only=True)

    class Meta:
        model = ChatMessage
        fields = [
            "id",
            "sender",
            "sender_username",
            "receiver_username",
            "message",
            "timestamp",
        ]
        read_only_fields = ["id", "sender", "timestamp"]  # Sender is set on the backend

    def create(self, validated_data):
        # The sender is set in the view, so we exclude it from the serializer's create method
        validated_data.pop("sender", None)

        receiver_username = validated_data.pop("receiver_username")
        try:
            receiver = CustomUser.objects.get(username=receiver_username)
            chat_message = ChatMessage.objects.create(
                receiver=receiver, **validated_data
            )
            return chat_message
        except CustomUser.DoesNotExist:
            raise serializers.ValidationError("Recipient username is invalid.")


class SimpleChatMessageSerializer(serializers.ModelSerializer):
    sender = serializers.CharField(source="sender.username", read_only=True)
    receiver = serializers.CharField(source="receiver.username", read_only=True)
    timestamp = serializers.DateTimeField(format="%Y-%m-%d %H:%M:%S", read_only=True)

    class Meta:
        model = ChatMessage
        fields = ["sender", "receiver", "message", "timestamp"]
