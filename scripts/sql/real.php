<?php
/* Сабақтардағы SQL-ді нақты MariaDB-де орындайды. Кіріс: JSON [{setup: [..], run: [..], fresh}], шығыс: JSON.
   Тек арнайы іске қосылған бөлек серверге қосылады (порт: SQL_PORT), кәдімгі XAMPP базасына тимейді. */
mysqli_report(MYSQLI_REPORT_OFF);
$db = new mysqli('127.0.0.1', 'root', '', '', (int)(getenv('SQL_PORT') ?: 3399));
if ($db->connect_errno) { fwrite(STDERR, $db->connect_error); exit(1); }
$db->set_charset('utf8mb4');
function one($db, $sql) {
  $r = $db->query($sql);
  if ($r === false) return ['type' => 'error', 'code' => $db->errno, 'message' => $db->error];
  $out = $r === true ? ['type' => 'ok', 'affected' => $db->affected_rows] : ['type' => 'rows', 'cols' => array_map(fn($f) => $f->name, $r->fetch_fields()), 'rows' => $r->fetch_all(MYSQLI_NUM)];
  if ($db->warning_count) { $w = $db->query('SHOW WARNINGS'); $out['warnings'] = array_map(fn($x) => $x[2], $w->fetch_all(MYSQLI_NUM)); }
  return $out;
}
$system = ['information_schema', 'mysql', 'performance_schema', 'phpmyadmin', 'test'];
$answers = []; $last = null;
foreach (json_decode(stream_get_contents(STDIN), true) as $job) {
  $db->query('ROLLBACK');
  $db->query("SET timestamp = " . strtotime('2026-12-24 12:00:00 UTC')); $db->query("SET time_zone = '+00:00'");
  if ($last === null || $last !== $job['setup']) {
    foreach ($db->query('SHOW DATABASES')->fetch_all() as [$name]) if (!in_array($name, $system)) { $db->query('SET foreign_key_checks = 0'); $db->query("DROP DATABASE `$name`"); $db->query('SET foreign_key_checks = 1'); }
    $db->close(); $db = new mysqli('127.0.0.1', 'root', '', '', (int)(getenv('SQL_PORT') ?: 3399)); $db->set_charset('utf8mb4');
    $db->query("SET timestamp = " . strtotime('2026-12-24 12:00:00 UTC')); $db->query("SET time_zone = '+00:00'");
    foreach ($job['setup'] as $sql) { $r = one($db, $sql); if ($r['type'] === 'error') { fwrite(STDERR, $r['message'] . "\n" . $sql); exit(1); } }
  }
  $list = [];
  foreach ($job['run'] as $sql) { $r = one($db, $sql); $list[] = $r; if ($r['type'] === 'error') break; }
  $answers[] = $list;
  $last = $job['reads'] ? $job['setup'] : null;
}
echo json_encode($answers, JSON_UNESCAPED_UNICODE);
