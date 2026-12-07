import { ArrowDown, ArrowUp, ArrowUpRight, ChevronDown, History, LogOut, MessageSquare, Plus, Search, Square, X } from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import Brand from "../components/Brand";
import ThemeToggleButton from "../components/ThemeToggleButton";
import { logout, setUser } from "../redux/slices/authSlice";
import { request, readChatEvents } from "../utils/api";
import { starterPrompts } from "../utils/starterPrompts";

const MessageList = lazy(() => import("../components2/Chat/MessageList"));
const initialPage = { items: [], next: 0, more: true, busy: false, error: "" };

function mergeById(first, second) {
  const combined = new Map(first.map((item) => [item.id, item]));
  for (const item of second) combined.set(item.id, item);
  return [...combined.values()];
}

export default function Chat() {
  const { token, username, email } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState(initialPage);
  const [historyQuery, setHistoryQuery] = useState("");
  const [thread, setThread] = useState({ ...initialPage, more: false, id: null });
  const [title, setTitle] = useState("");
  const [draft, setDraft] = useState(() => location.state?.prompt || "");
  const [notice, setNotice] = useState("");
  const [status, setStatus] = useState("");
  const [following, setFollowing] = useState(true);
  const activeTurn = useRef(null);
  const historyRequest = useRef(null);
  const threadRequest = useRef(null);
  const composer = useRef(null);
  const transcript = useRef(null);
  const transcriptContent = useRef(null);
  const historyTrigger = useRef(null);
  const historyHeading = useRef(null);
  const sendLock = Boolean(status);
  const lastMessage = thread.items.at(-1);
  const query = historyQuery.trim().toLocaleLowerCase();
  const visibleHistory = history.items.filter((conversation) =>
    (conversation.title || "Untitled conversation").toLocaleLowerCase().includes(query),
  );

  useEffect(() => {
    if (location.state?.prompt) navigate("/chat", { replace: true });
  }, [location.state, navigate]);

  function endSession(message) {
    dispatch(logout());
    navigate("/login", { replace: true, state: { message } });
  }

  function handleError(error, fallback) {
    if (error.status === 401) endSession(error.message);
    return error.status ? error.message : fallback;
  }

  useEffect(() => {
    const profile = new AbortController();
    request("/user/get-username", { token, signal: profile.signal })
      .then((user) => { if (!profile.signal.aborted) dispatch(setUser(user)); })
      .catch((error) => {
        if (!profile.signal.aborted && error.status === 401) {
          dispatch(logout());
          navigate("/login", { replace: true, state: { message: error.message } });
        }
      });
    const requests = [activeTurn, threadRequest, historyRequest];
    return () => {
      profile.abort();
      for (const ref of requests) {
        ref.current?.abort();
        ref.current = null;
      }
    };
  }, [dispatch, navigate, token]);

  useEffect(() => {
    if (!composer.current) return;
    composer.current.style.height = "auto";
    composer.current.style.height = `${Math.min(composer.current.scrollHeight, 160)}px`;
  }, [draft]);

  useEffect(() => {
    if (following && transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight;
  }, [lastMessage, status, following]);

  useEffect(() => {
    const scroll = transcript.current;
    if (!following || !scroll || !transcriptContent.current) return;
    const observer = new ResizeObserver(() => { scroll.scrollTop = scroll.scrollHeight; });
    observer.observe(transcriptContent.current);
    return () => observer.disconnect();
  }, [following]);

  useEffect(() => {
    if (historyOpen) historyHeading.current?.focus();
  }, [historyOpen]);

  function closeHistory() {
    setHistoryOpen(false);
    historyTrigger.current?.focus();
  }

  async function loadHistory(page = 0) {
    if (historyRequest.current && page > 0) return;
    historyRequest.current?.abort();
    const controller = new AbortController();
    historyRequest.current = controller;
    setHistory((current) => ({ ...current, busy: true, error: "" }));
    try {
      const result = await request(`/api/conversations?page=${page}&size=20`, { token, signal: controller.signal });
      if (controller.signal.aborted) return;
      setHistory((current) => ({
        items: page ? mergeById(current.items, result.content) : result.content,
        next: page + 1, more: !result.last, busy: false, error: "",
      }));
    } catch (error) {
      if (controller.signal.aborted) return;
      const message = handleError(error, "Couldn’t load conversation history.");
      setHistory((current) => ({ ...current, busy: false, error: message }));
    } finally {
      if (historyRequest.current === controller) historyRequest.current = null;
    }
  }

  function openHistory(event) {
    historyTrigger.current = event.currentTarget;
    setHistoryQuery("");
    setHistoryOpen(true);
    if (!historyRequest.current && history.next === 0) void loadHistory();
  }

  async function loadThread(id, page = 0) {
    threadRequest.current?.abort();
    const controller = new AbortController();
    threadRequest.current = controller;
    const scroll = transcript.current;
    const anchor = page && scroll ? { height: scroll.scrollHeight, top: scroll.scrollTop } : null;
    if (anchor) setFollowing(false);
    setThread((current) => ({
      ...(page ? current : initialPage), id, busy: true, error: "",
    }));
    try {
      const result = await request(`/api/conversations/${id}/messages?page=${page}&size=30`, { token, signal: controller.signal });
      if (controller.signal.aborted) return;
      const items = [...result.content].reverse();
      setThread((current) => ({
        id, items: page ? mergeById(items, current.items) : items,
        next: page + 1, more: !result.last, busy: false, error: "",
      }));
      if (anchor) requestAnimationFrame(() => {
        if (!controller.signal.aborted && scroll) scroll.scrollTop = anchor.top + scroll.scrollHeight - anchor.height;
      });
    } catch (error) {
      if (controller.signal.aborted) return;
      const message = handleError(error, "Couldn’t load this conversation.");
      setThread((current) => ({ ...current, busy: false, error: message }));
    } finally {
      if (threadRequest.current === controller) threadRequest.current = null;
    }
  }

  function selectThread(conversation) {
    if (activeTurn.current) return;
    threadRequest.current?.abort();
    setHistoryOpen(false);
    setTitle(conversation?.title || "");
    setNotice("");
    setDraft("");
    setFollowing(true);
    if (conversation) void loadThread(conversation.id);
    else setThread({ ...initialPage, more: false, id: null });
    composer.current?.focus();
  }

  async function send(event) {
    event.preventDefault();
    const prompt = draft.trim();
    if (!prompt || activeTurn.current || threadRequest.current || (thread.error && !thread.items.length)) return;
    const controller = new AbortController();
    activeTurn.current = controller;
    const userMessage = { id: crypto.randomUUID(), role: "USER", content: prompt };
    let answer = { id: crypto.randomUUID(), role: "ASSISTANT", content: "", sections: [], artifacts: [] };
    let id = thread.id;
    let frame = 0;
    let completed = false;
    let receivedText = false;

    function publish() {
      frame = 0;
      if (activeTurn.current !== controller || !(answer.content || answer.artifacts.length || answer.sections.length || answer.structure)) return;
      const snapshot = answer;
      setThread((current) => ({ ...current, items: mergeById(current.items, [snapshot]) }));
    }

    setDraft("");
    setNotice("");
    setFollowing(true);
    setStatus("Working on your request…");
    setThread((current) => ({ ...current, items: [...current.items, userMessage] }));
    try {
      const response = await request("/api/gemini/chat", {
        token, body: { message: prompt, conversationId: id }, signal: controller.signal, stream: true,
      });
      for await (const chunk of readChatEvents(response)) {
        if (controller.signal.aborted) break;
        switch (chunk.type) {
          case "METADATA":
            if (chunk.metadata?.conversationId != null && id == null) {
              id = chunk.metadata.conversationId;
              setThread((current) => ({ ...current, id }));
              setTitle(prompt.slice(0, 30));
            }
            break;
          case "TEXT":
            answer = { ...answer, content: answer.content + (chunk.content || "") };
            if (!receivedText) {
              receivedText = true;
              setStatus("Receiving response…");
            }
            break;
          case "SECTION":
            answer = { ...answer, sections: [...answer.sections, { title: chunk.metadata?.title, content: chunk.content }] };
            break;
          case "ARTIFACT":
            if (chunk.artifact) answer = { ...answer, artifacts: [...answer.artifacts, chunk.artifact] };
            break;
          case "PROJECT_STRUCTURE":
            answer = { ...answer, structure: chunk.projectStructure };
            break;
          case "ERROR":
            setNotice(chunk.content || "ORKA couldn’t finish this response.");
            completed = true;
            break;
          case "COMPLETE":
            completed = chunk.completed === true;
            if (completed && !answer.content.trim() && !answer.artifacts.length && !answer.sections.length && !answer.structure) {
              setNotice("ORKA returned an empty response. Try rephrasing your request.");
            }
            break;
        }
        if (completed) break;
        if (!frame) frame = requestAnimationFrame(publish);
      }
      if (!completed && !controller.signal.aborted) setNotice("The response ended early. You can continue the conversation below.");
    } catch (error) {
      if (!controller.signal.aborted) {
        const message = error instanceof TypeError ? "The connection was interrupted. Please try again." : error.message;
        setNotice(handleError(error, message || "ORKA couldn’t finish the response."));
      }
    } finally {
      if (frame) cancelAnimationFrame(frame);
      if (activeTurn.current === controller) {
        publish();
        activeTurn.current = null;
        setStatus("");
        if (controller.signal.aborted) setNotice("Response stopped.");
        if (id != null && thread.id == null) void loadHistory();
      }
    }
  }

  function choosePrompt(prompt) {
    setDraft(prompt);
    composer.current?.focus();
  }

  return (
    <main className="workspace" onKeyDown={(event) => {
      if (event.key === "Escape" && historyOpen) closeHistory();
    }}>
      <header className="workspace-header">
        <div className="workspace-heading">
          <span className="orka-brand"><Brand /> ORKA</span>
          <nav className="workspace-actions" aria-label="Workspace actions">
            <button className="button primary nav-new-chat" aria-label="New chat" title="New chat"
              disabled={sendLock} onClick={() => selectThread(null)}><Plus size={17} /><span>New chat</span></button>
            <button className="button nav-history" aria-label="Conversation history" title="Conversation history"
              aria-expanded={historyOpen} aria-controls="conversation-history"
              onClick={(event) => historyOpen ? closeHistory() : openHistory(event)}>
              <History size={17} /><span>History</span><ChevronDown size={13} className="nav-chevron" />
            </button>
          </nav>
          {title && <span className="thread-title" title={title}>{title}</span>}
        </div>
        <div className="workspace-account">
          {username && <span title={email || undefined}>{username}</span>}
          <ThemeToggleButton />
          <button className="icon-button" aria-label="Sign out" title="Sign out" onClick={() => endSession()}><LogOut size={18} /></button>
        </div>
      </header>

      <div className="history-layer" data-open={historyOpen} inert={!historyOpen}>
        <div className="history-backdrop" aria-hidden="true" onClick={closeHistory} />
        <aside className="history-panel" id="conversation-history" aria-labelledby="history-heading">
          <div className="history-heading">
            <h2 id="history-heading" ref={historyHeading} tabIndex={-1}>Conversations</h2>
            <button className="icon-button" aria-label="Close conversation history" onClick={closeHistory}><X size={18} /></button>
          </div>
          <label className="history-search">
            <Search size={16} aria-hidden="true" />
            <input type="search" aria-label="Filter loaded conversations" placeholder="Filter conversations"
              value={historyQuery} onChange={(event) => setHistoryQuery(event.target.value)} />
          </label>
          <div className="history-items custom-scrollbar">
            {visibleHistory.map((conversation) => (
              <button key={conversation.id} className="history-item" title={conversation.title}
                aria-current={thread.id === conversation.id ? "true" : undefined} disabled={sendLock}
                onClick={() => selectThread(conversation)}>
                <MessageSquare className="history-item-icon" size={16} aria-hidden="true" />
                <span>{conversation.title || "Untitled conversation"}</span>
                <ArrowUpRight className="history-item-arrow" size={15} aria-hidden="true" />
              </button>
            ))}
            {history.busy && <p role="status">Loading history…</p>}
            {!history.busy && !history.error && !history.items.length && <p>No conversations yet.</p>}
            {!history.busy && !history.error && history.items.length > 0 && !visibleHistory.length &&
              <p role="status">{history.more ? "No matches in loaded conversations." : "No matching conversations."}</p>}
            {history.error && <p role="alert">{history.error}</p>}
            {!history.busy && (history.error || (history.more && history.items.length > 0)) &&
              <button className="button secondary" onClick={() => loadHistory(history.next)}>{history.error ? "Try again" : "Load more"}</button>}
          </div>
        </aside>
      </div>

      <section className="chat-panel" aria-label="Chat with ORKA">
        <div className="transcript custom-scrollbar" ref={transcript} onScroll={(event) => {
          const element = event.currentTarget;
          setFollowing(element.scrollHeight - element.scrollTop - element.clientHeight < 64);
        }}>
          {thread.items.length === 0 && !thread.busy && !thread.error && (
            <div className="chat-welcome">
              <div className="chat-welcome-copy">
                <div className="agent-mark"><Brand /></div>
                <h1>What are we<br /><em>working on?</em></h1>
                <p>Give me the rough version. We can work it out from there.</p>
              </div>
              <div className="suggestions">
                {starterPrompts.map(({ id, icon: Icon, title: label, description, prompt }) => (
                  <button key={id} className="starter-card" onClick={() => choosePrompt(prompt)}>
                    <span className="starter-icon"><Icon size={18} /></span>
                    <span className="starter-copy"><strong>{label}</strong><small>{description}</small></span>
                    <ArrowUpRight size={17} className="starter-arrow" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="chat-width" ref={transcriptContent}>
            {thread.busy && <p className="chat-status" role="status">Loading messages…</p>}
            {thread.error && <p className="notice" role="alert">{thread.error}</p>}
            {thread.id != null && !thread.busy && (thread.error || (thread.more && thread.items.length > 0)) && (
              <button className="button secondary older-button" disabled={sendLock} onClick={() => loadThread(thread.id, thread.next)}>
                {thread.error ? "Try again" : "Load earlier messages"}
              </button>
            )}
            {thread.items.length > 0 && <Suspense fallback={<div role="status">Loading messages…</div>}>
              <MessageList messages={thread.items} />
            </Suspense>}
            {status && <p className="chat-status agent-status" role="status"><span aria-hidden="true" />{status}</p>}
          </div>
        </div>
        <div className="composer-area">
          {!following && <button className="button secondary jump-button" onClick={() => setFollowing(true)}><ArrowDown size={16} /> Latest</button>}
          {notice && <p className="notice chat-width" role="status">{notice}</p>}
          <form className="composer chat-width" onSubmit={send}>
            <textarea ref={composer} className="custom-scrollbar" aria-label="Message ORKA"
              placeholder="Ask ORKA anything…" rows={1} value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  event.currentTarget.form.requestSubmit();
                }
              }} />
            <div className="composer-actions">
              <span>Enter to send · Shift + Enter for a new line</span>
              {sendLock
                ? <button type="button" className="icon-button primary" aria-label="Stop response" title="Stop response"
                    onClick={() => activeTurn.current?.abort()}><Square size={16} /></button>
                : <button className="icon-button primary" aria-label="Send message" title="Send message"
                    disabled={!draft.trim() || thread.busy || Boolean(thread.error && !thread.items.length)}><ArrowUp size={21} /></button>}
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}
