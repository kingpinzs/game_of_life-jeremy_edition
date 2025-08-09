<?php
// api/ics-proxy.php
// Fetches an ICS file server-side to avoid CORS and keep private URLs out of client fetches.
//
// USAGE: /api/ics-proxy.php?url=<encoded ICS url>
// Example: ?url=https%3A%2F%2Fcalendar.google.com%2Fcalendar%2Fical%2F...%2Fbasic.ics
//
// SECURITY: This is your personal tool, but still:
// - Whitelist protocols
// - Optional: restrict to known hostnames

header('Content-Type: text/calendar; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');

$raw = isset($_GET['url']) ? $_GET['url'] : '';
if ($raw === '') {
  http_response_code(400);
  echo "Missing url";
  exit;
}

$u = parse_url($raw);
if (!$u || !in_array(strtolower($u['scheme'] ?? ''), ['http','https'], true)) {
  http_response_code(400);
  echo "Invalid url";
  exit;
}

// OPTIONAL: simple hostname allowlist (uncomment to lock down)
// $allowed = ['calendar.google.com','outlook.office365.com','outlook.live.com','ics.office.net'];
// if (!in_array(strtolower($u['host'] ?? ''), $allowed, true)) {
//   http_response_code(403);
//   echo "Host not allowed";
//   exit;
// }

$ch = curl_init($raw);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 10);
curl_setopt($ch, CURLOPT_TIMEOUT, 20);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
curl_setopt($ch, CURLOPT_MAXREDIRS, 3);
curl_setopt($ch, CURLOPT_HTTPHEADER, ['User-Agent: LevelUpJeremy/1.0']);
$resp = curl_exec($ch);
$code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$err  = curl_error($ch);
curl_close($ch);

if ($resp === false) {
  http_response_code(502);
  echo "curl_error: " . $err;
  exit;
}

http_response_code($code);
echo $resp;
