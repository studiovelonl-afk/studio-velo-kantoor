import { checkHeaders, createTask, loadOfficeBundle, localHeaderFallback, patchTask } from "./api.js";

const NEXT = { open: "bezig", bezig: "klaar", klaar: "open" };

export function initTasksPanel() {
  const panel = document.getElementById("tasksPanel");
  const chip = document.getElementById("backendChip");
  const statusEl = document.getElementById("backendStatus");
  const listEl = document.getElementById("taskList");
  const pkgEl = document.getElementById("pkgList");
  const deptSelect = document.getElementById("taskDept");
  let bundle = null;
  let tab = "taken";

  function setTab(next) {
    tab = next;
    panel.querySelectorAll("[data-panel]").forEach((btn) => btn.classList.toggle("on", btn.dataset.panel === tab));
    document.getElementById("paneTaken").classList.toggle("hidden", tab !== "taken");
    document.getElementById("panePakketten").classList.toggle("hidden", tab !== "pakketten");
    document.getElementById("paneHeaders").classList.toggle("hidden", tab !== "headers");
  }

  function render() {
    if (!bundle) return;
    const live = bundle.live;
    chip.textContent = live ? "Backend: live" : "Backend: statische fallback";
    chip.classList.toggle("off", !live);
    chip.classList.toggle("live", live);
    const env = bundle.health?.omgeving || {};
    statusEl.textContent = live
      ? `API ${bundle.health.status} · v${bundle.health.versie} · opslag ${bundle.health.opslag || "geheugen"} · env ${env.encryptedConfigLoaded ? "versleuteld geladen" : env.bron || "process.env"}`
      : "Geen API bereikbaar. Pakketten en interne taken komen uit de lokale catalogus. Omzet blijft €0.";

    document.getElementById("statOmzet").textContent = bundle.state?.cijfers?.omzet?.weergave || "€0";
    document.getElementById("statLeads").textContent = String(bundle.state?.cijfers?.leads ?? 0);
    document.getElementById("statOffertes").textContent = String(bundle.state?.cijfers?.offertes ?? 0);
    document.getElementById("statKlanten").textContent = String(bundle.state?.cijfers?.klanten ?? 0);
    const sum = bundle.samenvatting || bundle.state?.taken || {};
    document.getElementById("statTaken").textContent = `${sum.klaar || 0}/${sum.totaal || bundle.tasks.length}`;

    deptSelect.innerHTML = "";
    for (const dept of bundle.state.afdelingen || []) {
      const opt = document.createElement("option");
      opt.value = dept.id;
      opt.textContent = dept.naam;
      deptSelect.appendChild(opt);
    }

    listEl.innerHTML = "";
    if (!bundle.tasks.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "Nog geen taken.";
      listEl.appendChild(empty);
    }
    for (const task of bundle.tasks) {
      const row = document.createElement("div");
      row.className = "task-item";
      const title = document.createElement("b");
      title.textContent = task.titel;
      const meta = document.createElement("span");
      meta.className = "muted";
      meta.textContent = `${task.afdeling} · ${task.status}`;
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "mini";
      toggle.textContent = "Status: " + task.status;
      toggle.title = "Zet status op " + (NEXT[task.status] || "open");
      const cycle = async (event) => {
        event?.stopPropagation();
        if (!bundle.live) {
          task.status = NEXT[task.status] || "open";
          render();
          return;
        }
        try {
          const updated = await patchTask(task.id, { status: NEXT[task.status] || "open" });
          Object.assign(task, updated.taak);
          render();
          await refresh();
        } catch (err) {
          statusEl.textContent = err.message;
        }
      };
      toggle.addEventListener("click", cycle);
      row.append(title, toggle, meta);
      row.addEventListener("click", cycle);
      listEl.appendChild(row);
    }

    pkgEl.innerHTML = "";
    for (const pkg of bundle.state.pakketten || []) {
      const row = document.createElement("div");
      row.className = "pkg-item";
      const title = document.createElement("b");
      title.textContent = pkg.naam + " · " + pkg.weergave;
      const meta = document.createElement("span");
      meta.className = "muted";
      meta.textContent = "Studio Velo · geen verzonnen klantprijs · omzet blijft €0 tot er echt betaald is";
      row.append(title, meta);
      if (pkg.paypalUrl) {
        const buy = document.createElement("a");
        buy.className = "pkg-buy";
        buy.href = pkg.paypalUrl;
        buy.setAttribute("target", "_blank");
        buy.setAttribute("rel", "noopener noreferrer");
        buy.textContent = "Direct bestellen";
        row.appendChild(buy);
      }
      pkgEl.appendChild(row);
    }
  }

  async function refresh() {
    bundle = await loadOfficeBundle();
    render();
    return bundle;
  }

  document.getElementById("tasksBtn").onclick = async () => {
    panel.classList.add("open");
    document.getElementById("team").classList.remove("open");
    document.getElementById("sheet").classList.remove("open");
    await refresh();
  };
  document.getElementById("tasksClose").onclick = () => panel.classList.remove("open");
  panel.querySelectorAll("[data-panel]").forEach((btn) => btn.addEventListener("click", () => setTab(btn.dataset.panel)));

  document.getElementById("taskForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const titel = document.getElementById("taskTitle").value.trim();
    const afdeling = deptSelect.value;
    if (titel.length < 3) return;
    if (!bundle?.live) {
      bundle.tasks.unshift({ id: "lokaal-" + Date.now(), titel, afdeling, status: "open" });
      document.getElementById("taskTitle").value = "";
      render();
      return;
    }
    try {
      await createTask({ titel, afdeling });
      document.getElementById("taskTitle").value = "";
      await refresh();
    } catch (err) {
      statusEl.textContent = err.message;
    }
  });

  document.getElementById("headerCheckBtn").onclick = async () => {
    const text = document.getElementById("headerInput").value;
    const out = document.getElementById("headerResult");
    try {
      const result = bundle?.live ? await checkHeaders(text) : localHeaderFallback(text);
      out.textContent = `${result.samenvatting}\nScore: ${result.score}/100 · ${result.oordeel}\n${(result.aanbevelingen || []).join("\n")}`;
    } catch (err) {
      const fallback = localHeaderFallback(text);
      out.textContent = `${err.message}\n${fallback.samenvatting}`;
    }
  };

  refresh();
  return { refresh };
}
