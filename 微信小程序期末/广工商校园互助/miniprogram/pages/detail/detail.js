const { enrichTask } = require('../../utils/util');

const app = getApp();

Page({
  data: {
    taskId: '',
    task: null,
    loading: true,
    operating: false,
    isPublisher: false,
    isTaker: false
  },

  onLoad(options) {
    const taskId = options.id || '';
    this.setData({ taskId });
    if (taskId) {
      this.loadDetail(taskId);
    } else {
      this.setData({ loading: false });
    }
  },

  onShow() {
    if (this.data.taskId && !this.data.loading) {
      this.loadDetail(this.data.taskId);
    }
  },

  async loadDetail(id) {
    this.setData({ loading: true });
    try {
      let rawTask = null;
      try {
        const db = wx.cloud.database();
        const res = await db.collection('tasks').doc(id).get();
        rawTask = res.data;
      } catch (dbErr) {
        const fnRes = await wx.cloud.callFunction({
          name: 'taskAction',
          data: { action: 'getTaskDetail', taskId: id }
        });
        rawTask = fnRes.result && fnRes.result.data;
      }

      if (!rawTask) {
        throw new Error('任务不存在');
      }

      const task = enrichTask(rawTask);
      const user = app.getUserInfo();
      const myOpenid = user ? user.openid : '';

      this.setData({
        task,
        loading: false,
        isPublisher: Boolean(myOpenid && task.publisherOpenid === myOpenid),
        isTaker: Boolean(myOpenid && task.takerOpenid === myOpenid)
      });
    } catch (err) {
      console.error('[Detail] 查询详情失败:', err);
      this.setData({ loading: false });
      wx.showToast({ title: '任务不存在或已取消', icon: 'none' });
    }
  },

  onPreviewTaskImage() {
    if (!this.data.task || !this.data.task.imageFileId) return;
    wx.previewImage({
      urls: [this.data.task.imageFileId]
    });
  },

  onCopyPhone(e) {
    const { phone } = e.currentTarget.dataset;
    wx.setClipboardData({
      data: phone,
      success: () => {
        wx.showToast({ title: '联系电话已复制', icon: 'success' });
      }
    });
  },

  async onTakeTask() {
    const user = app.getUserInfo();
    if (!user) {
      wx.showModal({
        title: '请先登录',
        content: '接单前需要完成学生账号登录，方便发布者与你联系。',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({ url: '/pages/login/login' });
          }
        }
      });
      return;
    }

    this.setData({ operating: true });
    try {
      const res = await wx.cloud.callFunction({
        name: 'taskAction',
        data: {
          action: 'take',
          taskId: this.data.taskId,
          takerName: user.name,
          takerPhone: user.phone
        }
      });
      this.setData({ operating: false });
      if (res.result && res.result.success) {
        wx.showToast({ title: '接单成功', icon: 'success' });
        this.loadDetail(this.data.taskId);
      } else {
        wx.showToast({ title: (res.result && res.result.message) || '接单失败', icon: 'none' });
      }
    } catch (err) {
      console.error('[Detail] 接单异常:', err);
      this.setData({ operating: false });
      wx.showToast({ title: '接单调用失败', icon: 'none' });
    }
  },

  async onCompleteTask() {
    this.setData({ operating: true });
    try {
      const res = await wx.cloud.callFunction({
        name: 'taskAction',
        data: {
          action: 'complete',
          taskId: this.data.taskId
        }
      });
      this.setData({ operating: false });
      if (res.result && res.result.success) {
        wx.showToast({ title: '已标记完成', icon: 'success' });
        this.loadDetail(this.data.taskId);
      } else {
        wx.showToast({ title: (res.result && res.result.message) || '操作失败', icon: 'none' });
      }
    } catch (err) {
      console.error('[Detail] 完成任务异常:', err);
      this.setData({ operating: false });
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },

  onCancelTask() {
    wx.showModal({
      title: '确认取消任务',
      content: '取消后该互助任务将从大厅移除，确定继续吗？',
      success: async (modalRes) => {
        if (!modalRes.confirm) return;
        this.setData({ operating: true });
        try {
          const res = await wx.cloud.callFunction({
            name: 'taskAction',
            data: {
              action: 'cancel',
              taskId: this.data.taskId
            }
          });
          this.setData({ operating: false });
          if (res.result && res.result.success) {
            wx.showToast({ title: '任务已取消', icon: 'success' });
            setTimeout(() => wx.navigateBack(), 600);
          } else {
            wx.showToast({ title: (res.result && res.result.message) || '取消失败', icon: 'none' });
          }
        } catch (err) {
          console.error('[Detail] 取消任务异常:', err);
          this.setData({ operating: false });
          wx.showToast({ title: '取消失败', icon: 'none' });
        }
      }
    });
  }
});
