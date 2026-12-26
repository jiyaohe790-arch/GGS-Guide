const app = getApp();

Page({
  data: {
    userInfo: null,
    stats: {
      published: 0,
      taken: 0,
      done: 0
    }
  },

  onShow() {
    const userInfo = app.getUserInfo();
    this.setData({ userInfo });
    if (userInfo && userInfo.openid) {
      this.loadUserStats(userInfo.openid);
    } else {
      this.setData({
        stats: { published: 0, taken: 0, done: 0 }
      });
    }
  },

  async loadUserStats() {
    try {
      const fnRes = await wx.cloud.callFunction({
        name: 'taskAction',
        data: { action: 'listMyTasks' }
      });

      const pubList = (fnRes.result && fnRes.result.published) || [];
      const takeList = (fnRes.result && fnRes.result.taken) || [];
      const doneSet = new Set();
      [...pubList, ...takeList].forEach((item) => {
        if (item.status === 'done') doneSet.add(item._id);
      });

      this.setData({
        stats: {
          published: pubList.length,
          taken: takeList.length,
          done: doneSet.size
        }
      });
    } catch (err) {
      console.warn('[Mine] 统计加载失败:', err);
    }
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' });
  },

  onLogout() {
    wx.showModal({
      title: '退出登录',
      content: '确定要退出当前学生账号吗？',
      success: (res) => {
        if (res.confirm) {
          app.logout();
          this.setData({
            userInfo: null,
            stats: { published: 0, taken: 0, done: 0 }
          });
          wx.showToast({ title: '已退出登录', icon: 'none' });
        }
      }
    });
  }
});
