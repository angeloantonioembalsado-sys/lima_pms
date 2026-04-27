<?php
header('Content-Type: application/json');
include "db.php";

$month = $_GET['month'] ?? '';

if ($month === '') {
    echo json_encode([]);
    exit;
}

$sql = "
SELECT 
  p.employee_id,
  p.name,
  p.department,
  p.subject,
  p.status,

  ROUND(COALESCE(SUM(CASE 
    WHEN DAY(a.log_date) BETWEEN 1 AND 7 THEN a.hours_rendered 
    ELSE 0 
  END), 0), 2) AS week1_hours,

  ROUND(COALESCE(SUM(CASE 
    WHEN DAY(a.log_date) BETWEEN 8 AND 14 THEN a.hours_rendered 
    ELSE 0 
  END), 0), 2) AS week2_hours,

  ROUND(COALESCE(SUM(CASE 
    WHEN DAY(a.log_date) BETWEEN 15 AND 21 THEN a.hours_rendered 
    ELSE 0 
  END), 0), 2) AS week3_hours,

  ROUND(COALESCE(SUM(CASE 
    WHEN DAY(a.log_date) BETWEEN 22 AND 28 THEN a.hours_rendered 
    ELSE 0 
  END), 0), 2) AS week4_hours,

  ROUND(COALESCE(SUM(CASE 
    WHEN DAY(a.log_date) BETWEEN 29 AND 31 THEN a.hours_rendered 
    ELSE 0 
  END), 0), 2) AS week5_hours,

  ROUND(COALESCE(SUM(a.hours_rendered), 0), 2) AS monthly_total,

  COUNT(DISTINCT CASE 
    WHEN a.action = 'TIME IN' THEN a.log_date 
  END) AS days_present

FROM professors p
LEFT JOIN attendance a
  ON p.employee_id = a.employee_id
  AND DATE_FORMAT(a.log_date, '%Y-%m') = ?

GROUP BY 
  p.employee_id,
  p.name,
  p.department,
  p.subject,
  p.status

ORDER BY p.name ASC
";

$stmt = $conn->prepare($sql);
$stmt->bind_param("s", $month);
$stmt->execute();

$result = $stmt->get_result();
$data = [];

while($row = $result->fetch_assoc()){
    $data[] = $row;
}

echo json_encode($data);
$conn->close();
?>