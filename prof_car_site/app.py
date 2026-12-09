"""
Compatibility entrypoint.

Run:
  python app.py

This delegates to the production-like Flask app in server.py.
"""

from server import app


if __name__ == "__main__":
    app.run(debug=True, port=5000)
