const { enrichTask } = require('../../utils/util');

const app = getApp();

Page({
  data: {
    activeTab: 'published',
    userInfo: null,
    publishedList: [],
    takenList: [],
    currentList: [],
    loading: false
  },

  onLoad(options) {
    if (options.tab === 'taken') {
      this.setData({ activeTab: 'taken' });
    }
  },

  onShow() {
    const userInfo = app.getUserInfo();
    this.setData({ userInfo });
    if (userInfo && userInfo.openid) {
      this.loadOrders(userInfo.openid);
    } else {
      this.setData({ publishedList: [], takenList: [], currentList: [] });
    }
  },

  async loadOrders() {
    this.setData({ loading: true });
    try {
      const fnRes = await wx.cloud.callFunction({
        name: 'taskAction',
        data: { action: 'listMyTasks' }
      });

      const publishedList = ((fnRes.result && fnRes.result.published) || []).map(enrichTask);
      const takenList = ((fnRes.result && fnRes.result.taken) || []).map(enrichTask);
      const currentList =
        this.data.activeTab === 'published' ? publishedList : takenList;

      this.setData({
        publishedList,
        takenList,
        currentList,
        loading: false
      });
    } catch (err) {
      console.error('[MyTasks] 加载个人订单失败:', err);
      this.setData({ loading: false });
      wx.showToast({ title: '加载订单失败', icon: 'none' });
    }
  },

  onSwitchTab(e) {
    const { tab } = e.currentTarget.dataset;
    const currentList =
      tab === 'published' ? this.data.publishedList : this.data.takenList;
    this.setData({ activeTab: tab, currentList });
  },

  onOpenDetail(e) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({ url: `/pages/detail/detail?id=${id}` });
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' });
  }
});
