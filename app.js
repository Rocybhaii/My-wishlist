import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, onValue, set } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyCNsNRPL37VYmUXOUZWDrcrUr7NDAsLv90",
  authDomain: "wish-list-76287.firebaseapp.com",
  databaseURL: "https://wish-list-76287-default-rtdb.firebaseio.com",
  projectId: "wish-list-76287",
  storageBucket: "wish-list-76287.firebasestorage.app",
  messagingSenderId: "269149184921",
  appId: "1:269149184921:web:f2dd0a446bcf7c1f776908"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const $ = id => document.getElementById(id);

let listId = new URLSearchParams(location.search).get("list");
if (!listId) {
  listId = crypto.randomUUID().replaceAll("-", "");
  history.replaceState({}, "", location.pathname + "?list=" + listId);
}

const itemsRef = ref(db, "wishlists/" + listId + "/items");
let items = {};

function esc(v = "") {
  return String(v).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function save() {
  return set(itemsRef, items);
}

function render() {
  const entries = Object.entries(items);
  $("itemCount").textContent = entries.length + " items";
  $("empty").hidden = entries.length > 0;
  $("grid").innerHTML = "";

  entries.forEach(([id, x]) => {
    const card = document.createElement("article");
    card.className = "wish-card";
    card.innerHTML = `
      <div class="photo">
        ${x.image ? '<img src="' + esc(x.image) + '" alt="' + esc(x.title) + '">' : '<div class="placeholder">✧</div>'}
        <span class="category">${esc(x.category || "Other")}</span>
      </div>
      <div class="card-body">
        <h3 class="card-title">${esc(x.title)}</h3>
        ${x.price ? '<div class="price">' + esc(x.price) + '</div>' : ""}
        ${x.note ? '<p class="note">' + esc(x.note) + '</p>' : ""}
        <div class="card-bottom">
          <div class="card-actions">
            ${x.url ? '<button class="mini" data-a="link">View item ↗</button>' : ""}
            <button class="mini" data-a="edit">Edit</button>
            <button class="mini" data-a="delete">Delete</button>
          </div>
          <button class="gift" data-a="reserve">${x.reserved ? "✓ Gift reserved" : "♡ I'll gift this"}</button>
        </div>
        ${x.reserved ? '<div class="reserved-by">Reserved by ' + esc(x.reservedBy || "someone") + '</div>' : ""}
      </div>`;

    card.querySelectorAll("[data-a]").forEach(b => {
      b.onclick = () => action(b.dataset.a, id);
    });
    $("grid").append(card);
  });
}

async function action(a, id) {
  const x = items[id];
  if (!x) return;

  if (a === "link" && x.url) window.open(x.url, "_blank", "noopener");

  if (a === "delete" && confirm("Delete " + x.title + "?")) {
    delete items[id];
    await save();
  }

  if (a === "edit") openForm(id);

  if (a === "reserve") {
    if (x.reserved) {
      if (confirm("Remove this reservation?")) {
        items[id] = {...x, reserved: false, reservedBy: ""};
        await save();
      }
    } else {
      const n = prompt("Enter your name:");
      if (n !== null) {
        items[id] = {...x, reserved: true, reservedBy: n.trim() || "A kind person"};
        await save();
      }
    }
  }
}

function openForm(id = "") {
  $("itemForm").reset();
  $("itemId").value = id;
  $("dialogTitle").textContent = id ? "Edit this wish" : "A new little wish";

  if (id) {
    const x = items[id];
    ["title", "price", "category", "image", "url", "note"].forEach(k => {
      $(k).value = x[k] || "";
    });
  }
  $("itemDialog").showModal();
}

$("itemForm").onsubmit = async e => {
  e.preventDefault();
  const id = $("itemId").value || crypto.randomUUID();
  const old = items[id] || {};

  items[id] = {
    ...old,
    title: $("title").value.trim(),
    price: $("price").value.trim(),
    category: $("category").value,
    image: $("image").value.trim(),
    url: $("url").value.trim(),
    note: $("note").value.trim(),
    created: old.created || Date.now()
  };

  $("itemDialog").close();
  await save();
};

$("addBtn").onclick = $("emptyAdd").onclick = () => openForm();
$("closeDialog").onclick = $("cancelDialog").onclick = () => $("itemDialog").close();

$("shareBtn").onclick = () => {
  $("shareUrl").value = location.href;
  $("shareDialog").showModal();
};

$("closeShare").onclick = () => $("shareDialog").close();

$("copyBtn").onclick = async () => {
  await navigator.clipboard.writeText(location.href);
  $("copyBtn").textContent = "Copied ✓";
};

onValue(itemsRef, snapshot => {
  items = snapshot.val() || {};
  render();
  $("syncStatus").textContent = "Live · saved to cloud";
}, error => {
  $("syncStatus").textContent = "Database error";
  $("notice").hidden = false;
  $("notice").textContent = error.message;
});
