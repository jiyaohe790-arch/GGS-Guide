const { CATEGORIES, CAMPUS_LOCATIONS } = require('../../utils/util');

const app = getApp();

Page({
  data: {
    userInfo: null,
    categories: CATEGORIES,
    categoryIndex: 0,
    quickSpots: CAMPUS_LOCATIONS,
    title: '',
    pickupLocation: '',
    deliveryLocation: '',
    reward: '3',
    deadline: '今天 18:30 前',
    description: '',
    tempImagePath: '',
    submitting: false
  },

  onShow() {
    this.setData({ userInfo: app.getUserInfo() });
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' });
  },

  onInputChange(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({ [field]: e.detail.value });
  },

  onCategoryChange(e) {
    this.setData({ categoryIndex: Number(e.detail.value) });
  },

  onPickSpot(e) {
    const { spot } = e.currentTarget.dataset;
    this.setData({ pickupLocation: spot });
  },

  onChooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: (res) => {
        if (res.tempFiles && res.tempFiles.length > 0) {
          this.setData({ tempImagePath: res.tempFiles[0].tempFilePath });
        }
      }
    });
  },

  onPreviewImage() {
    if (!this.data.tempImagePath) return;
    wx.previewImage({
      urls: [this.data.tempImagePath]
    });
  },

  onRemoveImage() {
    this.setData({ tempImagePath: '' });
  },

  async uploadImageIfNeeded() {
    const { tempImagePath } = this.data;
    if (!tempImagePath) return '';

    const extMatch = tempImagePath.match(/\.(\w+)$/);
    const ext = extMatch ? extMatch[1] : 'jpg';
    const cloudPath = `task-images/${Date.now()}_${Math.floor(Math.random() * 10000)}.${ext}`;

    const uploadRes = await wx.cloud.uploadFile({
      cloudPath,
      filePath: tempImagePath
    });
    console.log('[Publish] 图片上传云存储成功:', uploadRes.fileID);
    return uploadRes.fileID;
  },

  async onSubmit() {
    const user = app.getUserInfo();
    if (!user) {
      wx.showModal({
        title: '需要登录',
        content: '发布互助任务前，请先使用学号完成注册或登录。',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({ url: '/pages/login/login' });
          }
        }
      });
      return;
    }

    const {
      title,
      categories,
      categoryIndex,
      pickupLocation,
      deliveryLocation,
      reward,
      deadline,
      description
    } = this.data;

    if (!title.trim()) {
      return wx.showToast({ title: '请填写任务标题', icon: 'none' });
    }
    if (!pickupLocation.trim() || !deliveryLocation.trim()) {
      return wx.showToast({ title: '请填写取件和送达地点', icon: 'none' });
    }
    const rewardNum = Number(reward);
    if (Number.isNaN(rewardNum) || rewardNum < 0) {
      return wx.showToast({ title: '请输入合法的辛苦费金额', icon: 'none' });
    }
    if (!deadline.trim()) {
      return wx.showToast({ title: '请填写期望完成时间', icon: 'none' });
    }

    this.setData({ submitting: true });

    try {
      const imageFileId = await this.uploadImageIfNeeded();
      const db = wx.cloud.database();
      const addRes = await db.collection('tasks').add({
        data: {
          title: title.trim(),
          category: categories[categoryIndex],
          pickupLocation: pickupLocation.trim(),
          deliveryLocation: deliveryLocation.trim(),
          reward: rewardNum,
          deadline: deadline.trim(),
          description: description.trim() || '暂无补充说明',
          imageFileId,
          status: 'open',
          publisherOpenid: user.openid || '',
          publisherName: user.name,
          publisherStudentId: user.studentId,
          publisherPhone: user.phone,
          takerOpenid: '',
          takerName: '',
          takerPhone: '',
          createdAt: Date.now()
        }
      });

      console.log('[Publish] 云数据库 tasks 写入成功:', addRes);
      wx.showToast({ title: '发布成功', icon: 'success' });

      // 清空表单并跳转回任务大厅
      this.setData({
        title: '',
        pickupLocation: '',
        deliveryLocation: '',
        reward: '3',
        deadline: '今天 18:30 前',
        description: '',
        tempImagePath: '',
        submitting: false
      });

      setTimeout(() => {
        wx.switchTab({ url: '/pages/home/home' });
      }, 600);
    } catch (err) {
      console.error('[Publish] 发布失败:', err);
      this.setData({ submitting: false });
      wx.showToast({ title: '发布失败，请检查云数据库权限', icon: 'none' });
    }
  }
});
