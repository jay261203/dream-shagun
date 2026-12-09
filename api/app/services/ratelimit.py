"""Limits on how often replies, messages and gift notes can be sent.

Two limits work together. One is per visitor address and per invitation; it is generous because many guests share
an address (mobile networks, a venue's Wi-Fi). The other is a ceiling for the whole invitation, so a script using
many addresses cannot flood it. Both live in this server's memory: they reset on restart and are not shared between
servers, which is enough to stop floods but is not a security boundary.

The visitor's address comes from the web app in X-Forwarded-For. When API_PROXY_SECRET is set, that header is
believed only from a caller that also sends the secret, so calling the API directly cannot pick a fresh address.
"""

import hmac
import time
from collections import defaultdict, deque
from collections.abc import Callable
from typing import Annotated

from fastapi import Depends, Request

from app.config import Settings, get_settings

PROXY_SECRET_HEADER = "x-proxy-secret"


def visitor_address(request: Request, config: Annotated[Settings, Depends(get_settings)]) -> str:
    """Who to count this request against."""
    secret = config.api_proxy_secret
    trusted = not secret or hmac.compare_digest(request.headers.get(PROXY_SECRET_HEADER, "").encode(), secret.encode())
    forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip() if trusted else ""
    return forwarded or (request.client.host if request.client else "unknown")


Visitor = Annotated[str, Depends(visitor_address)]


class RateLimiter:
    def __init__(self, limit: int, window_seconds: float, clock: Callable[[], float] = time.monotonic, ceiling: int | None = None):
        self.limit, self.window, self.clock, self.ceiling = limit, window_seconds, clock, ceiling
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def _recent(self, key: str, now: float) -> deque[float]:
        hits = self._hits[key]
        while hits and now - hits[0] >= self.window:
            hits.popleft()
        return hits

    def allow(self, key: str, group: str | None = None) -> bool:
        """True and counted if under both limits; False (not counted) if over. `group` is what the ceiling covers."""
        now = self.clock()
        hits = self._recent(key, now)
        shared = self._recent(f"all|{group}", now) if self.ceiling and group else None
        if len(hits) >= self.limit or (shared is not None and len(shared) >= self.ceiling):
            return False
        hits.append(now)
        if shared is not None:
            shared.append(now)
        # Forget visitors who have gone quiet so the table cannot grow without end.
        if len(self._hits) > 5000:
            for stale in [k for k, v in self._hits.items() if not v or now - v[-1] >= self.window]:
                del self._hits[stale]
        return True


# Per ten minutes. The first number is one address (which may be a whole hall on one Wi-Fi), the ceiling is
# everyone together on one invitation (at most 800 guests).
rsvp_limiter = RateLimiter(limit=60, window_seconds=600, ceiling=600)
gift_limiter = RateLimiter(limit=20, window_seconds=600, ceiling=200)
guestbook_limiter = RateLimiter(limit=30, window_seconds=600, ceiling=300)
