const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const tasksCol = db.collection('tasks');
const noticesCol = db.collection('notices');

const DEMO_NOTICES = [
  {
    title: '广工商校园互助平台试运行公告',
    tag: '平台通知',
    summary: '欢迎三水校区同学使用互助平台，支持代取快递、代买餐食、资料打印与学习互助。',
    content: '各位同学：\n为方便广州工商学院三水校区同学处理日常校园事务，本小程序提供任务发布、实名接单与状态跟踪功能。发布任务时请填写真实取送地点与联系方式，仅限同校区范围内互助。',
    publishDate: '2026-12-01',
    isTop: true
  },
  {
    title: '菜鸟驿站期末高峰期代取提醒',
    tag: '服务提示',
    summary: '近期快递量较大，发布代取任务请核对取件码与包裹重量，大件请提前说明。',
    content: '期末阶段三水校区菜鸟驿站取件高峰集中在每日 12:00-14:00 与 17:30-19:30。建议在任务说明中写明包裹体积及送达宿舍楼栋或教学楼位置，避免接单同学跑空。',
    publishDate: '2026-12-02',
    isTop: true
  },
  {
    title: '图书馆一楼打印室开放时间调整',
    tag: '校园资讯',
    summary: '实验报告与期末复习资料打印高峰来临，图书馆自助打印区延长开放至 22:00。',
    content: '即日起至本学期末，图书馆一楼自助打印区开放时间调整为 08:00-22:00，支持黑白/彩色双面打印，同学们可提前通过平台预约同学顺路代取纸质实验报告。',
    publishDate: '2026-11-29',
    isTop: false
  },
  {
    title: '校园互助安全与诚信公约',
    tag: '互助公约',
    summary: '接单后请及时与发布者联系确认交接时间；贵重物品建议当面验视交接。',
    content: '1. 所有用户须使用本人学号注册，严禁发布虚假或违规任务；\n2. 涉及费用垫付请先在微信或线下当面核对小票；\n3. 接单后如遇突发情况无法完成，请第一时间联系发布同学沟通处理。',
    publishDate: '2026-11-26',
    isTop: false
  }
];

function buildDemoTasks() {
  const now = Date.now();
  return [
    {
      title: '急求代取三水菜鸟驿站中通小件快递',
      category: '代取快递',
      pickupLocation: '三水校区菜鸟驿站 3号货架',
      deliveryLocation: '北苑宿舍 5栋楼下',
      reward: 3,
      deadline: '今天 18:30 前',
      description: '是一本专业课教材，重量很轻。我在实I-A202教室上实验课走不开，接单后私发取件码，谢谢！',
      imageFileId: '',
      status: 'open',
      publisherOpenid: 'demo_student_01',
      publisherName: '示例同学A',
      publisherStudentId: '**********',
      publisherPhone: '138****0001',
      takerOpenid: '',
      takerName: '',
      takerPhone: '',
      createdAt: now - 1000 * 60 * 15
    },
    {
      title: '顺路帮忙带一份二饭黄焖鸡米饭',
      category: '代买餐食',
      pickupLocation: '第二食堂二楼 6号窗口',
      deliveryLocation: '实I实验楼一楼大厅',
      reward: 4,
      deadline: '今天 12:20 前',
      description: '微辣加金针菇，不要香菜，餐费凭小票直接微信转你，另付4元辛苦费。',
      imageFileId: '',
      status: 'open',
      publisherOpenid: 'demo_student_02',
      publisherName: '示例同学B',
      publisherStudentId: '**********',
      publisherPhone: '138****0002',
      takerOpenid: '',
      takerName: '',
      takerPhone: '',
      createdAt: now - 1000 * 60 * 42
    },
    {
      title: '代打印小程序开发实验报告（10页双面）',
      category: '资料打印',
      pickupLocation: '图书馆一楼自助打印室',
      deliveryLocation: '南苑宿舍 2栋一楼大厅',
      reward: 5,
      deadline: '今天 20:00 前',
      description: '已排版好 Word 文件，黑白双面打印并装订一份即可，打印费实报实销，感谢顺路的同学！',
      imageFileId: '',
      status: 'open',
      publisherOpenid: 'demo_student_03',
      publisherName: '示例同学C',
      publisherStudentId: '**********',
      publisherPhone: '138****0003',
      takerOpenid: '',
      takerName: '',
      takerPhone: '',
      createdAt: now - 1000 * 60 * 95
    },
    {
      title: '求软件工程高数/数据结构期末重点笔记借阅',
      category: '学习互助',
      pickupLocation: '图书馆三楼自习区',
      deliveryLocation: '图书馆三楼自习区',
      reward: 6,
      deadline: '明天 16:00 前',
      description: '想借阅整理好的数据结构树与图章节复习笔记复印一份，请喝一杯奶茶表示感谢！',
      imageFileId: '',
      status: 'open',
      publisherOpenid: 'demo_student_04',
      publisherName: '示例同学D',
      publisherStudentId: '**********',
      publisherPhone: '138****0004',
      takerOpenid: '',
      takerName: '',
      takerPhone: '',
      createdAt: now - 1000 * 60 * 160
    }
  ];
}

async function ensureCollection(name) {
  try {
    await db.createCollection(name);
  } catch (err) {
    // 集合已存在时忽略
  }
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const { action, taskId, takerName, takerPhone } = event;

  try {
    if (action === 'seedDemoData') {
      await Promise.all([
        ensureCollection('users'),
        ensureCollection('tasks'),
        ensureCollection('notices')
      ]);

      const [noticeCountRes, taskCountRes] = await Promise.all([
        noticesCol.count(),
        tasksCol.count()
      ]);

      let addedNotices = 0;
      let addedTasks = 0;

      if (noticeCountRes.total === 0) {
        for (const item of DEMO_NOTICES) {
          await noticesCol.add({ data: item });
          addedNotices += 1;
        }
      }

      if (taskCountRes.total === 0) {
        const demoTasks = buildDemoTasks();
        for (const item of demoTasks) {
          await tasksCol.add({ data: item });
          addedTasks += 1;
        }
      }

      return {
        success: true,
        message: '示例数据检查完成',
        addedNotices,
        addedTasks
      };
    }

    if (action === 'listTasks') {
      const res = await tasksCol.orderBy('createdAt', 'desc').limit(50).get();
      return { success: true, data: res.data || [] };
    }

    if (action === 'listNotices') {
      const res = await noticesCol.orderBy('publishDate', 'desc').limit(30).get();
      return { success: true, data: res.data || [] };
    }

    if (action === 'getTaskDetail') {
      if (!taskId) {
        return { success: false, message: '缺少任务ID' };
      }
      const docRes = await tasksCol.doc(taskId).get();
      return { success: true, data: docRes.data };
    }

    if (action === 'listMyTasks') {
      const [pubRes, takeRes] = await Promise.all([
        tasksCol.where({ publisherOpenid: OPENID }).orderBy('createdAt', 'desc').get(),
        tasksCol.where({ takerOpenid: OPENID }).orderBy('createdAt', 'desc').get()
      ]);
      return {
        success: true,
        published: pubRes.data || [],
        taken: takeRes.data || []
      };
    }

    if (action === 'take') {
      if (!taskId) {
        return { success: false, message: '缺少任务ID' };
      }
      const docRes = await tasksCol.doc(taskId).get();
      const task = docRes.data;
      if (!task) {
        return { success: false, message: '任务不存在' };
      }
      if (task.status !== 'open') {
        return { success: false, message: '该任务已被接单或已完成' };
      }
      if (task.publisherOpenid === OPENID) {
        return { success: false, message: '不能接取自己发布的任务' };
      }

      await tasksCol.doc(taskId).update({
        data: {
          status: 'taken',
          takerOpenid: OPENID,
          takerName: takerName || '热心同学',
          takerPhone: takerPhone || '',
          takenAt: Date.now()
        }
      });

      return { success: true, message: '接单成功，请尽快联系发布者' };
    }

    if (action === 'complete') {
      if (!taskId) {
        return { success: false, message: '缺少任务ID' };
      }
      const docRes = await tasksCol.doc(taskId).get();
      const task = docRes.data;
      if (!task) {
        return { success: false, message: '任务不存在' };
      }
      if (task.status !== 'taken') {
        return { success: false, message: '当前任务状态不支持完成操作' };
      }
      if (task.publisherOpenid !== OPENID && task.takerOpenid !== OPENID) {
        return { success: false, message: '仅发布者或接单者可确认完成' };
      }

      await tasksCol.doc(taskId).update({
        data: {
          status: 'done',
          completedAt: Date.now()
        }
      });

      return { success: true, message: '任务已标记完成' };
    }

    if (action === 'fixCampusLocations') {
      const taskUpdates = [
        {
          id: 'demo_task_id_01',
          data: {
            title: '急求代取三水菜鸟驿站中通小件快递',
            pickupLocation: '三水校区菜鸟驿站 3号货架',
            deliveryLocation: '北苑宿舍 5栋楼下',
            description: '是一本专业课教材，重量很轻。我在实I-A202教室上实验课走不开，接单后私发取件码，谢谢！'
          }
        },
        {
          id: 'demo_task_id_02',
          data: {
            deliveryLocation: '实I实验楼一楼大厅'
          }
        },
        {
          id: 'demo_task_id_03',
          data: {
            title: '帮忙代取三水菜鸟驿站顺丰快递',
            pickupLocation: '三水校区菜鸟驿站 2号货架',
            deliveryLocation: '实I-A202教室门口',
            description: '小程序开发实验课期间不方便出门，小件教材包裹，送到实I-A202教室门口即可，谢谢同学！'
          }
        }
      ];
      for (const item of taskUpdates) {
        try {
          await tasksCol.doc(item.id).update({ data: item.data });
        } catch (e) {}
      }
      const allNotices = await noticesCol.get();
      for (const n of allNotices.data || []) {
        if (n.title && n.title.includes('试运行公告')) {
          await noticesCol.doc(n._id).update({
            data: {
              summary: '欢迎三水校区同学使用互助平台，支持代取快递、代买餐食、资料打印与学习互助。',
              content: '各位同学：\n为方便广州工商学院三水校区同学处理日常校园事务，本小程序提供任务发布、实名接单与状态跟踪功能。发布任务时请填写真实取送地点与联系方式，仅限同校区范围内互助。'
            }
          });
        } else if (n.title && n.title.includes('菜鸟驿站')) {
          await noticesCol.doc(n._id).update({
            data: {
              content: '期末阶段三水校区菜鸟驿站取件高峰集中在每日 12:00-14:00 与 17:30-19:30。建议在任务说明中写明包裹体积及送达宿舍楼栋或教学楼位置，避免接单同学跑空。'
            }
          });
        }
      }
      return { success: true, message: '三水校区地点数据已修正' };
    }

    if (action === 'cancel') {
      if (!taskId) {
        return { success: false, message: '缺少任务ID' };
      }
      const docRes = await tasksCol.doc(taskId).get();
      const task = docRes.data;
      if (!task) {
        return { success: false, message: '任务不存在' };
      }
      if (task.publisherOpenid !== OPENID) {
        return { success: false, message: '仅发布者可取消该任务' };
      }
      if (task.status !== 'open') {
        return { success: false, message: '任务已被接单，无法直接取消' };
      }

      await tasksCol.doc(taskId).remove();
      return { success: true, message: '任务已取消' };
    }

    return { success: false, message: `未知操作: ${action}` };
  } catch (err) {
    console.error('[taskAction] 执行异常:', err);
    return { success: false, message: err.message || '操作失败' };
  }
};
