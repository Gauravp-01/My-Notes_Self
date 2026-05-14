import { useState, useEffect, useRef } from "react";

const CATEGORIES = ["All", "Daily", "Finance", "Structured", "Passwords", "Other"];

const CATEGORY_COLORS = {
  Daily: "#F59E0B",
  Finance: "#10B981",
  Structured: "#3B82F6",
  Passwords: "#EF4444",
  Other: "#8B5CF6",
};

const CATEGORY_ICONS = {
  All: "📋",
  Daily: "💭",
  Finance: "💰",
  Structured: "📝",
  Passwords: "🔐",
  Other: "📌",
};

const DEFAULT_PIN = "1234";
const STORAGE_KEY = "gaurav_notes_v1";
const PIN_KEY = "gaurav_notes_pin";

function renderMarkdown(text) {
  if (!text) return "";
  return text
    .replace(/^### (.+)$/gm, '<h3 style="font-size:1rem;font-weight:700;margin:8px 0 4px;color:#1e293b">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 style="font-size:1.1rem;font-weight:700;margin:10px 0 4px;color:#1e293b">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 style="font-size:1.25rem;font-weight:800;margin:12px 0 6px;color:#1e293b">$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code style="background:#f1f5f9;padding:1px 5px;border-radius:4px;font-family:monospace;font-size:0.85em">$1</code>')
    .replace(/^- (.+)$/gm, '<li style="margin-left:16px;list-style:disc">$1</li>')
    .replace(/^(\d+)\. (.+)$/gm, '<li style="margin-left:16px;list-style:decimal">$2</li>')
    .replace(/\n/g, '<br/>');
}

export default function NotesApp() {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);
  const [setupPin, setSetupPin] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinMsg, setPinMsg] = useState("");

  const [notes, setNotes] = useState([]);
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [view, setView] = useState("list"); // list | edit | read
  const [activeNote, setActiveNote] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");
  const [editCategory, setEditCategory] = useState("Daily");
  const [editPinned, setEditPinned] = useState(false);
  const [showMarkdown, setShowMarkdown] = useState(false);
  const [showPinSettings, setShowPinSettings] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const titleRef = useRef();

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) setNotes(JSON.parse(stored));
    const pin = localStorage.getItem(PIN_KEY);
    if (!pin) localStorage.setItem(PIN_KEY, DEFAULT_PIN);
  }, []);

  useEffect(() => {
    if (unlocked) localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  }, [notes, unlocked]);

  function handleUnlock() {
    const pin = localStorage.getItem(PIN_KEY) || DEFAULT_PIN;
    if (pinInput === pin) {
      setUnlocked(true);
      setPinError(false);
    } else {
      setPinError(true);
      setPinInput("");
    }
  }

  function handleChangePin() {
    if (newPin.length < 4) { setPinMsg("PIN must be at least 4 digits"); return; }
    if (newPin !== confirmPin) { setPinMsg("PINs do not match"); return; }
    localStorage.setItem(PIN_KEY, newPin);
    setNewPin(""); setConfirmPin(""); setPinMsg("PIN updated successfully!");
    setTimeout(() => { setShowPinSettings(false); setPinMsg(""); }, 1500);
  }

  function openNew() {
    setActiveNote(null);
    setEditTitle("");
    setEditBody("");
    setEditCategory("Daily");
    setEditPinned(false);
    setShowMarkdown(false);
    setView("edit");
    setTimeout(() => titleRef.current?.focus(), 100);
  }

  function openNote(note) {
    setActiveNote(note);
    setView("read");
  }

  function startEdit(note) {
    setActiveNote(note);
    setEditTitle(note.title);
    setEditBody(note.body);
    setEditCategory(note.category);
    setEditPinned(note.pinned);
    setShowMarkdown(false);
    setView("edit");
  }

  function saveNote() {
    if (!editTitle.trim() && !editBody.trim()) { setView("list"); return; }
    const now = new Date().toISOString();
    if (activeNote) {
      setNotes(prev => prev.map(n => n.id === activeNote.id
        ? { ...n, title: editTitle, body: editBody, category: editCategory, pinned: editPinned, updatedAt: now }
        : n));
    } else {
      const newNote = { id: Date.now(), title: editTitle || "Untitled", body: editBody, category: editCategory, pinned: editPinned, createdAt: now, updatedAt: now };
      setNotes(prev => [newNote, ...prev]);
    }
    setView("list");
  }

  function deleteNote(id) {
    setNotes(prev => prev.filter(n => n.id !== id));
    setDeleteConfirm(null);
    setView("list");
  }

  function togglePin(id) {
    setNotes(prev => prev.map(n => n.id === id ? { ...n, pinned: !n.pinned } : n));
  }

  const filtered = notes
    .filter(n => activeCategory === "All" || n.category === activeCategory)
    .filter(n => !search || n.title.toLowerCase().includes(search.toLowerCase()) || n.body.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || new Date(b.updatedAt) - new Date(a.updatedAt));

  function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  // ── LOCK SCREEN ──
  if (!unlocked) {
    return (
      <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Georgia', serif" }}>
        <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 24, padding: "48px 40px", width: 340, textAlign: "center", backdropFilter: "blur(20px)" }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🔒</div>
          <h1 style={{ color: "#f8fafc", fontSize: "1.6rem", fontWeight: 800, marginBottom: 4, letterSpacing: "-0.5px" }}>My Notes</h1>
          <p style={{ color: "#94a3b8", fontSize: "0.85rem", marginBottom: 32 }}>Enter your PIN to continue</p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", marginBottom: 24 }}>
            {[0,1,2,3].map(i => (
              <div key={i} style={{ width: 14, height: 14, borderRadius: "50%", background: pinInput.length > i ? "#f59e0b" : "rgba(255,255,255,0.15)", border: "2px solid rgba(255,255,255,0.2)", transition: "background 0.2s" }} />
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 16 }}>
            {[1,2,3,4,5,6,7,8,9,"",0,"⌫"].map((k, i) => (
              <button key={i} onClick={() => {
                if (k === "⌫") setPinInput(p => p.slice(0,-1));
                else if (k !== "" && pinInput.length < 6) setPinInput(p => p + k);
              }} style={{ height: 52, borderRadius: 12, border: "1px solid rgba(255,255,255,0.1)", background: k === "" ? "transparent" : "rgba(255,255,255,0.06)", color: "#f8fafc", fontSize: "1.2rem", cursor: k === "" ? "default" : "pointer", fontFamily: "inherit", transition: "background 0.15s" }}
              onMouseEnter={e => { if(k!=="") e.target.style.background="rgba(255,255,255,0.12)"; }}
              onMouseLeave={e => { if(k!=="") e.target.style.background="rgba(255,255,255,0.06)"; }}>
                {k}
              </button>
            ))}
          </div>
          <button onClick={handleUnlock} style={{ width: "100%", padding: "14px", borderRadius: 12, border: "none", background: "linear-gradient(135deg, #f59e0b, #d97706)", color: "#0f172a", fontWeight: 700, fontSize: "1rem", cursor: "pointer", fontFamily: "inherit" }}>
            Unlock
          </button>
          {pinError && <p style={{ color: "#ef4444", marginTop: 12, fontSize: "0.85rem" }}>Incorrect PIN. Try again.</p>}
          <p style={{ color: "#475569", marginTop: 16, fontSize: "0.75rem" }}>Default PIN: 1234</p>
        </div>
      </div>
    );
  }

  // ── EDIT VIEW ──
  if (view === "edit") {
    return (
      <div style={{ minHeight: "100vh", background: "#f8fafc", fontFamily: "'Georgia', serif" }}>
        <div style={{ maxWidth: 700, margin: "0 auto", padding: "0 16px" }}>
          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 0", borderBottom: "1px solid #e2e8f0" }}>
            <button onClick={() => setView("list")} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: "0.9rem", display: "flex", alignItems: "center", gap: 6 }}>
              ← Back
            </button>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setShowMarkdown(p => !p)} style={{ padding: "7px 14px", borderRadius: 8, border: "1px solid #cbd5e1", background: showMarkdown ? "#1e293b" : "white", color: showMarkdown ? "white" : "#475569", fontSize: "0.8rem", cursor: "pointer" }}>
                {showMarkdown ? "✏️ Edit" : "👁 Preview"}
              </button>
              <button onClick={saveNote} style={{ padding: "7px 20px", borderRadius: 8, border: "none", background: "linear-gradient(135deg, #f59e0b, #d97706)", color: "#0f172a", fontWeight: 700, fontSize: "0.9rem", cursor: "pointer" }}>
                Save
              </button>
            </div>
          </div>

          {/* Category + Pin */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 0 10px" }}>
            <select value={editCategory} onChange={e => setEditCategory(e.target.value)} style={{ padding: "6px 12px", borderRadius: 8, border: "1px solid #cbd5e1", background: "white", color: "#1e293b", fontSize: "0.85rem", cursor: "pointer" }}>
              {CATEGORIES.filter(c => c !== "All").map(c => <option key={c}>{c}</option>)}
            </select>
            <button onClick={() => setEditPinned(p => !p)} style={{ padding: "6px 12px", borderRadius: 8, border: "1px solid #cbd5e1", background: editPinned ? "#fef3c7" : "white", color: editPinned ? "#92400e" : "#64748b", fontSize: "0.85rem", cursor: "pointer" }}>
              {editPinned ? "📌 Pinned" : "📌 Pin"}
            </button>
          </div>

          {/* Title */}
          <input ref={titleRef} value={editTitle} onChange={e => setEditTitle(e.target.value)} placeholder="Note title..." style={{ width: "100%", border: "none", outline: "none", fontSize: "1.6rem", fontWeight: 800, color: "#0f172a", background: "transparent", fontFamily: "inherit", marginBottom: 12, boxSizing: "border-box" }} />

          {/* Body */}
          {showMarkdown ? (
            <div style={{ minHeight: 400, padding: "16px 0", color: "#334155", lineHeight: 1.8, fontSize: "0.95rem" }} dangerouslySetInnerHTML={{ __html: renderMarkdown(editBody) }} />
          ) : (
            <textarea value={editBody} onChange={e => setEditBody(e.target.value)} placeholder={"Start writing...\n\nSupports markdown:\n# Heading 1\n## Heading 2\n**bold** *italic* `code`\n- bullet list\n1. numbered list"} style={{ width: "100%", minHeight: 450, border: "none", outline: "none", fontSize: "0.95rem", color: "#334155", background: "transparent", fontFamily: "inherit", lineHeight: 1.8, resize: "none", boxSizing: "border-box" }} />
          )}
        </div>
      </div>
    );
  }

  // ── READ VIEW ──
  if (view === "read" && activeNote) {
    const note = notes.find(n => n.id === activeNote.id) || activeNote;
    return (
      <div style={{ minHeight: "100vh", background: "#f8fafc", fontFamily: "'Georgia', serif" }}>
        <div style={{ maxWidth: 700, margin: "0 auto", padding: "0 16px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 0", borderBottom: "1px solid #e2e8f0" }}>
            <button onClick={() => setView("list")} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: "0.9rem" }}>← Back</button>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => togglePin(note.id)} style={{ padding: "6px 12px", borderRadius: 8, border: "1px solid #e2e8f0", background: note.pinned ? "#fef3c7" : "white", fontSize: "0.85rem", cursor: "pointer" }}>
                {note.pinned ? "📌 Unpin" : "📌 Pin"}
              </button>
              <button onClick={() => startEdit(note)} style={{ padding: "6px 16px", borderRadius: 8, border: "none", background: "#1e293b", color: "white", fontSize: "0.85rem", cursor: "pointer" }}>Edit</button>
              <button onClick={() => setDeleteConfirm(note.id)} style={{ padding: "6px 12px", borderRadius: 8, border: "1px solid #fecaca", background: "#fff5f5", color: "#ef4444", fontSize: "0.85rem", cursor: "pointer" }}>🗑</button>
            </div>
          </div>

          {deleteConfirm === note.id && (
            <div style={{ background: "#fff5f5", border: "1px solid #fecaca", borderRadius: 12, padding: "14px 18px", margin: "14px 0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ color: "#991b1b", fontSize: "0.9rem" }}>Delete this note?</span>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => setDeleteConfirm(null)} style={{ padding: "5px 12px", borderRadius: 8, border: "1px solid #e2e8f0", background: "white", cursor: "pointer", fontSize: "0.85rem" }}>Cancel</button>
                <button onClick={() => deleteNote(note.id)} style={{ padding: "5px 12px", borderRadius: 8, border: "none", background: "#ef4444", color: "white", cursor: "pointer", fontSize: "0.85rem" }}>Delete</button>
              </div>
            </div>
          )}

          <div style={{ padding: "16px 0" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <span style={{ padding: "3px 10px", borderRadius: 20, background: CATEGORY_COLORS[note.category] + "22", color: CATEGORY_COLORS[note.category], fontSize: "0.78rem", fontWeight: 600 }}>{CATEGORY_ICONS[note.category]} {note.category}</span>
              <span style={{ color: "#94a3b8", fontSize: "0.78rem" }}>{formatDate(note.updatedAt)}</span>
              {note.pinned && <span style={{ color: "#f59e0b", fontSize: "0.8rem" }}>📌</span>}
            </div>
            <h1 style={{ fontSize: "1.8rem", fontWeight: 800, color: "#0f172a", marginBottom: 16, lineHeight: 1.3 }}>{note.title}</h1>
            <div style={{ color: "#334155", lineHeight: 1.9, fontSize: "1rem" }} dangerouslySetInnerHTML={{ __html: renderMarkdown(note.body) }} />
          </div>
        </div>
      </div>
    );
  }

  // ── LIST VIEW ──
  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", fontFamily: "'Georgia', serif" }}>
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "0 16px" }}>

        {/* Top Bar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 0 16px" }}>
          <div>
            <h1 style={{ fontSize: "1.5rem", fontWeight: 800, color: "#0f172a", margin: 0 }}>My Notes</h1>
            <p style={{ color: "#94a3b8", fontSize: "0.8rem", margin: "2px 0 0" }}>{notes.length} notes</p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => setShowPinSettings(p => !p)} style={{ width: 38, height: 38, borderRadius: 10, border: "1px solid #e2e8f0", background: "white", cursor: "pointer", fontSize: "1rem" }} title="PIN Settings">⚙️</button>
            <button onClick={() => { setUnlocked(false); setPinInput(""); }} style={{ width: 38, height: 38, borderRadius: 10, border: "1px solid #e2e8f0", background: "white", cursor: "pointer", fontSize: "1rem" }} title="Lock">🔒</button>
            <button onClick={openNew} style={{ padding: "8px 18px", borderRadius: 10, border: "none", background: "linear-gradient(135deg, #f59e0b, #d97706)", color: "#0f172a", fontWeight: 700, fontSize: "0.9rem", cursor: "pointer" }}>+ New</button>
          </div>
        </div>

        {/* PIN Settings Panel */}
        {showPinSettings && (
          <div style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: 14, padding: "18px 20px", marginBottom: 16 }}>
            <h3 style={{ margin: "0 0 14px", fontSize: "1rem", color: "#0f172a" }}>🔐 Change PIN</h3>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <input type="password" value={newPin} onChange={e => setNewPin(e.target.value)} placeholder="New PIN" maxLength={8} style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", width: 120, fontSize: "0.9rem" }} />
              <input type="password" value={confirmPin} onChange={e => setConfirmPin(e.target.value)} placeholder="Confirm PIN" maxLength={8} style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", width: 140, fontSize: "0.9rem" }} />
              <button onClick={handleChangePin} style={{ padding: "8px 18px", borderRadius: 8, border: "none", background: "#1e293b", color: "white", cursor: "pointer", fontSize: "0.9rem" }}>Update</button>
            </div>
            {pinMsg && <p style={{ color: pinMsg.includes("success") ? "#10b981" : "#ef4444", fontSize: "0.85rem", marginTop: 8 }}>{pinMsg}</p>}
          </div>
        )}

        {/* Search */}
        <div style={{ position: "relative", marginBottom: 14 }}>
          <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}>🔍</span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search notes..." style={{ width: "100%", padding: "11px 14px 11px 40px", borderRadius: 12, border: "1px solid #e2e8f0", background: "white", fontSize: "0.9rem", outline: "none", boxSizing: "border-box", color: "#1e293b" }} />
        </div>

        {/* Category Tabs */}
        <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4, marginBottom: 16, scrollbarWidth: "none" }}>
          {CATEGORIES.map(c => (
            <button key={c} onClick={() => setActiveCategory(c)} style={{ padding: "6px 14px", borderRadius: 20, border: "1px solid", whiteSpace: "nowrap", cursor: "pointer", fontSize: "0.82rem", fontWeight: 600, transition: "all 0.15s", borderColor: activeCategory === c ? (CATEGORY_COLORS[c] || "#f59e0b") : "#e2e8f0", background: activeCategory === c ? ((CATEGORY_COLORS[c] || "#f59e0b") + "18") : "white", color: activeCategory === c ? (CATEGORY_COLORS[c] || "#d97706") : "#64748b" }}>
              {CATEGORY_ICONS[c]} {c}
            </button>
          ))}
        </div>

        {/* Notes Grid */}
        {filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 0", color: "#94a3b8" }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📝</div>
            <p style={{ fontSize: "1rem" }}>{search ? "No notes found" : "No notes yet. Create your first note!"}</p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
            {filtered.map(note => (
              <div key={note.id} onClick={() => openNote(note)} style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: 14, padding: "16px 18px", cursor: "pointer", transition: "all 0.15s", position: "relative", borderTop: `3px solid ${CATEGORY_COLORS[note.category] || "#e2e8f0"}` }}
                onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 4px 20px rgba(0,0,0,0.08)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
                onMouseLeave={e => { e.currentTarget.style.boxShadow = "none"; e.currentTarget.style.transform = "none"; }}>
                {note.pinned && <span style={{ position: "absolute", top: 12, right: 14, fontSize: "0.85rem" }}>📌</span>}
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                  <span style={{ fontSize: "0.75rem", color: CATEGORY_COLORS[note.category], fontWeight: 600 }}>{CATEGORY_ICONS[note.category]} {note.category}</span>
                </div>
                <h3 style={{ margin: "0 0 6px", fontSize: "1rem", fontWeight: 700, color: "#0f172a", lineHeight: 1.4, paddingRight: note.pinned ? 24 : 0 }}>{note.title}</h3>
                <p style={{ margin: "0 0 12px", color: "#64748b", fontSize: "0.83rem", lineHeight: 1.6, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                  {note.body.replace(/[#*`]/g, "").substring(0, 120)}
                </p>
                <p style={{ margin: 0, color: "#94a3b8", fontSize: "0.75rem" }}>{formatDate(note.updatedAt)}</p>
              </div>
            ))}
          </div>
        )}

        <div style={{ height: 40 }} />
      </div>
    </div>
  );
}
