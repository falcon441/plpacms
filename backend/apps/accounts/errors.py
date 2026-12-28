"""Every error leaves as {"message": ..., "field": ...}, which is what the screens read."""
from rest_framework.response import Response
from rest_framework.views import exception_handler


class Problem(Exception):
    def __init__(self, message, field=None, status=400):
        super().__init__(message)
        self.message, self.field, self.status = message, field, status


def handle(exc, context):
    if isinstance(exc, Problem):
        return Response({"message": exc.message, "field": exc.field}, status=exc.status)
    response = exception_handler(exc, context)
    if response is not None:
        response.data = {"message": str(response.data.get("detail", "That request was not understood.")), "field": None}
    return response
