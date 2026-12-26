const app = getApp();

Page({
  data: {
    mode: 'login',
    studentId: '',
    name: '',
    college: '',
    phone: '',
    password: '',
    tempAvatarPath: '',
    submitting: false
  },

  onLoad(options) {
    if (options.mode === 'register') {
      this.setData({ mode: 'register' });
    }
  },

  onSwitchMode(e) {
    const { mode } = e.currentTarget.dataset;
    this.setData({ mode });
  },

  onInput(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({ [field]: e.detail.value });
  },

  onChooseAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: (res) => {
        if (res.tempFiles && res.tempFiles.length > 0) {
          this.setData({ tempAvatarPath: res.tempFiles[0].tempFilePath });
        }
      }
    });
  },

  async uploadAvatarIfNeeded() {
    const { tempAvatarPath } = this.data;
    if (!tempAvatarPath) return '';
    const extMatch = tempAvatarPath.match(/\.(\w+)$/);
    const ext = extMatch ? extMatch[1] : 'jpg';
    const cloudPath = `avatars/${Date.now()}_${Math.floor(Math.random() * 1000)}.${ext}`;
    const res = await wx.cloud.uploadFile({
      cloudPath,
      filePath: tempAvatarPath
    });
    console.log('[Login] 头像上传云存储成功:', res.fileID);
    return res.fileID;
  },

  async onSubmit() {
    const { mode, studentId, name, college, phone, password } = this.data;

    if (!studentId.trim()) {
      return wx.showToast({ title: '请输入学号', icon: 'none' });
    }
    if (password.length < 6) {
      return wx.showToast({ title: '密码不能少于6位', icon: 'none' });
    }

    if (mode === 'register') {
      if (!name.trim() || !college.trim()) {
        return wx.showToast({ title: '请填写姓名和专业班级', icon: 'none' });
      }
      if (!/^1\d{10}$/.test(phone.trim())) {
        return wx.showToast({ title: '请输入11位有效手机号', icon: 'none' });
      }
    }

    this.setData({ submitting: true });

    try {
      let avatarUrl = '';
      if (mode === 'register') {
        avatarUrl = await this.uploadAvatarIfNeeded();
      }

      const payload =
        mode === 'register'
          ? {
              action: 'register',
              studentId: studentId.trim(),
              name: name.trim(),
              college: college.trim(),
              phone: phone.trim(),
              password,
              avatarUrl
            }
          : {
              action: 'login',
              studentId: studentId.trim(),
              password
            };

      const res = await wx.cloud.callFunction({
        name: 'userAuth',
        data: payload
      });

      this.setData({ submitting: false });

      if (res.result && res.result.success) {
        console.log('[Login] 认证成功:', res.result.user);
        app.setUserInfo(res.result.user);
        wx.showToast({ title: res.result.message, icon: 'success' });
        setTimeout(() => {
          wx.navigateBack({
            fail: () => wx.switchTab({ url: '/pages/mine/mine' })
          });
        }, 600);
      } else {
        wx.showToast({
          title: (res.result && res.result.message) || '操作失败',
          icon: 'none'
        });
      }
    } catch (err) {
      console.error('[Login] 调用 userAuth 失败:', err);
      this.setData({ submitting: false });
      wx.showToast({ title: '请先部署 userAuth 云函数', icon: 'none' });
    }
  },

  async onSilentLogin() {
    this.setData({ submitting: true });
    try {
      const res = await wx.cloud.callFunction({
        name: 'userAuth',
        data: { action: 'silentLogin' }
      });
      this.setData({ submitting: false });

      if (res.result && res.result.success) {
        app.setUserInfo(res.result.user);
        wx.showToast({ title: '欢迎回来', icon: 'success' });
        setTimeout(() => {
          wx.navigateBack({
            fail: () => wx.switchTab({ url: '/pages/mine/mine' })
          });
        }, 600);
      } else {
        wx.showToast({ title: '当前微信未绑定学号，请先注册', icon: 'none' });
        this.setData({ mode: 'register' });
      }
    } catch (err) {
      console.error('[Login] 静默登录异常:', err);
      this.setData({ submitting: false });
      wx.showToast({ title: '云函数调用失败', icon: 'none' });
    }
  }
});
