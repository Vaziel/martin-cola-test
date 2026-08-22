<?php
/**
 * send.php — обработчик заявок раздела martinmsk.ru/cola/
 * Отправляет email на profopt2013@mail.ru через mail() cPanel.
 *
 * Защита от спама:
 *   1. Honeypot-поле `website` — реальный пользователь не заполняет
 *   2. Проверка обязательных полей и ограничение длины значений
 *
 * Ответ:
 *   AJAX (X-Requested-With) → JSON {ok, message}
 *   Иначе → 303 redirect на /?sent=1 (для no-JS fallback)
 */

declare(strict_types=1);

header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

$RECIPIENT = 'profopt2013@mail.ru';
$SUBJECT_PREFIX = '[martinmsk.ru/cola]';
$FROM_NAME = 'MARTIN-MSK · Кола';
$FROM_EMAIL = 'noreply@martinmsk.ru';

$is_ajax = isset($_SERVER['HTTP_X_REQUESTED_WITH']) &&
           strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) === 'xmlhttprequest';

function respond(bool $ok, string $message, int $http = 200): void {
    global $is_ajax;
    http_response_code($http);
    if ($is_ajax) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'message' => $message], JSON_UNESCAPED_UNICODE);
    } else {
        if ($ok) {
            // Относительный путь возвращает в раздел /cola/, а не в корень B2B-сайта.
            header('Location: ./?sent=1');
        } else {
            header('Content-Type: text/html; charset=utf-8');
            echo '<!doctype html><meta charset="utf-8"><body style="font-family:sans-serif;padding:40px;background:#1A1410;color:#F4F0E8"><h1>' .
                 htmlspecialchars($message) .
                 '</h1><p><a href="./" style="color:#BA0C2F">← Вернуться на сайт</a></p>';
        }
    }
    exit;
}

// 1. Метод
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(false, 'Метод не поддерживается', 405);
}

// 2. Honeypot
if (!empty($_POST['website'] ?? '')) {
    // Тихо отвечаем «успехом» чтобы не палить бот-фильтр
    respond(true, 'Заявка получена');
}

// 3. Контактные данные обязательны
$consent = (string)($_POST['consent'] ?? '');
if ($consent !== 'yes') {
    respond(false, 'Подтвердите согласие на обработку персональных данных.', 400);
}

$contact = trim((string)($_POST['contact'] ?? ''));
if ($contact === '' || mb_strlen($contact) > 200) {
    respond(false, 'Укажите телефон или email для связи.', 400);
}

// Базовая sanitization для всех полей
$clean = function (string $s, int $max = 500): string {
    $s = trim($s);
    $s = preg_replace('/[\r\n]+/', ' ', $s); // защита от header injection
    $s = mb_substr($s, 0, $max);
    return strip_tags($s);
};

$fields = [
    'form_source' => $clean((string)($_POST['form_source'] ?? 'Сайт'), 64),
    'name'        => $clean((string)($_POST['name'] ?? ''), 200),
    'company'     => $clean((string)($_POST['company'] ?? ''), 200),
    'contact'     => $clean($contact, 200),
    'message'     => $clean((string)($_POST['message'] ?? ''), 3000),
];

// 4. Сборка письма
$subject = $SUBJECT_PREFIX . ' Заявка: ' . $fields['form_source'];
if ($fields['company']) {
    $subject .= ' — ' . $fields['company'];
} elseif ($fields['name']) {
    $subject .= ' — ' . $fields['name'];
}

$body_lines = [
    'Новая заявка из раздела martinmsk.ru/cola/',
    str_repeat('=', 50),
    '',
    'Источник: ' . $fields['form_source'],
    'Согласие на обработку персональных данных: предоставлено',
    '',
];

$labels = [
    'name'     => 'Имя',
    'company'  => 'Компания',
    'contact'  => 'Контакт',
    'message'  => 'Сообщение',
];
foreach ($labels as $key => $label) {
    if ($fields[$key] !== '') {
        $body_lines[] = $label . ': ' . $fields[$key];
    }
}

$body_lines[] = '';
$body_lines[] = str_repeat('-', 50);
$body_lines[] = 'Время: ' . date('Y-m-d H:i:s');

$body = implode("\r\n", $body_lines);

// 5. Заголовки
$reply_to = filter_var($fields['contact'], FILTER_VALIDATE_EMAIL)
    ? $fields['contact']
    : $FROM_EMAIL;

$headers = [
    'From: ' . mb_encode_mimeheader($FROM_NAME, 'UTF-8') . ' <' . $FROM_EMAIL . '>',
    'Reply-To: ' . $reply_to,
    'X-Mailer: martinmsk-cola-form/1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'MIME-Version: 1.0',
];

$subject_encoded = '=?UTF-8?B?' . base64_encode($subject) . '?=';

// 6. Отправка
$sent = @mail($RECIPIENT, $subject_encoded, $body, implode("\r\n", $headers));

if (!$sent) {
    error_log('cola form: mail() returned false. To: ' . $RECIPIENT);
    respond(false, 'Не удалось отправить письмо. Попробуйте позже или напишите на ' . $RECIPIENT, 500);
}

respond(true, 'Заявка получена. Менеджер свяжется в течение рабочего дня.');
