
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000";

export default function myNotes({ transcript = "" }) {
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Fetch notes when the component loads.
  const fetchNotes = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/api/notes`, {
        credentials: "include"
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to fetch notes");
      }

      setNotes(data.notes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  // Save a new note or update an existing one.
  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      setError("Please enter both title and content.");
      return;
    }

    try {
      setError("");
      setMessage("");

      const url = editingId
        ? `${API_URL}/api/notes/${editingId}`
        : `${API_URL}/api/notes`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify({
          title,
          content
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save note");
      }

      setTitle("");
      setContent("");
      setEditingId(null);
      setMessage(editingId ? "Note updated!" : "Note saved!");

      await fetchNotes();

    } catch (err) {
      setError(err.message);
    }
  };

  // Load a note into the editor.
  const handleEdit = (note) => {
    setEditingId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setError("");
    setMessage("");
  };

  // Delete a note.
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this note?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/notes/${id}`, {
        method: "DELETE",
        credentials: "include"
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to delete note");
      }

      if (editingId === id) {
        handleCancel();
      }

      setMessage("Note deleted successfully!");
      await fetchNotes();

    } catch (err) {
      setError(err.message);
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setTitle("");
    setContent("");
  };

  // Copy the current transcript into the note editor.
  const useTranscript = () => {
    if (!transcript.trim()) {
      setError("No transcript available. Generate a transcript first.");
      return;
    }

    setTitle("Untitled Transcript");
    setContent(transcript);
    setEditingId(null);
    setError("");
    setMessage("Transcript added to your note editor.");
  };

  return (
    <main className="my-notes">

      <header className="my-notes__header">
        <div>
          <p className="eyebrow">YOUR WORKSPACE</p>
          <h1>My Notes</h1>
          <p>All your saved transcripts and notes in one place.</p>
        </div>

        <span className="my-notes__count">
          {notes.length} Notes
        </span>
      </header>

      {error && <p className="notes-error">{error}</p>}
      {message && <p className="notes-message">{message}</p>}

      <section className="panel my-notes__editor">

        <div className="panel-heading">
          <h2>{editingId ? "Edit Note" : "Create a Note"}</h2>
        </div>

        <label htmlFor="note-title">Note Title</label>

        <input
          id="note-title"
          className="field-input"
          type="text"
          placeholder="Enter note title..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <label htmlFor="note-content">Note Content</label>

        <textarea
          id="note-content"
          className="field-input my-notes__textarea"
          placeholder="Write your notes here..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />

        <div className="my-notes__actions">

          <button
            className="button button--primary"
            type="button"
            onClick={handleSave}
          >
            {editingId ? "Update Note" : "Save Note"}
          </button>

          {transcript.trim() && !editingId && (
            <button
              className="button"
              type="button"
              onClick={useTranscript}
            >
              Use Current Transcript
            </button>
          )}

          {(editingId || title || content) && (
            <button
              className="button"
              type="button"
              onClick={handleCancel}
            >
              Clear
            </button>
          )}

        </div>
      </section>

      <section className="my-notes__list">

        <div className="panel-heading">
          <h2>Saved Notes</h2>
        </div>

        {loading && <p>Loading your notes...</p>}

        {!loading && notes.length === 0 && (
          <div className="my-notes__empty">
            <span>📝</span>
            <h3>No notes yet</h3>
            <p>Your saved notes will appear here.</p>
          </div>
        )}

        <div className="my-notes__grid">

          {notes.map((note) => (
            <article className="panel my-notes__card" key={note.id}>

              <div className="my-notes__card-header">
                <h3>{note.title}</h3>

                <div className="my-notes__card-actions">
                  <button
                    type="button"
                    onClick={() => handleEdit(note)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(note.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>

              <p className="my-notes__preview">
                {note.content}
              </p>

              <time>
                {new Date(note.created_at + "Z").toLocaleDateString()}
              </time>

            </article>
          ))}

        </div>
      </section>

    </main>
  );
}
