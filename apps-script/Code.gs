const SHEET_NAME = 'Leads';
const TIMEZONE = 'Asia/Ho_Chi_Minh';
const STATUS_DEFAULT = 'Chờ liên hệ';
const SOURCE_DEFAULT = 'Landing page';
const NOTIFICATION_EMAIL = 'bietgicungshare@gmail.com';
const NOTIFICATION_CC_EMAIL = 'tuandattforwork@gmail.com';
const HEADERS = [
  'Thời gian',
  'Email',
  'Trạng thái',
  'Nguồn',
  'UTM Source',
  'UTM Medium',
  'UTM Campaign',
  'UTM Content',
  'UTM Term',
  'Trang gửi',
  'Referrer',
  'Submission ID'
];

function doPost(e) {
  const params = (e && e.parameter) ? e.parameter : {};
  const submissionId = sanitizeText_(params.submission_id || Utilities.getUuid(), 120);

  try {
    if (sanitizeText_(params.website || '', 500)) {
      return response_({ status: 'success', submissionId: submissionId, saved: false });
    }

    const email = normalizeEmail_(params.email);
    if (!isValidEmail_(email)) {
      return response_({ status: 'error', submissionId: submissionId, reason: 'invalid_email' });
    }

    const lock = LockService.getDocumentLock();
    lock.waitLock(10000);

    try {
      const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
      if (!spreadsheet) {
        throw new Error('Script này cần được gắn trực tiếp với một Google Sheet.');
      }

      const sheet = ensureSheet_(spreadsheet);
      ensureHeaders_(sheet);

      const now = new Date();
      const isDuplicate = hasRecentSubmission_(sheet, email, now);
      const timestamp = Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd HH:mm:ss');

      if (!isDuplicate) {
        sheet.appendRow([
          timestamp,
          email,
          STATUS_DEFAULT,
          SOURCE_DEFAULT,
          sanitizeText_(params.utm_source, 200),
          sanitizeText_(params.utm_medium, 200),
          sanitizeText_(params.utm_campaign, 200),
          sanitizeText_(params.utm_content, 200),
          sanitizeText_(params.utm_term, 200),
          sanitizeText_(params.page_url, 1000),
          sanitizeText_(params.referrer, 1000),
          submissionId
        ]);

        try {
          sendNotification_(email, timestamp, params);
        } catch (notificationError) {
          console.error('Không gửi được email thông báo: ' + notificationError.message);
        }
      }

      return response_({
        status: 'success',
        submissionId: submissionId,
        saved: !isDuplicate,
        duplicate: isDuplicate
      });
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    console.error(error);
    return response_({ status: 'error', submissionId: submissionId, reason: 'server_error' });
  }
}

function ensureSheet_(spreadsheet) {
  return spreadsheet.getSheetByName(SHEET_NAME) || spreadsheet.insertSheet(SHEET_NAME);
}

function ensureHeaders_(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
    return;
  }

  const current = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  const firstCell = String(current[0] || '').trim();
  const secondCell = String(current[1] || '').trim();

  if (!firstCell && !secondCell) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  } else if (firstCell !== HEADERS[0] || secondCell !== HEADERS[1]) {
    sheet.insertRowBefore(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  }

  sheet.setFrozenRows(1);
}

function hasRecentSubmission_(sheet, email, now) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return false;

  const rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  const oneDayMs = 24 * 60 * 60 * 1000;

  for (let index = rows.length - 1; index >= 0; index--) {
    const timestamp = parseTimestamp_(rows[index][0]);
    const rowEmail = normalizeEmail_(rows[index][1]);

    if (rowEmail === email && timestamp && now.getTime() - timestamp.getTime() <= oneDayMs) {
      return true;
    }
  }

  return false;
}

function sendNotification_(email, timestamp, params) {
  const subject = 'Có yêu cầu mới mua tài liệu 79 Ý Tưởng Khởi Nghiệp';
  const body = [
    'Email khách hàng: ' + email,
    'Thời gian: ' + timestamp + ' (' + TIMEZONE + ')',
    'UTM Source: ' + sanitizeText_(params.utm_source, 200),
    'UTM Campaign: ' + sanitizeText_(params.utm_campaign, 200),
    'URL nguồn: ' + sanitizeText_(params.page_url, 1000)
  ].join('\n');

  MailApp.sendEmail({
    to: NOTIFICATION_EMAIL,
    cc: NOTIFICATION_CC_EMAIL,
    subject: subject,
    body: body
  });
}

function response_(payload) {
  const safeJson = JSON.stringify({
    app: 'bgcs-lead-form',
    status: payload.status,
    submissionId: payload.submissionId || '',
    saved: Boolean(payload.saved),
    duplicate: Boolean(payload.duplicate),
    reason: payload.reason || ''
  }).replace(/[<>&]/g, function (character) {
    return {
      '<': '\\u003c',
      '>': '\\u003e',
      '&': '\\u0026'
    }[character];
  });

  const html = '<!doctype html><html><head><meta charset="utf-8"></head><body><script>var payload=' + safeJson + ';try{window.parent.postMessage(payload,"*");}catch(error){}try{window.top.postMessage(payload,"*");}catch(error){}</script></body></html>';
  return HtmlService
    .createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function normalizeEmail_(value) {
  return String(value || '').trim().toLowerCase();
}

function isValidEmail_(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function sanitizeText_(value, maxLength) {
  return String(value || '').trim().slice(0, maxLength || 500);
}

function parseTimestamp_(value) {
  if (Object.prototype.toString.call(value) === '[object Date]' && !isNaN(value.getTime())) {
    return value;
  }

  const text = String(value || '').trim();
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/);
  if (!match) return null;

  return new Date(Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4]) - 7,
    Number(match[5]),
    Number(match[6])
  ));
}
