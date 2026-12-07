import React, { useEffect, useState } from "react";
import {
  Send,
  Plus,
  History,
  Eye,
  RotateCcw,
  Trash2,
  Pencil,
  X,
  Menu,
  Monitor,
  Tablet,
  Smartphone,
  Save,
  Loader2,
  MessageSquare,
  Maximize2,
} from "lucide-react";

// ======================================================
// 1. TYPESCRIPT INTERFACES
// ======================================================

// One saved website version
interface Version {
  id: number;
  name: string;
  prompt: string;
  code: string;
  createdAt: string;
}

// One chat message
interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
}

// ======================================================
// 2. INITIAL WEBSITE CODE
// ======================================================

const initialCode = `
<!DOCTYPE html>
<html>
<head>
  <title>My AI Website</title>
  <style>
    body {
      font-family: Arial;
      background: #f8fafc;
      margin: 0;
      padding: 60px 20px;
      text-align: center;
    }

    h1 {
      color: #1e293b;
      font-size: 42px;
    }

    p {
      color: #64748b;
      font-size: 18px;
    }

    button {
      background: #2563eb;
      color: white;
      padding: 14px 25px;
      border: none;
      border-radius: 8px;
      margin-top: 20px;
    }
  </style>
</head>

<body>
  <h1>Welcome to My Website</h1>
  <p>Created using AI Website Builder.</p>
  <button>Get Started</button>
</body>
</html>
`;

// ======================================================
// 3. MAIN COMPONENT
// ======================================================

export default function Example() {

  // ----------------------------------------------------
  // A. PANEL STATES
  // ----------------------------------------------------

  // Controls visibility of the left chat panel
  const [chatOpen, setChatOpen] = useState(true);

  // Controls visibility of the right history panel
  const [historyOpen, setHistoryOpen] = useState(false);

  // Controls fullscreen preview
  const [isFullscreen, setIsFullscreen] = useState(false);


  // ----------------------------------------------------
  // B. WEBSITE PREVIEW STATES
  // ----------------------------------------------------

  // Current working website code
  const [currentCode, setCurrentCode] = useState(initialCode);

  // Which version is currently selected as the working version
  const [activeVersion, setActiveVersion] = useState<number>(1);

  // Which old version is temporarily being previewed
  // null means show the current working website
  const [previewVersion, setPreviewVersion] =
    useState<number | null>(null);

  // Controls device preview size
  const [device, setDevice] = useState<
    "desktop" | "tablet" | "mobile"
  >("desktop");


  // ----------------------------------------------------
  // C. AI CHAT STATES
  // ----------------------------------------------------

  const [prompt, setPrompt] = useState("");

  const [isGenerating, setIsGenerating] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      role: "assistant",
      content: "Hello! Describe the website you want to create.",
    },
  ]);


  // ----------------------------------------------------
  // D. VERSION HISTORY STATE
  // ----------------------------------------------------

  const [versions, setVersions] = useState<Version[]>([
    {
      id: 1,
      name: "Initial Website",
      prompt: "Initial website",
      code: initialCode,
      createdAt: new Date().toISOString(),
    },
  ]);


  // ----------------------------------------------------
  // E. SAVE STATUS
  // ----------------------------------------------------

  const [saveMessage, setSaveMessage] = useState("");


  // ====================================================
  // 4. GET THE CODE THAT SHOULD APPEAR IN THE IFRAME
  // ====================================================

  // If an older version is selected for preview,
  // display that version. Otherwise display currentCode.

  const displayedCode =
    previewVersion !== null
      ? versions.find(v => v.id === previewVersion)?.code
        ?? currentCode
      : currentCode;


  // ====================================================
  // 5. AI WEBSITE GENERATION
  // ====================================================

  // DEMO FUNCTION:
  // Replace this with your actual AI backend API call.
  // The real API should return complete generated website code.

  const generateDemoCode = (userPrompt: string) => {

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body {
            font-family: Arial;
            background: #f8fafc;
            text-align: center;
            padding: 70px 20px;
          }

          h1 {
            color: #2563eb;
            font-size: 38px;
          }

          p {
            color: #64748b;
          }

          button {
            background: #2563eb;
            color: white;
            border: none;
            padding: 14px 24px;
            border-radius: 8px;
          }
        </style>
      </head>

      <body>
        <h1>Your AI Generated Website</h1>
        <p>Latest instruction: ${userPrompt.replace(/[&<>"']/g, "")}</p>
        <button>Explore More</button>
      </body>
      </html>
    `;
  };


  // ====================================================
  // 6. CREATE A NEW VERSION
  // ====================================================

  const addVersion = (newCode: string, userPrompt: string) => {

    const newVersion: Version = {
      id: Date.now(),
      name: `Version ${versions.length + 1}`,
      prompt: userPrompt,
      code: newCode,
      createdAt: new Date().toISOString(),
    };

    // Add new version without modifying old versions
    setVersions(prev => [...prev, newVersion]);

    // Update current working website
    setCurrentCode(newCode);

    // Mark new version as current
    setActiveVersion(newVersion.id);

    // Exit old-version preview
    setPreviewVersion(null);
  };


  // ====================================================
  // 7. SEND PROMPT TO AI
  // ====================================================

  const handleSendPrompt = async () => {

    if (!prompt.trim() || isGenerating) return;

    const userPrompt = prompt.trim();

    // Add user's message to chat
    setMessages(prev => [
      ...prev,
      {
        id: Date.now(),
        role: "user",
        content: userPrompt, 
      },
    ]);

    setPrompt("");
    setIsGenerating(true);

    try {

      // DEMO: Simulate an AI response
      // Replace with your actual backend API integration.

      await new Promise(resolve => setTimeout(resolve, 1200));

      const newCode = generateDemoCode(userPrompt);

      // Save the newly generated website as a version
      addVersion(newCode, userPrompt);

      // Add assistant response
      setMessages(prev => [
        ...prev,
        {
          id: Date.now(),
          role: "assistant",
          content: "Website updated successfully! A new version has been saved.",
        },
      ]);

    } catch (error) {

      setMessages(prev => [
        ...prev,
        {
          id: Date.now(),
          role: "assistant",
          content: "Something went wrong. Please try again.",
        },
      ]);

    } finally {
      setIsGenerating(false);
    }
  };


  // ====================================================
  // 8. PREVIEW AN OLD VERSION
  // ====================================================

  const handlePreview = (version: Version) => {

    // Only changes which version is displayed.
    // Does NOT change currentCode.

    setPreviewVersion(version.id);
  };


  // ====================================================
  // 9. RESTORE AN OLD VERSION
  // ====================================================

  const handleRestore = (version: Version) => {

    // Replace current working website with old code
    setCurrentCode(version.code);

    // Update active version
    setActiveVersion(version.id);

    // Exit temporary preview mode
    setPreviewVersion(null);
  };


  // ====================================================
  // 10. EXIT OLD VERSION PREVIEW
  // ====================================================

  const handleExitPreview = () => {
    setPreviewVersion(null);
  };


  // ====================================================
  // 11. RENAME A VERSION
  // ====================================================

  const handleRename = (version: Version) => {

    const newName = window.prompt(
      "Enter a new version name:",
      version.name
    );

    if (!newName?.trim()) return;

    setVersions(prev =>
      prev.map(v =>
        v.id === version.id
          ? { ...v, name: newName.trim() }
          : v
      )
    );
  };


  // ====================================================
  // 12. DELETE A VERSION
  // ====================================================

  const handleDelete = (version: Version) => {

    // Don't allow deleting the current version
    if (version.id === activeVersion) {
      alert("You cannot delete the current working version.");
      return;
    }

    const confirmDelete = window.confirm(
      "Are you sure you want to delete this version?"
    );

    if (!confirmDelete) return;

    setVersions(prev =>
      prev.filter(v => v.id !== version.id)
    );

    // If the deleted version was being previewed,
    // return to the current working website.
    if (previewVersion === version.id) {
      setPreviewVersion(null);
    }
  };


  // ====================================================
  // 13. SAVE PROJECT IN LOCAL STORAGE
  // ====================================================

  const handleSave = () => {

    const projectData = {
      currentCode,
      activeVersion,
      versions,
      messages,
    };

    localStorage.setItem(
      "ai-builder-project",
      JSON.stringify(projectData)
    );

    setSaveMessage("Saved successfully!");

    // Clear the message after a short time
    setTimeout(() => setSaveMessage(""), 2500);
  };


  // Load previously saved project when page opens
  useEffect(() => {

    const savedProject = localStorage.getItem(
      "ai-builder-project"
    );

    if (!savedProject) return;

    try {
      const data = JSON.parse(savedProject);

      setCurrentCode(data.currentCode ?? initialCode);
      setActiveVersion(data.activeVersion ?? 1);
      setVersions(data.versions ?? []);
      setMessages(data.messages ?? []);
    } catch {
      console.error("Could not load saved project.");
    }

  }, []);


  // ====================================================
  // 14. DEVICE PREVIEW WIDTH
  // ====================================================

  const previewWidth = {
    desktop: "w-full",
    tablet: "w-[768px] max-w-full",
    mobile: "w-[375px] max-w-full",
  };


  // ====================================================
  // 15. MAIN UI
  // ====================================================

  return (

    <div className="flex h-screen flex-col overflow-hidden bg-[#080b12] text-white">

      {/* ==============================================
          TOP TOOLBAR
      ============================================== */}

      <header className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4">

        <div className="flex items-center gap-3">

          {/* Open/close chat panel */}
          <button
            onClick={() => setChatOpen(prev => !prev)}
            className="rounded-lg p-2 hover:bg-white/10"
            title="Toggle chat"
          >
            <Menu size={20} />
          </button>

          <h1 className="font-semibold">
            AI Website Builder
          </h1>

        </div>


        <div className="flex items-center gap-2">

          {/* Save project */}
          <button
            onClick={handleSave}
            className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm hover:bg-white/10"
          >
            <Save size={16} />
            <span className="hidden sm:inline">Save</span>
          </button>

          {/* Open/close history panel */}
          <button
            onClick={() => setHistoryOpen(prev => !prev)}
            className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm hover:bg-white/10"
          >
            <History size={16} />
            <span className="hidden sm:inline">History</span>
          </button>

        </div>

      </header>


      {/* Save feedback */}
      {saveMessage && (
        <div className="absolute right-4 top-20 z-50 rounded-lg bg-green-600 px-4 py-2 text-sm">
          {saveMessage}
        </div>
      )}


      {/* ==============================================
          MAIN EDITOR AREA
      ============================================== */}

      <div className="flex min-h-0 flex-1 overflow-hidden">


        {/* ============================================
            LEFT: AI CHAT PANEL
        ============================================ */}

        {chatOpen && (

          <aside className="
            fixed inset-y-16 left-0 z-40 flex w-[85%] max-w-sm
            flex-col border-r border-white/10 bg-[#0c111b]
            md:relative md:inset-auto md:w-[340px] md:max-w-none
          ">

            {/* Chat heading */}
            <div className="flex items-center justify-between border-b border-white/10 p-4">

              <div className="flex items-center gap-2">
                <MessageSquare size={18} />
                <h2 className="font-medium">AI Assistant</h2>
              </div>

              <button
                onClick={() => setChatOpen(false)}
                className="rounded-lg p-2 hover:bg-white/10"
              >
                <X size={18} />
              </button>

            </div>


            {/* Chat messages */}
            <div className="flex-1 space-y-4 overflow-y-auto p-4">

              {messages.map(message => (

                <div
                  key={message.id}
                  className={`max-w-[95%] rounded-xl p-3 text-sm ${
                    message.role === "user"
                      ? "ml-auto bg-blue-600"
                      : "bg-white/5 text-gray-300"
                  }`}
                >
                  <p>{message.content}</p>
                </div>

              ))}


               {/* Loading indicator */}
              {isGenerating && (
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <Loader2 size={16} className="animate-spin" />
                  Generating website...
                </div>
              )}

            </div>


            {/* Prompt input */}
            <div className="border-t border-white/10 p-4">

              <textarea
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                placeholder="Describe the changes you want..."
                rows={3}
                className="w-full resize-none rounded-xl border border-white/10 bg-[#080b12] p-3 text-sm outline-none placeholder:text-gray-500 focus:border-blue-500"
              />

              <button
                onClick={handleSendPrompt}
                disabled={isGenerating || !prompt.trim()}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 text-sm font-medium hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={16} />
                Generate Website
              </button>

            </div>

          </aside>

        )}


        {/* Mobile chat backdrop */}
        {chatOpen && (
          <div
            onClick={() => setChatOpen(false)}
            className="fixed inset-0 z-30 bg-black/60 md:hidden"
          />
        )}


        {/* ============================================
            CENTER: WEBSITE PREVIEW
        ============================================ */}

        <main className="flex min-w-0 flex-1 flex-col">

          {/* Preview toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-3 py-3">

            <div className="flex items-center gap-2">

              <button
                onClick={() => setDevice("desktop")}
                className={`rounded-lg p-2 ${
                  device === "desktop"
                    ? "bg-blue-600"
                    : "hover:bg-white/10"
                }`}
                title="Desktop"
              >
                <Monitor size={18} />
              </button>

              <button
                onClick={() => setDevice("tablet")}
                className={`rounded-lg p-2 ${
                  device === "tablet"
                    ? "bg-blue-600"
                    : "hover:bg-white/10"
                }`}
                title="Tablet"
              >
                <Tablet size={18} />
              </button>

              <button
                onClick={() => setDevice("mobile")}
                className={`rounded-lg p-2 ${
                  device === "mobile"
                    ? "bg-blue-600"
                    : "hover:bg-white/10"
                }`}
                title="Mobile"
              >
                <Smartphone size={18} />
              </button>

            </div>


            <div className="flex items-center gap-2">

              {previewVersion !== null && (
                <button
                  onClick={handleExitPreview}
                  className="rounded-lg bg-amber-500/15 px-3 py-2 text-xs text-amber-300 hover:bg-amber-500/25"
                >
                  Exit old preview
                </button>
              )}

              <button
                onClick={() => setIsFullscreen(prev => !prev)}
                className="rounded-lg p-2 hover:bg-white/10"
                title="Toggle fullscreen"
              >
                <Maximize2 size={17} />
              </button>

            </div>

          </div>


          {/* Preview area */}
          <div className={`flex flex-1 items-start justify-center overflow-auto bg-[#111827] p-3 sm:p-6 ${
            isFullscreen ? "fixed inset-0 z-50" : ""
          }`}>

            <div className={`h-full min-h-[500px] overflow-hidden rounded-xl bg-white shadow-2xl ${
              previewWidth[device]
            }`}>

              {/* 
                srcDoc displays the generated HTML.
                sandbox restricts access to the parent application.
              */}

              <iframe
                title="Generated website preview"
                srcDoc={displayedCode}
                sandbox="allow-scripts"
                className="h-full min-h-[500px] w-full border-0"
              />

            </div>

          </div>

        </main>


        {/* ============================================
            RIGHT: VERSION HISTORY PANEL
        ============================================ */}

        {historyOpen && (

          <aside className="
            fixed inset-y-16 right-0 z-40 flex w-[85%] max-w-sm
            flex-col border-l border-white/10 bg-[#0c111b]
            md:relative md:inset-auto md:w-[300px] md:max-w-none
          ">

            {/* History heading */}
            <div className="flex items-center justify-between border-b border-white/10 p-4">

              <div>
                <h2 className="font-semibold">Version History</h2>
                <p className="mt-1 text-xs text-gray-500">
                  {versions.length} saved versions
                </p>
              </div>

              <button
                onClick={() => setHistoryOpen(false)}
                className="rounded-lg p-2 hover:bg-white/10"
              >
                <X size={18} />
              </button>

            </div>


            {/* List of versions */}
            <div className="flex-1 space-y-3 overflow-y-auto p-3">

              {versions.slice().reverse().map(version => (

                <div
                  key={version.id}
                  className={`rounded-xl border p-3 ${
                    activeVersion === version.id
                      ? "border-blue-500 bg-blue-500/10"
                      : "border-white/10 bg-white/[0.02]"
                  }`}
                >

                  {/* Version name and current badge */}
                  <div className="flex items-center justify-between gap-2">

                    <h3 className="text-sm font-medium">
                      {version.name}
                    </h3>

                    {activeVersion === version.id && (
                      <span className="rounded-full bg-green-500/15 px-2 py-1 text-[10px] text-green-400">
                        Current
                      </span>
                    )}

                  </div>


                  {/* Prompt that created this version */}
                  <p className="mt-2 line-clamp-2 text-xs text-gray-400">
                    {version.prompt}
                  </p>


                  {/* Creation date */}
                  <p className="mt-2 text-[10px] text-gray-500">
                    {new Date(version.createdAt).toLocaleString()}
                  </p>


                  {/* Version actions */}
                  <div className="mt-3 flex flex-wrap gap-2">

                    {/* Preview old version */}
                    <button
                      onClick={() => handlePreview(version)}
                      className="flex items-center gap-1 rounded-md bg-white/10 px-2 py-1.5 text-xs hover:bg-white/20"
                    >
                      <Eye size={13} />
                      Preview
                    </button>


                    {/* Restore old version */}
                    {activeVersion !== version.id && (
                      <button
                        onClick={() => handleRestore(version)}
                        className="flex items-center gap-1 rounded-md bg-blue-600/20 px-2 py-1.5 text-xs text-blue-300 hover:bg-blue-600/30"
                      >
                        <RotateCcw size={13} />
                        Restore
                      </button>
                    )}


                    {/* Rename version */}
                    <button
                      onClick={() => handleRename(version)}
                      className="rounded-md bg-white/10 p-1.5 hover:bg-white/20"
                      title="Rename"
                    >
                      <Pencil size={13} />
                    </button>


                    {/* Delete version */}
                    {activeVersion !== version.id && (
                      <button
                        onClick={() => handleDelete(version)}
                        className="rounded-md bg-red-500/10 p-1.5 text-red-400 hover:bg-red-500/20"
                        title="Delete"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}

                  </div>

                </div>

              ))}

            </div>

          </aside>

        )}


        {/* Mobile history backdrop */}
        {historyOpen && (
          <div
            onClick={() => setHistoryOpen(false)}
            className="fixed inset-0 z-30 bg-black/60 md:hidden"
          />
        )}

      </div>

    </div>
  );
}
