"""Everyday words a learner may use for the same idea as a key word.

The written answer check matches key words. A learner who writes "a post comes twice"
means "repeat", so each group below lists plain ways to say one idea. When a key point
lists any word of a group, the page also accepts every other word in that group.

Keep groups narrow. Every word in a group must mean the same thing in every lesson,
or one point starts to match another point's words. So "miss" is not here, since it
also means a cache miss, and "latency" is not with "slow".
"""

GROUPS = [
    ["repeat", "duplicate", "twice", "two times", "more than once", "shows again", "appears again",
     "comes again", "seen again", "shown again", "same post", "same item"],
    ["missed", "not seen", "never seen", "never see", "not be seen", "never shown", "not shown",
     "never appear", "not appear", "left out", "never shows", "not show up", "never show up"],
    ["slow", "takes long", "takes longer", "too long"],
    ["new items", "new posts", "new rows", "new entries", "new records", "new messages", "new data", "new post", "new item"],
    ["push down", "pushed down", "pushes down", "pushing down", "move down", "moves down", "moved down",
     "push others", "pushes others"],
]


def norm_word(w):
    import re
    return re.sub(r"[^a-z0-9%.]+", " ", str(w).lower()).strip()


_INDEX = {}
for g in GROUPS:
    for w in g:
        _INDEX[norm_word(w)] = g


def expand(words):
    """Return the key words plus every word from a group one of them belongs to."""
    out = [str(w).lower() for w in words]
    seen = {norm_word(w) for w in out}
    for w in list(out):
        for extra in _INDEX.get(norm_word(w), []):
            n = norm_word(extra)
            if n not in seen:
                seen.add(n)
                out.append(extra)
    return out
