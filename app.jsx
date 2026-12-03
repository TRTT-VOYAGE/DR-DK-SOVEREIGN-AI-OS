const { useEffect, useState } = React;

const API_BASE = (window.DRDK_API_BASE || "").replace(/\/$/, "");
const IS_GITHUB_PAGES = window.location.hostname.endsWith(".github.io");

async function requestJson(path, options) {
  const response = await fetch(API_BASE + path, options);
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new Error("Gateway endpoint returned a web page instead of JSON. GitHub Pages serves static files only; configure the Python gateway/API host and set DRDK_API_BASE.");
  }
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("Gateway returned invalid JSON. Check the API host and gateway logs.");
  }
  if (!response.ok) throw new Error(data.error || "Gateway request failed (" + response.status + ").");
  return data;
}

function App() {
  const [message,setMessage] = useState("");
  const [history,setHistory] = useState([{role:"assistant",text:"স্বাগতম। আমি DR-DK Diamond Brain interface. Local Ollama gateway চালু থাকলে আমি Llama 3-এর সঙ্গে কথা বলতে পারব।"}]);
  const [status,setStatus] = useState(IS_GITHUB_PAGES ? "Static browser demo · Local Ollama gateway not connected" : "Checking gateway…");
  const [busy,setBusy] = useState(false);

  useEffect(() => {
    if (IS_GITHUB_PAGES) return;
    requestJson("/api/health")
      .then(data => {
        if (data.readiness === "ready") {
          setStatus("AI ready · " + (data.model || "configured model"));
        } else {
          setStatus("Gateway online · AI not ready · " + (data.ollama?.status || "readiness unknown"));
        }
      })
      .catch(error => setStatus("Gateway unavailable · " + error.message));
  }, []);

  async function sendMessage(event) {
    event.preventDefault();
    const text=message.trim();
    if(!text || busy) return;
    setMessage("");
    setHistory(items=>[...items,{role:"user",text}]);
    setBusy(true);
    try {
      if (IS_GITHUB_PAGES) {
        throw new Error("এই GitHub Pages ঠিকানাটি শুধু static dashboard দেখায়। AI উত্তর পেতে কম্পিউটারে Python gateway + Ollama চালু করুন, অথবা API host configure করুন।");
      }
      const data = await requestJson("/api/chat", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({message:text})
      });
      if (typeof data.answer !== "string" || !data.answer.trim()) {
        throw new Error("Gateway JSON response-এ answer পাওয়া যায়নি।");
      }
      setHistory(items=>[...items,{role:"assistant",text:data.answer}]);
    } catch(error) {
      setHistory(items=>[...items,{role:"assistant",text:"Diamond Brain এখন উত্তর দিতে পারছে না। " + error.message}]);
    } finally {
      setBusy(false);
    }
  }

  return <main className="shell">
    <header><div className="eyebrow">TRTT-VOYAGE · DIAMOND KING</div><h1>DR-DK SOVEREIGN AI OS</h1>
      <p>One control plane · One local brain · Federated repositories</p><span className="status">{status}</span></header>
    <section className="panel"><h2>Diamond Brain</h2>
      <div className="messages" aria-live="polite">{history.map((item,index)=>
        <article key={index} className={"bubble "+item.role}><b>{item.role==="user"?"আপনি":"Diamond Brain"}</b><p>{item.text}</p></article>)}</div>
      <form onSubmit={sendMessage}><textarea value={message} onChange={e=>setMessage(e.target.value)}
        placeholder="বাংলায় প্রশ্ন লিখুন…" rows="3" maxLength="8000"/>
        <button disabled={busy || !message.trim()}>{busy?"ভাবছে…":"Send"}</button></form>
    </section>
    <section className="panel"><h2>Integrated components</h2><ul>
      <li>React — browser interface</li><li>VS Code — optional development editor</li>
      <li>LangChain — optional orchestration adapter in diamond_brain.py</li>
      <li>Ollama + Llama 3 — optional local model runtime</li>
      <li>DR-DK OS — central control plane; target repositories remain separate</li>
    </ul><p className="notice">GitHub Pages can display this interface without installing software on your phone. GitHub Pages does not run the Python gateway or Ollama. Run both on a computer, or configure a separate API host.</p></section>
    <footer>TRTT Voyage · Explore Beyond. Discover Everything.</footer>
  </main>;
}
ReactDOM.createRoot(document.getElementById("root")).render(<App />);
