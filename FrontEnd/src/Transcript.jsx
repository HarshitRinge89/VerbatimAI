
import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";

import "./Content.css";

const FORMATS = [
  { cmd: "bold", label: <b>B</b>, title: "Bold (Ctrl+B)" },
  { cmd: "italic", label: <i>I</i>, title: "Italic (Ctrl+I)" },
  { cmd: "underline", label: <u>U</u>, title: "Underline (Ctrl+U)" },
];

const LISTS = [
  { cmd: "insertUnorderedList", label: "•≡", title: "Bullet list" },
  { cmd: "insertOrderedList", label: "1≡", title: "Numbered list" },
];

const countWords = (text) => {
  const t = text.replace(/[\u00A0\u200B]/g, " ").trim();
  return t ? t.split(/\s+/).length : 0;
};

const Transcript = forwardRef(function Transcript(
  {
    transcript = "",
    html = "",
    onChange,
    onExport,
    fileName = "Transcript",
    extension = "txt",
  },
  ref
) {
  const editorRef = useRef(null);

  const [wordCount, setWordCount] = useState(0);
  const [isEmpty, setIsEmpty] = useState(true);
  const [active, setActive] = useState({});

  useEffect(() => {
  const el = editorRef.current;
  if (!el) return;

  // Parent state is the source of truth.
  if (html) {
    if (el.innerHTML !== html) {
      el.innerHTML = html;
    }
  } else {
    if (el.textContent !== transcript) {
      el.textContent = transcript;
    }
  }

  const text = el.innerText || el.textContent || "";

  setWordCount(countWords(text));
  setIsEmpty(text.trim() === "");
}, [transcript, html]);

  const sync = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;

    const text = el.innerText || el.textContent || "";

    setWordCount(countWords(text));
    setIsEmpty(text.trim() === "");

    onChange?.(el.innerHTML, text);
  }, [onChange]);

  const refreshActive = useCallback(() => {
    const el = editorRef.current;
    const sel = window.getSelection();

    if (!el || !sel.rangeCount || !el.contains(sel.anchorNode)) return;

    const next = {};

    [...FORMATS, ...LISTS].forEach(({ cmd }) => {
      try {
        next[cmd] = document.queryCommandState(cmd);
      } catch {
        next[cmd] = false;
      }
    });

    setActive(next);
  }, []);

  useEffect(() => {
    document.addEventListener("selectionchange", refreshActive);

    return () => {
      document.removeEventListener("selectionchange", refreshActive);
    };
  }, [refreshActive]);

  const exec = (cmd) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, null);
    sync();
    refreshActive();
  };

  const clear = () => {
    if (editorRef.current) {
      editorRef.current.innerHTML = "";
    }
    sync();
  };

  const appendText = (str) => {
    const el = editorRef.current;
    if (!el) return;

    const p = document.createElement("div");
    p.textContent = str;
    el.appendChild(p);
    el.scrollTop = el.scrollHeight;

    sync();
  };

  useImperativeHandle(ref, () => ({
    appendText,
    clear,
    getHTML: () => editorRef.current?.innerHTML ?? "",
    getText: () => editorRef.current?.innerText ?? "",
  }));

  const handlePaste = (e) => {
    e.preventDefault();

    const text = e.clipboardData.getData("text/plain");
    document.execCommand("insertText", false, text);

    sync();
  };

  const handleExport = () => {
    const el = editorRef.current;
    if (!el || !el.innerText.trim()) return;

    const text = el.innerText;

    if (onExport) {
      onExport({ text, fileName, extension });
      return;
    }

    const mimeTypes = {
      txt: "text/plain",
      docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      pdf: "application/pdf",
    };

    const blob = new Blob([text], {
      type: mimeTypes[extension],
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${fileName}.${extension}`;
    link.click();

    URL.revokeObjectURL(url);
  };

  const ToolButton = ({ cmd, label, title }) => (
    <button
      key={cmd}
      type="button"
      className={`tr-btn ${active[cmd] ? "is-active" : ""}`}
      title={title}
      onMouseDown={(e) => {
        e.preventDefault();
        exec(cmd);
      }}
    >
      {label}
    </button>
  );

  return (
    <div className="tr-card">
      <div className="tr-header">
        <div>
          <h3>📃 Transcript</h3>
          <p>Edit your transcription before exporting</p>
        </div>
      </div>

      <div className="tr-editor-wrap">
        <div className="tr-toolbar">
          {FORMATS.map((f) => (
            <ToolButton key={f.cmd} {...f} />
          ))}

          <span className="tr-divider" />

          {LISTS.map((f) => (
            <ToolButton key={f.cmd} {...f} />
          ))}
        </div>

        <div
          ref={editorRef}
          className={`tr-editor ${isEmpty ? "is-empty" : ""}`}
          contentEditable
          suppressContentEditableWarning
          spellCheck
          onInput={sync}
          onPaste={handlePaste}
        />
      </div>

      <div className="tr-footer">
        <span>Words: {wordCount}</span>

        <button
          type="button"
          className="tr-clear"
          title="Export"
          disabled={isEmpty}
          onMouseDown={(e) => {
            e.preventDefault();
            handleExport();
          }}
        >
          Download
        </button>

        <button
          type="button"
          className="tr-clear"
          onClick={clear}
          disabled={isEmpty}
        >
          ⌫ Clear Text
        </button>
      </div>
    </div>
  );
});

export default Transcript;
