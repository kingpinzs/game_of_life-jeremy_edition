<?php
// api/github-proxy.php
// Simple GitHub Events proxy to avoid CORS. Optional PAT via ?token=... or SERVER var.
//
// SECURITY NOTES:
// - This exposes only the /users/:user/events endpoint.
// - If you pass a token, send it from Settings UI and store locally; no server storage.
// - Rate limiting: GitHub API is 60 req/hr without token; 5k/hr with token.

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *'); // same-origin app; OK for personal tool
header('Access-Control-Allow-Methods: GET');
header('Access-Control-Allow-Headers: *');

$user = isset($_GET['user']) ? trim($_GET['user']) : '';
if ($user === '') {
  http_response_code(400);
  echo json_encode(['error' => 'Missing user']);
  exit;
}

$token = isset($_GET['token']) ? trim($_GET['token']) : '';
$url = "https://api.github.com/users/" . rawurlencode($user) . "/events";

$ch = curl_init($url);
$headers = [
  'User-Agent: LevelUpJeremy/1.0',
  'Accept: application/vnd.github+json'
];
if ($token !== '') {
  $headers[] = "Authorization: Bearer {$token}";
}
curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 10);
curl_setopt($ch, CURLOPT_TIMEOUT, 20);

$resp = curl_exec($ch);
$code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$err  = curl_error($ch);
curl_close($ch);

if ($resp === false) {
  http_response_code(502);
  echo json_encode(['error' => 'curl_error', 'detail' => $err]);
  exit;
}

http_response_code($code);
echo $resp;
