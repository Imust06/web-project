<?php
header('Content-Type: application/json; charset=utf-8');
session_start();
require_once __DIR__ . '/mailer.php';
function out(int $status, array $data): void { http_response_code($status); echo json_encode($data, JSON_UNESCAPED_UNICODE); exit; }
try {
    $db = new PDO('mysql:host=localhost;dbname=transit_db;charset=utf8mb4', 'root', '', [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
} catch (PDOException $e) { out(500, ['ok'=>false, 'message'=>'تعذر الاتصال بقاعدة البيانات.']); }
$body = json_decode(file_get_contents('php://input'), true) ?? [];
$action = $body['action'] ?? '';

if ($action === 'register') {
    $name=trim((string)($body['name']??'')); $email=strtolower(trim((string)($body['email']??'')));
    $phone=trim((string)($body['phone']??'')); $password=(string)($body['password']??''); $city=trim((string)($body['city']??''));
    if (mb_strlen($name)<3 || !filter_var($email,FILTER_VALIDATE_EMAIL) || strlen($password)<8) out(422,['ok'=>false,'message'=>'تحقق من الاسم والبريد وكلمة المرور.']);
    $parts=preg_split('/\s+/',$name,2);
    $check=$db->prepare('SELECT customer_id FROM customers WHERE email=? LIMIT 1'); $check->execute([$email]);
    if($check->fetchColumn()) out(409,['ok'=>false,'message'=>'هذا البريد مسجل مسبقاً. سجّل الدخول بهذا البريد أو استخدم بريداً آخر.']);
    try {
        $db->beginTransaction();
        $cat=$db->prepare("SELECT category_id FROM customer_categories WHERE name=? LIMIT 1"); $cat->execute(["Adult"]); $categoryId=$cat->fetchColumn();
        if(!$categoryId) { $cat=$db->prepare("INSERT INTO customer_categories(name,discount_percent,requires_proof) VALUES(?,0,FALSE)"); $cat->execute(["Adult"]); $categoryId=(int)$db->lastInsertId(); }
        $q=$db->prepare("INSERT INTO customers(category_id,email,password_hash,first_name,last_name,phone,status,preferred_language) VALUES(?,?,?,?,?,?,'active','ar')");
        $q->execute([$categoryId,$email,password_hash($password,PASSWORD_DEFAULT),$parts[0],$parts[1]??"-",$phone?:null]);
        $customerId=(int)$db->lastInsertId();
        if($city!=='') { $q=$db->prepare('INSERT INTO customer_addresses(customer_id,label,street,city,country,is_default) VALUES(?,?,?,?,?,TRUE)'); $q->execute([$customerId,'المنزل','غير محدد',$city,'الجزائر']); }
        $db->commit();
        $_SESSION['customer_id']=$customerId;
        $emailSent=send_tariqi_email($email,'مشترك طريقي','مرحباً بك في طريقي','<h2>مرحباً بك في طريقي</h2><p>تم إنشاء حسابك بنجاح. يمكنك الآن تسجيل الدخول واستخدام خدمات الموقع.</p>');
        out(201,['ok'=>true,'emailSent'=>$emailSent,'user'=>['name'=>$name,'email'=>$email,'phone'=>$phone,'wilaya'=>$city]]);
    } catch(PDOException $e) {
        if($db->inTransaction()) $db->rollBack();
        $check=$db->prepare('SELECT customer_id FROM customers WHERE email=? LIMIT 1'); $check->execute([$email]);
        if($check->fetchColumn()) out(409,['ok'=>false,'message'=>'هذا البريد مسجل مسبقاً. سجّل الدخول بهذا البريد أو استخدم بريداً آخر.']);
        error_log('Tariqi registration failed: '.$e->getMessage());
        out(500,['ok'=>false,'message'=>'تعذر حفظ الحساب. تحقق من استيراد جداول قاعدة البيانات وبيانات الاتصال.']);
    }
}
if ($action === 'login') {
    $q=$db->prepare('SELECT customer_id,email,password_hash,first_name,last_name,phone,status FROM customers WHERE email=?'); $q->execute([strtolower(trim((string)($body['email']??'')))]); $u=$q->fetch();
    if(!$u || !password_verify((string)($body['password']??''),$u['password_hash'])) out(401,['ok'=>false,'message'=>'البريد أو كلمة المرور غير صحيحة.']);
    if($u['status']!=='active') out(403,['ok'=>false,'message'=>'الحساب غير نشط.']);
    $_SESSION['customer_id']=(int)$u['customer_id']; $db->prepare('UPDATE customers SET last_login_at=NOW() WHERE customer_id=?')->execute([$u['customer_id']]);
    out(200,['ok'=>true,'user'=>['name'=>trim($u['first_name'].' '.$u['last_name']),'email'=>$u['email'],'phone'=>$u['phone']??'','wilaya'=>'']]);
}
if ($action === 'add_booking') {
    if(empty($_SESSION['customer_id'])) out(401,['ok'=>false,'message'=>'سجّل الدخول قبل الحجز.']); $booking=$body['booking']??[];
    if(empty($booking['ref'])||empty($booking['trip']['operator'])) out(422,['ok'=>false,'message'=>'بيانات الحجز غير مكتملة.']);
    $q=$db->prepare('SELECT agency_id FROM agencies WHERE name=?'); $q->execute([$booking['trip']['operator']]); $agencyId=$q->fetchColumn();
    if(!$agencyId) out(404,['ok'=>false,'message'=>'الوكالة غير موجودة.']);
    $q=$db->prepare('INSERT INTO agency_bookings(booking_ref,agency_id,customer_id,booking_json) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE booking_json=VALUES(booking_json)');
    $q->execute([$booking['ref'],$agencyId,$_SESSION['customer_id'],json_encode($booking,JSON_UNESCAPED_UNICODE)]); out(201,['ok'=>true]);
}
out(400,['ok'=>false,'message'=>'عملية غير معروفة.']);

