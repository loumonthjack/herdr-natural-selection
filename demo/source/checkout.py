"""Run the two scenarios shown in the animation. There are no network calls."""
from pathlib import Path
import sqlite3

def replay(lock_button, use_unique_key, retry):
    db = sqlite3.connect(":memory:")
    try:
        db.execute("CREATE TABLE orders (id INTEGER PRIMARY KEY, checkout_key TEXT UNIQUE)")
        checkout_key = '8F2A-1C' if use_unique_key else None

        def send():
            cur = db.execute("INSERT INTO orders(checkout_key) VALUES (?) ON CONFLICT(checkout_key) DO NOTHING", (checkout_key,))
            if use_unique_key:
                return db.execute("SELECT id FROM orders WHERE checkout_key=?", (checkout_key,)).fetchone()[0]
            return cur.lastrowid

        first = send()
        # Model either a second click or an automatic retry after a lost reply.
        if retry or not lock_button:
            second = send()
            if use_unique_key:
                assert second == first
        return db.execute('SELECT COUNT(*) FROM orders').fetchone()[0]
    finally:
        db.close()

if __name__ == "__main__":
    matrix = []
    for fix, lock, key, expected in [
        ("Original", False, False, (2, 2)),
        ("Lock the button", True, False, (1, 2)),
        ("Add a unique key", True, True, (1, 1)),
    ]:
        counts = tuple(replay(lock, key, retry) for retry in (False, True))
        assert counts == expected
        matrix.append("{%d,%d}" % counts)
        print(f"{fix}   double-click {counts[0]}   lost reply + retry {counts[1]}")
    Path(__file__).with_name('results.h').write_text('constexpr int orders[3][2] = {' + ','.join(matrix) + '};\n')
