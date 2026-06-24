/* ═══════════════════════════════════════
   BAXA STORE — app.js
   HTML/CSS/JS · localStorage
════════════════════════════════════════ */

// ══════════════════════════════════════
// ⚙️  CONFIG — PASSWORDS YAHAN BADLO
// ══════════════════════════════════════
const CONFIG = {
  ownerPassword:    "baxa@owner123",   // 👔 Owner password
  salesmanPassword: "baxa@sales456",   // 🧾 Salesman password
  lowStockLimit:    5,                  // Ketla baki hoy to alert aave
  currency:         "AED",             // Currency label
};

// ══════════════════════════════════════
// DEFAULT STOCK DATA
// ══════════════════════════════════════
const DEFAULT_ITEMS = [
  // Thobes
  { id:1,  type:"thobe", name:"Classic White Thobe",   fabric:"Cotton",       sizes:{S:4,M:8,L:6,XL:3,XXL:2}, price:180 },
  { id:2,  type:"thobe", name:"Premium Kandura",       fabric:"Linen",        sizes:{S:2,M:5,L:7,XL:4,XXL:1}, price:320 },
  { id:3,  type:"thobe", name:"Embroidered Bisht",     fabric:"Wool Blend",   sizes:{S:1,M:3,L:2,XL:1,XXL:0}, price:850 },
  { id:4,  type:"thobe", name:"Summer Light Thobe",    fabric:"Linen Cotton", sizes:{S:6,M:9,L:5,XL:2,XXL:3}, price:145 },
  // Attars & Perfumes
  { id:5,  type:"attar", name:"Oud Al Mubarak",   brand:"Al Haramain",  sizeML:12,  stock:18, price:95  },
  { id:6,  type:"attar", name:"Musk Al Arabi",    brand:"Ajmal",        sizeML:6,   stock:4,  price:55  },
  { id:7,  type:"attar", name:"Rose Taifi",        brand:"Arabian Oud",  sizeML:24,  stock:2,  price:210 },
  { id:8,  type:"attar", name:"Amber Bakhoor",     brand:"Swiss Arabian",sizeML:30,  stock:11, price:130 },
  { id:9,  type:"attar", name:"Oud 24 Hours",      brand:"Al Haramain",  sizeML:75,  stock:6,  price:380 },
  { id:10, type:"attar", name:"Night Safari EDP",  brand:"Ajmal",        sizeML:100, stock:3,  price:275 },
];

// ══════════════════════════════════════
// STATE
// ══════════════════════════════════════
let currentPanel = null;   // "owner" | "salesman"
let selectedRole = "owner";
let currentTab   = "thobe";
let nextId       = 100;
let sellTarget   = null;   // { item, size? }
let editTarget   = null;
let delTarget    = null;
let addType      = "thobe";

// ══════════════════════════════════════
// LOCALSTORAGE — Data Persist
// ══════════════════════════════════════
function loadItems() {
  try {
    const raw = localStorage.getItem("baxaItems");
    return raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(DEFAULT_ITEMS));
  } catch { return JSON.parse(JSON.stringify(DEFAULT_ITEMS)); }
}
function saveItems(items) {
  localStorage.setItem("baxaItems", JSON.stringify(items));
}
function getItems() { return loadItems(); }
function setItems(items) { saveItems(items); }

// ══════════════════════════════════════
// HELPERS
// ══════════════════════════════════════
function thobeTotal(t) {
  return Object.values(t.sizes).reduce((a,b) => a + b, 0);
}
function thobeValue(t) { return thobeTotal(t) * t.price; }
function attarValue(a) { return a.stock * a.price; }
function isLowThobe(t) { return Object.values(t.sizes).some(v => v <= CONFIG.lowStockLimit && thobeTotal(t) > 0); }
function isLowAttar(a) { return a.stock <= CONFIG.lowStockLimit; }
function isLow(item)   { return item.type === "thobe" ? isLowThobe(item) : isLowAttar(item); }

function showToast(msg, kind = "ok") {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.style.background = kind === "err" ? "#8B1A2A" : kind === "info" ? "#1565c0" : "#1B5E3B";
  t.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.add("hidden"), 3200);
}

function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
}

function openModal(id) {
  document.getElementById(id).classList.remove("hidden");
}

// ══════════════════════════════════════
// LOGIN
// ══════════════════════════════════════
function selectRole(role) {
  selectedRole = role;
  document.querySelectorAll(".role-tab").forEach(b => {
    b.classList.toggle("active", b.dataset.role === role);
  });
  document.getElementById("loginError").classList.add("hidden");
}

function togglePass() {
  const inp = document.getElementById("passwordInput");
  inp.type = inp.type === "password" ? "text" : "password";
}

function doLogin() {
  const pw  = document.getElementById("passwordInput").value;
  const err = document.getElementById("loginError");
  err.classList.add("hidden");

  if (selectedRole === "owner" && pw === CONFIG.ownerPassword) {
    currentPanel = "owner";
  } else if (selectedRole === "salesman" && pw === CONFIG.salesmanPassword) {
    currentPanel = "salesman";
  } else {
    err.classList.remove("hidden");
    return;
  }

  document.getElementById("loginScreen").classList.remove("active");
  document.getElementById("appScreen").classList.add("active");
  document.getElementById("passwordInput").value = "";
  initApp();
}

// Enter key on password
document.getElementById("passwordInput").addEventListener("keydown", e => {
  if (e.key === "Enter") doLogin();
});

function logout() {
  currentPanel = null;
  currentTab   = "thobe";
  document.getElementById("appScreen").classList.remove("active");
  document.getElementById("loginScreen").classList.add("active");
  document.getElementById("searchBox").value = "";
}

// ══════════════════════════════════════
// INIT APP
// ══════════════════════════════════════
function initApp() {
  const isOwner = currentPanel === "owner";

  // Header role label
  document.getElementById("headerRole").textContent =
    isOwner ? "👔 Business Owner" : "🧾 Salesman";

  // Show / hide owner-only elements
  document.getElementById("statsRow").classList.toggle("hidden", !isOwner);
  document.getElementById("addBtn").classList.toggle("hidden", !isOwner);

  switchTab("thobe");
  renderAll();
}

// ══════════════════════════════════════
// TAB SWITCH
// ══════════════════════════════════════
function switchTab(tab) {
  currentTab = tab;
  document.getElementById("tabThobe").classList.toggle("active", tab === "thobe");
  document.getElementById("tabAttar").classList.toggle("active", tab === "attar");
  document.getElementById("searchBox").value = "";
  renderAll();
}

// ══════════════════════════════════════
// RENDER ALL
// ══════════════════════════════════════
function renderAll() {
  renderStats();
  renderAlerts();
  renderTable();
}

function renderStats() {
  if (currentPanel !== "owner") return;
  const items = getItems();
  const total = items.reduce((s,i) => s + (i.type==="attar" ? i.stock : thobeTotal(i)), 0);
  const val   = items.reduce((s,i) => s + (i.type==="attar" ? attarValue(i) : thobeValue(i)), 0);
  const low   = items.filter(i => isLow(i)).length;

  document.getElementById("statTotal").textContent = total;
  document.getElementById("statValue").textContent = CONFIG.currency + " " + val.toLocaleString();
  document.getElementById("statLow").textContent   = low;
  document.getElementById("statLow").style.color   = low > 0 ? "#8B1A2A" : "#1B5E3B";
}

function renderAlerts() {
  const items = getItems();
  const low   = items.filter(i => isLow(i));
  const bar   = document.getElementById("alertBar");
  const txt   = document.getElementById("alertText");
  if (low.length === 0) { bar.classList.add("hidden"); return; }
  bar.classList.remove("hidden");
  txt.innerHTML = `<strong style="color:#8B1A2A">Stock Bharvanu Chhe! </strong>` +
    low.map(a => `<span class="alert-pill">${a.name}${a.type==="attar"?" — "+a.stock+" baki":""}</span>`).join("");
}

// ══════════════════════════════════════
// RENDER TABLE
// ══════════════════════════════════════
function renderTable() {
  const items   = getItems();
  const q       = (document.getElementById("searchBox").value || "").toLowerCase();
  const isOwner = currentPanel === "owner";

  const visible = items.filter(i =>
    i.type === currentTab &&
    (i.name.toLowerCase().includes(q) ||
     (i.brand||i.fabric||"").toLowerCase().includes(q))
  );

  // Build header
  const head = document.getElementById("tableHead");
  const body = document.getElementById("tableBody");

  if (currentTab === "thobe") {
    head.innerHTML = `<tr>
      <th>Thobe Name</th><th>Fabric</th>
      <th>S</th><th>M</th><th>L</th><th>XL</th><th>XXL</th><th>Total</th>
      ${isOwner ? `<th>Price (${CONFIG.currency})</th><th>Value</th>` : ""}
      <th>Sell</th>
      ${isOwner ? "<th>Actions</th>" : ""}
    </tr>`;

    body.innerHTML = visible.length === 0
      ? `<tr><td colspan="20" class="empty-cell">Koi thobe malyu nahi 🔍</td></tr>`
      : visible.map(item => {
          const tot  = thobeTotal(item);
          const low  = isLowThobe(item);
          return `<tr class="${low ? "low-row" : ""}">
            <td>
              <div class="item-name">${item.name}</div>
              ${low ? '<span class="low-badge">⚠ Ocho Stock</span>' : ""}
            </td>
            <td><span class="cat-chip">${item.fabric}</span></td>
            ${["S","M","L","XL","XXL"].map(sz => {
              const v = item.sizes[sz];
              const c = v === 0 ? "#bbb" : v <= CONFIG.lowStockLimit ? "#8B1A2A" : "#0D0D0D";
              const w = v <= CONFIG.lowStockLimit && v > 0 ? "700" : "400";
              return `<td style="color:${c};font-weight:${w}">${v}</td>`;
            }).join("")}
            <td><strong>${tot}</strong></td>
            ${isOwner ? `<td>${CONFIG.currency} ${item.price}</td><td>${CONFIG.currency} ${thobeValue(item).toLocaleString()}</td>` : ""}
            <td>
              <button class="sell-btn" onclick="openSell(${item.id})" ${tot===0?"disabled":""}>− Sell</button>
            </td>
            ${isOwner ? `<td>
              <button class="edit-btn-sm" onclick="openEdit(${item.id})">✏️</button>
              <button class="del-btn-sm"  onclick="openDel(${item.id})">🗑️</button>
            </td>` : ""}
          </tr>`;
        }).join("");

  } else {
    // Attar tab
    head.innerHTML = `<tr>
      <th>Attar / Perfume</th><th>Brand</th><th>Size (ml)</th><th>Stock (bottles)</th>
      ${isOwner ? `<th>Price (${CONFIG.currency})</th><th>Value</th>` : ""}
      <th>Sell</th>
      ${isOwner ? "<th>Actions</th>" : ""}
    </tr>`;

    body.innerHTML = visible.length === 0
      ? `<tr><td colspan="20" class="empty-cell">Koi attar malyu nahi 🔍</td></tr>`
      : visible.map(item => {
          const low = isLowAttar(item);
          return `<tr class="${low ? "low-row" : ""}">
            <td>
              <div class="item-name">${item.name}</div>
              ${low ? '<span class="low-badge">⚠ Ocho Stock</span>' : ""}
            </td>
            <td><span class="brand-chip">${item.brand}</span></td>
            <td>${item.sizeML} ml</td>
            <td style="font-weight:700;color:${low?"#8B1A2A":"#1B5E3B"}">${item.stock}</td>
            ${isOwner ? `<td>${CONFIG.currency} ${item.price}</td><td>${CONFIG.currency} ${attarValue(item).toLocaleString()}</td>` : ""}
            <td>
              <button class="sell-btn" onclick="openSell(${item.id})" ${item.stock===0?"disabled":""}>− Sell</button>
            </td>
            ${isOwner ? `<td>
              <button class="edit-btn-sm" onclick="openEdit(${item.id})">✏️</button>
              <button class="del-btn-sm"  onclick="openDel(${item.id})">🗑️</button>
            </td>` : ""}
          </tr>`;
        }).join("");
  }
}

// ══════════════════════════════════════
// SELL
// ══════════════════════════════════════
function openSell(id) {
  const item = getItems().find(i => i.id === id);
  sellTarget = { item, size: item.type === "thobe" ? "M" : null };

  document.getElementById("sellItemName").textContent = item.name;
  document.getElementById("sellQty").value = "1";

  const sizeWrap = document.getElementById("sellSizeWrap");
  const qLabel   = document.getElementById("sellQtyLabel");

  if (item.type === "thobe") {
    sizeWrap.classList.remove("hidden");
    renderSizeChips(item);
    qLabel.textContent = `Quantity (baki: ${item.sizes["M"]} pieces)`;
  } else {
    sizeWrap.classList.add("hidden");
    qLabel.textContent = `Quantity (baki: ${item.stock} bottles)`;
  }

  openModal("sellOverlay");
}

function renderSizeChips(item) {
  const sel = sellTarget.size;
  document.getElementById("sellSizeChips").innerHTML =
    ["S","M","L","XL","XXL"].map(sz => `
      <button class="size-chip ${sel===sz?"selected":""}"
        onclick="selectSellSize('${sz}')">
        ${sz} <span style="font-size:11px;opacity:.7">(${item.sizes[sz]})</span>
      </button>
    `).join("");
}

function selectSellSize(sz) {
  sellTarget.size = sz;
  renderSizeChips(sellTarget.item);
  const baki = sellTarget.item.sizes[sz];
  document.getElementById("sellQtyLabel").textContent = `Quantity (baki: ${baki} pieces)`;
}

function commitSell() {
  const { item, size } = sellTarget;
  const qty = parseInt(document.getElementById("sellQty").value);
  if (!qty || qty <= 0) return showToast("Valid quantity nakho", "err");

  const items = getItems();
  if (item.type === "attar") {
    if (qty > item.stock) return showToast(`Sirf ${item.stock} bottles baki chhe`, "err");
    setItems(items.map(i => i.id===item.id ? {...i, stock: i.stock - qty} : i));
  } else {
    if (!size) return showToast("Size pasand karo", "err");
    if (qty > item.sizes[size]) return showToast(`${size} ma sirf ${item.sizes[size]} piece baki chhe`, "err");
    setItems(items.map(i => {
      if (i.id !== item.id) return i;
      const newSizes = {...i.sizes, [size]: i.sizes[size] - qty};
      return {...i, sizes: newSizes};
    }));
  }

  closeModal("sellOverlay");
  showToast(`${qty} × ${item.name}${size?" ("+size+")":""} vech'yu ✓`);
  renderAll();
}

// ══════════════════════════════════════
// ADD
// ══════════════════════════════════════
function openAddModal() {
  addType = currentTab;
  document.getElementById("addModalTitle").textContent =
    addType === "thobe" ? "➕ Navo Thobe Add Karo" : "➕ Navo Attar / Perfume Add Karo";
  document.getElementById("addFormFields").innerHTML = buildForm(addType, {});
  openModal("addOverlay");
}

function commitAdd() {
  const data = readForm("add", addType);
  if (!data.name || !data.price) return showToast("Name ane price nakho", "err");

  const items = getItems();
  const newItem = { id: Date.now(), type: addType, ...data };
  setItems([...items, newItem]);
  closeModal("addOverlay");
  showToast(`${data.name} stock ma add thyu ✓`);
  renderAll();
}

// ══════════════════════════════════════
// EDIT
// ══════════════════════════════════════
function openEdit(id) {
  editTarget = getItems().find(i => i.id === id);
  document.getElementById("editFormFields").innerHTML = buildForm(editTarget.type, editTarget);
  openModal("editOverlay");
}

function commitEdit() {
  const data  = readForm("edit", editTarget.type);
  if (!data.name || !data.price) return showToast("Name ane price nakho", "err");

  const items = getItems();
  setItems(items.map(i => i.id === editTarget.id ? { ...editTarget, ...data } : i));
  closeModal("editOverlay");
  showToast("Item update thyu ✓");
  renderAll();
}

// ══════════════════════════════════════
// DELETE
// ══════════════════════════════════════
function openDel(id) {
  delTarget = getItems().find(i => i.id === id);
  document.getElementById("delItemName").innerHTML =
    `<strong>"${delTarget.name}"</strong> stock mathi khamvu nakhaishu.`;
  openModal("delOverlay");
}

function commitDelete() {
  const items = getItems();
  setItems(items.filter(i => i.id !== delTarget.id));
  closeModal("delOverlay");
  showToast(`${delTarget.name} delete thyu`, "info");
  renderAll();
}

// ══════════════════════════════════════
// FORM BUILD & READ
// ══════════════════════════════════════
function buildForm(type, data) {
  const v = (key, def="") => data[key] !== undefined ? data[key] : def;

  let html = `
    <div class="form-group">
      <label class="lbl">Item Name</label>
      <input class="inp" id="f_name" value="${v("name")}"/>
    </div>`;

  if (type === "thobe") {
    html += `
      <div class="form-group">
        <label class="lbl">Fabric / Material</label>
        <input class="inp" id="f_fabric" value="${v("fabric")}"/>
      </div>
      <div class="form-group">
        <label class="lbl">Price (${CONFIG.currency})</label>
        <input class="inp" id="f_price" type="number" min="0" value="${v("price")}"/>
      </div>
      <div class="form-group">
        <label class="lbl">Stock per Size</label>
        <div class="size-grid">
          ${["S","M","L","XL","XXL"].map(sz => `
            <div class="size-inp-wrap">
              <div class="size-inp-lbl">${sz}</div>
              <input class="size-inp" id="f_sz_${sz}" type="number" min="0"
                value="${data.sizes ? data.sizes[sz] : 0}"/>
            </div>`).join("")}
        </div>
      </div>`;
  } else {
    html += `
      <div class="form-group">
        <label class="lbl">Brand</label>
        <input class="inp" id="f_brand" value="${v("brand")}"/>
      </div>
      <div class="form-group">
        <label class="lbl">Size (ml)</label>
        <input class="inp" id="f_sizeML" type="number" min="0" value="${v("sizeML")}"/>
      </div>
      <div class="form-group">
        <label class="lbl">Stock (bottles)</label>
        <input class="inp" id="f_stock" type="number" min="0" value="${v("stock", 0)}"/>
      </div>
      <div class="form-group">
        <label class="lbl">Price (${CONFIG.currency})</label>
        <input class="inp" id="f_price" type="number" min="0" value="${v("price")}"/>
      </div>`;
  }

  return html;
}

function readForm(prefix, type) {
  const g = id => { const el = document.getElementById(id); return el ? el.value.trim() : ""; };
  const data = {
    name:  g("f_name"),
    price: parseFloat(g("f_price")) || 0,
  };
  if (type === "thobe") {
    data.fabric = g("f_fabric");
    data.sizes  = {};
    ["S","M","L","XL","XXL"].forEach(sz => {
      data.sizes[sz] = parseInt(document.getElementById("f_sz_"+sz)?.value || 0) || 0;
    });
  } else {
    data.brand  = g("f_brand");
    data.sizeML = parseFloat(g("f_sizeML")) || 0;
    data.stock  = parseInt(g("f_stock")) || 0;
  }
  return data;
}

// ══════════════════════════════════════
// CLOSE OVERLAY ON OUTSIDE CLICK
// ══════════════════════════════════════
document.querySelectorAll(".overlay").forEach(ov => {
  ov.addEventListener("click", e => {
    if (e.target === ov) ov.classList.add("hidden");
  });
});
