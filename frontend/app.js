(() => {
  const API_URL = (window.BRIEFLY_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
  const TOPICS = ["Technology", "Artificial Intelligence", "Finance", "Business", "Startups", "Science", "Sports", "Politics", "Entertainment"];
  const TOKEN_KEY = "briefly_access_token";
  const app = document.querySelector("#app");
  const header = document.querySelector("#header-actions");
  let token = localStorage.getItem(TOKEN_KEY);
  let user = null;
  let news = null;
  let selected = [];
  let toastTimer;

  function escapeHtml(value = "") {
    return String(value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  }
  function toast(message) {
    const el = document.querySelector("#toast"); el.textContent = message; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  }
  async function request(path, options = {}) {
    const headers = { ...(options.body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers };
    let response;
    try { response = await fetch(`${API_URL}${path}`, { ...options, headers }); }
    catch { throw new Error("Could not reach the API. Check its URL and try again."); }
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) { clearSession(); renderAuth(); throw new Error("Your session expired. Please log in again."); }
    if (!response.ok) throw new Error(data.detail || "Something went wrong. Please try again.");
    return data;
  }
  function clearSession() { token = null; user = null; news = null; selected = []; localStorage.removeItem(TOKEN_KEY); }
  async function establishSession(accessToken) {
    token = accessToken; localStorage.setItem(TOKEN_KEY, token);
    user = await request("/me"); selected = [...(user.domains || [])]; news = null; renderDashboard();
  }
  function renderAuth(mode = "login", error = "") {
    header.innerHTML = "";
    app.innerHTML = `<section class="auth-layout"><div class="auth-aside"><div><div class="eyebrow">A little more signal</div><h1>Your interests.<br>Your news.<br>Without the noise.</h1><p class="aside-copy">A calmer way to keep up. Choose what matters to you and get a thoughtful daily brief.</p></div><div class="aside-note">Made for curious minds.</div></div><div class="auth-panel"><div class="tabs"><button class="tab ${mode === "login" ? "active" : ""}" data-mode="login">Log in</button><button class="tab ${mode === "signup" ? "active" : ""}" data-mode="signup">Create account</button></div><h2>${mode === "login" ? "Welcome back" : "Make it personal"}</h2><p class="subcopy">${mode === "login" ? "Pick up where you left off." : "Create an account to build your daily brief."}</p><form id="auth-form">${mode === "signup" ? `<div class="field"><label for="name">Full name</label><input id="name" name="name" autocomplete="name" required maxlength="100" placeholder="Your name"></div>` : ""}<div class="field"><label for="email">Email address</label><input id="email" name="email" type="email" autocomplete="email" required placeholder="you@example.com"></div><div class="field"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="${mode === "login" ? "current-password" : "new-password"}" required minlength="8" placeholder="At least 8 characters"></div>${mode === "signup" ? `<div class="field"><label for="confirm">Confirm password</label><input id="confirm" name="confirm" type="password" autocomplete="new-password" required minlength="8" placeholder="Enter your password again"></div>` : ""}<button class="button full" type="submit">${mode === "login" ? "Log in" : "Create account"}</button><p class="form-error" id="form-error">${escapeHtml(error)}</p></form></div></section>`;
    app.querySelectorAll("[data-mode]").forEach(btn => btn.addEventListener("click", () => renderAuth(btn.dataset.mode)));
    app.querySelector("#auth-form").addEventListener("submit", async event => {
      event.preventDefault(); const form = new FormData(event.currentTarget); const isSignup = mode === "signup";
      const password = form.get("password");
      if (isSignup && password !== form.get("confirm")) { app.querySelector("#form-error").textContent = "Passwords do not match."; return; }
      const button = event.currentTarget.querySelector("button[type=submit]"); button.disabled = true; button.textContent = isSignup ? "Creating account…" : "Logging in…";
      try { const data = await request(isSignup ? "/auth/signup" : "/auth/login", { method: "POST", body: JSON.stringify({ ...(isSignup ? { name: form.get("name").trim() } : {}), email: form.get("email").trim(), password }) }); await establishSession(data.access_token); }
      catch (err) { if (token) clearSession(); renderAuth(mode, err.message); }
    });
  }
  function renderDashboard() {
    if (!user) return renderAuth();
    header.innerHTML = `<button class="button ghost" id="logout">Log out</button>`;
    const greeting = user.name ? `Good to see you, ${escapeHtml(user.name)}.` : "Welcome back.";
    app.innerHTML = `<div class="dashboard-head"><div><div class="eyebrow">Your personal edition</div><h1>Your daily brief</h1><p class="welcome">${greeting}</p></div></div><section><div class="section-heading"><div><h2>Your interests</h2><p>Pick the topics you want to hear about.</p></div></div><div class="interest-card"><div class="topic-grid">${TOPICS.map(topic => `<label class="topic"><input type="checkbox" value="${escapeHtml(topic)}" ${selected.includes(topic) ? "checked" : ""}>${escapeHtml(topic)}</label>`).join("")}</div><div class="interest-actions"><span class="hint">Choose at least one topic to build your brief.</span><button class="button secondary" id="save-interests">Save interests</button></div></div></section><section class="feed-section"><div class="section-heading"><div><div class="feed-title"><span class="sun">☀</span><h2>Today, in the know</h2></div><p>A quick read on the stories that matter to you.</p></div><button class="button feed-button" id="get-news">Get my news</button></div><div id="news-area">${renderNews()}</div></section>`;
    app.querySelectorAll(".topic input").forEach(input => input.addEventListener("change", () => { selected = [...app.querySelectorAll(".topic input:checked")].map(el => el.value); }));
    app.querySelector("#save-interests").addEventListener("click", saveInterests);
    app.querySelector("#get-news").addEventListener("click", getNews);
    header.querySelector("#logout").addEventListener("click", logout);
  }
  function renderNews() {
    if (news === null) return `<div class="empty-feed"><strong>Your brief is waiting.</strong>Save your interests, then fetch today's stories.</div>`;
    if (!news.length) return `<div class="empty-feed"><strong>No stories came through this time.</strong>Try again in a little while.</div>`;
    const groups = news.reduce((all, article) => ((all[article.domain] ||= []).push(article), all), {});
    return Object.entries(groups).map(([domain, articles]) => `<div class="news-group"><h2>${escapeHtml(domain)}</h2>${articles.slice(0, 5).map(article => `<article class="article"><h3>${escapeHtml(article.title)}</h3><div class="article-meta">${[article.source, article.published].filter(Boolean).map(escapeHtml).join(" · ")}</div><p>${escapeHtml(article.summary)}</p><a href="${safeLink(article.link)}" target="_blank" rel="noopener noreferrer">Read the full story →</a></article>`).join("")}</div>`).join("");
  }
  function safeLink(link) { try { const url = new URL(link); return ["https:", "http:"].includes(url.protocol) ? escapeHtml(url.href) : "#"; } catch { return "#"; } }
  async function saveInterests() {
    selected = [...app.querySelectorAll(".topic input:checked")].map(el => el.value);
    if (!selected.length) { toast("Choose at least one topic first."); return; }
    const button = app.querySelector("#save-interests"); button.disabled = true; button.textContent = "Saving…";
    try { const data = await request("/preferences", { method: "PUT", body: JSON.stringify({ domains: selected }) }); user.domains = data.domains; news = null; renderDashboard(); toast("Your interests are saved."); }
    catch (err) { button.disabled = false; button.textContent = "Save interests"; toast(err.message); }
  }
  async function getNews() {
    if (!selected.length) { toast("Choose and save your interests first."); return; }
    const button = app.querySelector("#get-news"); button.disabled = true; button.textContent = "Gathering stories…";
    app.querySelector("#news-area").innerHTML = `<div class="empty-feed"><span class="spinner"></span><p style="margin:14px 0 0">Finding and summarising your stories…</p></div>`;
    try { const data = await request("/news"); news = data.news || []; renderDashboard(); if (data.failed_domains?.length) toast(`Could not fetch: ${data.failed_domains.join(", ")}`); }
    catch (err) { news = null; renderDashboard(); const area = app.querySelector("#news-area"); area.insertAdjacentHTML("afterbegin", `<div class="status-message error">${escapeHtml(err.message)}</div>`); }
  }
  async function logout() {
    const button = header.querySelector("#logout"); button.disabled = true;
    try { await request("/auth/logout", { method: "POST" }); toast("You are logged out."); }
    catch (err) { if (!/session expired/i.test(err.message)) toast("Your local session was cleared."); }
    finally { clearSession(); renderAuth(); }
  }
  async function start() {
    if (!token) return renderAuth();
    try { user = await request("/me"); selected = [...(user.domains || [])]; renderDashboard(); }
    catch (err) { if (token) { clearSession(); renderAuth(); } }
  }
  start();
})();
