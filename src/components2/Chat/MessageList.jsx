import { memo, useState } from "react";
import { Check, Copy, Download, FileCode2 } from "lucide-react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Brand from "../../components/Brand";

const markdownPlugins = [remarkGfm];
const markdownComponents = {
  a: (props) => <a href={props.href} target="_blank" rel="noopener noreferrer">{props.children}</a>,
  img: ({ alt }) => alt ? <span>{alt}</span> : null,
};

const fileBlock = /^FILE:[ \t]*(.+)\r?\n[ \t]*LANGUAGE:[ \t]*(.+)\r?\n[ \t]*`{3}[^\r\n]*\r?\n([\s\S]*?)^`{3}[ \t]*$/gm;

function responseFiles(content) {
  const files = [];
  const text = (content || "").replace(fileBlock, (_, path, language, body) => {
    files.push({ filePath: path.trim(), language: language.trim(), content: body, exportable: true });
    return "";
  }).trim();
  return { files, text };
}

function CopyButton({ value, label = "Copy response" }) {
  const [state, setState] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("Copied");
    } catch {
      setState("Clipboard unavailable");
    }
  }
  return <button type="button" className="icon-button" aria-label={label} title={state || label} onClick={copy}
    onBlur={() => setState("")}>
    {state === "Copied" ? <Check size={15} /> : <Copy size={15} />}
    <span className="sr-only" role="status">{state}</span>
  </button>;
}

function download(artifact) {
  const url = URL.createObjectURL(new Blob([artifact.content], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = (artifact.fileName || artifact.filePath || "artifact.txt").split(/[\\/]/).at(-1);
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Artifact({ artifact }) {
  const path = artifact.filePath || artifact.fileName || "Generated file";
  return (
    <details className="artifact">
      <summary><FileCode2 size={17} /> <span>{path}</span></summary>
      <div className="artifact-toolbar">
        <span>{artifact.language || "Text"}</span>
        <CopyButton value={artifact.content} label={`Copy ${path}`} />
        {artifact.exportable && <button className="icon-button" type="button" title="Download file" aria-label={`Download ${path}`}
          onClick={() => download(artifact)}><Download size={16} /></button>}
      </div>
      <pre className="custom-scrollbar"><code>{artifact.content}</code></pre>
    </details>
  );
}

function Tree({ nodes }) {
  return <ul>{nodes.map((node) => <li key={node.path || node.name}>
    <span>{node.name}{node.directory ? "/" : ""}</span>
    {node.children?.length > 0 && <Tree nodes={node.children} />}
  </li>)}</ul>;
}

function RichText({ children }) {
  return <div className="markdown"><Markdown remarkPlugins={markdownPlugins} components={markdownComponents}>{children}</Markdown></div>;
}

const Message = memo(function Message({ message }) {
  if (message.role === "USER") return <article className="user-message" aria-label="You">{message.content}</article>;
  const legacy = message.content?.match(/^FILE:[ \t]*(.+)\r?\nLANGUAGE:[ \t]*(.+)\r?\n\r?\n([\s\S]*)$/);
  const legacyCode = legacy && !/^(text|english)$/i.test(legacy[2].trim());
  const parsed = responseFiles(message.content);
  const singleFile = !parsed.files.length && legacyCode;
  const text = !parsed.files.length && legacy ? legacy[3] : parsed.text;
  const files = message.artifacts?.length ? message.artifacts : parsed.files;
  const copyValue = message.content?.trim() || message.sections?.map((section) => [section.title, section.content].filter(Boolean).join("\n")).join("\n\n");
  return (
    <article className="assistant-message" aria-label="ORKA">
      <div className="assistant-label"><Brand /> ORKA</div>
      {singleFile && !files.length ? <Artifact artifact={{ filePath: legacy[1], language: legacy[2], content: text, exportable: true }} />
        : text ? <RichText>{text}</RichText> : message.sections?.map((section, index) => (
          <section key={index}>{section.title && <h3>{section.title}</h3>}<RichText>{section.content || ""}</RichText></section>
        ))}
      {message.structure && <details className="artifact project-tree">
        <summary>Project structure</summary><Tree nodes={message.structure.children || []} />
      </details>}
      {files.map((artifact, index) => <Artifact key={`${artifact.filePath}-${index}`} artifact={artifact} />)}
      {copyValue && <CopyButton value={copyValue} />}
    </article>
  );
});

export default function MessageList({ messages }) {
  return <div className="message-list">{messages.map((message) => <Message message={message} key={message.id} />)}</div>;
}
