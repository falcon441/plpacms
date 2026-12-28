from django.urls import path

from . import views

urlpatterns = [
    path("register/send-code", views.SendCode.as_view()),
    path("register/verify-code", views.VerifyCode.as_view()),
    path("register", views.Register.as_view()),
]
