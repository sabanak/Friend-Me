from django.contrib import admin
from .models import CustomUser
from .forms import CustomUserChangeForm, CustomUserCreationForm
from django.contrib.auth.admin import UserAdmin
from .models import MessageRequest, Friendship, ChatMessage


@admin.register(CustomUser)
class CustomAdminUser(UserAdmin):
    add_form = CustomUserCreationForm
    form = CustomUserChangeForm

    model = CustomUser


admin.site.register(MessageRequest)
admin.site.register(Friendship)
admin.site.register(ChatMessage)
