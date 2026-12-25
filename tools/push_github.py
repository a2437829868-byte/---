"""通过 GitHub REST API 一次性推送本地项目到空仓库。

需环境变量 GITHUB_TOKEN（fine-grained PAT，含目标仓库 Contents: Read and write）。
用法：GITHUB_TOKEN=... py -3 tools/push_github.py
"""

import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OWNER = "a2437829868-byte"
REPO = "---"
BRANCH = "main"
API = "https://api.github.com"
EXCLUDE_DIRS = {"__pycache__", ".git", ".pytest_cache"}
EXCLUDE_FILES = {"push_github.py"}


def collect_files():
    files = []
    for path in sorted(ROOT.rglob("*")):
        if not path.is_file() or any(p in EXCLUDE_DIRS for p in path.parts):
            continue
        if path.name in EXCLUDE_FILES or path.suffix == ".pyc":
            continue
        files.append(path)
    return files


def main():
    token = os.environ.get("GITHUB_TOKEN", "").strip()
    if not token:
        raise SystemExit("缺少 GITHUB_TOKEN 环境变量")

    def api(method, path, payload=None):
        data = json.dumps(payload).encode("utf-8") if payload is not None else None
        headers = {
            "Accept": "application/vnd.github+json",
            "Authorization": f"Bearer {token}",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "ancient-dynasty-lite-push",
            "Content-Type": "application/json",
        }
        req = urllib.request.Request(API + path, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=30) as res:
                body = res.read().decode("utf-8")
                return json.loads(body) if body else {}
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")
            raise RuntimeError(f"{method} {path} -> HTTP {exc.code}: {detail[:400]}") from exc

    base = f"/repos/{OWNER}/{REPO}"
    files = collect_files()
    print(f"准备推送 {len(files)} 个文件到 {OWNER}/{REPO}@{BRANCH}")

    tree = []
    for path in files:
        rel = path.relative_to(ROOT).as_posix()
        blob = api("POST", base + "/git/blobs", {
            "content": path.read_text(encoding="utf-8"),
            "encoding": "utf-8",
        })
        tree.append({"path": rel, "mode": "100644", "type": "blob", "sha": blob["sha"]})
        print(f"  blob {rel}")

    created = api("POST", base + "/git/trees", {"tree": tree})
    try:
        ref = api("GET", base + f"/git/ref/heads/{BRANCH}")
        parents = [ref["object"]["sha"]]
    except RuntimeError as exc:
        if "HTTP 404" not in str(exc):
            raise
        parents = []
    commit = api("POST", base + "/git/commits", {
        "message": "init: 主地图与初始人物基线（13州143郡/260人/六维属性）",
        "tree": created["sha"],
        "parents": parents,
    })
    if parents:
        api("PATCH", base + f"/git/ref/heads/{BRANCH}", {"sha": commit["sha"], "force": False})
    else:
        api("POST", base + "/git/refs", {"ref": f"refs/heads/{BRANCH}", "sha": commit["sha"]})
    print(f"完成：{commit['sha']}（{len(files)} 文件）")


if __name__ == "__main__":
    main()
