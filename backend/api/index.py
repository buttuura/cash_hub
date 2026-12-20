from server import app


_API_PREFIX = "/api"
_ROOT_PATHS = {"/docs", "/redoc", "/openapi.json", "/ws", "/product", "/static", "/uploads"}
_ROOT_PATH_PREFIXES = tuple(f"{path}/" for path in _ROOT_PATHS)


class VercelApiPrefixMiddleware:
    def __init__(self, application):
        self.application = application

    async def __call__(self, scope, receive, send):
        if scope["type"] == "http":
            path = scope.get("path", "/")
            is_api_path = path == _API_PREFIX or path.startswith(f"{_API_PREFIX}/")
            is_root_path = path in _ROOT_PATHS or path.startswith(_ROOT_PATH_PREFIXES)
            if not is_api_path and not is_root_path:
                scope = dict(scope)
                normalized_path = path if path.startswith("/") else f"/{path}"
                scope["path"] = f"{_API_PREFIX}{normalized_path}"

                raw_path = scope.get("raw_path")
                if raw_path is not None:
                    normalized_raw_path = raw_path if raw_path.startswith(b"/") else b"/" + raw_path
                    scope["raw_path"] = _API_PREFIX.encode("ascii") + normalized_raw_path

        await self.application(scope, receive, send)


app.add_middleware(VercelApiPrefixMiddleware)
