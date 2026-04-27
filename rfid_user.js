console.log("rfid_user.js loaded");

/* =========================
   LIVE CLOCK
========================= */
function updateClock() {
  const now = new Date();

  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();

  const hourDeg = ((hours % 12) / 12) * 360 + (minutes / 60) * 30;
  const minuteDeg = (minutes / 60) * 360 + (seconds / 60) * 6;
  const secondDeg = (seconds / 60) * 360;

  const hourHand = document.getElementById("hourHand");
  const minuteHand = document.getElementById("minuteHand");
  const secondHand = document.getElementById("secondHand");

  if (hourHand) {
    hourHand.style.transform = `translateX(-50%) rotate(${hourDeg}deg)`;
  }
  if (minuteHand) {
    minuteHand.style.transform = `translateX(-50%) rotate(${minuteDeg}deg)`;
  }
  if (secondHand) {
    secondHand.style.transform = `translateX(-50%) rotate(${secondDeg}deg)`;
  }

  const liveClock = document.getElementById("liveClock");
  const defaultTime = document.getElementById("defaultTime");
  const liveDate = document.getElementById("liveDate");

  const timeString = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });

  const dateString = now.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  if (liveClock) liveClock.textContent = timeString;
  if (defaultTime) defaultTime.textContent = timeString;
  if (liveDate) liveDate.textContent = dateString;
}

updateClock();
setInterval(updateClock, 1000);

/* =========================
   MANUAL INPUT FEATURE
========================= */
function submitManualEntry(){
  const input = document.getElementById("manualEmployeeId");
  if (!input) return;

  const employeeId = input.value.trim();

  if(employeeId === ""){
    showErrorView("Please enter employee number");
    return;
  }

  processRFID(employeeId);
  input.value = "";
}

/* =========================
   RFID BUFFER INPUT
========================= */
let rfidBuffer = "";
let rfidTimer = null;

document.addEventListener("keydown", function(e){
  const activeEl = document.activeElement;
  const isTypingManual = activeEl && activeEl.id === "manualEmployeeId";
  if (isTypingManual) return;

  if (["Shift", "Control", "Alt", "Meta", "CapsLock", "Tab"].includes(e.key)) return;

  if (e.key === "Enter") {
    if (rfidBuffer.length > 0) {
      processRFID(rfidBuffer.trim());
      rfidBuffer = "";
    }
    return;
  }

  if (e.key.length === 1) {
    rfidBuffer += e.key;
  }

  if (rfidTimer) clearTimeout(rfidTimer);

  rfidTimer = setTimeout(() => {
    if (rfidBuffer.length >= 6) {
      processRFID(rfidBuffer.trim());
    }
    rfidBuffer = "";
  }, 120);
});

/* =========================
   RFID PROCESS
========================= */
function processRFID(employeeId){
  fetch("rfid_attendance.php", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: "employee_id=" + encodeURIComponent(employeeId)
  })
  .then(async res => {
    const text = await res.text();
    console.log("RAW RFID RESPONSE:", text);
    return JSON.parse(text);
  })
  .then(data => {
    if (data.status === "success") {
      showScannedView({
        name: data.name,
        department: data.department,
        employeeId: data.employee_id,
        time: data.time,
        action: data.action,
        image: data.photo_path || "assets/avatar-svgrepo-com.svg"
      });
    } else {
      showErrorView(data.message || "RFID not registered");
    }
  })
  .catch(err => {
    console.error("RFID TERMINAL ERROR:", err);
    showErrorView("Scan failed");
  });
}

/* =========================
   SHOW SUCCESS / RESULT
========================= */
function showScannedView(userData){
  const defaultView = document.getElementById("rfidDefaultView");
  const scannedView = document.getElementById("rfidScannedView");

  const profile = document.getElementById("rfidProfileImage");
  const userName = document.getElementById("rfidUserName");
  const department = document.getElementById("rfidDepartment");
  const employeeId = document.getElementById("rfidEmployeeId");
  const scanTime = document.getElementById("rfidScanTime");
  const successBadge = document.getElementById("rfidSuccessBadge");

  defaultView.classList.add("hidden");
  scannedView.classList.remove("hidden");

  profile.src = userData.image;
  userName.textContent = userData.name;
  department.textContent = userData.department;
  employeeId.textContent = userData.employeeId;
  scanTime.textContent = userData.time;

  if (userData.action === "TIME IN") {
    successBadge.textContent = "TIME IN SUCCESS";
    successBadge.style.background = "#43a047";
  } else {
    successBadge.textContent = "TIME OUT SUCCESS";
    successBadge.style.background = "#c62828";
  }

  setTimeout(() => {
    resetRFIDTerminal();
  }, 3000);
}

/* =========================
   SHOW ERROR
========================= */
function showErrorView(message){
  const defaultView = document.getElementById("rfidDefaultView");
  const scannedView = document.getElementById("rfidScannedView");

  const profile = document.getElementById("rfidProfileImage");
  const userName = document.getElementById("rfidUserName");
  const department = document.getElementById("rfidDepartment");
  const employeeId = document.getElementById("rfidEmployeeId");
  const scanTime = document.getElementById("rfidScanTime");
  const successBadge = document.getElementById("rfidSuccessBadge");

  defaultView.classList.add("hidden");
  scannedView.classList.remove("hidden");

  profile.src = "assets/avatar-svgrepo-com.svg";
  userName.textContent = "Unknown User";
  department.textContent = message;
  employeeId.textContent = "";
  scanTime.textContent = new Date().toLocaleTimeString();
  successBadge.textContent = "SCAN FAILED";
  successBadge.style.background = "#555";

  setTimeout(() => {
    resetRFIDTerminal();
  }, 3000);
}

/* =========================
   RESET TERMINAL
========================= */
function resetRFIDTerminal(){
  const defaultView = document.getElementById("rfidDefaultView");
  const scannedView = document.getElementById("rfidScannedView");

  defaultView.classList.remove("hidden");
  scannedView.classList.add("hidden");
}

/* =========================
   DOM READY
========================= */
document.addEventListener("DOMContentLoaded", function(){
  const manualInput = document.getElementById("manualEmployeeId");
  const btn = document.getElementById("manualSubmitBtn");

  if (manualInput){
    manualInput.addEventListener("keydown", function(e){
      if(e.key === "Enter"){
        e.preventDefault();
        submitManualEntry();
      }
    });
  }

  if(btn){
    btn.addEventListener("click", submitManualEntry);
  }
});