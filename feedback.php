<?php
/**
 * MEG LEDGE — dive feedback endpoint.
 * Accepts POST JSON: { diver: bool, text: string, website: honeypot }
 * Appends sanitized entries to feedback-data.jsonl (next to this file).
 */
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function respond(int $code, string $msg): void {
    http_response_code($code);
    echo json_encode(['ok' => $code === 200, 'msg' => $msg]);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(405, 'POST only');
}

$data = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($data)) {
    respond(400, 'Invalid request');
}

// Honeypot: bots that fill the hidden "website" field get a fake success.
if (!empty($data['website'])) {
    respond(200, 'Feedback logged — thanks, dive safe!');
}

$isDiver = !empty($data['diver']);
$text = isset($data['text']) ? (string)$data['text'] : '';
// Strip control chars (keep newlines/tabs), trim, cap at 2000 chars.
$text = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $text);
if ($text === null) { $text = ''; }
$text = mb_substr(trim($text), 0, 2000);

if (!$isDiver && $text === '') {
    respond(400, 'Empty feedback');
}

$entry = [
    't'    => gmdate('c'),
    'diver' => $isDiver,
    'text' => $text,
    'ua'   => mb_substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 200),
];

$file = __DIR__ . '/feedback-data.jsonl';
$fp = @fopen($file, 'c+');
if (!$fp) {
    respond(500, 'Storage unavailable');
}
@flock($fp, LOCK_EX);
@fseek($fp, 0, SEEK_END);
$bytes = @fwrite($fp, json_encode($entry, JSON_UNESCAPED_UNICODE) . "\n");
@flock($fp, LOCK_UN);
@fclose($fp);
if ($bytes === false) {
    respond(500, 'Storage write failed');
}
respond(200, 'Feedback logged — thanks, dive safe!');