const CATEGORIES = ['代取快递', '代买餐食', '资料打印', '学习互助'];

const CATEGORY_TABS = ['全部', ...CATEGORIES];

const STATUS_TEXT = {
  open: '待接单',
  taken: '进行中',
  done: '已完成'
};

const STATUS_CLASS = {
  open: 'tag-blue',
  taken: 'tag-orange',
  done: 'tag-green'
};

const CAMPUS_LOCATIONS = [
  '三水校区菜鸟驿站',
  '第一食堂一楼',
  '第二食堂二楼',
  '图书馆一楼打印室',
  '实I实验楼一楼大厅',
  '北苑宿舍楼下',
  '南苑宿舍楼下'
];

function padZero(num) {
  return num < 10 ? `0${num}` : `${num}`;
}

function formatTime(input) {
  if (!input) return '';
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';
  const month = padZero(date.getMonth() + 1);
  const day = padZero(date.getDate());
  const hour = padZero(date.getHours());
  const minute = padZero(date.getMinutes());
  return `${month}-${day} ${hour}:${minute}`;
}

function enrichTask(item) {
  return {
    ...item,
    statusText: STATUS_TEXT[item.status] || '待接单',
    statusClass: STATUS_CLASS[item.status] || 'tag-blue',
    createTimeText: formatTime(item.createdAt)
  };
}

module.exports = {
  CATEGORIES,
  CATEGORY_TABS,
  STATUS_TEXT,
  STATUS_CLASS,
  CAMPUS_LOCATIONS,
  formatTime,
  enrichTask
};
