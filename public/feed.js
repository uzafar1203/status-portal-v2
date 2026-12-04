// Browser code for Status Portal v2
let currentUser = null;

async function loadUser() {
  const res = await fetch("/api/me");
  currentUser = await res.json();
  const loggedIn = currentUser !== null;
  document.getElementById("login-box").hidden = loggedIn;
  document.getElementById("post-box").hidden = !loggedIn;
  document.getElementById("who").textContent = loggedIn ? "Hi, " + currentUser.username : "";
}

function renderPost(post) {
  const card = document.createElement("article");
  card.className = "post";

  const author = document.createElement("strong");
  author.textContent = post.username;
  card.appendChild(author);

  const body = document.createElement("div");
  body.textContent = post.text; //fix
  card.appendChild(body);

  if (post.image) {
    const img = document.createElement("img");
    img.src = "/uploads/" + encodeURIComponent(post.image);
    card.appendChild(img);
  }

  // Only moderators see the Delete button
  if (currentUser && currentUser.role === "moderator") {
    const del = document.createElement("button");
    del.textContent = "Delete";
    del.onclick = () => deletePost(post.id);
    card.appendChild(del);
  }

  return card;
}

async function loadFeed() {
  const res = await fetch("/api/feed");
  const posts = await res.json();
  const feed = document.getElementById("feed");
  feed.replaceChildren();
  posts.forEach((p) => feed.appendChild(renderPost(p)));
}

async function deletePost(id) {
  await fetch("/api/posts/" + id, { method: "DELETE" });
  await fetch("/api/log", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ moderator: currentUser.username, action: "delete", postId: id })
  });
  loadFeed();
}

document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = new FormData(e.target);
  const res = await fetch("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.fromEntries(form))
  });
  document.getElementById("login-error").textContent = res.ok ? "" : "Login failed";
  await loadUser();
  loadFeed();
});

document.getElementById("post-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  await fetch("/api/posts", { method: "POST", body: new FormData(e.target) });
  e.target.reset();
  loadFeed();
});

loadUser().then(loadFeed);
