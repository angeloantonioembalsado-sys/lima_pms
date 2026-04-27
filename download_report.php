<?php
require 'vendor/autoload.php';
use Dompdf\Dompdf;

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

$html = '
<h2 style="text-align:center;">Professor Hours Rendered Report</h2>
<table border="1" cellspacing="0" cellpadding="8" width="100%">
<tr>
    <th>Employee ID</th>
    <th>Name</th>
    <th>Department</th>
    <th>Subject</th>
    <th>Total Hours</th>
</tr>
';

while ($row = $result->fetch_assoc()) {
    $html .= '<tr>
        <td>'.$row['employee_id'].'</td>
        <td>'.$row['name'].'</td>
        <td>'.$row['department'].'</td>
        <td>'.$row['subject'].'</td>
        <td>'.$row['total_hours'].'</td>
    </tr>';
}

$html .= '</table>';

$dompdf = new Dompdf();
$dompdf->loadHtml($html);
$dompdf->setPaper('A4', 'portrait');
$dompdf->render();
$dompdf->stream("professor_report.pdf", ["Attachment" => true]);
exit;
?>