"""R1-2 (DS-49): shared addresses are not blocked, and the address cannot be faked by calling the API directly."""

from starlette.requests import Request

from app.config import Settings
from app.services.ratelimit import RateLimiter, rsvp_limiter, visitor_address


def request(headers: dict[str, str], peer: str = "10.0.0.9") -> Request:
    return Request({"type": "http", "headers": [(k.lower().encode(), v.encode()) for k, v in headers.items()], "client": (peer, 1234)})


def settings(secret: str = "") -> Settings:
    return Settings(api_proxy_secret=secret)


def test_without_a_secret_configured_the_forwarded_address_is_used():
    assert visitor_address(request({"x-forwarded-for": "1.2.3.4, 5.6.7.8"}), settings()) == "1.2.3.4"


def test_with_a_secret_the_forwarded_address_is_believed_only_with_it():
    ours = request({"x-forwarded-for": "1.2.3.4", "x-proxy-secret": "s3cret"})
    assert visitor_address(ours, settings("s3cret")) == "1.2.3.4"
    for headers in ({"x-forwarded-for": "1.2.3.4"}, {"x-forwarded-for": "1.2.3.4", "x-proxy-secret": "wrong"}):
        assert visitor_address(request(headers), settings("s3cret")) == "10.0.0.9"


def test_a_hall_on_one_wifi_can_all_reply():
    limiter = RateLimiter(limit=rsvp_limiter.limit, window_seconds=rsvp_limiter.window, ceiling=rsvp_limiter.ceiling)
    assert all(limiter.allow("venue|meera-and-dev", group="meera-and-dev") for _ in range(50))


def test_the_ceiling_covers_every_address_of_one_invitation_only():
    now = [0.0]
    limiter = RateLimiter(limit=5, window_seconds=10, clock=lambda: now[0], ceiling=3)
    assert all(limiter.allow(f"{n}|a", group="a") for n in range(3))
    assert not limiter.allow("new-address|a", group="a")
    assert limiter.allow("new-address|b", group="b")
    now[0] = 10.0
    assert limiter.allow("new-address|a", group="a")
