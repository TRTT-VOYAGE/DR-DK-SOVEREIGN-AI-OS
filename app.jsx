const { useEffect, useState } = React;
function App() {
  const [message,setMessage] = useState("");
  const [history,setHistory] = useState([{role:"assistant",text:"স্বাগতম। আমি DR-DK Diamond Brain interface. Local Ollama gateway চালু থাকলে আমি Llama 3-এর সঙ্গে কথা বলতে পারব।"}]);
  const [status,setStatus] = useState("Checking gateway…");
  const [busy,setBusy] = useState(false);
  useEffect(() => {
    fetch("./api/health").then(r => {if(!r.ok) throw new Error("No local gateway"); return r.json();})
      .then(data => setStatus("Local gateway online · " + data.model))
      .catch(() => setStatus("Browser demo · Local Ollama gateway not connected"));
  }, []);
  async function sendMessage(event) {
    event.preventDefault(); const text=message.trim(); if(!text || busy) return;
    setMessage(""); setHistory(items=>[...items,{role:"user",text}]); setBusy(true);
    try {
      const response=await fetch("./api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:text})});
      const data=await response.json(); if(!response.ok) throw new Error(data.error || "Brain request failed");
      setHistory(items=>[...items,{role:"assistant",text:data.answer}]);
    } catch(error) {
      setHistory(items=>[...items,{role:"assistant",text:"Local AI এখন সংযুক্ত নয়। GitHub Pages শুধু UI দেখাতে পারে; সত্যিকারের উত্তর পেতে Python gateway এবং Ollama + Llama 3 চালাতে হবে। ("+error.message+")"}]);
    } finally {setBusy(false);}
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
    </ul><p className="notice">GitHub Pages can display this interface without installing software on your phone. Local AI responses require Ollama running on the computer/device that hosts the local gateway.</p></section>
    <footer>TRTT Voyage · Explore Beyond. Discover Everything.</footer>
  </main>;
}
ReactDOM.createRoot(document.getElementById("root")).render(<App />);
