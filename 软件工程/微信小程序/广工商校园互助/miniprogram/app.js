const { ENV_ID } = require('./config/env');

App({
  globalData: {
    envId: ENV_ID,
    userInfo: null
  },

  onLaunch() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      const initOptions = { traceUser: true };
      if (ENV_ID) {
        initOptions.env = ENV_ID;
      }
      wx.cloud.init(initOptions);
      console.log('[App] 云开发环境初始化完成:', ENV_ID || '默认云环境');
    }

    // 恢复本地持久化的登录状态
    const cachedUser = wx.getStorageSync('campus_user');
    if (cachedUser && cachedUser.studentId) {
      this.globalData.userInfo = cachedUser;
    }
  },

  setUserInfo(user) {
    this.globalData.userInfo = user;
    if (user) {
      wx.setStorageSync('campus_user', user);
    } else {
      wx.removeStorageSync('campus_user');
    }
  },

  getUserInfo() {
    if (!this.globalData.userInfo) {
      const cached = wx.getStorageSync('campus_user');
      if (cached && cached.studentId) {
        this.globalData.userInfo = cached;
      }
    }
    return this.globalData.userInfo;
  },

  logout() {
    this.globalData.userInfo = null;
    wx.removeStorageSync('campus_user');
  }
});
