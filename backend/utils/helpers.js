// Các hàm tiện ích dùng chung cho nhiều controller.
const pool = require('../config/db');

// Chạy fn(conn) trong một transaction: mọi bước cùng thành công, hoặc rollback toàn bộ.
// Dùng cho nghiệp vụ nhiều bước như nhập kho, đặt hàng, hủy đơn.
async function transaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// Tạo lỗi kèm HTTP status. Ném lỗi này ra thì error handler trong server.js trả về đúng mã lỗi.
// Ném bên trong transaction() thì vừa rollback vừa báo lỗi cho client.
function httpError(status, message, errors) {
  const err = new Error(message);
  err.status = status;
  err.errors = errors;
  return err;
}

// Trả lỗi 400 nếu object errors có ít nhất 1 lỗi. Dùng: if (sendValidationErrors(res, errors)) return;
function sendValidationErrors(res, errors) {
  if (Object.keys(errors).length === 0) return false;
  res.status(400).json({ message: Object.values(errors)[0], errors });
  return true;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^0\d{9}$/;            // số điện thoại Việt Nam: 10 chữ số, bắt đầu bằng 0
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;  // YYYY-MM-DD

// Số nguyên dương (dùng cho id, số lượng, giá)
function isPositiveInt(value) {
  return Number.isInteger(Number(value)) && Number(value) > 0;
}

module.exports = { transaction, httpError, sendValidationErrors, EMAIL_REGEX, PHONE_REGEX, DATE_REGEX, isPositiveInt };
