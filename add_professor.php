<?php
header('Content-Type: application/json');
include "db.php";

$employee_id = $_POST['employee_id'] ?? '';
$name = $_POST['name'] ?? '';
$subject = $_POST['subject'] ?? '';
$schedule = $_POST['schedule'] ?? '';
$time = $_POST['time'] ?? '';
$department = $_POST['department'] ?? '';
$status = $_POST['status'] ?? 'Active';

$photo_path = "assets/avatar-svgrepo-com.svg"; // default

/* HANDLE FILE UPLOAD */
if (isset($_FILES['photo']) && $_FILES['photo']['error'] === 0) {

    $uploadDir = "uploads/";
    $fileName = time() . "_" . basename($_FILES["photo"]["name"]);
    $targetFile = $uploadDir . $fileName;

    if (move_uploaded_file($_FILES["photo"]["tmp_name"], $targetFile)) {
        $photo_path = $targetFile;
    }
}

$stmt = $conn->prepare("
    INSERT INTO professors (employee_id, name, subject, schedule, time, department, photo_path, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
");

$stmt->bind_param("ssssssss", $employee_id, $name, $subject, $schedule, $time, $department, $photo_path, $status);

if ($stmt->execute()) {
    echo json_encode(["status" => "success", "message" => "Professor added"]);
} else {
    echo json_encode(["status" => "error", "message" => "Insert failed"]);
}
?>