"""Delegates to verify_history.cjs (the ledger lives in JS so the generator, Worker and migration share it)."""
import subprocess,sys
from pathlib import Path
sys.exit(subprocess.call(["node",str(Path(__file__).with_name("verify_history.cjs"))]))
