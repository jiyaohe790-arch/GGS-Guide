const cloud = require('wx-server-sdk');
const crypto = require('crypto');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const usersCol = db.collection('users');

function hashPassword(password) {
  return crypto
    .createHash('sha256')
    .update(`gzgs_campus_${password}`)
    .digest('hex');
}

function sanitizeUser(doc) {
  return {
    _id: doc._id,
    openid: doc.openid,
    studentId: doc.studentId,
    name: doc.name,
    college: doc.college,
    phone: doc.phone,
    avatarUrl: doc.avatarUrl || '',
    createdAt: doc.createdAt
  };
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const { action } = event;

  try {
    if (action === 'register') {
      const { studentId, name, college, phone, password, avatarUrl } = event;
      if (!studentId || !name || !college || !phone || !password) {
        return { success: false, message: '请完整填写所有注册信息' };
      }

      const exist = await usersCol.where({ studentId }).get();
      if (exist.data.length > 0) {
        return { success: false, message: '该学号已注册，请直接登录' };
      }

      const newUser = {
        openid: OPENID,
        studentId: String(studentId).trim(),
        name: String(name).trim(),
        college: String(college).trim(),
        phone: String(phone).trim(),
        passwordHash: hashPassword(password),
        avatarUrl: avatarUrl || '',
        createdAt: Date.now(),
        lastLoginAt: Date.now()
      };

      const res = await usersCol.add({ data: newUser });
      return {
        success: true,
        message: '注册成功',
        user: sanitizeUser({ _id: res._id, ...newUser })
      };
    }

    if (action === 'login') {
      const { studentId, password } = event;
      if (!studentId || !password) {
        return { success: false, message: '请输入学号和密码' };
      }

      const query = await usersCol
        .where({ studentId: String(studentId).trim() })
        .get();
      if (query.data.length === 0) {
        return { success: false, message: '学号未注册，请先完成注册' };
      }

      const userDoc = query.data[0];
      if (userDoc.passwordHash !== hashPassword(password)) {
        return { success: false, message: '密码错误，请重新输入' };
      }

      await usersCol.doc(userDoc._id).update({
        data: {
          openid: OPENID,
          lastLoginAt: Date.now()
        }
      });

      return {
        success: true,
        message: '登录成功',
        user: sanitizeUser({ ...userDoc, openid: OPENID })
      };
    }

    if (action === 'silentLogin') {
      const query = await usersCol.where({ openid: OPENID }).limit(1).get();
      if (query.data.length === 0) {
        return { success: false, openid: OPENID, message: '当前微信未绑定学号' };
      }
      return {
        success: true,
        openid: OPENID,
        user: sanitizeUser(query.data[0])
      };
    }

    if (action === 'updateProfile') {
      const { userId, name, college, phone, avatarUrl } = event;
      if (!userId) {
        return { success: false, message: '缺少用户标识' };
      }
      const patch = {};
      if (name) patch.name = String(name).trim();
      if (college) patch.college = String(college).trim();
      if (phone) patch.phone = String(phone).trim();
      if (avatarUrl !== undefined) patch.avatarUrl = avatarUrl;

      await usersCol.doc(userId).update({ data: patch });
      const latest = await usersCol.doc(userId).get();
      return {
        success: true,
        message: '资料已更新',
        user: sanitizeUser(latest.data)
      };
    }

    return { success: false, message: `未知操作类型: ${action}` };
  } catch (err) {
    console.error('[userAuth] 执行异常:', err);
    return { success: false, message: err.message || '服务端异常' };
  }
};
