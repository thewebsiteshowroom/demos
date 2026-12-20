<?php
/**
 * DNO application form handler for Freeola cPanel (PHP mail()).
 * Sends the submission to The Website Showroom only.
 *
 * SAFETY: $PREVIEW_MODE is true, so NOTHING is emailed. Submissions are saved as JSON files in
 * $SAVE_DIR (outside public_html if possible) for the draft-preparation step.
 * Only set $PREVIEW_MODE = false after David has approved going live.
 */
$PREVIEW_MODE = true;
$TO      = 'hello@thewebsiteshowroom.co.uk';
$FROM    = 'noreply@thewebsiteshowroom.co.uk';   // must be an address on the hosting account's domain
$SAVE_DIR = __DIR__ . '/../../dno-submissions';   // adjust so it is not web-accessible
$MAX_UPLOAD = 8 * 1024 * 1024;

function clean($v) { return trim(str_replace(array("\r", "\0"), '', (string)$v)); }
function field($k) { return isset($_POST[$k]) && !is_array($_POST[$k]) ? clean($_POST[$k]) : ''; }
function fail($msg) {
    http_response_code(400);
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="en-GB"><meta charset="utf-8"><title>Please check the form</title><p>' . htmlspecialchars($msg) . '</p><p><a href="../#apply">Back to the form</a></p></html>';
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { header('Location: ../'); exit; }
if (field('website') !== '') { header('Location: ../thanks.html'); exit; } // honeypot: pretend success

$required = array('application_type', 'work_description', 'full_name', 'email', 'phone', 'applicant_role',
                  'site_address', 'site_postcode', 'site_nation', 'property_type', 'existing_supply', 'meter_position');
foreach ($required as $k) { if (field($k) === '') fail('Please fill in every required field.'); }
foreach (array('ack_fees', 'ack_review', 'privacy') as $k) { if (field($k) !== 'Yes') fail('Please tick all of the confirmations before sending.'); }
$email = field('email');
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n]/', $email)) fail('Please enter a valid email address.');

$labels = array(
  'application_type' => 'Application type', 'work_description' => 'Description of work',
  'full_name' => 'Full name', 'company' => 'Company', 'email' => 'Email', 'phone' => 'Phone',
  'contact_address' => 'Postal address', 'applicant_role' => 'Role', 'preferred_contact' => 'Preferred contact',
  'site_address' => 'Site address', 'site_postcode' => 'Site postcode', 'site_nation' => 'Nation',
  'property_type' => 'Property type', 'property_registered' => 'Registered with Land Registry', 'title_number' => 'Title number',
  'dno_known' => 'DNO (if known)', 'existing_supply' => 'Existing supply', 'mpan' => 'MPAN', 'supply_phase' => 'Supply type',
  'phase_change' => 'Supply type change', 'existing_capacity' => 'Existing supply size', 'requested_capacity' => 'Supply size / load needed',
  'num_connections' => 'Number of supplies / meters', 'existing_meter_location' => 'Existing meter location',
  'equipment_type' => 'Equipment', 'equipment_make_model' => 'Make and model', 'equipment_rating' => 'Size / rating',
  'equipment_quantity' => 'Number of units', 'install_status' => 'Installation status', 'installer' => 'Installer',
  'equipment_location' => 'Equipment location', 'lr_permission' => 'Permission to obtain Land Registry title plan',
  'meter_position' => 'Meter position', 'plan_notes' => 'Plan notes', 'target_date' => 'When needed',
  'planning_status' => 'Planning permission', 'additional_info' => 'Other information',
  'ack_fees' => 'Acknowledged fee excludes DNO fees', 'ack_review' => 'Acknowledged draft reviewed first', 'privacy' => 'Agreed to use of details',
);
$data = array();
foreach ($labels as $k => $l) { $data[$k] = substr(field($k), 0, 5000); }
foreach (array('lr_permission', 'ack_fees', 'ack_review', 'privacy') as $k) { $data[$k] = $data[$k] === 'Yes' ? 'Yes' : 'No'; }
$data['site_postcode'] = strtoupper($data['site_postcode']);
$data['submitted_at'] = gmdate('c');
$data['service_fee'] = '£249.00';

// Optional attachment
$attachment = null;
if (isset($_FILES['sketch']) && $_FILES['sketch']['error'] === UPLOAD_ERR_OK) {
    $f = $_FILES['sketch'];
    if ($f['size'] > $MAX_UPLOAD) fail('The attached file is larger than 8 MB.');
    $ext = strtolower(pathinfo($f['name'], PATHINFO_EXTENSION));
    $allowed = array('jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'pdf' => 'application/pdf');
    $mime = function_exists('finfo_open') ? finfo_file(finfo_open(FILEINFO_MIME_TYPE), $f['tmp_name']) : $allowed[$ext];
    if (!isset($allowed[$ext]) || $mime !== $allowed[$ext]) fail('Please attach a JPG, PNG or PDF file.');
    $attachment = array('path' => $f['tmp_name'], 'name' => 'sketch.' . $ext, 'mime' => $mime);
    $data['sketch_filename'] = basename($f['name']);
}

$ref = 'DNO-' . gmdate('Ymd-His') . '-' . substr(bin2hex(random_bytes(3)), 0, 6);
$data['reference'] = $ref;

// Save JSON for the draft-preparation step
if (!is_dir($SAVE_DIR)) { @mkdir($SAVE_DIR, 0700, true); }
if (is_dir($SAVE_DIR) && is_writable($SAVE_DIR)) {
    file_put_contents($SAVE_DIR . '/' . $ref . '.json', json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    if ($attachment) { @copy($attachment['path'], $SAVE_DIR . '/' . $ref . '-' . $attachment['name']); }
}

if (!$PREVIEW_MODE) {
    $body = "New DNO application request ($ref)\nService fee: £249.00 (excludes DNO admin and other fees)\n\n";
    foreach ($labels as $k => $l) { if ($data[$k] !== '') $body .= $l . ': ' . $data[$k] . "\n"; }
    if (!empty($data['sketch_filename'])) $body .= 'Attached file: ' . $data['sketch_filename'] . "\n";
    $subject = '=?UTF-8?B?' . base64_encode('DNO application request - ' . $data['application_type'] . ' - ' . $data['site_postcode']) . '?=';
    $headers = "From: DNO Application Service <$FROM>\r\nReply-To: $email\r\nMIME-Version: 1.0\r\n";
    if ($attachment) {
        $b = 'b' . bin2hex(random_bytes(8));
        $headers .= "Content-Type: multipart/mixed; boundary=\"$b\"\r\n";
        $msg = "--$b\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\n\r\n$body\r\n"
             . "--$b\r\nContent-Type: {$attachment['mime']}; name=\"{$attachment['name']}\"\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment; filename=\"{$attachment['name']}\"\r\n\r\n"
             . chunk_split(base64_encode(file_get_contents($attachment['path']))) . "--$b--\r\n";
    } else {
        $headers .= "Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\n";
        $msg = $body;
    }
    @mail($TO, $subject, $msg, $headers);
}
header('Location: ../thanks.html');
exit;
