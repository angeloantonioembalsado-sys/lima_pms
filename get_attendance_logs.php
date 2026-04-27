<?php
header('Content-Type: application/json');
include "db.php";

$sql = "SELECT employee_id, name, department, action, time, log_date, log_type, hours_rendered
        FROM attendance
        ORDER BY id DESC";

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