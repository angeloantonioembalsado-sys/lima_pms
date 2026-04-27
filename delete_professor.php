<?php
header('Content-Type: application/json');
include "db.php";

$employee_id = $_POST['employee_id'] ?? '';

$stmt = $conn->prepare("DELETE FROM professors WHERE employee_id = ?");
$stmt->bind_param("s", $employee_id);

if ($stmt->execute()) {
    echo json_encode([
        "status" => "success",
        "message" => "Professor deleted successfully"
    ]);
} else {
    echo json_encode([
        "status" => "error",
        "message" => "Failed to delete professor"
    ]);
}

$conn->close();
?>