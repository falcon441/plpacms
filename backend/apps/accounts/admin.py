from django.conf import settings
from django.contrib import admin
from django.core.exceptions import PermissionDenied
from django.http import FileResponse, Http404
from django.urls import reverse
from django.utils.html import format_html

from .models import CnicDocument, User


CONTENT_TYPES = {".jpg": "image/jpeg", ".png": "image/png", ".pdf": "application/pdf"}


def cnic_file(request, pk):
    """Only staff with the right to see CNIC documents. The path comes from the database, never from the address."""
    if not request.user.has_perm("accounts.view_cnicdocument"):
        raise PermissionDenied
    document = CnicDocument.objects.filter(pk=pk).first()
    path = document and settings.PRIVATE_UPLOADS / document.file_name
    if not path or not path.is_file():
        raise Http404
    return FileResponse(path.open("rb"), content_type=CONTENT_TYPES.get(path.suffix, "application/octet-stream"))


class CnicInline(admin.TabularInline):
    model = CnicDocument
    extra = 0
    can_delete = False
    fields = ["side", "open_file", "number_matched", "name_matched"]
    readonly_fields = fields

    @admin.display(description="File")
    def open_file(self, document):
        return format_html('<a href="{}" target="_blank">Open photo</a>', reverse("cnic-file", args=[document.pk]))

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ["email", "first_name", "last_name", "cnic", "status", "created_at"]
    list_filter = ["status"]
    search_fields = ["email", "cnic", "mobile"]
    fields = ["email", "first_name", "last_name", "mobile", "cnic", "status", "is_active", "created_at"]
    readonly_fields = ["email", "cnic", "created_at"]
    inlines = [CnicInline]

    def has_add_permission(self, request):
        return False
