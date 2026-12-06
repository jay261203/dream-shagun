"""Suggest free link names when the one a family wanted is taken."""

from collections.abc import Callable, Iterable


def candidate_slugs(slug: str, year: int | None = None) -> list[str]:
    """Alternatives in the order we would offer them."""
    base = slug[:50].rstrip("-")
    out = [f"{base}-2", f"{base}-3"]
    if year:
        out.insert(0, f"{base}-{year}")
    return out


def suggest_free(slug: str, taken: Callable[[Iterable[str]], set[str]], year: int | None = None) -> list[str]:
    """Return up to two candidates that are not taken. `taken` looks up which of them already exist."""
    candidates = candidate_slugs(slug, year)
    used = taken(candidates)
    return [c for c in candidates if c not in used][:2]


def _plain(text: str) -> str:
    import re
    import unicodedata

    ascii_text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", ascii_text.lower()).strip("-")


def generate_slug(bride: str, groom: str, taken: Callable[[Iterable[str]], set[str]], year: int | None = None) -> str:
    """A free link name for a new invitation, from the first names ("riya-and-karan"). Names with no Latin letters give
    "invitation". If it is taken a year, then a number, then a random tail is added; the host can change it before publishing."""
    import secrets

    first = lambda name: _plain(name.split()[0]) if name.split() else ""  # noqa: E731
    b, g = first(bride), first(groom)
    base = f"{b}-and-{g}" if b and g else (b or g or "invitation")
    base = base[:50].rstrip("-")
    if len(base) < 3:
        base = "invitation"
    candidates = [base, *( [f"{base}-{year}"] if year else [] ), f"{base}-2", f"{base}-3"]
    used = taken(candidates)
    for c in candidates:
        if c not in used:
            return c
    while True:
        c = f"{base}-{secrets.token_hex(2)}"
        if not taken([c]):
            return c
