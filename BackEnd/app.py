import os
import base64
import sqlite3
import tempfile
from functools import wraps
from io import BytesIO
from pathlib import Path

from dotenv import load_dotenv
from flask import (
    Flask,
    jsonify,
    request,
    send_from_directory,
    session,
    g,
)
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash

import whisper
from docx import Document
from google import genai


# ---------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------

load_dotenv()

app = Flask(__name__)

# Set SECRET_KEY in your .env file. The fallback is for local development only.
app.config["SECRET_KEY"] = os.getenv(
    "SECRET_KEY", "change-this-development-secret-key"
)
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
# Keep False for local HTTP development. Use True when deployed over HTTPS.
app.config["SESSION_COOKIE_SECURE"] = (
    os.getenv("SESSION_COOKIE_SECURE", "false").lower() == "true"
)

CORS(
    app,
    origins=["http://localhost:5173"],
    supports_credentials=True,
)

BASE_DIR = Path(__file__).resolve().parent
DATABASE = BASE_DIR / "verbatimai.db"
FRONTEND_DIR = (BASE_DIR / "../frontend/dist").resolve()
UPLOAD_FOLDER = BASE_DIR / "uploads"
UPLOAD_FOLDER.mkdir(parents=True, exist_ok=True)

app.config["MAX_CONTENT_LENGTH"] = 50 * 1024 * 1024


# ---------------------------------------------------------------------
# Whisper model
# ---------------------------------------------------------------------

# "base" supports multiple languages. Use "base.en" only for English audio.
WHISPER_MODEL_NAME = os.getenv("WHISPER_MODEL", "base")

print(f"Loading Whisper model: {WHISPER_MODEL_NAME}...")
model = whisper.load_model(WHISPER_MODEL_NAME)
print("Whisper model loaded successfully.")


# ---------------------------------------------------------------------
# Database helpers
# ---------------------------------------------------------------------

def get_db():
    """Return one SQLite connection per Flask request."""
    if "db" not in g:
        g.db = sqlite3.connect(DATABASE)
        g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA foreign_keys = ON")
    return g.db


@app.teardown_appcontext
def close_db(_exception=None):
    """Close the request's database connection after the response."""
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db():
    """Create the database tables if they do not already exist."""
    conn = sqlite3.connect(DATABASE)
    conn.execute("PRAGMA foreign_keys = ON")

    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        )
        """
    )

    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
        """
    )

    # Add updated_at to an older notes table created before this version.
    columns = {
        row[1] for row in conn.execute("PRAGMA table_info(notes)").fetchall()
    }
    if "updated_at" not in columns:
        conn.execute(
            "ALTER TABLE notes ADD COLUMN updated_at TIMESTAMP"
        )

    conn.commit()
    conn.close()


def get_logged_in_user():
    """Return the logged-in user's public database row, or None."""
    user_id = session.get("user_id")

    if user_id is None:
        return None

    return get_db().execute(
        "SELECT id, name, email FROM users WHERE id = ?",
        (user_id,),
    ).fetchone()


def login_required(route_function):
    """Protect an API route so only logged-in users can access it."""
    @wraps(route_function)
    def wrapper(*args, **kwargs):
        user = get_logged_in_user()

        if user is None:
            return jsonify({"error": "Please log in first"}), 401

        return route_function(user, *args, **kwargs)

    return wrapper


# ---------------------------------------------------------------------
# Audio transcription
# ---------------------------------------------------------------------

@app.route("/api/transcribe", methods=["POST"])
def transcribe():
    if "audio" not in request.files:
        return jsonify({"error": "No audio file received"}), 400

    audio = request.files["audio"]

    if not audio or audio.filename == "":
        return jsonify({"error": "No file selected"}), 400

    file_name = request.form.get("filename", "Transcript").strip()
    extension = request.form.get("extension", "txt").lower().strip()

    allowed_extensions = {"txt", "docx", "pdf"}
    if extension not in allowed_extensions:
        return jsonify({"error": "Unsupported file format"}), 400

    if not file_name:
        file_name = "Transcript"

    temp_path = None

    try:
        suffix = Path(audio.filename).suffix or ".webm"

        with tempfile.NamedTemporaryFile(
            suffix=suffix,
            delete=False,
            dir=UPLOAD_FOLDER,
        ) as temp_file:
            audio.save(temp_file)
            temp_path = temp_file.name

        result = model.transcribe(temp_path)
        transcription = result.get("text", "").strip()

        output = BytesIO()

        if extension == "txt":
            output.write(transcription.encode("utf-8"))

        elif extension == "docx":
            document = Document()
            document.add_heading("VerbatimAI Transcript", 0)
            document.add_paragraph(transcription)
            document.save(output)

        elif extension == "pdf":
            from reportlab.lib.styles import getSampleStyleSheet
            from reportlab.lib.units import inch
            from reportlab.platypus import (
                SimpleDocTemplate,
                Paragraph,
                Spacer,
            )
            from xml.sax.saxutils import escape as xml_escape

            pdf = SimpleDocTemplate(
                output,
                rightMargin=inch,
                leftMargin=inch,
                topMargin=inch,
                bottomMargin=inch,
            )
            styles = getSampleStyleSheet()

            safe_text = xml_escape(transcription).replace("\n", "<br/>")
            story = [
                Paragraph("VerbatimAI Transcript", styles["Title"]),
                Spacer(1, 20),
                Paragraph(safe_text, styles["Normal"]),
            ]
            pdf.build(story)

        output.seek(0)
        document_base64 = base64.b64encode(
            output.getvalue()
        ).decode("utf-8")

        return jsonify(
            {
                "transcription": transcription,
                "document": document_base64,
                "fileName": file_name,
                "extension": extension,
            }
        ), 200

    except Exception:
        app.logger.exception("Audio transcription failed")
        return jsonify({"error": "Audio transcription failed"}), 500

    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)


# ---------------------------------------------------------------------
# AI summarization
# ---------------------------------------------------------------------

@app.route("/api/summarize", methods=["POST"])
def summarize():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON request"}), 400

    transcript = data.get("transcript", "")
    if not isinstance(transcript, str) or not transcript.strip():
        return jsonify({"error": "Transcript cannot be empty"}), 400

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return jsonify(
            {"error": "Gemini API key is not configured"}
        ), 500

    system_prompt = """
You are an intelligent AI note-taking assistant.

Summarize the provided transcript.

Follow these instructions:
1. Identify the main topic.
2. Extract important concepts and information.
3. Organize the summary using meaningful headings.
4. Use bullet points wherever appropriate.
5. Preserve technical terminology, definitions, and important facts.
6. Remove filler words and unnecessary repetition.
7. Do not introduce information that is not present in the transcript.
8. If the transcript is unclear, do not invent missing information.

Generate a clean, well-formatted response.
"""

    try:
        client = genai.Client(api_key=api_key)

        response = client.models.generate_content(
            model=os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite"),
            contents=f"{system_prompt}\n\nTRANSCRIPT:\n{transcript}",
        )

        summary = response.text
        if not summary or not summary.strip():
            raise ValueError("Gemini returned an empty summary")

        return jsonify({"summary": summary.strip()}), 200

    except Exception:
        app.logger.exception("Gemini summarization failed")
        return jsonify(
            {"error": "Gemini summarization failed. Check the Flask terminal for details."}
        ), 500


# ---------------------------------------------------------------------
# Authentication: signup, login, current user, logout
# ---------------------------------------------------------------------

@app.route("/api/signup", methods=["POST"])
def signup():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON request"}), 400

    name = data.get("name", "")
    email = data.get("email", "")
    password = data.get("password", "")

    if not all(isinstance(value, str) for value in (name, email, password)):
        return jsonify({"error": "Invalid input"}), 400

    name = name.strip()
    email = email.strip().lower()

    if not name or not email or not password:
        return jsonify({"error": "All fields are required"}), 400

    if len(password) < 8:
        return jsonify(
            {"error": "Password must be at least 8 characters"}
        ), 400

    hashed_password = generate_password_hash(password)
    conn = get_db()

    try:
        cursor = conn.execute(
            """
            INSERT INTO users (name, email, password)
            VALUES (?, ?, ?)
            """,
            (name, email, hashed_password),
        )
        conn.commit()

        user_id = cursor.lastrowid

        # Start a session immediately after successful signup.
        session.clear()
        session["user_id"] = user_id

        return jsonify(
            {
                "message": "Account created successfully",
                "user": {
                    "id": user_id,
                    "name": name,
                    "email": email,
                },
            }
        ), 201

    except sqlite3.IntegrityError:
        return jsonify({"error": "Email already registered"}), 409


@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON request"}), 400

    email = data.get("email", "")
    password = data.get("password", "")

    if not isinstance(email, str) or not isinstance(password, str):
        return jsonify({"error": "Invalid input"}), 400

    email = email.strip().lower()

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    user = get_db().execute(
        "SELECT id, name, email, password FROM users WHERE email = ?",
        (email,),
    ).fetchone()

    if user is None or not check_password_hash(user["password"], password):
        return jsonify({"error": "Invalid email or password"}), 401

    session.clear()
    session["user_id"] = user["id"]

    return jsonify(
        {
            "message": "Login successful",
            "user": {
                "id": user["id"],
                "name": user["name"],
                "email": user["email"],
            },
        }
    ), 200


@app.route("/api/me", methods=["GET"])
@login_required
def me(user):
    return jsonify({"user": dict(user)}), 200


@app.route("/api/logout", methods=["POST"])
def logout():
    session.clear()
    return jsonify({"message": "Logged out successfully"}), 200


# ---------------------------------------------------------------------
# Notes: Create, Read, Update, Delete (CRUD)
# ---------------------------------------------------------------------

@app.route("/api/notes", methods=["POST"])
@login_required
def create_note(user):
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON request"}), 400

    title = data.get("title", "")
    content = data.get("content", "")

    if not isinstance(title, str) or not isinstance(content, str):
        return jsonify({"error": "Title and content must be text"}), 400

    title = title.strip()
    content = content.strip()

    if not title or not content:
        return jsonify(
            {"error": "Title and content are required"}
        ), 400

    conn = get_db()
    cursor = conn.execute(
        """
        INSERT INTO notes (user_id, title, content)
        VALUES (?, ?, ?)
        """,
        (user["id"], title, content),
    )
    conn.commit()

    return jsonify(
        {
            "message": "Note saved successfully",
            "note_id": cursor.lastrowid,
        }
    ), 201


@app.route("/api/notes", methods=["GET"])
@login_required
def get_notes(user):
    notes = get_db().execute(
        """
        SELECT id, title, content, created_at, updated_at
        FROM notes
        WHERE user_id = ?
        ORDER BY created_at DESC, id DESC
        """,
        (user["id"],),
    ).fetchall()

    return jsonify({"notes": [dict(note) for note in notes]}), 200


@app.route("/api/notes/<int:note_id>", methods=["PUT"])
@login_required
def update_note(user, note_id):
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON request"}), 400

    title = data.get("title", "")
    content = data.get("content", "")

    if not isinstance(title, str) or not isinstance(content, str):
        return jsonify({"error": "Title and content must be text"}), 400

    title = title.strip()
    content = content.strip()

    if not title or not content:
        return jsonify(
            {"error": "Title and content are required"}
        ), 400

    conn = get_db()
    cursor = conn.execute(
        """
        UPDATE notes
        SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND user_id = ?
        """,
        (title, content, note_id, user["id"]),
    )
    conn.commit()

    if cursor.rowcount == 0:
        return jsonify({"error": "Note not found"}), 404

    return jsonify({"message": "Note updated successfully"}), 200


@app.route("/api/notes/<int:note_id>", methods=["DELETE"])
@login_required
def delete_note(user, note_id):
    conn = get_db()
    cursor = conn.execute(
        """
        DELETE FROM notes
        WHERE id = ? AND user_id = ?
        """,
        (note_id, user["id"]),
    )
    conn.commit()

    if cursor.rowcount == 0:
        return jsonify({"error": "Note not found"}), 404

    return jsonify({"message": "Note deleted successfully"}), 200


# ---------------------------------------------------------------------
# Serve the built React frontend (optional)
# ---------------------------------------------------------------------

@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_frontend(path):
    requested_file = (FRONTEND_DIR / path).resolve()

    # Only serve files located inside the frontend build directory.
    if (
        path
        and requested_file.is_relative_to(FRONTEND_DIR)
        and requested_file.is_file()
    ):
        return send_from_directory(FRONTEND_DIR, path)

    index_file = FRONTEND_DIR / "index.html"
    if index_file.is_file():
        return send_from_directory(FRONTEND_DIR, "index.html")

    return (
        "React build not found. Run the frontend build command first.",
        404,
    )


# Create tables before the server starts.
init_db()


if __name__ == "__main__":
    app.run(debug=True, port=5000)
