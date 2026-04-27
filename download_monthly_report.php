<?php
require __DIR__ . '/vendor/autoload.php';

use Dompdf\Dompdf;

include "db.php";

$month = $_GET['month'] ?? '';

if ($month === '') {
    die("No month selected");
}

$sql = "
SELECT 
  p.employee_id,
  p.name,
  p.department,
  p.subject,
  p.status,

  ROUND(COALESCE(SUM(CASE WHEN DAY(a.log_date) BETWEEN 1 AND 7 THEN a.hours_rendered ELSE 0 END), 0), 2) AS week1_hours,
  ROUND(COALESCE(SUM(CASE WHEN DAY(a.log_date) BETWEEN 8 AND 14 THEN a.hours_rendered ELSE 0 END), 0), 2) AS week2_hours,
  ROUND(COALESCE(SUM(CASE WHEN DAY(a.log_date) BETWEEN 15 AND 21 THEN a.hours_rendered ELSE 0 END), 0), 2) AS week3_hours,
  ROUND(COALESCE(SUM(CASE WHEN DAY(a.log_date) BETWEEN 22 AND 28 THEN a.hours_rendered ELSE 0 END), 0), 2) AS week4_hours,
  ROUND(COALESCE(SUM(CASE WHEN DAY(a.log_date) BETWEEN 29 AND 31 THEN a.hours_rendered ELSE 0 END), 0), 2) AS week5_hours,
  ROUND(COALESCE(SUM(a.hours_rendered), 0), 2) AS monthly_total,

  COUNT(DISTINCT CASE WHEN a.action = 'TIME IN' THEN a.log_date END) AS days_present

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

$html = "
<h2 style='text-align:center;'>Monthly Attendance Report</h2>
<p style='text-align:center;'>Month: {$month}</p>

<table border='1' cellspacing='0' cellpadding='6' width='100%'>
  <thead>
    <tr>
      <th>Employee ID</th>
      <th>Name</th>
      <th>Department</th>
      <th>Subject</th>
      <th>Week 1</th>
      <th>Week 2</th>
      <th>Week 3</th>
      <th>Week 4</th>
      <th>Week 5</th>
      <th>Total</th>
      <th>Days Present</th>
      <th>Status</th>
    </tr>
  </thead>
  <tbody>
";

while($row = $result->fetch_assoc()){
    $html .= "
      <tr>
        <td>{$row['employee_id']}</td>
        <td>{$row['name']}</td>
        <td>{$row['department']}</td>
        <td>{$row['subject']}</td>
        <td>{$row['week1_hours']}</td>
        <td>{$row['week2_hours']}</td>
        <td>{$row['week3_hours']}</td>
        <td>{$row['week4_hours']}</td>
        <td>{$row['week5_hours']}</td>
        <td>{$row['monthly_total']}</td>
        <td>{$row['days_present']}</td>
        <td>{$row['status']}</td>
      </tr>
    ";
}

$html .= "
  </tbody>
</table>
";

$dompdf = new Dompdf();
$dompdf->loadHtml($html);
$dompdf->setPaper('A4', 'landscape');
$dompdf->render();
$dompdf->stream("monthly_report_{$month}.pdf", ["Attachment" => true]);
exit;
?>