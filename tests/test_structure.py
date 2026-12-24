import ast
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[1]
SKIP = {"node_modules", ".venv", "venv", "__pycache__", ".git", "dist", ".next", "logs"}
def texts(suffixes):
    out = {}
    for p in ROOT.rglob("*"):
        if p.is_file() and p.suffix in suffixes and not (set(p.parts) & SKIP) and p.stat().st_size < 300000:
            out[str(p.relative_to(ROOT))] = p.read_text(errors="ignore")
    return out
SECRET = re.compile(r"ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}")

def test_trading_sources_structured():
    files = texts({".mq4", ".mq5", ".pine"})
    py = texts({".py"})
    assert files or py, "expected MQL4/Pine sources or a python companion"
    for name, src in files.items():
        if name.endswith(".pine"):
            assert "@version" in src, f"{name}: missing //@version header"
        else:
            assert "#property" in src or "#include" in src, f"{name}: missing #property/#include header"

def test_python_companion_parses():
    for name, src in texts({".py"}).items():
        ast.parse(src, filename=name)

def test_disclaimer_and_no_secrets():
    readme = (ROOT / "README.md").read_text(errors="ignore").lower()
    assert "not financial advice" in readme, "README must carry a non-financial-advice disclaimer"
    for name, src in texts({".mq4", ".mq5", ".pine", ".py"}).items():
        assert not SECRET.search(src), f"token-like secret in {name}"
    assert (ROOT / "LICENSE").exists()
