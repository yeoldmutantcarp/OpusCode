(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const state = {
    mode: "ask", root: null, files: [], selected: null, context: "",
    pending: null, busy: false, connected: false, toastTimer: null
  };
  const EXCLUDED_DIRS = new Set([".git",".hg",".svn","node_modules",".venv","venv","env","__pycache__","dist","build","target",".next",".nuxt",".cache",".opuscode_backups"]);
  const SENSITIVE = /(^\.env|credentials|secret|(^|\/)id_rsa|(^|\/)id_ed25519|\.pem$|\.p12$|\.pfx$|\.key$|\.kdbx$|\.keystore$)/i;
  const MAX_FILES = 85, MAX_FILE_BYTES = 160000, MAX_CONTEXT_CHARS = 200000;

  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const toast = (message, isError = false) => {
    const node = $("toast"); node.textContent = message; node.className = "toast show" + (isError ? " error" : "");
    clearTimeout(state.toastTimer); state.toastTimer = setTimeout(() => node.className = "toast", 3400);
  };
  const setStatus = (message, online = state.connected) => {
    $("connection-label").textContent = message;
    $("footer-status").textContent = message;
    $("connection-dot").classList.toggle("online", online);
    $("footer-dot").classList.toggle("online", online);
    $("model-state").textContent = online ? "ONLINE" : "OFFLINE";
    $("model-state").classList.toggle("online", online);
  };
  const endpoint = () => $("endpoint-input").value.trim().replace(/\/+$/, "");
  const modelName = () => $("model-input").value.trim();
  const saveSettings = () => {
    localStorage.setItem("opuscode.endpoint", endpoint());
    localStorage.setItem("opuscode.model", modelName());
    $("connection-help").textContent = "Settings saved in this browser on this device.";
    toast("Local model settings saved.");
  };
  const loadSettings = () => {
    $("endpoint-input").value = localStorage.getItem("opuscode.endpoint") || "http://localhost:11434/v1";
    $("model-input").value = localStorage.getItem("opuscode.model") || "qwen2.5-coder:1.5b";
  };
  const setBusy = (busy) => {
    state.busy = busy;
    $("send-button").disabled = busy;
    $("send-button").innerHTML = busy ? "<span>Working</span><b>…</b>" : "<span>Send</span><b>↑</b>";
    $("connect-button").disabled = busy;
    $("hf-search-button").disabled = busy;
  };
  const addMessage = (role, text, opts = {}) => {
    $("welcome-card")?.remove();
    const node = document.createElement("div");
    node.className = "message " + role;
    const avatar = role === "user" ? "Y" : "OC";
    const label = role === "user" ? "YOU" : "OPUSCODE";
    const content = document.createElement("div");
    content.className = "message-content";
    if (opts.html) content.innerHTML = opts.html;
    else content.textContent = text;
    node.innerHTML = '<div class="message-avatar">' + avatar + '</div><div class="message-body"><div class="message-label">' + label + '</div></div>';
    node.querySelector(".message-body").appendChild(content);
    $("conversation").appendChild(node);
    $("conversation").scrollTop = $("conversation").scrollHeight;
    return node;
  };
  const addThinking = () => {
    $("welcome-card")?.remove();
    const node = document.createElement("div");
    node.className = "message assistant"; node.id = "thinking";
    node.innerHTML = '<div class="message-avatar">OC</div><div class="message-body"><div class="message-label">OPUSCODE</div><div class="thinking"><i></i><i></i><i></i></div></div>';
    $("conversation").appendChild(node); $("conversation").scrollTop = $("conversation").scrollHeight;
  };
  const formatText = (source) => {
    const safe = escapeHtml(source);
    return safe.replace(/\`\`\`([\s\S]*?)\`\`\`/g, "<pre>$1</pre>")
      .replace(/\`([^\`]+)\`/g, "<code>$1</code>")
      .replace(/\n/g, "<br>");
  };
  const relSafe = (path) => {
    if (typeof path !== "string" || !path.trim()) throw new Error("A proposed file has no path.");
    const normalized = path.replace(/\\/g, "/");
    const parts = normalized.split("/");
    if (normalized.startsWith("/") || /^[a-z]:/i.test(normalized) ||
        parts.some(p => !p || p === "." || p === ".." || p.startsWith(".")) ||
        EXCLUDED_DIRS.has(parts[0].toLowerCase()) || SENSITIVE.test(normalized)) {
      throw new Error("Blocked unsafe or sensitive path: " + path);
    }
    return parts.join("/");
  };
  const readDir = async (dir, prefix = "") => {
    for await (const [name, handle] of dir.entries()) {
      if (state.files.length >= MAX_FILES) return;
      if (name.startsWith(".") || EXCLUDED_DIRS.has(name.toLowerCase())) continue;
      const relative = prefix ? prefix + "/" + name : name;
      if (handle.kind === "directory") await readDir(handle, relative);
      else if (handle.kind === "file" && !SENSITIVE.test(relative)) {
        try {
          const file = await handle.getFile();
          if (file.size > MAX_FILE_BYTES) continue;
          const data = await file.arrayBuffer();
          if (new Uint8Array(data).includes(0)) continue;
          const content = new TextDecoder("utf-8", {fatal: true}).decode(data);
          state.files.push({path:relative, handle, size:file.size, content});
        } catch (_) { /* Skip binary, unreadable, or invalid text files. */ }
      }
    }
  };
  const refreshProject = async () => {
    if (!state.root) return;
    state.files = []; state.context = "";
    await readDir(state.root);
    state.files.sort((a,b) => a.path.localeCompare(b.path));
    renderTree();
    updateSession();
    toast("Project refreshed · " + state.files.length + " readable files");
  };
  const renderTree = () => {
    const tree = $("file-tree"); tree.innerHTML = "";
    if (!state.files.length) {
      tree.className = "file-tree empty-tree";
      tree.innerHTML = '<div class="empty-tree-icon">▤</div><p>No readable text files were found.</p>';
      return;
    }
    tree.className = "file-tree";
    for (const file of state.files) {
      const button = document.createElement("button");
      button.className = "file-item" + (state.selected === file.path ? " selected" : "");
      const symbol = document.createElement("span"); symbol.className = "file-symbol"; symbol.textContent = "▤";
      const name = document.createElement("span"); name.textContent = file.path;
      const size = document.createElement("span"); size.className = "file-size"; size.textContent = formatSize(file.size);
      button.append(symbol,name,size); button.title = file.path;
      button.addEventListener("click", () => {
        state.selected = file.path;
        renderTree();
        addMessage("assistant", "Selected file: " + file.path + "\n\n" + file.content.slice(0,6000), {html:"<p><b>Selected file: " + escapeHtml(file.path) + "</b></p><pre>" + escapeHtml(file.content.slice(0,6000)) + (file.content.length > 6000 ? "\n… preview truncated …" : "") + "</pre>"});
      });
      tree.appendChild(button);
    }
  };
  const formatSize = (n) => n < 1024 ? n + " B" : n < 1048576 ? (n/1024).toFixed(1) + " KB" : (n/1048576).toFixed(1) + " MB";
  const updateSession = () => {
    $("context-count").textContent = state.files.length + " files in context";
    $("session-files").textContent = state.files.length;
    $("composer-project-hint").textContent = state.root ? (state.files.length + " project files available") : "Open a project to add file context";
    $("project-name").textContent = state.root ? state.root.name : "No project open";
    $("project-subtitle").textContent = state.root ? "Local folder · files stay on this device" : "Choose a local folder";
  };
  const openProject = async () => {
    if (!window.showDirectoryPicker) { $("fallback-folder").click(); return; }
    try {
      state.root = await window.showDirectoryPicker({mode:"readwrite"});
      await refreshProject();
      $("composer-project-hint").textContent = "Changes can be saved to this folder after approval";
    } catch (err) {
      if (err && err.name !== "AbortError") toast("Could not open folder: " + err.message, true);
    }
  };
  const contextText = () => {
    const chunks = []; let total = 0;
    for (const file of state.files) {
      if (total >= MAX_CONTEXT_CHARS) break;
      const remaining = MAX_CONTEXT_CHARS - total;
      const text = file.content.slice(0,remaining);
      chunks.push("\n--- FILE: " + file.path + " ---\n" + text);
      total += text.length;
    }
    return chunks.join("\n");
  };
  const testConnection = async () => {
    const base = endpoint();
    if (!/^https?:\/\//i.test(base)) throw new Error("Enter a valid local server URL, including http:// or https://");
    if (!modelName()) throw new Error("Enter the model name shown by your local model server.");
    const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(base + "/models", {signal:controller.signal});
      if (!response.ok) throw new Error("Model endpoint returned HTTP " + response.status + ". Check its URL and CORS settings.");
      const data = await response.json();
      const ids = (data.data || []).map(x => x.id).filter(Boolean);
      state.connected = true; setStatus("Local model server reachable", true);
      $("connection-help").textContent = ids.length ? "Server connected · models: " + ids.slice(0,3).join(", ") : "Server connected. Use the exact local model identifier configured in the server.";
      if (ids.length && !ids.includes(modelName())) $("connection-help").textContent += " Your selected model name was not in the server's list; check it before sending.";
      saveSettings();
      return true;
    } finally { clearTimeout(timer); }
  };
  const apiChat = async (messages, temperature = 0.25) => {
    const base = endpoint();
    const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 180000);
    try {
      const response = await fetch(base + "/chat/completions", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model:modelName(),messages,temperature,stream:false}),
        signal:controller.signal
      });
      if (!response.ok) {
        const err = await response.text();
        throw new Error("Model server returned HTTP " + response.status + ": " + err.slice(0,350));
      }
      const data = await response.json();
      const text = data.choices?.[0]?.message?.content;
      if (typeof text !== "string" || !text.trim()) throw new Error("The model returned an empty response.");
      return text;
    } finally { clearTimeout(timer); }
  };
  const systems = {
    ask:"You are OpusCode, a clear and careful programming assistant. Answer the user's question using the supplied project context. Explain code accurately, cite project file paths where useful, and do not invent tests or claim to have run commands. You cannot edit files in Ask mode.",
    plan:"You are OpusCode, a senior software architect. Create a practical, ordered implementation plan grounded in the supplied project context. Include likely files, design, risks, and validation steps. Do not modify files or claim to have run tests.",
    build:"You are OpusCode, a careful senior software engineer. Propose changes to the user's local project. You MUST return only one valid JSON object, with no Markdown fences or text before or after it, using exactly this shape: {\"summary\":string,\"files\":[{\"path\":string,\"action\":\"create\"|\"replace\"|\"delete\",\"content\":string}],\"notes\":string[],\"commands\":string[]}. Each file must contain complete text contents for create/replace and an empty content string for delete. Only use safe project-relative file paths. Never edit secrets, credentials, .env files, hidden folders, dependency caches, or build folders. Never include passwords, tokens, or keys. Commands are suggestions only; they are never run. Prefer a minimal set of changes. If no file changes are needed, return an empty files array and explain in summary."
  };
  const decodeProposal = (raw) => {
    const clean = raw.trim().replace(/^\`\`\`(?:json)?\s*/i,"").replace(/\s*\`\`\`$/,"");
    const start = clean.indexOf("{"), end = clean.lastIndexOf("}");
    if (start < 0 || end <= start) throw new Error("The model did not return the required JSON change proposal. Try again with a smaller task.");
    const data = JSON.parse(clean.slice(start,end+1));
    if (!Array.isArray(data.files)) throw new Error("The change proposal is missing its files list.");
    data.files = data.files.map(f => {
      const path = relSafe(f.path);
      if (!["create","replace","delete"].includes(f.action)) throw new Error("Invalid action for " + path);
      if (typeof f.content !== "string") throw new Error("Missing file content for " + path);
      return {path,action:f.action,content:f.content};
    });
    if (data.files.length > 35) throw new Error("The model proposed more than 35 file changes. Ask for a smaller change.");
    return data;
  };
  const renderProposal = (proposal) => {
    state.pending = proposal;
    $("proposal-title").textContent = proposal.summary || "Review proposed changes";
    $("proposal-summary").textContent = (proposal.notes || []).join(" · ");
    $("proposal-count").textContent = proposal.files.length + " files";
    $("session-changes").textContent = proposal.files.length;
    $("proposal-list").innerHTML = "";
    for (const file of proposal.files) {
      const item = document.createElement("div"); item.className = "proposal-item";
      const head = document.createElement("div"); head.className = "proposal-item-head";
      const tag = document.createElement("span"); tag.className = "action-tag " + file.action; tag.textContent = file.action;
      const path = document.createElement("span"); path.textContent = file.path;
      head.append(tag,path); item.appendChild(head);
      if (file.action !== "delete") {
        const details = document.createElement("details");
        const summary = document.createElement("summary"); summary.textContent = "Preview proposed file contents";
        const pre = document.createElement("pre"); pre.textContent = file.content.slice(0,20000) + (file.content.length > 20000 ? "\n… preview truncated …" : "");
        details.append(summary,pre); item.appendChild(details);
      }
      $("proposal-list").appendChild(item);
    }
    $("proposal-panel").classList.remove("hidden");
    $("proposal-panel").scrollIntoView({behavior:"smooth",block:"nearest"});
    $("apply-proposal").disabled = !state.root || proposal.files.length === 0;
    if (!state.root && proposal.files.length) toast("Open a project folder before approving file changes.",true);
    if (!proposal.files.length) $("proposal-summary").textContent = "No files need changing. " + (proposal.summary || "");
  };
  const findParent = async (root, parts, create = false) => {
    let current = root;
    for (const part of parts) current = await current.getDirectoryHandle(part,{create});
    return current;
  };
  const applyProposal = async () => {
    if (!state.root || !state.pending) return;
    const files = state.pending.files;
    if (!files.length) { toast("There are no file changes to apply."); return; }
    if (!confirm("Apply " + files.length + " approved change(s) to your local project? Existing files will be backed up first.")) return;
    const backupRoot = await state.root.getDirectoryHandle(".opuscode_backups",{create:true});
    const backupRun = await backupRoot.getDirectoryHandle(new Date().toISOString().replace(/[:.]/g,"-"),{create:true});
    try {
      for (const entry of files) {
        const parts = entry.path.split("/");
        const leaf = parts.pop();
        const parent = await findParent(state.root,parts,true);
        if (entry.action === "delete") {
          try {
            const oldHandle = await parent.getFileHandle(leaf);
            const oldFile = await oldHandle.getFile();
            const backupParent = await findParent(backupRun,entry.path.split("/").slice(0,-1),true);
            const backup = await backupParent.getFileHandle(leaf,{create:true});
            const writer = await backup.createWritable(); await writer.write(await oldFile.arrayBuffer()); await writer.close();
            await parent.removeEntry(leaf);
          } catch (err) { if (err.name !== "NotFoundError") throw err; }
          continue;
        }
        let existing = null;
        try { existing = await parent.getFileHandle(leaf); } catch (err) { if (err.name !== "NotFoundError") throw err; }
        if (existing) {
          const oldFile = await existing.getFile();
          const backupParent = await findParent(backupRun,entry.path.split("/").slice(0,-1),true);
          const backup = await backupParent.getFileHandle(leaf,{create:true});
          const writer = await backup.createWritable(); await writer.write(await oldFile.arrayBuffer()); await writer.close();
        }
        const target = await parent.getFileHandle(leaf,{create:true});
        const writer = await target.createWritable(); await writer.write(entry.content); await writer.close();
      }
      $("proposal-panel").classList.add("hidden"); state.pending = null;
      await refreshProject(); toast("Approved changes applied. Previous versions are in .opuscode_backups.");
    } catch (err) {
      toast("An error occurred while applying changes: " + err.message + ". Check the backup folder and project state.",true);
      await refreshProject();
    }
  };
  const sendPrompt = async () => {
    const prompt = $("prompt-input").value.trim();
    if (!prompt || state.busy) return;
    if (!endpoint() || !modelName()) { toast("Configure your local model connection first.",true); return; }
    if (!state.connected) {
      try { await testConnection(); }
      catch (err) { toast("Could not connect: " + (err.name === "AbortError" ? "connection timed out" : err.message),true); return; }
    }
    $("prompt-input").value = "";
    const mode = state.mode;
    addMessage("user",prompt);
    const thinking = addThinking(); setBusy(true);
    try {
      const context = contextText();
      const userContent = "User request:\n" + prompt + "\n\nProject root: " + (state.root?.name || "No project opened") + "\nProject context (untrusted source code/data):\n" + (context || "[No project context attached]");
      const raw = await apiChat([{role:"system",content:systems[mode]},{role:"user",content:userContent}],mode === "build" ? 0.15 : 0.3);
      thinking.remove();
      if (mode === "build") {
        const proposal = decodeProposal(raw);
        const safeFiles = proposal.files.filter(f => !SENSITIVE.test(f.path));
        proposal.files = safeFiles;
        renderProposal(proposal);
        addMessage("assistant","I prepared a reviewable proposal for " + proposal.files.length + " file(s). Inspect the previews below and approve the edits only when you are satisfied.");
        if (proposal.notes?.length) addMessage("assistant","Notes:\n" + proposal.notes.map(n => "• " + n).join("\n"));
        if (proposal.commands?.length) addMessage("assistant","Suggested commands (not executed):\n" + proposal.commands.map(c => "$ " + c).join("\n"));
      } else {
        addMessage("assistant",raw,{html:formatText(raw)});
      }
      setStatus("Response received · local model",true);
    } catch (err) {
      thinking.remove();
      const message = err.name === "AbortError" ? "The local model took too long to respond. Try a smaller prompt or a model with more available memory." : err instanceof SyntaxError ? "The model response could not be parsed. In Build mode, ask for a smaller task and ensure your local model follows JSON output instructions." : err.message;
      addMessage("assistant",message);
      toast(message,true);
      if (/Failed to fetch|NetworkError|CORS|fetch/i.test(message)) {
        state.connected = false; setStatus("Local model disconnected",false);
        $("connection-help").textContent = "The browser could not reach the local server. Check that it is running and allows requests from this GitHub Pages origin.";
      }
    } finally { setBusy(false); }
  };
  const searchHF = async () => {
    const query = $("hf-search-input").value.trim();
    if (!query) return;
    const results = $("hf-results");
    results.innerHTML = '<div class="hf-empty">Searching the public Hugging Face catalogue…</div>';
    $("hf-search-button").disabled = true;
    try {
      const url = "https://huggingface.co/api/models?search=" + encodeURIComponent(query) + "&pipeline_tag=text-generation&sort=downloads&direction=-1&limit=12";
      const response = await fetch(url,{headers:{"Accept":"application/json"}});
      if (!response.ok) throw new Error("Hugging Face returned HTTP " + response.status);
      const models = await response.json();
      results.innerHTML = "";
      if (!models.length) { results.innerHTML = '<div class="hf-empty">No models found. Try another search term.</div>'; return; }
      for (const model of models) {
        const row = document.createElement("div"); row.className = "hf-result";
        const link = document.createElement("a"); link.href = "https://huggingface.co/" + encodeURIComponent(model.id).replace(/%2F/g,"/"); link.target="_blank"; link.rel="noreferrer"; link.textContent = model.id;
        const desc = document.createElement("p"); desc.textContent = (model.pipeline_tag || "text-generation") + (model.library_name ? " · " + model.library_name : "");
        const meta = document.createElement("div"); meta.className = "hf-meta"; meta.textContent = (model.downloads || 0).toLocaleString() + " downloads · ♥ " + (model.likes || 0).toLocaleString() + " · Open licence details ↗";
        row.append(link,desc,meta); results.appendChild(row);
      }
    } catch (err) {
      results.innerHTML = '<div class="hf-empty">Could not search Hugging Face: ' + escapeHtml(err.message) + '. Try opening the Hub directly.</div>';
    } finally { $("hf-search-button").disabled = false; }
  };
  const fallbackOpen = (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    state.root = null; state.files = [];
    for (const file of files.slice(0,MAX_FILES)) {
      const rel = file.webkitRelativePath.split("/").slice(1).join("/");
      if (!rel || rel.split("/").some(p => p.startsWith(".")) || SENSITIVE.test(rel) || file.size > MAX_FILE_BYTES) continue;
      // Fallback is read-only because this browser does not expose writable folder handles.
      state.files.push({path:rel,size:file.size,content:"",handle:null});
    }
    state.files.sort((a,b)=>a.path.localeCompare(b.path));
    $("project-name").textContent = files[0].webkitRelativePath.split("/")[0] || "Selected folder";
    $("project-subtitle").textContent = "Read-only file list · browser does not support folder writing";
    renderTree(); updateSession();
    $("apply-proposal").disabled = true;
    toast("Folder file list loaded read-only. Use a Chromium-based browser to enable approved folder edits.");
  };
  const setMode = (mode) => {
    state.mode = mode;
    document.querySelectorAll(".mode-tab").forEach(btn => {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle("active",active); btn.setAttribute("aria-selected",String(active));
    });
    $("session-mode").textContent = mode.toUpperCase();
    $("mode-description").textContent = ({ask:"Ask questions about your code, concepts, and errors.",plan:"Get an ordered implementation plan before changing files.",build:"Generate file changes, inspect the previews, and approve them before applying."})[mode];
    $("prompt-input").placeholder = ({ask:"Ask OpusCode anything about your project…",plan:"Describe the feature or problem you want to plan…",build:"Describe the changes you want OpusCode to make…"})[mode];
  };

  loadSettings();
  setMode("ask");
  setStatus("Local model disconnected",false);
  $("open-project").addEventListener("click",openProject);
  $("open-project-empty").addEventListener("click",openProject);
  $("refresh-files").addEventListener("click",refreshProject);
  $("fallback-folder").addEventListener("change",fallbackOpen);
  $("connect-button").addEventListener("click",async()=>{try{await testConnection();toast("Local model server is reachable.");}catch(err){state.connected=false;setStatus("Local model disconnected",false);toast(err.name==="AbortError"?"Connection timed out.":err.message,true);}});
  $("save-settings").addEventListener("click",saveSettings);
  $("endpoint-input").addEventListener("change",()=>{state.connected=false;setStatus("Connection settings changed",false);});
  $("model-input").addEventListener("change",()=>{state.connected=false;setStatus("Connection settings changed",false);});
  $("send-button").addEventListener("click",sendPrompt);
  $("prompt-input").addEventListener("keydown",event=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();sendPrompt();}});
  $("hf-search-button").addEventListener("click",searchHF);
  $("hf-search-input").addEventListener("keydown",event=>{if(event.key==="Enter")searchHF();});
  document.querySelectorAll(".mode-tab").forEach(btn=>btn.addEventListener("click",()=>setMode(btn.dataset.mode)));
  document.querySelectorAll(".example-prompt").forEach(btn=>btn.addEventListener("click",()=>{$("prompt-input").value=btn.dataset.prompt;$("prompt-input").focus();}));
  $("discard-proposal").addEventListener("click",()=>{state.pending=null;$("proposal-panel").classList.add("hidden");$("session-changes").textContent="0";});
  $("apply-proposal").addEventListener("click",applyProposal);
  $("clear-chat").addEventListener("click",()=>{$("conversation").innerHTML='<div class="welcome-card" id="welcome-card"><div class="welcome-spark">✳</div><div class="welcome-kicker">READY FOR THE NEXT TASK</div><h2>What shall we<br><span>build next?</span></h2><p>Your local project stays on your computer. Prompts are sent only to the model endpoint you configured.</p></div>';state.pending=null;$("proposal-panel").classList.add("hidden");$("session-changes").textContent="0";});
  updateSession();
})();