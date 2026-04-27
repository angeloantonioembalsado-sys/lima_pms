<?php
header('Content-Type: application/json');
include "db.php";

$sql = "
SELECT 
    p.employee_id,
    p.name,
    p.department,
    p.subject,
    COALESCE(SUM(a.hours_rendered), 0) AS total_hours
FROM professors p
LEFT JOIN attendance a ON p.employee_id = a.employee_id
GROUP BY p.employee_id, p.name, p.department, p.subject
ORDER BY p.name ASC
";

$result = $conn->query($sql);
$data = [];

while ($row = $result->fetch_assoc()) {
    $data[] = $row;
}

echo json_encode($data);
$conn->close();
?>