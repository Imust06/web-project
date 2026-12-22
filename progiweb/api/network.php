<?php
header('Content-Type: application/json; charset=utf-8');
session_start();
function answer(int $status,array $data): void {http_response_code($status);echo json_encode($data,JSON_UNESCAPED_UNICODE);exit;}
try {
 $db=new PDO('mysql:host=localhost;dbname=transit_db;charset=utf8mb4','root','',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
 if($_SERVER['REQUEST_METHOD']==='POST'){
  $body=json_decode(file_get_contents('php://input'),true)??[];
  if(empty($_SESSION['customer_id'])) answer(401,['ok'=>false,'message'=>'سجّل الدخول أولاً.']);
  if(($body['action']??'')==='complaint'){
   $text=trim((string)($body['text']??''));$subject=trim((string)($body['subject']??''));
   if(mb_strlen($text)<10||$subject==='') answer(422,['ok'=>false,'message'=>'أكمل بيانات الرسالة.']);
   $db->beginTransaction();
   $db->exec("INSERT IGNORE INTO management_records(record_key,payload) VALUES('complaints','[]')");
   $rows=json_decode($db->query("SELECT payload FROM management_records WHERE record_key='complaints' FOR UPDATE")->fetchColumn(),true)?:[];
   $rows[]=['id'=>bin2hex(random_bytes(10)),'userId'=>(string)$_SESSION['customer_id'],'subject'=>mb_substr($subject,0,160),'status'=>'new','createdAt'=>date(DATE_ATOM),'messages'=>[['from'=>'user','text'=>mb_substr($text,0,5000),'at'=>date(DATE_ATOM)]]];
   $db->prepare("UPDATE management_records SET payload=? WHERE record_key='complaints'")->execute([json_encode($rows,JSON_UNESCAPED_UNICODE)]);
   $db->commit();answer(201,['ok'=>true]);
  }
  if(($body['action']??'')!=='cancel') answer(400,['ok'=>false,'message'=>'عملية غير معروفة.']);
  $q=$db->prepare('SELECT booking_json FROM agency_bookings WHERE booking_ref=? AND customer_id=?');
  $q->execute([(string)($body['ref']??''),$_SESSION['customer_id']]);$raw=$q->fetchColumn();
  if(!$raw) answer(404,['ok'=>false,'message'=>'الحجز غير موجود.']);
  $b=json_decode($raw,true);$b['status']='cancelled';$b['cancelledAt']=date(DATE_ATOM);
  $db->prepare('UPDATE agency_bookings SET booking_json=? WHERE booking_ref=? AND customer_id=?')->execute([json_encode($b,JSON_UNESCAPED_UNICODE),$body['ref'],$_SESSION['customer_id']]);
  answer(200,['ok'=>true,'booking'=>$b]);
 }
 $agencies=$db->query('SELECT agency_id AS id,name,status FROM agencies')->fetchAll();
 $rules=array_map(fn($r)=>json_decode($r['details_json'],true),$db->query("SELECT r.details_json FROM agency_trip_rules r JOIN agencies a ON a.agency_id=r.agency_id WHERE r.active=1 AND a.status='approved'")->fetchAll());
 $blocks=array_map(fn($r)=>['date'=>$r['trip_date'],'from'=>$r['from_city'],'to'=>$r['to_city'],'id'=>$r['trip_key']],$db->query('SELECT trip_date,from_city,to_city,trip_key FROM agency_trip_blocks')->fetchAll());
 $occupied=[];foreach($db->query('SELECT booking_json FROM agency_bookings')->fetchAll() as $row){$b=json_decode($row['booking_json'],true);if(is_array($b)&&isset($b['trip']))$occupied[]=['trip'=>$b['trip'],'seats'=>$b['seats']??[],'status'=>$b['status']??'confirmed'];}
 $own=[];if(!empty($_SESSION['customer_id'])){$q=$db->prepare('SELECT booking_json FROM agency_bookings WHERE customer_id=? ORDER BY created_at DESC');$q->execute([$_SESSION['customer_id']]);$own=array_map(fn($r)=>json_decode($r['booking_json'],true),$q->fetchAll());}
 $q=$db->prepare("SELECT payload FROM management_records WHERE record_key='settings'");$q->execute();$settings=json_decode($q->fetchColumn()?:'null',true);
 $q=$db->query("SELECT payload FROM management_records WHERE record_key='complaints'");$allComplaints=json_decode($q->fetchColumn()?:'[]',true)?:[];
 $mine=array_values(array_filter($allComplaints,fn($c)=>!empty($_SESSION['customer_id'])&&(string)($c['userId']??'')===(string)$_SESSION['customer_id']));
 $q=$db->query("SELECT payload FROM management_records WHERE record_key='routes'");$routes=json_decode($q->fetchColumn()?:'[]',true)?:[];
 answer(200,['ok'=>true,'complaints'=>$mine,'routes'=>$routes,'agencies'=>$agencies,'rules'=>$rules,'blocks'=>$blocks,'bookings'=>$occupied,'own'=>$own,'settings'=>$settings]);
} catch(Throwable $e){answer(500,['ok'=>false,'message'=>'تعذر تحميل بيانات النظام من قاعدة البيانات.']);}
