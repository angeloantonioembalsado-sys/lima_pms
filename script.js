/* GLOBAL DATA */
let professorData = {};
let status = {};
let history = [];
let currentEditId = null;

/* LOGIN */
function login(){
  if (username.value === "admin" && password.value === "admin123") {
    localStorage.setItem("isAdminLoggedIn", "true");

    loginPage.style.display = "none";
    mainSystem.style.display = "block";

    showSection("dashboard");
    loadFromDatabase();
    loadAttendanceLogs();
  } else {
    loginError.innerText = "Invalid login";
  }
}

/* LOGOUT */
function logout(){
  localStorage.removeItem("isAdminLoggedIn");

  mainSystem.style.display = "none";
  loginPage.style.display = "flex";
}

/* CLOCK */
setInterval(() => {
  clock.innerText = new Date().toLocaleString();
}, 1000);

/* NAV */
function showSection(id){
  document.querySelectorAll(".section").forEach(s => s.classList.add("hidden"));
  document.getElementById(id).classList.remove("hidden");

  if (id === "professors") {
    renderProfessorList();
  }

  if (id === "reports") {
    loadReports();
  }
}

/* TOAST */
function showToast(message, type = "success"){
  const toast = document.getElementById("toast");
  toast.innerText = message;
  toast.className = "toast show " + type;

  setTimeout(() => {
    toast.className = "toast";
  }, 2000);
}

/* RFID POPUP */
function showRFIDPopup(name, action, time){
  const popup = document.getElementById("rfidPopup");
  document.getElementById("rfidPopupStatus").innerText =
    action === "TIME IN" ? "TIME IN SUCCESS ✅" : "TIME OUT SUCCESS ❌";
  document.getElementById("rfidPopupName").innerText = name;
  document.getElementById("rfidPopupTime").innerText = time;
  popup.style.display = "flex";

  setTimeout(()=>{
    popup.style.display = "none";
  }, 2000);
}

/* LOAD PROFESSORS */
function loadFromDatabase(){
  fetch("get_professors.php")
    .then(res => {
      if (!res.ok) throw new Error("Failed to fetch database records");
      return res.json();
    })
    .then(data => {
      professorData = {};

      data.forEach(p => {
        professorData[p.employee_id] = {
          name: p.name,
          dept: p.department,
          subject: p.subject,
          sched: p.schedule,
          time: p.time,
          photo_path: p.photo_path,
          status: p.status
        };
      });

      totalProf.innerText = Object.keys(professorData).length;
      renderProfessorList();
      loadProfessors();

      if (!dashboard.classList.contains("hidden")) {
        showTotalProf();
      }
    })
    .catch(err => {
      console.error("Database fetch error:", err);
      showToast("Failed to load database records", "error");
    });
}

/* LOAD ATTENDANCE LOGS */
function loadAttendanceLogs(){
  fetch("get_attendance_logs.php")
    .then(res => res.json())
    .then(data => {
      history = [];
      status = {};

      data.forEach(row => {
        history.push({
          name: row.name,
          id: row.employee_id,
          dept: row.department,
          action: row.action,
          time: row.time,
          hours_rendered: row.hours_rendered || 0
        });

        if (row.action === "TIME IN") {
          status[row.employee_id] = true;
        } else if (row.action === "TIME OUT") {
          status[row.employee_id] = false;
        }
      });

      renderLogs();
    })
    .catch(err => {
      console.error("Attendance fetch error:", err);
      showToast("Failed to load attendance logs", "error");
    });
}

/* RFID INPUT */
let buffer = "";
let timer = null;

document.addEventListener("keydown", (e) => {
  if (loginPage.style.display !== "none") return;

  if (timer) clearTimeout(timer);

  if (e.key === "Enter") {
    if (buffer.length > 0) {
      processRFID(buffer.trim());
    }
    buffer = "";
    return;
  }

  if (e.key.length === 1) {
    buffer += e.key;
  }

  timer = setTimeout(() => {
    if (buffer.length >= 6) {
      processRFID(buffer.trim());
    }
    buffer = "";
  }, 120);
});

/* RFID PROCESS */
function processRFID(employeeId){
  fetch("rfid_attendance.php", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: "employee_id=" + encodeURIComponent(employeeId)
  })
  .then(res => res.json())
  .then(data => {

    if (data.status === "success") {
      showToast(data.message, data.action === "TIME IN" ? "success" : "error");
      showRFIDPopup(data.name, data.action, data.time);

      history.unshift({
        name: data.name,
        id: data.employee_id,
        dept: data.department,
        action: data.action,
        time: data.time,
        hours_rendered: data.hours_rendered || 0
      });

      status[data.employee_id] = data.action === "TIME IN";
      renderLogs();

    } else {
      showToast(data.message, "error");
    }

  })
  .catch(err => {
    console.error("RFID error:", err);
    showToast("RFID error", "error");
  });
}

/* LOGS */
function renderLogs(){
  logBody.innerHTML = "";

  history.forEach(h => {
    logBody.innerHTML += `
      <tr>
        <td>${h.name}</td>
        <td>${h.id}</td>
        <td>${h.dept}</td>
        <td>${h.action}</td>
        <td>${h.time}</td>
        <td>${h.hours_rendered}</td>
      </tr>
    `;
  });

  logsCount.innerText = history.length;
  present.innerText = Object.values(status).filter(v => v).length;
}

/* DASHBOARD */
function showTotalProf(){
  let out = `
    <h3>All Professors</h3>
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>ID</th>
          <th>Subject</th>
          <th>Schedule</th>
          <th>Time</th>
          <th>Department</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
  `;

  Object.entries(professorData).forEach(([id, p]) => {
    out += `
      <tr>
        <td>${p.name}</td>
        <td>${id}</td>
        <td>${p.subject}</td>
        <td>${p.sched}</td>
        <td>${p.time}</td>
        <td>${p.dept}</td>
        <td>${p.status || "Active"}</td>
      </tr>
    `;
  });

  out += `</tbody></table>`;
  dashboardOutput.innerHTML = out;
}

function showPresentToday(){
  let out = `
    <h3>Present Today</h3>
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>ID</th>
          <th>Department</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
  `;

  let count = 0;

  Object.keys(status).forEach(id => {
    if (status[id]) {
      let p = professorData[id];
      if (p) {
        out += `
          <tr>
            <td>${p.name}</td>
            <td>${id}</td>
            <td>${p.dept}</td>
            <td>Present</td>
          </tr>
        `;
        count++;
      }
    }
  });

  if (count === 0) {
    out += `<tr><td colspan="4">No professors present</td></tr>`;
  }

  out += `</tbody></table>`;
  dashboardOutput.innerHTML = out;
}

function showLogsSummary(){
  let out = `
    <h3>Attendance Logs</h3>
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>ID</th>
          <th>Department</th>
          <th>Action</th>
          <th>Time</th>
          <th>Hours</th>
        </tr>
      </thead>
      <tbody>
  `;

  if (history.length === 0) {
    out += `<tr><td colspan="6">No logs yet</td></tr>`;
  } else {
    history.forEach(h => {
      out += `
        <tr>
          <td>${h.name}</td>
          <td>${h.id}</td>
          <td>${h.dept}</td>
          <td>${h.action}</td>
          <td>${h.time}</td>
          <td>${h.hours_rendered}</td>
        </tr>
      `;
    });
  }

  out += `</tbody></table>`;
  dashboardOutput.innerHTML = out;
}

function showScheduleSummary(){
  let out = `
    <h3>View Attendance by Month</h3>

    <input type="month" id="monthPicker">
    <button onclick="loadMonthlyAttendance()">View</button>

    <div id="monthlyOutput" style="margin-top:15px;"></div>
  `;

  dashboardOutput.innerHTML = out;
}

function loadMonthlyAttendance(){
  const month = document.getElementById("monthPicker").value;

  if(!month){
    alert("Please select a month");
    return;
  }

  fetch("get_monthly_attendance.php?month=" + month)
    .then(res => res.json())
    .then(data => {

      let output = `<h3>Attendance for ${month}</h3>`;

      if(data.length === 0){
        output += "<p>No records found</p>";
        document.getElementById("monthlyOutput").innerHTML = output;
        return;
      }

      let grouped = {};

      data.forEach(row => {
        if(!grouped[row.log_date]){
          grouped[row.log_date] = [];
        }
        grouped[row.log_date].push(row);
      });

      for(let date in grouped){
        output += `<h4>${date}</h4>`;

        output += `
          <table>
            <tr>
              <th>Name</th>
              <th>ID</th>
              <th>Department</th>
              <th>Action</th>
              <th>Time</th>
            </tr>
        `;

        grouped[date].forEach(r => {
          // 🔥 OPTIONAL: only show TIME IN
          if(r.action === "TIME IN"){
            output += `
              <tr>
                <td>${r.name}</td>
                <td>${r.employee_id}</td>
                <td>${r.department}</td>
                <td>${r.action}</td>
                <td>${r.time}</td>
              </tr>
            `;
          }
        });

        output += "</table><br>";
      }

      document.getElementById("monthlyOutput").innerHTML = output;
    })
    .catch(err => {
      console.error(err);
      alert("Failed to load attendance");
    });
}

/* PROFESSOR LIST */
function renderProfessorList(){
  profList.innerHTML = "<h3>Professor List</h3>";
  Object.entries(professorData).forEach(([id, p]) => {
    profList.innerHTML += `
      <div class="prof-item" onclick="showProf('${id}')">
        <div class="prof-name">${p.name}</div>
        <div class="prof-dept">${p.dept}</div>
      </div>
    `;
  });
}

function searchProfessor(){
  const keyword = document.getElementById("searchInput").value.toLowerCase();
  profList.innerHTML = "<h3>Professor List</h3>";

  Object.entries(professorData).forEach(([id, p]) => {
    if (
      p.name.toLowerCase().includes(keyword) ||
      p.dept.toLowerCase().includes(keyword) ||
      p.subject.toLowerCase().includes(keyword) ||
      id.includes(keyword)
    ) {
      profList.innerHTML += `
        <div class="prof-item" onclick="showProf('${id}')">
          <div class="prof-name">${p.name}</div>
          <div class="prof-dept">${p.dept}</div>
        </div>
      `;
    }
  });
}

/* EDIT TABLE */
function openEditTable(){
  editTableContainer.style.display = "block";
  loadProfessors();
}

function closeEditTable(){
  editTableContainer.style.display = "none";
}

function loadProfessors(){
  profBody.innerHTML = "";
  Object.entries(professorData).forEach(([id, p]) => {
    profBody.innerHTML += `
      <tr>
        <td>${p.name}</td>
        <td>${id}</td>
        <td>${p.subject}</td>
        <td>${p.sched}</td>
        <td>${p.time}</td>
        <td>${p.dept}</td>
        <td>${p.status || "Active"}</td>
        <td>
          <button onclick="openEdit('${id}')">Edit</button>
          <button onclick="deleteProfessor('${id}')">Delete</button>
        </td>
      </tr>
    `;
  });
}

/* VIEW MODAL */
function showProf(id){
  let p = professorData[id];
  profName.innerText = p.name;
  scheduleBody.innerHTML = `
    <tr>
      <td>${p.subject}</td>
      <td>${p.sched}</td>
      <td>${p.time}</td>
      <td>${p.dept}</td>
      <td>${p.status || "Active"}</td>
    </tr>
  `;
  profModal.style.display = "flex";
}

function closeProfModal(){
  profModal.style.display = "none";
}

/* EDIT MODAL */
function openEdit(id){
  console.log("EDIT CLICKED:", id);

  let p = professorData[id];
  currentEditId = id;

  editName.value = p.name;
  editId.value = id;
  editSubject.value = p.subject;
  editSchedule.value = p.sched;
  editTime.value = p.time;
  editDept.value = p.dept;

  editModal.style.display = "flex";
}

function closeEditModal(){
  editModal.style.display = "none";
}

function saveEdit(){
  const formData = new FormData();

  formData.append("employee_id", editId.value);
  formData.append("name", editName.value);
  formData.append("subject", editSubject.value);
  formData.append("schedule", editSchedule.value);
  formData.append("time", editTime.value);
  formData.append("department", editDept.value);
  formData.append("status", editStatus.value);

  const file = document.getElementById("editPhotoFile").files[0];
  if (file) {
    formData.append("photo", file);
  }

  fetch("update_professor.php", {
    method: "POST",
    body: formData
  })
  .then(res => res.json())
  .then(data => {
    if (data.status === "success") {
      closeEditModal();
      showToast(data.message, "success");
      loadFromDatabase();
    } else {
      showToast(data.message, "error");
    }
  });
}

/* ADD MODAL */
function openAddModal(){
  addName.value = "";
  addId.value = "";
  addSubject.value = "";
  addSchedule.value = "";
  addTime.value = "";
  addDept.value = "";
  addPhotoFile.value = "";
  addStatus.value = "Active";
  addModal.style.display = "flex";
}

function closeAddModal(){
  addModal.style.display = "none";
}

function saveNewProfessor(){
  const formData = new URLSearchParams();
  formData.append("employee_id", addId.value);
  formData.append("name", addName.value);
  formData.append("subject", addSubject.value);
  formData.append("schedule", addSchedule.value);
  formData.append("time", addTime.value);
  formData.append("department", addDept.value);
  formData.append("photo_path", addPhotoFile.value);
  formData.append("status", addStatus.value);

  fetch("add_professor.php", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: formData.toString()
  })
  .then(res => res.json())
  .then(data => {
    if (data.status === "success") {
      closeAddModal();
      showToast(data.message, "success");
      loadFromDatabase();
    } else {
      showToast(data.message, "error");
    }
  })
  .catch(err => {
    console.error(err);
    showToast("Add failed", "error");
  });
}

/* DELETE */
function deleteProfessor(employeeId){
  if (!confirm("Are you sure you want to delete this professor?")) return;

  const formData = new URLSearchParams();
  formData.append("employee_id", employeeId);

  fetch("delete_professor.php", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: formData.toString()
  })
  .then(res => res.json())
  .then(data => {
    if (data.status === "success") {
      showToast(data.message, "success");
      loadFromDatabase();
    } else {
      showToast(data.message, "error");
    }
  })
  .catch(err => {
    console.error(err);
    showToast("Delete failed", "error");
  });
}

/* REPORTS */
function loadReports(){
  console.log("loadReports clicked");

  fetch("get_reports.php")
    .then(async res => {
      const text = await res.text();
      console.log("RAW REPORT RESPONSE:", text);

      try {
        return JSON.parse(text);
      } catch (e) {
        throw new Error("Invalid JSON from get_reports.php: " + text);
      }
    })
    .then(data => {
      console.log("PARSED REPORT DATA:", data);

      const reportBody = document.getElementById("reportBody");

      if (!reportBody) {
        console.error("reportBody not found in HTML");
        return;
      }

      reportBody.innerHTML = "";

      if (data.length === 0) {
        reportBody.innerHTML = `
          <tr>
            <td colspan="5">No report records found</td>
          </tr>
        `;
        return;
      }

      data.forEach(r => {
        reportBody.innerHTML += `
          <tr>
            <td>${r.employee_id}</td>
            <td>${r.name}</td>
            <td>${r.department}</td>
            <td>${r.subject}</td>
            <td>${r.total_hours}</td>
          </tr>
        `;
      });
    })
    .catch(err => {
      console.error("REPORT ERROR:", err);
      showToast("Failed to load reports", "error");
    });
}

function saveNewProfessor(){
  const formData = new FormData();

  formData.append("employee_id", addId.value);
  formData.append("name", addName.value);
  formData.append("subject", addSubject.value);
  formData.append("schedule", addSchedule.value);
  formData.append("time", addTime.value);
  formData.append("department", addDept.value);
  formData.append("status", addStatus.value);

  const file = document.getElementById("addPhotoFile").files[0];
  if (file) {
    formData.append("photo", file);
  }

  fetch("add_professor.php", {
    method: "POST",
    body: formData
  })
  .then(res => res.json())
  .then(data => {
    if (data.status === "success") {
      closeAddModal();
      showToast(data.message, "success");
      loadFromDatabase();
    } else {
      showToast(data.message, "error");
    }
  });
}

function loadMonthlyReports(){
  const month = document.getElementById("reportMonth").value;

  if(!month){
    alert("Please select a month");
    return;
  }

  fetch("get_monthly_reports.php?month=" + month)
    .then(res => res.json())
    .then(data => {
      reportBody.innerHTML = "";

      if(data.length === 0){
        reportBody.innerHTML = `<tr><td colspan="12">No records found</td></tr>`;
        return;
      }

      data.forEach(r => {
        reportBody.innerHTML += `
          <tr>
            <td>${r.employee_id}</td>
            <td>${r.name}</td>
            <td>${r.department}</td>
            <td>${r.subject}</td>
            <td>${r.week1_hours}</td>
            <td>${r.week2_hours}</td>
            <td>${r.week3_hours}</td>
            <td>${r.week4_hours}</td>
            <td>${r.week5_hours}</td>
            <td>${r.monthly_total}</td>
            <td>${r.days_present}</td>
            <td>${r.status}</td>
          </tr>
        `;
      });
    })
    .catch(err => {
      console.error(err);
      alert("Failed to load monthly report");
    });
}

function downloadMonthlyReport(){
  const month = document.getElementById("reportMonth").value;

  if(!month){
    alert("Please select a month first");
    return;
  }

  window.open("download_monthly_report.php?month=" + month, "_blank");
}

document.addEventListener("DOMContentLoaded", function(){
  if(localStorage.getItem("isAdminLoggedIn") === "true"){
    loginPage.style.display = "none";
    mainSystem.style.display = "block";

    showSection("dashboard");
    loadFromDatabase();
    loadAttendanceLogs();
  } else {
    loginPage.style.display = "flex";
    mainSystem.style.display = "none";
  }
});