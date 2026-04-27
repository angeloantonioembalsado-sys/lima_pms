<?php
if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $cardId = $_POST["card_id"] ?? "";

    if ($cardId === "") {
        echo "No card detected";
        exit;
    }

    echo "Card received: " . htmlspecialchars($cardId);
}
?>