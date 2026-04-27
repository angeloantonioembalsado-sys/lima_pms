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

/* GET CURRENT PHOTO */
$get = $conn->prepare("SELECT photo_path FROM professors WHERE employee_id = ?");
$get->bind_param("s", $employee_id);
$get->execute();
$res = $get->get_result();
$row = $res->fetch_assoc();

$photo_path = $row['photo_path'];

/* HANDLE NEW FILE */
if (isset($_FILES['photo']) && $_FILES['photo']['error'] === 0) {

    $uploadDir = "uploads/";
    $fileName = time() . "_" . basename($_FILES["photo"]["name"]);
    $targetFile = $uploadDir . $fileName;

    if (move_uploaded_file($_FILES["photo"]["tmp_name"], $targetFile)) {
        $photo_path = $targetFile;
    }
}

$stmt = $conn->prepare("
    UPDATE professors
    SET name=?, subject=?, schedule=?, time=?, department=?, photo_path=?, status=?
    WHERE employee_id=?
");

$stmt->bind_param("ssssssss", $name, $subject, $schedule, $time, $department, $photo_path, $status, $employee_id);

if ($stmt->execute()) {
    echo json_encode(["status" => "success", "message" => "Updated"]);
} else {
    echo json_encode(["status" => "error", "message" => "Update failed"]);
}
?>