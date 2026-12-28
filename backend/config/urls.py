from django.contrib import admin
from django.urls import include, path

from apps.accounts.admin import cnic_file

urlpatterns = [
    path("admin/cnic/<int:pk>/", admin.site.admin_view(cnic_file), name="cnic-file"),
    path("admin/", admin.site.urls),
    path("api/", include("apps.accounts.urls")),
]
