<?php
header('Content-Type: application/json');
include "db.php";

date_default_timezone_set("Asia/Manila");

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    echo json_encode([
        "status" => "error",
        "message" => "Invalid request"
    ]);
    exit;
}

$employee_id = trim($_POST["employee_id"] ?? "");

if ($employee_id === "") {
    echo json_encode([
        "status" => "error",
        "message" => "No RFID/Employee ID received"
    ]);
    exit;
}

/* Find professor */
$stmt = $conn->prepare("
    SELECT employee_id, name, department, photo_path, status
    FROM professors
    WHERE employee_id = ?
");
$stmt->bind_param("s", $employee_id);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    echo json_encode([
        "status" => "error",
        "message" => "RFID not registered"
    ]);
    exit;
}

$user = $result->fetch_assoc();

if (!empty($user["status"]) && strtolower($user["status"]) !== "active") {
    echo json_encode([
        "status" => "error",
        "message" => "Employee is inactive"
    ]);
    exit;
}

$name = $user["name"];
$department = $user["department"];
$photo_path = !empty($user["photo_path"]) ? $user["photo_path"] : "assets/avatar-svgrepo-com.svg";

$today = date("Y-m-d");
$nowFull = date("Y-m-d H:i:s");
$nowDisplay = date("h:i:s A");

/* Check latest attendance today */
$check = $conn->prepare("
    SELECT id, action, time
    FROM attendance
    WHERE employee_id = ? AND log_date = ?
    ORDER BY id DESC
    LIMIT 1
");
$check->bind_param("ss", $employee_id, $today);
$check->execute();
$checkResult = $check->get_result();

$action = "TIME IN";
$hours_rendered = 0.00;

if ($checkResult->num_rows > 0) {
    $last = $checkResult->fetch_assoc();

    if ($last["action"] === "TIME IN") {
        $action = "TIME OUT";

        $timeIn = strtotime($last["time"]);
        $timeOut = strtotime($nowFull);
        $diffSeconds = $timeOut - $timeIn;
        $hours_rendered = round($diffSeconds / 3600, 2);
    }
}

/* Insert attendance row */
$insert = $conn->prepare("
    INSERT INTO attendance (employee_id, name, department, action, time, log_date, log_type, hours_rendered)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
");

$log_type = $action;

$insert->bind_param(
    "sssssssd",
    $employee_id,
    $name,
    $department,
    $action,
    $nowFull,
    $today,
    $log_type,
    $hours_rendered
);

if (!$insert->execute()) {
    echo json_encode([
        "status" => "error",
        "message" => "Failed to save attendance"
    ]);
    exit;
}

echo json_encode([
    "status" => "success",
    "message" => $name . " " . $action,
    "employee_id" => $employee_id,
    "name" => $name,
    "department" => $department,
    "photo_path" => $photo_path,
    "action" => $action,
    "time" => $nowDisplay,
    "hours_rendered" => $hours_rendered
]);

$conn->close();
?>