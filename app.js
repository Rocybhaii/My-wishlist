
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getDatabase,
  ref,
  onValue,
  set
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// FIREBASE CONFIGURATION
const firebaseConfig = {
  apiKey: "AIzaSyCNsNRPL37VYmUXOUZWDrcrUr7NDAsLv90",
  authDomain: "wish-list-76287.firebaseapp.com",
  databaseURL: "https://wish-list-76287-default-rtdb.firebaseio.com",
  projectId: "wish-list-76287",
  storageBucket: "wish-list-76287.firebasestorage.app",
  messagingSenderId: "269149184921",
  appId: "1:269149184921:web:f2dd0a446bcf7c1f776908"
};

// INITIALIZE FIREBASE
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

const $ = id => document.getElementById(id);

// GET OR CREATE WISHLIST ID
let listId = new URLSearchParams(location.search).get("list");

if (!listId) {
  listId = crypto.randomUUID().replaceAll("-", "");
  history.replaceState(
    {},
    "",
    location.pathname + "?list=" + listId
  );
}

const itemsRef = ref(db, "wishlists/" + listId + "/items");

let items = {};

// ESCAPE HTML
function esc(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

// SAVE TO FIREBASE
async function save() {
  try {
    await set(itemsRef, items);
    $("syncStatus").textContent = "Live · saved to cloud";
  } catch (error) {
    console.error(error);
    $("syncStatus").textContent = "Save failed";
    alert("Could not save your wishlist. Please try again.");
    throw error;
  }
}

// IMAGE PLACEHOLDER
function showPlaceholder(image) {
  const photo = image.closest(".photo");
  if (!photo) return;

  image.remove();

  if (!photo.querySelector(".placeholder")) {
    const placeholder = document.createElement("div");
    placeholder.className = "placeholder";
    placeholder.textContent = "✧";
    photo.prepend(placeholder);
  }
}

// RENDER WISHLIST
function render() {
  const entries = Object.entries(items);

  $("itemCount").textContent =
    entries.length + (entries.length === 1 ? " item" : " items");

  $("empty").hidden = entries.length > 0;
  $("grid").innerHTML = "";

  entries.forEach(([id, item]) => {
    const card = document.createElement("article");
    card.className = "wish-card";

    card.innerHTML = `
      <div class="photo">

        ${
          item.image
            ? `<img src="${esc(item.image)}"
                    alt="${esc(item.title)}">`
            : `<div class="placeholder">✧</div>`
        }

        <span class="category">
          ${esc(item.category || "Other")}
        </span>

      </div>

      <div class="card-body">

        <h3 class="card-title">
          ${esc(item.title)}
        </h3>

        ${
          item.price
            ? `<div class="price">${esc(item.price)}</div>`
            : ""
        }

        ${
          item.note
            ? `<p class="note">${esc(item.note)}</p>`
            : ""
        }

        <div class="card-bottom">

          <div class="card-actions">

            ${
              item.url
                ? `<button class="mini" data-a="link">
                     View item ↗
                   </button>`
                : ""
            }

            <button class="mini" data-a="edit">
              Edit
            </button>

            <button class="mini" data-a="delete">
              Delete
            </button>

          </div>

          <button class="gift" data-a="reserve">
            ${
              item.reserved
                ? "✓ Gift reserved"
                : "♡ I'll gift this"
            }
          </button>

        </div>

        ${
          item.reserved
            ? `<div class="reserved-by">
                 Reserved by ${esc(item.reservedBy || "someone")}
               </div>`
            : ""
        }

      </div>
    `;

    // FIX BROKEN IMAGES
    const productImage = card.querySelector(".photo img");

    if (productImage) {
      productImage.onerror = () => {
        showPlaceholder(productImage);
      };
    }

    $("grid").append(card);

    // BUTTON EVENTS
    card.querySelectorAll("[data-a]").forEach(button => {
      button.onclick = () => {
        action(button.dataset.a, id);
      };
    });
  });
}

// ITEM ACTIONS
async function action(type, id) {
  const item = items[id];

  if (!item) return;

  // OPEN SHOPPING LINK
  if (type === "link" && item.url) {
    window.open(item.url, "_blank", "noopener,noreferrer");
  }

  // DELETE ITEM
  if (type === "delete") {
    if (confirm("Delete " + item.title + "?")) {
      delete items[id];
      await save();
    }
  }

  // EDIT ITEM
  if (type === "edit") {
    openForm(id);
  }

  // RESERVE GIFT
  if (type === "reserve") {
    if (item.reserved) {
      if (confirm("Remove this reservation?")) {
        items[id] = {
          ...item,
          reserved: false,
          reservedBy: ""
        };

        await save();
      }
    } else {
      const name = prompt("Enter your name:");

      if (name !== null) {
        items[id] = {
          ...item,
          reserved: true,
          reservedBy: name.trim() || "A kind person"
        };

        await save();
      }
    }
  }
}

// OPEN ADD / EDIT FORM
function openForm(id = "") {
  $("itemForm").reset();

  $("itemId").value = id;

  $("dialogTitle").textContent =
    id ? "Edit this wish" : "A new little wish";

  if (id) {
    const item = items[id];

    [
      "title",
      "price",
      "category",
      "image",
      "url",
      "note"
    ].forEach(key => {
      $(key).value = item[key] || "";
    });
  }

  $("itemDialog").showModal();
}

// SAVE ITEM
$("itemForm").onsubmit = async event => {
  event.preventDefault();

  const id = $("itemId").value || crypto.randomUUID();
  const oldItem = items[id] || {};

  items[id] = {
    ...oldItem,

    title: $("title").value.trim(),
    price: $("price").value.trim(),
    category: $("category").value,
    image: $("image").value.trim(),
    url: $("url").value.trim(),
    note: $("note").value.trim(),

    created: oldItem.created || Date.now()
  };

  $("itemDialog").close();

  await save();
};

// ADD BUTTONS
$("addBtn").onclick = () => openForm();

$("emptyAdd").onclick = () => openForm();

// CLOSE FORM
$("closeDialog").onclick = () => {
  $("itemDialog").close();
};

$("cancelDialog").onclick = () => {
  $("itemDialog").close();
};

// SHARE WISHLIST
$("shareBtn").onclick = () => {
  $("shareUrl").value = location.href;
  $("shareDialog").showModal();
};

// CLOSE SHARE WINDOW
$("closeShare").onclick = () => {
  $("shareDialog").close();
};

// COPY SHARE LINK
$("copyBtn").onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    $("copyBtn").textContent = "Copied ✓";
  } catch (error) {
    $("shareUrl").select();
    document.execCommand("copy");
    $("copyBtn").textContent = "Copied ✓";
  }
};

// LIVE FIREBASE DATABASE
onValue(
  itemsRef,

  snapshot => {
    items = snapshot.val() || {};

    render();

    $("syncStatus").textContent = "Live · saved to cloud";
    $("notice").hidden = true;
  },

  error => {
    console.error(error);

    $("syncStatus").textContent = "Database error";
    $("notice").hidden = false;
    $("notice").textContent = error.message;
  }
);
