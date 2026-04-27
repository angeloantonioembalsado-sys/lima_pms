<?php
$conn = new mysqli("localhost", "root", "", "lima_pms");

$month = $_GET['month'];

$sql = "SELECT * FROM attendance 
        WHERE DATE_FORMAT(log_date, '%Y-%m') = '$month'
        ORDER BY log_date ASC, time ASC";

$result = $conn->query($sql);

$data = [];

while($row = $result->fetch_assoc()){
    $data[] = $row;
}

header('Content-Type: application/json');
echo json_encode($data);
?>