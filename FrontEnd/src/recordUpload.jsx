import { useState, useRef, useEffect } from "react";

/* ----------------------------- Constants ----------------------------- */

const MAX_SIZE_MB = 50;
const ACCEPTED_EXTENSIONS = ["mp3", "wav", "m4a", "aac", "ogg", "webm"];
const ACCEPT_ATTR = ACCEPTED_EXTENSIONS.map((ext) => `.${ext}`).join(",");

/* ------------------------------ Helpers ------------------------------ */

const formatTime = (totalSeconds) => {
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const secs = String(totalSeconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
};

const formatFileSize = (bytes) => `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

const getExtensionFromMime = (mimeType = "") => {
  if (mimeType.includes("mp4")) return "m4a";
  if (mimeType.includes("ogg")) return "ogg";
  return "webm";
};

const getFileExtension = (name = "") => name.split(".").pop().toLowerCase();

/* ------------------------ Recorder hook ------------------------------
   All MediaRecorder logic lives here so the component stays readable.
-------------------------------------------------------------------- */

function useAudioRecorder(onRecordingComplete) {
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState(null);
  const [error, setError] = useState("");

  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const discardRef = useRef(false);

  // Always call the latest callback, even from inside recorder.onstop
  const callbackRef = useRef(onRecordingComplete);
  useEffect(() => {
    callbackRef.current = onRecordingComplete;
  }, [onRecordingComplete]);

  // Timer
  useEffect(() => {
    if (!isRecording) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [isRecording]);

  // Free the preview URL when it changes or on unmount
  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  // Stop the mic if the component unmounts mid-recording
  useEffect(() => {
    return () => {
      discardRef.current = true;
      if (recorderRef.current?.state === "recording") {
        recorderRef.current.stop();
      }
    };
  }, []);

  const start = async () => {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);

      recorderRef.current = recorder;
      chunksRef.current = [];
      discardRef.current = false;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        setIsRecording(false);

        if (discardRef.current) return;

        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
        if (blob.size === 0) {
          setError("Recording is empty. Please try again.");
          return;
        }

        const extension = getExtensionFromMime(recorder.mimeType);
        const file = new File([blob], `recording.${extension}`, {
          type: recorder.mimeType,
        });

        setAudioUrl(URL.createObjectURL(blob));
        callbackRef.current?.(file);
      };

      setAudioUrl(null);
      setSeconds(0);
      recorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Recording error:", err);
      setError("Could not access the microphone. Check your browser permissions.");
    }
  };

  const stop = () => {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop(); // onstop handles the rest
    }
  };

  // Stops (if needed) and throws the recording away
  const clear = () => {
    discardRef.current = true;
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }
    setIsRecording(false);
    setSeconds(0);
    setAudioUrl(null);
    setError("");
  };

  return { isRecording, seconds, audioUrl, error, start, stop, clear };
}

/* ---------------------------- Record panel --------------------------- */

function RecordPanel({ recorder }) {
  const { isRecording, seconds, audioUrl, error, start, stop, clear } = recorder;

  return (
    <div style={styles.panel}>
      <div style={styles.panelCenter}>
        <div
          style={{
            ...styles.micCircle,
            boxShadow: isRecording ? "0 0 0 10px hsla(171, 68%, 68%, 0.15)" : "none",
          }}
        >
          <span style={{ fontSize: 39 }}>🎙️</span>
        </div>

        <p style={styles.hint}>
          {isRecording ? "Recording..." : "Click to start recording"}
        </p>
        <div style={styles.timer}>{formatTime(seconds)}</div>
        <div style={styles.status}>• {isRecording ? "Recording" : "Not recording"}</div>

        {error && <p style={styles.error}>{error}</p>}

        {audioUrl && !isRecording && (
          <audio controls src={audioUrl} style={styles.audioPlayer} />
        )}
      </div>

      <div style={styles.btnRow}>
        {isRecording ? (
          <button style={styles.primaryBtn} onClick={stop}>
            ⏹ Stop Recording
          </button>
        ) : (
          <button style={styles.primaryBtn} onClick={start}>
            ▶ Start Recording
          </button>
        )}
        <button style={styles.secondaryBtn} onClick={clear}>
          Clear
        </button>
      </div>
    </div>
  );
}

/* ---------------------------- Upload panel --------------------------- */

function UploadPanel({ onAudioReady }) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  const handleFile = (selected) => {
    if (!selected) return;

    if (!ACCEPTED_EXTENSIONS.includes(getFileExtension(selected.name))) {
      setError("Unsupported file type. Please upload an audio file.");
      setFile(null);
      return;
    }
    if (selected.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`File is too large. Max size is ${MAX_SIZE_MB}MB.`);
      setFile(null);
      return;
    }

    setError("");
    setFile(selected);
    onAudioReady?.(selected);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const clearFile = () => {
    setFile(null);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div style={styles.panel}>
      <div
        style={{
          ...styles.dropzone,
          borderColor: dragging ? "var(--primary)" : "var(--border)",
        }}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <span style={{ fontSize: 30 }}>☁️</span>
        <p style={styles.dropTitle}>Drag & drop your audio file here</p>
        <p style={styles.hint}>or click to browse from your device</p>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT_ATTR}
          hidden
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>

      {error && <p style={styles.error}>{error}</p>}

      {file && (
        <div style={styles.fileRow}>
          <div>
            <div style={styles.fileName}>{file.name}</div>
            <div style={styles.hint}>{formatFileSize(file.size)}</div>
          </div>
          <button style={styles.secondaryBtn} onClick={clearFile}>
            Remove
          </button>
        </div>
      )}

      <p style={{ ...styles.hint, marginTop: "auto" }}>
        Supported: {ACCEPTED_EXTENSIONS.join(", ").toUpperCase()} · Max {MAX_SIZE_MB}MB
      </p>
    </div>
  );
}

/* ------------------------------ Main card ---------------------------- */

export default function RecordUploadAudio({ onAudioReady }) {
  const [activeTab, setActiveTab] = useState("record"); // "record" | "upload"
  const recorder = useAudioRecorder(onAudioReady);

  const tabStyle = (tab) => ({
    ...styles.tab,
    ...(activeTab === tab ? styles.tabActive : styles.tabInactive),
  });

  return (
    <div style={styles.card}>
      <h3 style={styles.title}>🎙️ Record or Upload Audio</h3>

      <div style={styles.tabs}>
        <button style={tabStyle("record")} onClick={() => setActiveTab("record")}>
          🎤 Record Audio
        </button>
        <button style={tabStyle("upload")} onClick={() => setActiveTab("upload")}>
          ⬆️ Upload File
        </button>
      </div>

      {activeTab === "record" ? (
        <RecordPanel recorder={recorder} />
      ) : (
        <UploadPanel onAudioReady={onAudioReady} />
      )}
    </div>
  );
}

/* ------------------------------- Styles ------------------------------ */

const styles = {
  // Card fills its grid column and stretches to the full row height
  card: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    boxSizing: "border-box",
    width: "100%",
    padding: 18,
    backgroundColor: "var(--surface)",
    color: "var(--text)",
    border: "1px solid var(--border)",
    borderRadius: 14,
    fontFamily: "Inter, system-ui, sans-serif",
  },
  title: { margin: "0 0 14px", fontSize: 16, color: "var(--text)" },

  // Tabs
  tabs: {
    display: "flex",
    overflow: "hidden",
    border: "1px solid var(--border)",
    borderRadius: 8,
  },
  tab: {
    flex: 1,
    padding: "12px 8px",
    border: "none",
    cursor: "pointer",
    fontSize: 13,
    fontWeight: 500,
    transition: "all 0.2s ease",
  },
  tabActive: { background: "var(--primary)", color: "var(--text)" },
  tabInactive: { background: "var(--surface)", color: "var(--text)" },

  // Panel grows with the card instead of a fixed 300px height
  panel: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    minHeight: 300,
    marginTop: 14,
    padding: 16,
    textAlign: "center",
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: 10,
  },
  // Mic, timer and status stay vertically centered in the free space
  panelCenter: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },

  // Record view
  micCircle: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 70,
    height: 70,
    marginBottom: 10,
    borderRadius: "50%",
    background: "var(--primary)",
    transition: "box-shadow 0.3s ease",
  },
  hint: { margin: 0, color: "var(--text-muted)", fontSize: 12 },
  timer: { margin: "6px 0 10px", fontSize: 16, fontWeight: 700 },
  status: { color: "var(--danger)", fontSize: 11 },
  audioPlayer: { width: "100%", maxWidth: 280, marginTop: 14 },
  btnRow: { display: "flex", gap: 8, marginTop: 20 },

  // Buttons
  primaryBtn: {
    flex: 1.3,
    padding: "10px 0",
    background: "var(--primary)",
    color: "var(--text)",
    border: "none",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: 600,
    fontSize: 13,
  },
  secondaryBtn: {
    flex: 1,
    padding: "10px 12px",
    background: "var(--surface-raised)",
    color: "var(--text)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    cursor: "pointer",
    fontSize: 13,
  },

  // Upload view
  dropzone: {
    padding: "28px 12px",
    border: "1px dashed var(--border)",
    borderRadius: 10,
    cursor: "pointer",
    transition: "all 0.2s ease",
    backgroundColor: "var(--surface-raised)",
  },
  dropTitle: { margin: "8px 0 2px", fontWeight: 600, fontSize: 14 },
  fileRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    marginTop: 12,
    padding: 10,
    textAlign: "left",
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: 8,
  },
  fileName: { fontSize: 13, fontWeight: 600 },
  error: { marginTop: 8, color: "var(--danger)", fontSize: 12 },
};