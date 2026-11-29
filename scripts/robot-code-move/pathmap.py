# The body of git filter-repo's --filename-callback: a robot-code path to its FRCDesignApp path
ROOT = (b"pyproject.toml", b"uv.lock", b"fs-studios.json")
SAME = (b"featurescripts/", b"releases/", b".claude/skills/", b".github/workflows/")
if filename in ROOT or filename.startswith(SAME):
    return filename
if filename.startswith(b"docs/"):
    return b"docs/featurescripts/" + filename[len(b"docs/"):]
return b"fs/" + filename
