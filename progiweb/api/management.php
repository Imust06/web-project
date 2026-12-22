<?php
header('Content-Type: application/json; charset=utf-8');
date_default_timezone_set('Africa/Algiers');
session_start();
function reply(int $status, array $data): void { http_response_code($status); echo json_encode($data, JSON_UNESCAPED_UNICODE); exit; }
try {
 $db=new PDO('mysql:host=localhost;dbname=transit_db;charset=utf8mb4','root','',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
} catch(PDOException $e) { reply(500,['ok'=>false,'message'=>'تعذر الاتصال بقاعدة البيانات.']); }
$body=json_decode(file_get_contents('php://input'),true)??[];
$action=$body['action']??($_GET['action']??'');
function staffByEmail(PDO $db,string $email): array|false {
 $q=$db->prepare('SELECT * FROM staff_accounts WHERE email=? AND active=TRUE'); $q->execute([$email]); return $q->fetch();
}
function publicStaff(array $s): array { return ['email'=>$s['email'],'name'=>$s['name'],'role'=>$s['role'],'city'=>$s['city']]; }
function newCode(): string { return bin2hex(random_bytes(8)); }
if($action==='status') {
 $s=staffByEmail($db,strtolower(trim((string)($_GET['email']??''))));
 if(!$s) reply(404,['ok'=>false,'message'=>'الحساب غير موجود.']);
 reply(200,['ok'=>true,'activated'=>!empty($s['password_hash']),'role'=>$s['role']]);
}
if(in_array($action,['activate','login','reset'],true)) {
 $s=staffByEmail($db,strtolower(trim((string)($body['email']??''))));
 $pass=(string)($body['password']??'');
 if(!$s) reply(404,['ok'=>false,'message'=>'الحساب غير موجود.']);
 if($action==='login') {
  if(!$s['password_hash']||!password_verify($pass,$s['password_hash'])) reply(401,['ok'=>false,'message'=>'البريد أو كلمة المرور غير صحيحة.']);
  session_regenerate_id(true); $_SESSION['staff_id']=$s['staff_id']; reply(200,['ok'=>true,'staff'=>publicStaff($s)]);
 }
 if(strlen($pass)<8) reply(422,['ok'=>false,'message'=>'كلمة المرور يجب أن تكون 8 أحرف على الأقل.']);
 if($action==='activate'&&$s['password_hash']) reply(409,['ok'=>false,'message'=>'الحساب مفعّل مسبقاً.']);
 if($action==='reset') {
  $code=strtolower(preg_replace('/[^a-f0-9]/i','',(string)($body['code']??'')));
  if(!$s['recovery_hash']||!hash_equals($s['recovery_hash'],hash('sha256',$s['recovery_salt'].':'.$code))) reply(401,['ok'=>false,'message'=>'رمز الاستعادة غير صحيح.']);
 }
 $code=newCode(); $salt=bin2hex(random_bytes(16));
 $q=$db->prepare('UPDATE staff_accounts SET password_hash=?,recovery_hash=?,recovery_salt=? WHERE staff_id=?');
 $q->execute([password_hash($pass,PASSWORD_DEFAULT),hash('sha256',$salt.':'.$code),$salt,$s['staff_id']]);
 if($action==='activate') { session_regenerate_id(true); $_SESSION['staff_id']=$s['staff_id']; }
 reply(200,['ok'=>true,'recovery'=>strtoupper(implode('-',str_split($code,4)))]);
}
$q=$db->prepare('SELECT * FROM staff_accounts WHERE staff_id=? AND active=TRUE'); $q->execute([$_SESSION['staff_id']??'']); $staff=$q->fetch();
if(!$staff) reply(401,['ok'=>false,'message'=>'سجّل الدخول أولاً.']);
if($action==='logout') { unset($_SESSION['staff_id']); reply(200,['ok'=>true]); }
if($action==='change_password') {
 if(!password_verify((string)($body['current']??''),$staff['password_hash'])) reply(401,['ok'=>false,'message'=>'كلمة المرور الحالية غير صحيحة.']);
 $pass=(string)($body['next']??''); if(strlen($pass)<8) reply(422,['ok'=>false,'message'=>'كلمة المرور قصيرة.']);
 $db->prepare('UPDATE staff_accounts SET password_hash=? WHERE staff_id=?')->execute([password_hash($pass,PASSWORD_DEFAULT),$staff['staff_id']]); reply(200,['ok'=>true]);
}
if($action==='load') {
 $q=$db->query('SELECT b.booking_json,b.customer_id,a.name AS agency_name FROM agency_bookings b JOIN agencies a ON a.agency_id=b.agency_id');
 $bookings=[]; foreach($q->fetchAll() as $row) { $b=json_decode($row['booking_json'],true); if(!is_array($b)) continue; $b['customerId']=$row['customer_id']; if($staff['role']==='admin'||(($b['trip']['from']??'')===$staff['city'])) $bookings[]=$b; }
 if($staff['role']==='station') reply(200,['ok'=>true,'bookings'=>$bookings]);
 $users=$db->query('SELECT customer_id,email,first_name,last_name,phone,status,created_at FROM customers')->fetchAll();
 $agencies=$db->query('SELECT a.agency_id,a.name,a.email,a.transport_type,a.status,a.phone,a.created_at,CASE WHEN x.agency_id IS NULL THEN 0 ELSE 1 END AS account_exists,CASE WHEN x.password_hash IS NULL THEN 0 ELSE 1 END AS account_active FROM agencies a LEFT JOIN agency_accounts x ON x.agency_id=a.agency_id')->fetchAll();
 $rules=array_map(fn($r)=>json_decode($r['details_json'],true),$db->query('SELECT details_json FROM agency_trip_rules')->fetchAll());
 $blocks=$db->query('SELECT agency_id,trip_date,from_city,to_city,trip_key,reason FROM agency_trip_blocks')->fetchAll();
 $records=[]; foreach($db->query('SELECT record_key,payload FROM management_records')->fetchAll() as $r) $records[$r['record_key']]=json_decode($r['payload'],true);
 reply(200,['ok'=>true,'users'=>$users,'agencies'=>$agencies,'rules'=>$rules,'blocks'=>$blocks,'bookings'=>$bookings,'records'=>$records]);
}
if($action==='update_booking') {
 $ref=(string)($body['ref']??''); $patch=$body['patch']??[]; $q=$db->prepare('SELECT booking_json FROM agency_bookings WHERE booking_ref=?'); $q->execute([$ref]); $raw=$q->fetchColumn();
 if(!$raw) reply(404,['ok'=>false,'message'=>'الحجز غير موجود.']); $b=json_decode($raw,true);
 if($staff['role']==='station' && (($b['trip']['from']??'')!==$staff['city'] || ($b['trip']['date']??'')!==date('Y-m-d') || ($b['status']??'')==='cancelled')) reply(403,['ok'=>false,'message'=>'الحجز لا يخص انطلاقات هذه المحطة اليوم.']);
 $allowed=$staff['role']==='station'?['paymentStatus','paidAt','paidAtStation','boardedAt','boardedBy']:['status','cancelledAt','cancelledBy','cancelReason'];
 foreach($allowed as $k) if(array_key_exists($k,$patch)) $b[$k]=$patch[$k];
 $db->prepare('UPDATE agency_bookings SET booking_json=? WHERE booking_ref=?')->execute([json_encode($b,JSON_UNESCAPED_UNICODE),$ref]); reply(200,['ok'=>true]);
}
if($staff['role']!=='admin') reply(403,['ok'=>false,'message'=>'العملية غير متاحة.']);
if($action==='save_record') {
 $key=(string)($body['key']??''); if(!in_array($key,['routes','settings','complaints','log','agency_meta','cities'],true)) reply(422,['ok'=>false,'message'=>'بيانات غير صالحة.']);
 $q=$db->prepare('INSERT INTO management_records(record_key,payload) VALUES(?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload)');
 $q->execute([$key,json_encode($body['value']??[],JSON_UNESCAPED_UNICODE)]); reply(200,['ok'=>true]);
}
if($action==='user_status') {
 $status=($body['status']??'')==='banned'?'suspended':'active';
 $db->prepare('UPDATE customers SET status=? WHERE customer_id=?')->execute([$status,(int)($body['id']??0)]); reply(200,['ok'=>true]);
}
if($action==='agency_status') {
 $status=(string)($body['status']??''); if(!in_array($status,['approved','pending','suspended','rejected'],true)) reply(422,['ok'=>false,'message'=>'حالة غير صالحة.']);
 $db->prepare('UPDATE agencies SET status=? WHERE agency_id=?')->execute([$status,(string)($body['id']??'')]); reply(200,['ok'=>true]);
}
if($action==='block_trip') {
 $b=$body['block']??[]; $id=(string)($b['agencyId']??'');
 $q=$db->prepare('INSERT IGNORE INTO agency_trip_blocks(agency_id,trip_date,from_city,to_city,trip_key,reason) VALUES(?,?,?,?,?,?)');
 $q->execute([$id,$b['date']??'',$b['from']??'',$b['to']??'',$b['id']??'',$b['reason']??'']); reply(200,['ok'=>true]);
}
if($action==='remove_agency_account') {
 $id=(string)($body['id']??'');$db->beginTransaction();
 try {
  $db->prepare('DELETE FROM agency_accounts WHERE agency_id=?')->execute([$id]);
  $db->prepare('UPDATE agencies SET email=? WHERE agency_id=?')->execute(['unassigned-'.$id.'@invalid.local',$id]);
  $db->commit();
 } catch(Throwable $e){$db->rollBack();reply(500,['ok'=>false,'message'=>'تعذر إلغاء الحساب.']);}
 reply(200,['ok'=>true]);
}
if($action==='agency_account') {
 $id=(string)($body['id']??''); $email=strtolower(trim((string)($body['email']??'')));
 if(!filter_var($email,FILTER_VALIDATE_EMAIL)) reply(422,['ok'=>false,'message'=>'البريد غير صالح.']);
 $db->beginTransaction();
 try {
  $db->prepare('UPDATE agencies SET email=? WHERE agency_id=?')->execute([$email,$id]);
  $db->prepare('INSERT INTO agency_accounts(agency_id) VALUES(?) ON DUPLICATE KEY UPDATE password_hash=NULL,recovery_hash=NULL,recovery_salt=NULL')->execute([$id]);
  $db->commit();
 } catch(PDOException $e) { $db->rollBack(); reply(409,['ok'=>false,'message'=>'تعذر حفظ بريد الوكالة.']); }
 reply(200,['ok'=>true]);
}
reply(400,['ok'=>false,'message'=>'عملية غير معروفة.']);
