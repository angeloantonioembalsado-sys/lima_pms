<?php

$host = "localhost";
$user = "root";
$pass = "";
$db = "lima_pms";

$conn = new mysqli("127.0.0.1", "root", "", "lima_pms", 3307);

// Check connection
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}


?>