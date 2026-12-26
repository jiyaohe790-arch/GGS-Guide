Page({
  data: {
    tagTabs: ['全部', '平台通知', '服务提示', '校园资讯', '互助公约'],
    activeTag: '全部',
    notices: [],
    filteredNotices: [],
    expandedId: '',
    loading: true
  },

  onLoad() {
    this.loadNotices();
  },

  async loadNotices() {
    this.setData({ loading: true });
    try {
      const db = wx.cloud.database();
      const res = await db
        .collection('notices')
        .orderBy('publishDate', 'desc')
        .get();

      let notices = res.data || [];
      if (notices.length === 0) {
        const fnRes = await wx.cloud.callFunction({
          name: 'taskAction',
          data: { action: 'listNotices' }
        });
        notices = (fnRes.result && fnRes.result.data) || [];
      }

      this.setData(
        {
          notices,
          expandedId: notices.length > 0 ? notices[0]._id : '',
          loading: false
        },
        () => this.applyFilter()
      );
    } catch (err) {
      console.error('[Notice] 读取公告失败:', err);
      this.setData({ loading: false });
      wx.showToast({ title: '读取公告失败', icon: 'none' });
    }
  },

  applyFilter() {
    const { notices, activeTag } = this.data;
    const filtered =
      activeTag === '全部'
        ? notices
        : notices.filter((item) => item.tag === activeTag);
    this.setData({ filteredNotices: filtered });
  },

  onSelectTag(e) {
    const { tag } = e.currentTarget.dataset;
    this.setData({ activeTag: tag }, () => this.applyFilter());
  },

  onToggleExpand(e) {
    const { id } = e.currentTarget.dataset;
    this.setData({
      expandedId: this.data.expandedId === id ? '' : id
    });
  }
});
