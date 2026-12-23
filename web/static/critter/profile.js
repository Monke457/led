// Only the non-secret player number lives in the page. The session is HttpOnly.
let profileID, hasRecoveryKey = false;
function profileHeaders() {
  return {"Content-Type":"application/json", "X-Critter-Player":String(profileID)};
}
function setProfile(data) {
  profileID = data.player;
  hasRecoveryKey = data.hasKey;
  document.querySelector("#profileButton").disabled = false;
}
function paintProfile() {
  for (const canvas of $$("#profileButton canvas, .player-card canvas"))
    Art.sprite(canvas, creature(state.Equipped));
}
document.addEventListener("DOMContentLoaded", () => {
  const panel = $("#profileDialog"), message = $("#profileMessage");
  const generate = $("#generateKey"), output = $("#keyOutput"), key = $("#privateKey");
  const player = () => "Player #" + String(profileID).padStart(4, "0");
  let pending = false;
  function hint() {
    $("#keyHint").textContent = hasRecoveryKey
      ? "A key is active. Keep it private. Anyone with it can play this save."
      : "This browser remembers you. Save a key before clearing cookies or switching devices.";
    generate.textContent = hasRecoveryKey ? "Replace recovery key" : "Create recovery key";
  }
  $("#profileButton").onclick = () => {
    if (busy || !profileID) return;
    $("#playerName").textContent = player();
    hint();
    panel.showModal();
  };
  $("#closeProfile").onclick = () => panel.close();
  panel.oncancel = e => { if (pending) e.preventDefault(); };
  panel.onclose = () => {
    key.value = $("#restoreKey").value = message.textContent = "";
    output.hidden = true;
    generate.hidden = false;
    $("#copyKey").textContent = "Copy key";
  };
  async function submit(action) {
    if (pending) return;
    if (action === "generate") {
      if (hasRecoveryKey && !confirm("Replace your recovery key? The old key will stop working. Already linked devices stay connected.")) return;
    } else {
      const warning = hasRecoveryKey
        ? "Keep your current key to return to this save."
        : "Without a recovery key you may lose access to your current save. Cancel to create one first.";
      if (!confirm("Switch away from " + player() + "? " + warning)) return;
    }
    pending = true;
    message.textContent = "";
    panel.querySelectorAll("button").forEach(b => b.disabled = true);
    try {
      const response = await fetch("/api/profile", {
        method:"POST", headers:profileHeaders(),
        body:JSON.stringify({Action:action, Key:action === "restore" ? $("#restoreKey").value : ""})
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "Try again.");
      if (action !== "generate") { location.reload(); return; }
      hasRecoveryKey = true;
      hint();
      key.value = data.key;
      generate.hidden = true;
      output.hidden = false;
    } catch (error) {
      message.textContent = error.message;
    } finally {
      pending = false;
      panel.querySelectorAll("button").forEach(b => b.disabled = false);
    }
  }
  generate.onclick = () => submit("generate");
  $("#copyKey").onclick = async () => {
    try {
      await navigator.clipboard.writeText(key.value);
      $("#copyKey").textContent = "Copied!";
    } catch {
      key.focus();
      key.select();
      message.textContent = "Use your device’s Copy command.";
    }
  };
  $("#restoreProfile").onsubmit = e => { e.preventDefault(); submit("restore"); };
  $("#newGuest").onclick = () => submit("guest");
});
