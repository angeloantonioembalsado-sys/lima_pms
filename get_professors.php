<?php
header('Content-Type: application/json');
include "db.php";

$sql = "SELECT employee_id, name, subject, schedule, time, department, photo_path, status
        FROM professors
        ORDER BY name ASC";

$result = $conn->query($sql);

$data = [];

if ($result) {
    while ($row = $result->fetch_assoc()) {
        $data[] = $row;
    }
}

echo json_encode($data);
$conn->close();
?>